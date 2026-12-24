import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import app, { checkIdentity } from './worker.js'
const digest = (id) => createHash('sha256').update(id).digest('hex')
const migration = (n) => readFileSync('migrations/' + n + '.sql', 'utf8')
const origin = 'https://example.com'
const row = {
  id: '1',
  date: '2026-01-01',
  type: '支出',
  cat: '餐費',
  note: '早餐',
  amount: 55,
}
function fixture() {
  const db = new DatabaseSync(':memory:')
  db.exec(migration('0001_original'))
  db.exec(`INSERT INTO settings VALUES ('owner','a'),('支出','["會費"]');
 INSERT INTO records VALUES('1','2026-01-01','收入','薪資',10001,'一月','現金',2,0),('2','2026-01-01','支出','餐費',200,'','','1',1);`)
  db.prepare('INSERT INTO sessions VALUES(?,?)').run(
    digest('a'),
    Date.now() / 1000 + 3600,
  )
  db.exec(migration('0002_private_ledgers'))
  db.exec(
    "UPDATE users SET email='a@example.com'; INSERT INTO users(owner_id,email) VALUES('b','b@example.com')",
  )
  db.prepare('INSERT INTO user_sessions VALUES(?,?,?)').run(
    digest('b'),
    Date.now() / 1000 + 3600,
    'b',
  )
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql)
      return {
        bind(...args) {
          return {
            first: () => stmt.get(...args),
            run: () => ({ meta: stmt.run(...args) }),
            batch: () =>
              stmt.columns().length
                ? { results: stmt.all(...args) }
                : { meta: stmt.run(...args) },
          }
        },
      }
    },
    batch(stmts) {
      db.exec('BEGIN')
      try {
        const results = stmts.map((s) => s.batch())
        db.exec('COMMIT')
        return results
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
  }
  const env = {
    DB,
    GOOGLE_CLIENT_ID: 'test',
    ALLOWED_EMAILS: ' A@example.com , b@example.com ',
  }
  const call = (id, path, data, headers = {}) =>
    app.fetch(
      new Request(origin + '/api/' + path, {
        headers: {
          origin,
          cookie: '__Host-session=' + id,
          'content-type': 'application/json',
          'X-Book-User': id,
          ...headers,
        },
        method: data ? 'POST' : 'GET',
        body: JSON.stringify(data),
      }),
      env,
    )
  const book = (id) => call(id, 'book').then((r) => r.json())
  return { db, call, book, env }
}
test('legacy records, revisions, hidden entries, settings and sessions migrate without widening access', async () => {
  const { db, book } = fixture()
  const a = await book('a'),
    b = await book('b')
  assert.equal(a.user.id, 'a')
  assert.deepEqual(a.settings.支出, ['會費'])
  assert.equal(a.rows.length, 1)
  assert.equal(a.rows[0].amount, 100.01)
  assert.equal(a.rows[0].revision, 2)
  assert.ok(!('pay' in a.rows[0]))
  assert.equal(
    db
      .prepare(
        "SELECT count(*) AS n FROM entries WHERE deleted=1 AND owner_id='a'",
      )
      .get().n,
    1,
  )
  assert.deepEqual(b.rows, [])
  assert.deepEqual(b.settings, {})
})
test('separate namespaces for writes, duplicate CSV ids, category changes, edit and delete', async () => {
  const { db, book, call } = fixture()
  const forged = { ...row, owner_id: 'a', revision: 2 }
  for (const path of ['edit', 'delete'])
    assert.equal((await call('b', path, forged)).status, 409)
  assert.equal(
    (await (await call('b', 'import', [forged, { ...row, id: '2' }])).json())
      .added,
    2,
  )
  assert.equal((await (await call('b', 'add', row)).json()).added, 0)
  assert.equal(
    (await call('b', 'edit', { ...row, amount: 80, revision: 1 })).status,
    200,
  )
  assert.equal(
    (await call('b', 'delete', { id: '1', revision: 1 })).status,
    409,
  )
  assert.equal(
    (await call('b', 'delete', { id: '1', revision: 2 })).status,
    200,
  )
  await call('b', 'categories', {
    owner_id: 'a',
    type: '支出',
    values: ['飲料'],
  })
  assert.deepEqual((await book('b')).settings.支出, ['飲料'])
  assert.deepEqual((await book('a')).settings.支出, ['會費'])
  assert.equal((await book('a')).rows[0].amount, 100.01)
  assert.equal((await call('a', 'edit', forged)).status, 200)
  assert.equal(
    db.prepare("SELECT pay FROM entries WHERE owner_id='a' AND id='1'").get()
      .pay,
    '現金',
  )
  assert.equal(
    (await call('a', 'add', { ...row, date: '2026-02-30' })).status,
    400,
  )
  assert.equal(
    (await call('a', 'add', row, { 'X-Book-User': 'b' })).status,
    409,
  )
})
test('verified identity, exact allowlist and nonce required', async () => {
  const id = {
    email: 'A@example.com',
    email_verified: true,
    sub: '123',
    nonce: 'x',
  }
  assert.equal(checkIdentity(id, 'x', 'a@example.com').id, '123')
  for (const [u, n, list, status] of [
    [id, 'x', '', 403],
    [id, 'x', 'aa@example.com', 403],
    [id, 'no', 'a@example.com', 401],
    [{ ...id, email_verified: false }, 'x', 'a@example.com', 401],
  ]) {
    assert.throws(
      () => checkIdentity(u, n, list),
      (e) => e.status === status,
    )
  }
})
test('fail closed on bad tokens, expiry, removed accounts, wrong origin and logout', async () => {
  const { call, db, env } = fixture()
  assert.equal(
    (await call('x', 'login', { credential: 'invalid' })).status,
    401,
  )
  assert.equal((await call('unknown', 'book')).status, 401)
  assert.equal(
    (await call('a', 'add', row, { origin: 'https://example.org' })).status,
    403,
  )
  for (const path of ['iphone', 'pair', 'quick'])
    assert.equal((await call('a', path, {})).status, 410)
  env.ALLOWED_EMAILS = ''
  assert.equal((await call('b', 'book')).status, 403)
  env.ALLOWED_EMAILS = 'a@example.com,b@example.com'
  db.exec('UPDATE user_sessions SET expires=0')
  assert.equal((await call('b', 'book')).status, 401)
  await call('a', 'logout', {})
  assert.equal((await call('a', 'book')).status, 401)
})
