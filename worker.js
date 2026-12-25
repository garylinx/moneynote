import { nightly } from './backup.js'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
)
const duration = 30 * 86400
const json = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Strict-Transport-Security': 'max-age=31536000',
      'Cross-Origin-Resource-Policy': 'same-origin',
      ...headers,
    },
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
export function checkIdentity(u, nonce) {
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
function deviceName(ua) {
  const os = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Macintosh/.test(ua)
          ? 'Mac'
          : /Windows/.test(ua)
            ? 'Windows'
            : '其他裝置'
  const browser = /Edg/.test(ua)
    ? 'Edge'
    : /Firefox|FxiOS/.test(ua)
      ? 'Firefox'
      : /Chrome|CriOS/.test(ua)
        ? 'Chrome'
        : /Safari/.test(ua)
          ? 'Safari'
          : '瀏覽器'
  return os + ' · ' + browser
}
async function api(request, env) {
  const { DB: db, GOOGLE_CLIENT_ID: CLIENT_ID, ALLOWED_EMAILS } = env
  const device = deviceName(request.headers.get('user-agent') || '')
  async function limit(group, key) {
    if (!(await env['RATE_' + group].limit({ key })).success)
      throw json({ error: '操作太頻繁，請稍後再試' }, 429, {
        'Retry-After': '60',
      })
  }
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
  const activity = (id, event) =>
    sql('INSERT INTO activity VALUES(?,unixepoch(),?,?)', id, device, event)
  if (!get && pathname === '/api/login') {
    await limit('LOGIN', request.headers.get('CF-Connecting-IP') || 'local')
    check(CLIENT_ID, '登入尚未設定', 401)
    const { credential } = await request.json()
    check(
      typeof credential === 'string' && credential.length <= 16384,
      '請重新登入',
      401,
    )
    const result = await jwtVerify(credential, keys, {
      issuer: ['accounts.google.com', 'https://accounts.google.com'],
      audience: CLIENT_ID,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub', 'iat'],
      maxTokenAge: 600,
    }).catch(() => null)
    const user = checkIdentity(result?.payload, cookies['__Host-nonce'])
    const original = (
      await sql("SELECT value FROM settings WHERE key='owner'").first()
    )?.value
    if (!original) {
      check(permitted(user.email, ALLOWED_EMAILS), '無管理員', 403)
      await sql(
        "INSERT OR IGNORE INTO settings VALUES('owner',?)",
        user.id,
      ).run()
    }
    const admin = await sql(
      "SELECT 1 FROM settings WHERE key='owner' AND value=?",
      user.id,
    ).first()
    check(
      admin
        ? permitted(user.email, ALLOWED_EMAILS)
        : await sql(
            'SELECT 1 FROM access_list WHERE enabled=1 AND email=?',
            user.email,
          ).first(),
      '這個帳號沒有使用權限',
      403,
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
        'INSERT INTO user_sessions(hash,expires,owner_id,device,sid) VALUES(?,?,?,?,?)',
        await hash(id),
        now + duration,
        user.id,
        device,
        crypto.randomUUID(),
      ),
      activity(user.id, '登入成功'),
    ])
    const response = json({ ok: true })
    response.headers.append('Set-Cookie', cookie('session', id, duration))
    response.headers.append('Set-Cookie', cookie('nonce', '', 0))
    return response
  }
  const key = await hash(cookies['__Host-session'] || '')
  const clear = () =>
    json({ ok: true }, 200, { 'Set-Cookie': cookie('session', '', 0) })
  if (!get && pathname === '/api/logout') {
    await db.batch([
      sql(
        "INSERT INTO activity SELECT owner_id,unixepoch(),?,'登出' FROM user_sessions WHERE hash=? AND expires>?",
        device,
        key,
        now,
      ),
      sql('DELETE FROM user_sessions WHERE hash=?', key),
    ])
    return clear()
  }
  check(CLIENT_ID && cookies['__Host-session'], '請登入帳本', 401)
  const user = await sql(
    `SELECT u.owner_id AS id,u.name,u.email,u.picture,u.owner_id=(SELECT value FROM settings WHERE key='owner') AS originalOwner,
    EXISTS(SELECT 1 FROM access_list WHERE email=u.email AND enabled=1) AS granted
    FROM user_sessions s JOIN users u ON s.owner_id=u.owner_id WHERE s.hash=? AND s.expires>?`,
    key,
    now,
  ).first()
  check(user, '請登入帳本', 401)
  check(
    user.originalOwner ? permitted(user.email, ALLOWED_EMAILS) : user.granted,
    '這個帳號沒有使用權限',
    403,
  )
  const owner = user.id
  const page = pathname.slice(5)
  if (get && page !== 'book')
    check(
      request.headers.get('X-Book-User') === owner,
      '帳號已變更，請重新整理',
      409,
    )
  if (page === 'access') check(user.originalOwner, '限管理員使用', 403)
  await limit(
    page === 'access'
      ? 'ADMIN'
      : get
        ? 'READ'
        : page === 'import'
          ? 'IMPORT'
          : 'WRITE',
    owner,
  )
  if (get && page === 'access')
    return json({
      list: (
        await sql('SELECT email,enabled FROM access_list ORDER BY email').all()
      ).results,
      backup: (
        await sql("SELECT value FROM settings WHERE key='last_backup'").first()
      )?.value,
    })
  if (get && page === 'security') {
    const [sessions, history] = await db.batch([
      sql(
        'SELECT sid,device,expires,hash=? AS current FROM user_sessions WHERE owner_id=? AND expires>? ORDER BY current DESC,expires DESC',
        key,
        owner,
        now,
      ),
      sql(
        'SELECT at,device,event FROM activity WHERE owner_id=? AND at>unixepoch()-7776000 ORDER BY at DESC,rowid DESC LIMIT 100',
        owner,
      ),
    ])
    return json({ sessions: sessions.results, history: history.results })
  }
  if (get && page === 'trash')
    return json({
      items: (
        await sql(
          'SELECT id,date,type,cat,cents/100.0 AS amount,note,revision,deleted_at+2592000 AS expiry FROM entries WHERE owner_id=? AND deleted=1 ORDER BY deleted_at DESC',
          owner,
        ).all()
      ).results,
    })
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
  if (page === 'access') {
    const email = String(body.email || '')
      .trim()
      .toLowerCase()
    check(
      email.length <= 254 &&
        /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(email) &&
        email !== user.email &&
        typeof body.enabled === 'boolean',
      '請檢查信箱，管理員無法停用自己',
    )
    const actions = [
      sql(
        'INSERT OR REPLACE INTO access_list(email,enabled) VALUES(?,?)',
        email,
        Number(body.enabled),
      ),
    ]
    if (!body.enabled)
      actions.push(
        sql(
          'DELETE FROM user_sessions WHERE owner_id IN (SELECT owner_id FROM users WHERE lower(email)=? AND owner_id<>?)',
          email,
          owner,
        ),
      )
    await db.batch([
      ...actions,
      activity(owner, body.enabled ? '開放帳號' : '停用帳號'),
    ])
  } else if (page === 'revoke') {
    if (body.all === true) {
      await db.batch([
        sql('DELETE FROM user_sessions WHERE owner_id=?', owner),
        activity(owner, '登出所有裝置'),
      ])
      return clear()
    }
    check(typeof body.sid === 'string')
    const r = await sql(
      'DELETE FROM user_sessions WHERE owner_id=? AND sid=? AND hash<>?',
      owner,
      body.sid,
      key,
    ).run()
    check(r.meta.changes, '裝置已變更', 409)
    await activity(owner, '登出其他裝置').run()
  } else if (page === 'empty') {
    check(body.confirm === true)
    await sql('DELETE FROM entries WHERE deleted=1 AND owner_id=?', owner).run()
  } else if (page === 'restore' || page === 'purge') {
    const op =
      page === 'restore'
        ? 'UPDATE entries SET deleted=0,deleted_at=NULL,revision=revision+1'
        : 'DELETE FROM entries'
    const r = await sql(
      op +
        ' WHERE deleted=1 AND owner_id=? AND id=? AND revision=?' +
        (page === 'restore' ? ' AND deleted_at>unixepoch()-2592000' : ''),
      owner,
      body.id,
      body.revision,
    ).run()
    check(r.meta.changes, '紀錄已變動或過期', 409)
  } else if (pathname === '/api/categories') {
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
          'UPDATE entries SET deleted=1,deleted_at=unixepoch(),revision=revision+1 WHERE id=? AND revision=? AND deleted=0 AND owner_id=?',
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
  async scheduled(event, env) {
    await nightly(env)
  },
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
