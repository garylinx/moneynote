-- Leave single-user tables intact for comparison during cutover.
CREATE TABLE users (
  owner_id TEXT PRIMARY KEY NOT NULL CHECK(length(owner_id)>0),
  email TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  picture TEXT NOT NULL DEFAULT ''
);
INSERT INTO users(owner_id) SELECT value FROM settings WHERE key='owner';

CREATE TABLE user_sessions(
  hash TEXT PRIMARY KEY, expires INTEGER NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(owner_id) ON DELETE CASCADE
);
CREATE INDEX session_expiry ON user_sessions(expires);
CREATE TABLE user_settings(
  owner_id TEXT NOT NULL REFERENCES users(owner_id),
  key TEXT NOT NULL CHECK(key IN ('收入','支出')),
  value TEXT NOT NULL,
  PRIMARY KEY(owner_id,key)
);
INSERT INTO user_settings
SELECT (SELECT value FROM settings WHERE key='owner'),key,value
FROM settings WHERE key IN ('收入','支出');

CREATE TABLE entries(
  owner_id TEXT NOT NULL REFERENCES users(owner_id),
  id TEXT NOT NULL, date TEXT NOT NULL, type TEXT NOT NULL CHECK(type IN ('收入','支出')),
  cat TEXT NOT NULL, cents INTEGER NOT NULL CHECK(cents>0), note TEXT NOT NULL,
  pay TEXT NOT NULL DEFAULT '', revision INTEGER NOT NULL DEFAULT 1, deleted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(owner_id,id)
);
CREATE INDEX entries_by_date ON entries(owner_id,deleted,date DESC);
INSERT INTO entries(owner_id,id,date,type,cat,cents,note,pay,revision,deleted)
SELECT (SELECT value FROM settings WHERE key='owner'),id,date,type,cat,cents,note,pay,revision,deleted
FROM records ORDER BY rowid;
