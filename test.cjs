const { create, act } = require("./engine"),
  P = require("./players"),
  assert = require("node:assert/strict");
assert.equal(P.length, 287);
assert.equal(new Set(P.flatMap((p) => p[1])).size, 18);
for (let n = 1; n <= 50; n++) {
  let g = create(["A", "B"], n),
    id = g.who;
  assert(!act(g, 1 - id, { type: "ready" }, P, 0));
  assert(act(g, id, { type: "ready" }, P, 0));
  for (let k of g.options) assert(P.some((p) => p[k] === n));
  let k = g.options[0],
    index = P.findIndex((p) => p[k] === n);
  assert(!act(g, id, { type: "pick", index, k: 123 }, P, 1));
  assert(act(g, id, { type: "pick", index, k }, P, 1));
  assert.equal(g.score[id], 0);
  assert.equal(g.phase, "ready");
  act(g, 1 - id, { type: "ready" }, P, 2);
  assert(!act(g, 1 - id, { type: "pick", index, k: g.options[0] }, P, 3));
  act(g, 1 - id, { type: "skip" }, P, 4);
  assert.equal(g.phase, "done");
}
let g = create(["A"], 1);
act(g, 0, { type: "ready" }, P, 0);
assert(act(g, 0, { type: "bonus" }, P, 1));
assert(!act(g, 0, { type: "bonus" }, P, 2));
assert.equal(g.until, 39000);
let k = g.options[0];
act(g, 0, { type: "pick", k, index: P.findIndex((p) => p[k] > 1) }, P, 3);
assert.equal(g.score[0], 1);
assert(g.log[0].bust);
act(g, 0, { type: "ready" }, P, 10);
act(g, 0, { type: "pick", index: 1, k: g.options[0] }, P, 24010);
assert.equal(g.log[0].name, "Isteklo vreme");
for (let total of [301, 501, 1001])
  for (let n = 0; n < 100; n++) {
    let d = create(["A", "B"], total);
    while (d.phase !== "done") {
      act(d, d.who, { type: "ready" }, P);
      let k = d.options[0],
        index = P.findIndex(
          (p, i) => !d.used.includes(i) && p[k] <= d.score[d.who],
        );
      assert(
        act(
          d,
          d.who,
          index < 0 ? { type: "skip" } : { type: "pick", k, index },
          P,
        ),
      );
      assert(d.log.length <= 24 && d.score.every((x) => x >= 0));
    }
    assert.equal(d.log.length % 2, 0);
  }
console.log(
  "OK: 50 checkout values, timeout, bonus, bust, locks and 300 games",
);
