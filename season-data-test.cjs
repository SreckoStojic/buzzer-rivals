const assert = require("node:assert/strict");
process.env.TURSO_DATABASE_URL = "file:dev.tmp";
const db = require("./db.cjs")(),
  { select, list } = require("./season-data.cjs"),
  { statModes, gridRules } = require("./stat-rules"),
  online = require("./online.cjs");
(async () => {
  const options = await list(db);
  for (const { year: y } of options) {
    for (const mode of statModes) {
      const d = await select(db, mode, [y, y]);
      if (!d) continue;
      assert.equal(d.year, y);
      assert(d.players.every((p) => p.slice(3).every(Number.isFinite)));
      if (mode === "euro") continue;
      const g = online.create(mode, ["a", "b"], [y, y], d);
      g.ready = [true, true];
      online.act(g, 1, {}, 0, d);
      if (require("./picks").is(mode)) {
        assert(g.deck.length >= 5);
        continue;
      }
      if (g.turns)
        online.act(
          g,
          g.who,
          { type: "shot", match: g.match, step: g.step, index: 3 },
          1,
          d,
        );
      assert(g.q.detail.includes(y + "/"));
      assert(g.q.choices[g.q.answer]);
    }
  }
  const data = await select(db, "euro", [2023, 2023]);
  for (let k = 3; k <= 10; k++) {
    const total = (a) => a.reduce((sum, p) => sum + p[k], 0);
    assert.equal(total(data.players), total(require("./players")));
  }
  console.log(
    "Season tests OK",
    options.map((t) => t.year),
  );
})().finally(() => db.close());
