CREATE TABLE br_ratings(month TEXT,user_id TEXT REFERENCES br_users(id),elo INTEGER NOT NULL,games INTEGER NOT NULL,PRIMARY KEY(month,user_id));
CREATE INDEX br_rating_order ON br_ratings(month,elo DESC);
CREATE TABLE br_results(user_id TEXT,match_id TEXT,opponent TEXT,mode TEXT,score INTEGER,against INTEGER,outcome INTEGER,delta INTEGER,played INTEGER,hits INTEGER,attempts INTEGER,PRIMARY KEY(user_id,match_id));
CREATE INDEX br_recent ON br_results(user_id,played DESC);
CREATE TABLE br_daily_set(day TEXT PRIMARY KEY,questions TEXT NOT NULL);
CREATE TABLE br_daily(user_id TEXT,day TEXT,picks TEXT NOT NULL,hits INTEGER NOT NULL,PRIMARY KEY(user_id,day));
CREATE INDEX br_day_top ON br_daily(day,hits DESC);
CREATE TABLE br_identity(user_id TEXT PRIMARY KEY,club TEXT,country TEXT,avatar INTEGER);
