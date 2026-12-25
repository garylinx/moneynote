// Restore to an empty, migrated offline SQLite database, never directly into production.
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tables } from '../backup.js'
const [, , file, keyFile, out] = process.argv
const bytes = readFileSync(file)
const key = await crypto.subtle.importKey(
  'raw',
  Buffer.from(JSON.parse(readFileSync(keyFile)).BACKUP_KEY, 'base64'),
  'AES-GCM',
  false,
  ['decrypt'],
)
const { version, data } = JSON.parse(
  new TextDecoder().decode(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.subarray(0, 12) },
      key,
      bytes.subarray(12),
    ),
  ),
)
if (version !== 1) throw Error('Unsupported backup')
const db = new DatabaseSync(out)
db.exec('BEGIN')
for (const t of [...tables, 'user_sessions', 'sessions', 'records'])
  if (db.prepare('SELECT 1 FROM ' + t + ' LIMIT 1').get())
    throw Error('Target not empty')
for (const t of tables) {
  const cols = db
    .prepare('PRAGMA table_info(' + t + ')')
    .all()
    .map((c) => c.name)
  const insert = db.prepare(
    'INSERT INTO ' + t + ' VALUES(' + cols.map(() => '?').join(',') + ')',
  )
  for (const row of data[t]) insert.run(...cols.map((k) => row[k]))
}
if (
  db.prepare('PRAGMA foreign_key_check').get() ||
  db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok'
)
  throw Error('Restore invalid')
db.exec('COMMIT')
db.close()
