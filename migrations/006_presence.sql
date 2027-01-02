CREATE TABLE br_presence(user_id TEXT PRIMARY KEY REFERENCES br_users(id),seen INTEGER NOT NULL);
CREATE INDEX br_presence_time ON br_presence(seen);
CREATE INDEX br_popular ON br_results(played,mode);
