CREATE TABLE br_friends(lo TEXT REFERENCES br_users(id) ON DELETE CASCADE,hi TEXT REFERENCES br_users(id) ON DELETE CASCADE,sender TEXT NOT NULL,accepted INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,PRIMARY KEY(lo,hi),CHECK(lo<hi AND sender IN(lo,hi)));
CREATE INDEX br_friend_right ON br_friends(hi,accepted);
ALTER TABLE br_rooms ADD COLUMN host_id TEXT;
ALTER TABLE br_rooms ADD COLUMN invited_id TEXT;
ALTER TABLE br_rooms ADD COLUMN invite_mode TEXT;
CREATE INDEX br_invited ON br_rooms(invited_id,expires);
CREATE UNIQUE INDEX br_one_invitation ON br_rooms(host_id,invited_id) WHERE version=1 AND invited_id IS NOT NULL;
CREATE INDEX br_duel_pair ON br_results(user_id,opponent,played DESC);
