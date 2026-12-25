// Only durable application data. No session hashes or bearer credentials.
export const tables = [
  'settings',
  'users',
  'user_settings',
  'entries',
  'access_list',
  'activity',
]
export async function seal(data, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const aes = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(atob(key), (c) => c.charCodeAt(0)),
    'AES-GCM',
    false,
    ['encrypt'],
  )
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aes,
    new TextEncoder().encode(JSON.stringify(data)),
  )
  return new Blob([iv, encrypted]).arrayBuffer()
}
export async function nightly({ DB, BACKUPS, BACKUP_KEY }, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10)
  await DB.batch([
    DB.prepare(
      'DELETE FROM entries WHERE deleted=1 AND deleted_at<=unixepoch()-2592000',
    ),
    DB.prepare('DELETE FROM activity WHERE at<=unixepoch()-7776000'),
    DB.prepare('DELETE FROM user_sessions WHERE expires<=unixepoch()'),
  ])
  const result = await DB.batch(
    tables.map((t) => DB.prepare('SELECT * FROM ' + t)),
  )
  const data = Object.fromEntries(tables.map((t, i) => [t, result[i].results]))
  const bytes = await seal({ version: 1, now, data }, BACKUP_KEY)
  if (!(await BACKUPS.put('daily/' + day + '.bin', bytes)))
    throw Error('backup failed')
  await DB.prepare(
    "INSERT OR REPLACE INTO settings(key,value) VALUES('last_backup',?)",
  )
    .bind(String(now))
    .run()
}
