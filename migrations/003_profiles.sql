CREATE TABLE IF NOT EXISTS br_users(id TEXT PRIMARY KEY, username TEXT NOT NULL, normalized TEXT NOT NULL UNIQUE, passhash TEXT, google_sub TEXT UNIQUE, created INTEGER NOT NULL, CHECK(passhash IS NOT NULL OR google_sub IS NOT NULL));
CREATE TABLE IF NOT EXISTS br_sessions(digest TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES br_users(id),expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS br_session_expiry ON br_sessions(expires);
CREATE TABLE IF NOT EXISTS br_login_limits(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
