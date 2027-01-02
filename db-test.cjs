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
  console.log("DB rooms and cancellation OK");
})();
