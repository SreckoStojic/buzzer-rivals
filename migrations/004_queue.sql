CREATE TABLE IF NOT EXISTS br_queue (
 user_id TEXT PRIMARY KEY REFERENCES br_users(id) ON DELETE CASCADE,
 ticket TEXT NOT NULL,
 mode TEXT NOT NULL,
 total INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 code TEXT,
 room_key TEXT
);
CREATE INDEX IF NOT EXISTS br_queue_match ON br_queue(mode,total,expires) WHERE code IS NULL;
