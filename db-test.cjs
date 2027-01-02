const assert = require("node:assert/strict"),
  handler = require("./api/room.js");
const { execFileSync } = require("node:child_process");
process.env.TURSO_DATABASE_URL = "file:dev.tmp";
for (let i = 0; i < 2; i++)
  execFileSync(process.execPath, ["migrate.cjs"], { stdio: "inherit" });
let cookie = "",
  cookies = {};
async function request(body, status = 200, route = handler) {
  let data;
  delete body.players;
  if (body.game) delete body.game;
  await route(
    {
      method: "POST",
      headers: {
        cookie: cookies[body.key] || cookie,
        "content-type": "application/json",
      },
      body,
    },
    {
      setHeader(k, v) {
        if (k.toLowerCase() === "set-cookie") cookie = String(v).split(";")[0];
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
  await request({ type: "new" }, 401);
  const auth = require("./api/auth.js"),
    register = () =>
      request(
        {
          action: "register",
          username: "u" + Date.now(),
          password: require("crypto").randomUUID(),
        },
        200,
        auth,
      );
  await register();
  const a = await request({ type: "new" });
  cookies[a.key] = cookie;
  await request({ type: "join", code: a.code }, 409);
  cookie = "";
  await register();
  const b = await request({ type: "join", code: a.code });
  cookies[b.key] = cookie;
  await request({ type: "join", code: a.code, name: "C" }, 409);
  const [first, second] = b.game.who ? [b, a] : [a, b];
  let g = await request({ ...first, type: "ready", seq: 0 });
  assert.equal(g.game.phase, "live");
  let x = await request({
    ...first,
    type: "pick",
    k: g.game.options[0],
    seq: 0,
    index: 0,
  });
  assert.equal(x.game.log.length, 1);
  let y = await request({ ...second, type: "poll" });
  assert.deepEqual(x.game.score, y.game.score);
  await request({ code: a.code, key: "wrong", type: "poll" }, 403);

  cookie = cookies[a.key];
  const host = await request({ type: "new", mode: "euro", total: "series" });
  cookies[host.key] = cookie;
  cookie = cookies[b.key];
  const guest = await request({ type: "join", code: host.code });
  cookies[guest.key] = cookie;
  let current = guest.game;
  for (let leg = 1; leg <= 2; leg++) {
    const starter = current.who;
    for (let seq = 0; seq < 24; seq++) {
      const user = current.who ? guest : host;
      current = (await request({ ...user, type: "ready", seq })).game;
      const k = current.options[0];
      const index = require("./players").findIndex(
        (p) => p[k] > 0 && p[k] < 501,
      );
      current = (
        await request({
          ...user,
          type: !current.who && !current.used.length ? "pick" : "skip",
          seq,
          k,
          index,
        })
      ).game;
    }
    assert.deepEqual(current.wins, [leg, 0]);
    assert.equal(current.seriesOver, leg === 2);
    await request({ ...host, type: "rematch" });
    current = (await request({ ...guest, type: "rematch" })).game;
    assert.deepEqual(current.wins, [leg === 2 ? 0 : 1, 0]);
    if (leg === 1) assert.notEqual(current.who, starter);
  }
  const ticket = require("crypto").randomUUID(),
    other = require("crypto").randomUUID();
  cookie = cookies[a.key];
  assert.ok(
    (await request({ type: "queue", mode: "euro", total: 301, ticket }))
      .waiting,
  );
  cookie = cookies[b.key];
  assert.ok(
    (await request({ type: "queue", mode: "euro", total: 501, ticket: other }))
      .waiting,
  );
  assert.ok((await request({ type: "cancel", ticket: other })).cancelled);
  await request({ type: "waiting", ticket: other }, 400);
  cookie = cookies[a.key];
  await request({ type: "cancel", ticket });
  const daily = await request({ type: "daily" });
  assert.equal(daily.question.answer, undefined);
  let d = daily;
  for (let index = 0; index < 5; index++) {
    const answer = { type: "daily", day: d.day, index, choice: 0 };
    d = await request(answer);
    assert.deepEqual((await request(answer)).results, d.results);
    assert.equal(d.results.length, index + 1);
  }
  assert(!d.question);
  assert.equal((await request({ type: "passport" })).stats.games, 2);
  await request({ type: "standings", daily: true });
  for(const mode of ["draft","blind","salary","five","hunter"]){
    const find={type:"queue",mode,span:[2023,2023],ticket:require("crypto").randomUUID()};
    cookie=cookies[a.key];
    assert((await request(find)).waiting);
    cookie=cookies[b.key];
    const paired=await request({...find,ticket:require("crypto").randomUUID()});
    const match=await request({...paired,type:"poll"});
    assert.equal(match.game.mode,mode);
    assert.match(match.game.season,/2023\/24/);
    assert(!match.ranked);
    assert(!match.players);
    assert(match.game.deck.every(p=>!p||p.value===undefined));
  }
  cookie=cookies[a.key];
  const ranked = {
    type: "queue",
    ranked: true,
    mode: "career",
    ticket: require("crypto").randomUUID(),
  };
  assert((await request(ranked)).waiting);
  cookie = cookies[b.key];
  const right = await request({
    ...ranked,
    ticket: require("crypto").randomUUID(),
  });
  cookies[right.key] = cookie;
  cookie = cookies[a.key];
  const left = await request({ ...ranked, type: "waiting" });
  cookies[left.key] = cookie;
  let state = await request({ ...left, type: "poll" });
  assert(state.ranked);
  for (const player of [left, right])
    state = await request({
      ...player,
      type: "ready",
      match: state.game.match,
      step: state.game.step,
    });
  for (let round = 1; round <= 5; round++) {
    const local = require("./db.cjs")();
    const fixture = await local.execute({
      sql: "SELECT state FROM br_rooms WHERE code=?",
      args: [left.code],
    });
    const answer = JSON.parse(fixture.rows[0].state).game.q.answer;
    local.close();
    assert.equal(state.game.q.answer, undefined);
    for (const player of [left, right])
      state = await request({
        ...player,
        type: "answer",
        index:
          player === left ? answer : (answer + 1) % state.game.q.choices.length,
        match: state.game.match,
        step: state.game.step,
      });
    if (round < 5) {
      const clock = Date.now;
      Date.now = () => state.game.until + 1;
      try {
        state = await request({ ...left, type: "poll" });
      } finally {
        Date.now = clock;
      }
    }
  }
  assert.equal(state.game.phase, "done");
  assert.equal(state.change, -16);
  assert.equal((await request({ type: "passport" })).rating.elo, 1016);
  await request({ ...right, type: "poll" });
  assert.equal((await request({ type: "passport" })).rating.games, 1);
  assert((await request({ type: "standings" })).rows.length >= 2);
  console.log("Daily and ranked OK");
  console.log("DB rooms and cancellation OK");
})();
