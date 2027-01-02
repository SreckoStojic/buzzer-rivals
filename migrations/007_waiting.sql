CREATE TABLE br_waiting(user_id TEXT PRIMARY KEY,ticket TEXT NOT NULL,mode TEXT NOT NULL,total INTEGER NOT NULL,expires INTEGER NOT NULL,code TEXT,room_key TEXT);
CREATE INDEX br_waiting_match ON br_waiting(mode,total,expires) WHERE code IS NULL;
