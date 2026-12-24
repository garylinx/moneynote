import { createRemoteJWKSet, jwtVerify } from 'jose'

const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
)
const duration = 30 * 86400
const json = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  })
function check(ok, message = '資料格式不正確', status = 400) {
  if (!ok) throw json({ error: message }, status)
}
function cookie(name, id, age) {
  return (
    '__Host-' +
    name +
    '=' +
    id +
    '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' +
    age
  )
}
async function hash(id) {
  const a = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))
  return Array.from(new Uint8Array(a), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
}
export function validate(r) {
  check(r && typeof r.id === 'string' && /^[\w.-]{1,100}$/.test(r.id))
  check(
    typeof r.date === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(r.date) &&
      Number.isFinite(Date.parse(r.date)) &&
      new Date(r.date).toISOString().startsWith(r.date),
    '日期有誤',
  )
  check(['收入', '支出'].includes(r.type))
  check(
    [r.cat, r.note].every((s) => typeof s === 'string' && s.length <= 2000) &&
      r.cat.trim(),
  )
  const cents = Math.round(100 * r.amount)
  check(
    typeof r.amount === 'number' &&
      Number.isSafeInteger(cents) &&
      cents > 0 &&
      cents / 100 === r.amount,
    '金額必須大於零且最多兩位小數',
  )
  return [r.date, r.type, r.cat, cents, r.note, r.id]
}
function permitted(email, list) {
  return (
    !!email &&
    (list || '')
      .split(',')
      .map((v) => v.trim().toLowerCase())
      .includes(email.toLowerCase())
  )
}
export function checkIdentity(u, nonce, allowed) {
  check(
    u?.nonce &&
      u.nonce === nonce &&
      u.email_verified === true &&
      typeof u.sub === 'string' &&
      u.sub.length &&
      typeof u.email === 'string',
    '登入已失效，請重新整理',
    401,
  )
  check(permitted(u.email, allowed), '這個帳號沒有使用權限', 403)
  return {
    id: u.sub,
    email: u.email.toLowerCase(),
    name: String(u.name || u.email).slice(0, 200),
    picture:
      typeof u.picture === 'string' &&
      /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(u.picture)
        ? u.picture
        : '',
  }
}
async function api(
  request,
  { DB: db, GOOGLE_CLIENT_ID: CLIENT_ID, ALLOWED_EMAILS },
) {
  const { pathname, origin } = new URL(request.url)
  if (['/api/iphone', '/api/pair', '/api/quick'].includes(pathname))
    return json({ error: '功能已停用' }, 410)
  const cookies = Object.fromEntries(
    (request.headers.get('cookie') || '').split(/; */).map((x) => x.split('=')),
  )
  const get = request.method === 'GET'
  check(
    get ||
      (request.method === 'POST' &&
        request.headers.get('origin') === origin &&
        request.headers.get('content-type') === 'application/json'),
    '來源不符',
    403,
  )
  const sql = (s, ...params) => db.prepare(s).bind(...params)
  const now = Math.floor(Date.now() / 1000)
  if (get && pathname === '/api/nonce') {
    const nonce = crypto.randomUUID()
    return json({ nonce }, 200, { 'Set-Cookie': cookie('nonce', nonce, 900) })
  }
  if (!get && pathname === '/api/login') {
    check(CLIENT_ID, '登入尚未設定', 401)
    const { credential } = await request.json()
    const result = await jwtVerify(credential, keys, {
      issuer: ['accounts.google.com', 'https://accounts.google.com'],
      audience: CLIENT_ID,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub', 'iat'],
      maxTokenAge: 600,
    }).catch(() => null)
    const user = checkIdentity(
      result?.payload,
      cookies['__Host-nonce'],
      ALLOWED_EMAILS,
    )
    const id = crypto.randomUUID() + crypto.randomUUID()
    await db.batch([
      sql(
        'INSERT INTO users(owner_id,email,name,picture) VALUES(?,?,?,?) ON CONFLICT(owner_id) DO UPDATE SET email=excluded.email,name=excluded.name,picture=excluded.picture',
        user.id,
        user.email,
        user.name,
        user.picture,
      ),
      sql('DELETE FROM user_sessions WHERE expires<=?', now),
      sql(
        'INSERT INTO user_sessions(hash,expires,owner_id) VALUES(?,?,?)',
        await hash(id),
        now + duration,
        user.id,
      ),
    ])
    const response = json({ ok: true })
    response.headers.append('Set-Cookie', cookie('session', id, duration))
    response.headers.append('Set-Cookie', cookie('nonce', '', 0))
    return response
  }
  const key = await hash(cookies['__Host-session'] || '')
  if (!get && pathname === '/api/logout') {
    await db.batch([
      sql('DELETE FROM user_sessions WHERE hash=?', key),
      sql('DELETE FROM sessions WHERE hash=?', key),
    ])
    return json({ ok: true }, 200, { 'Set-Cookie': cookie('session', '', 0) })
  }
  check(CLIENT_ID && cookies['__Host-session'], '請登入帳本', 401)
  // Legacy sessions were issued exclusively to the original owner. Never extend their lifetime.
  const user = await sql(
    `SELECT u.owner_id AS id,u.name,u.email,u.picture, u.owner_id=(SELECT value FROM settings WHERE key='owner') AS originalOwner FROM users u JOIN (
 SELECT owner_id FROM user_sessions WHERE hash=? AND expires>?
 UNION ALL SELECT value FROM settings WHERE key='owner' AND EXISTS(SELECT 1 FROM sessions WHERE hash=? AND expires>?)
 ) AS s ON s.owner_id=u.owner_id LIMIT 1`,
    key,
    now,
    key,
    now,
  ).first()
  check(user, '請登入帳本', 401)
  check(permitted(user.email, ALLOWED_EMAILS), '這個帳號沒有使用權限', 403)
  const owner = user.id
  if (get && pathname === '/api/book') {
    const [rows, settings] = await db.batch([
      sql(
        'SELECT id,date,type,cat,cents/100.0 AS amount,note,revision FROM entries WHERE owner_id=? AND deleted=0 ORDER BY date DESC,rowid DESC',
        owner,
      ),
      sql('SELECT key,value FROM user_settings WHERE owner_id=?', owner),
    ])
    return json({
      user,
      rows: rows.results,
      settings: Object.fromEntries(
        settings.results.map(({ key, value }) => [key, JSON.parse(value)]),
      ),
    })
  }
  // A stale tab must not write into another account after a browser profile switches users.
  check(
    request.headers.get('X-Book-User') === owner,
    '帳號已變更，請重新整理',
    409,
  )
  check(!get, '找不到操作', 404)
  const body = await request.json()
  if (pathname === '/api/categories') {
    const { type, values } = body
    check(
      ['支出', '收入'].includes(type) &&
        Array.isArray(values) &&
        values.length &&
        values.length <= 200 &&
        values.every(
          (x) => typeof x === 'string' && x.trim() && x.length <= 100,
        ) &&
        new Set(values).size === values.length,
    )
    await sql(
      'INSERT OR REPLACE INTO user_settings(owner_id,key,value) VALUES(?,?,?)',
      owner,
      type,
      JSON.stringify(values),
    ).run()
  } else if (pathname === '/api/edit' || pathname === '/api/delete') {
    const stmt = pathname.endsWith('edit')
      ? sql(
          'UPDATE entries SET date=?,type=?,cat=?,cents=?,note=?,revision=revision+1 WHERE id=? AND revision=? AND deleted=0 AND owner_id=?',
          ...validate(body),
          body.revision,
          owner,
        )
      : sql(
          'UPDATE entries SET deleted=1,revision=revision+1 WHERE id=? AND revision=? AND deleted=0 AND owner_id=?',
          body.id,
          body.revision,
          owner,
        )
    check((await stmt.run()).meta.changes, '此筆已變動，請重新整理', 409)
  } else if (pathname === '/api/import' || pathname === '/api/add') {
    const rows = pathname.endsWith('add') ? [body] : body
    check(
      Array.isArray(rows) && rows.length > 0 && rows.length <= 500,
      '每批可匯入 1 至 500 筆',
    )
    const stmts = rows.map((r) => {
      // Preserve historical values only when importing a legacy CSV.
      const legacy = pathname === '/api/import' ? (r.pay ?? '') : ''
      check(typeof legacy === 'string' && legacy.length <= 2000)
      return sql(
        'INSERT INTO entries(owner_id,date,type,cat,cents,note,id,pay) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,id) DO NOTHING',
        owner,
        ...validate(r),
        legacy,
      )
    })
    const results = await db.batch(stmts)
    return json({ added: results.reduce((n, r) => n + r.meta.changes, 0) })
  } else throw json({ error: '找不到操作' }, 404)
  return json({ ok: true })
}
export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/api/'))
      return env.ASSETS.fetch(request)
    try {
      return await api(request, env)
    } catch (e) {
      return e instanceof Response
        ? e
        : json({ error: '操作失敗，請重新整理確認資料' }, 500)
    }
  },
}
