const assert = require("node:assert/strict"),
  handler = require("./api/room.js");
const { execFileSync } = require("node:child_process");
process.env.TURSO_DATABASE_URL = "file:dev.tmp";
for (let i = 0; i < 2; i++)
  execFileSync(process.execPath, ["migrate.cjs"], { stdio: "inherit" });
async function request(body, status = 200) {
  let data;
  await handler(
    { method: "POST", headers: { "content-type": "application/json" }, body },
    {
      setHeader() {},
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
  const a = await request({ type: "new", name: "A" }),
    b = await request({ type: "join", code: a.code, name: "B" });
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
  console.log("DB rooms OK");
})();
