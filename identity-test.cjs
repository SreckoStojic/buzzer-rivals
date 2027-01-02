const assert = require("node:assert/strict");
process.env.TURSO_DATABASE_URL = "file:dev.tmp";
process.env.GOOGLE_CLIENT_ID = "test-only";
const { randomUUID } = require("crypto"),
  db = require("./db.cjs")(),
  auth = require("./api/auth"),
  room = require("./api/room");
const sub = randomUUID(),
  prefix = "Name" + sub.slice(0, 6);
const sql = async (sql, ...args) => (await db.execute({ sql, args })).rows;
const google = require("google-auth-library");
google.OAuth2Client.prototype.verifyIdToken = async ({ idToken }) => ({
  getPayload: () => ({ sub: idToken, given_name: prefix }),
});
let cookie = "";
async function request(body, handler = room, status = 200) {
  let data;
  await handler(
    {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body,
    },
    {
      setHeader(k, v) {
        if (k === "Set-Cookie") cookie = v.split(";")[0];
      },
      status(n) {
        assert.equal(n, status);
        return this;
      },
      json(d) {
        data = d;
      },
    },
  );
  return data;
}
(async () => {
  const log = (credential) => request({ action: "google", credential }, auth);
  const id = randomUUID(),
    name = "Rival_" + randomUUID().slice(0, 8);
  await sql(
    "INSERT INTO br_users VALUES(?,?,?,NULL,?,?)",
    id,
    name,
    name.toLowerCase(),
    sub,
    Date.now(),
  );
  let profile = (await log(sub)).profile;
  assert.equal(profile.username, prefix);
  assert.equal(profile.id, id);
  assert.equal((await log(sub + "x")).profile.username, prefix + "2");
  await log(sub);
  await request({ action: "rename", username: prefix + "_me" }, auth);
  assert.equal((await log(sub)).profile.username, prefix + "_me");
  console.log(
    "Verified payload fixture, legacy rename, conflict and custom name OK",
  );
  cookie = "";
  const guest = { key: randomUUID(), name: "G" + randomUUID().slice(0, 7) },
    other = { key: randomUUID(), name: "Mira" };
  for (const type of [
    "daily",
    "passport",
    "standings",
    "identity",
    "presence",
    "queue",
  ])
    await request({ type, ranked: type === "queue", guest }, room, 403);
  const a = await request({
    type: "new",
    mode: "blind",
    guest,
    span: [2023, 2023],
  });
  const b = await request({ type: "join", code: a.code, guest: other });
  assert(b.game.names[0].includes(guest.name));
  const users = [
    { code: a.code, key: a.key, guest },
    { code: a.code, key: b.key, guest: other },
  ];
  let g = b.game;
  for (let i = 0; i < 6; i++)
    for (const user of users)
      g = (
        await request({
          ...user,
          type: i ? "answer" : "ready",
          step: g.step,
          match: g.match,
          index: i - 1,
        })
      ).game;
  assert.equal(g.phase, "done");
  assert.equal(
    (await sql("SELECT 1 FROM br_results WHERE match_id=?", g.match)).length,
    0,
  );
  assert(
    !(
      await sql("SELECT state FROM br_rooms WHERE code=?", a.code)
    )[0].state.includes(guest.name),
  );
  assert.equal(
    (await sql("SELECT 1 FROM br_users WHERE username=?", guest.name)).length,
    0,
  );
  const find = {
    type: "queue",
    ticket: randomUUID(),
    mode: "career",
    span: [2000, 2026],
    guest,
  };
  assert((await request(find)).waiting);
  const pair = await request({ ...find, ticket: randomUUID(), guest: other });
  assert(pair.key);
  console.log("Guest privacy, room, matchmaking and ranking exclusion OK");
})().finally(() => db.close());
