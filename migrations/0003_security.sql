-- Preserve original session expirations and bind all grants to the legacy owner.
INSERT INTO user_sessions(hash,expires,owner_id)
 SELECT hash,expires,(SELECT value FROM settings WHERE key='owner') FROM sessions;
DELETE FROM sessions;
ALTER TABLE user_sessions ADD COLUMN device TEXT NOT NULL DEFAULT '舊版登入';
ALTER TABLE user_sessions ADD COLUMN sid TEXT;
UPDATE user_sessions SET sid=lower(hex(randomblob(16)));
CREATE UNIQUE INDEX session_id ON user_sessions(sid);
CREATE INDEX active_sessions ON user_sessions(owner_id,expires);
CREATE TABLE access_list(email TEXT PRIMARY KEY COLLATE NOCASE,enabled INTEGER NOT NULL CHECK(enabled IN (0,1)));
CREATE TABLE activity(owner_id TEXT NOT NULL REFERENCES users(owner_id),at INTEGER NOT NULL,device TEXT NOT NULL,event TEXT NOT NULL);
CREATE INDEX recent_activity ON activity(owner_id,at DESC);
ALTER TABLE entries ADD COLUMN deleted_at INTEGER;
UPDATE entries SET deleted_at=unixepoch() WHERE deleted=1;
CREATE INDEX trash_expiry ON entries(deleted_at) WHERE deleted=1;
-- Remove any corresponding V1 archive copy on permanent deletion.
CREATE TRIGGER erase_archive AFTER DELETE ON entries
WHEN OLD.owner_id=(SELECT value FROM settings WHERE key='owner')
BEGIN
 DELETE FROM records WHERE id=OLD.id;
END;
