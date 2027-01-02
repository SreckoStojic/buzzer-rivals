const assert = require("node:assert/strict"),
  rounds = require("./rounds"),
  online = require("./online.cjs");
for (const [v, expected] of [
  [150, 100],
  [147, 98],
  [155, 97],
  [300, 0],
]) {
  assert.equal(rounds.award({ value: v }, { target: 150 }), expected);
}
for (let i = 0; i < 25; i++) {
  const g = online.create("salary", ["A", "B"]);
  g.ready = [true, true];
  online.act(g, 0, {}, 0);
  let blocked = 0;
  for (let turn = 0; turn < 5; turn++) {
    const r = g.rounds[turn],
      step = g.step;
    assert.deepEqual(online.view(g, 0).rounds, online.view(g, 1).rounds);
    for (let id = 0; id < 2; id++) {
      const offered = rounds
        .free(g, id)
        .sort((a, b) => g.deck[a].cost - g.deck[b].cost);
      assert(offered.length);
      const send = (index) =>
        online.act(g, id, { type: "answer", match: g.match, step, index }, 1);
      for (const index of r.indices.filter((j) => !offered.includes(j))) {
        send(index);
        blocked++;
        assert.equal(g.slots[id][turn], null);
      }
      send(id ? offered[0] : offered.at(-1));
    }
    assert(g.balance[0] >= r.reserve);
  }
  assert(blocked > 0);
  assert.equal(g.phase, "done");
  for (let id = 0; id < 2; id++) {
    assert.equal(
      g.score[id],
      g.slots[id].reduce((s, j) => s + g.deck[j].value, 0),
    );
    assert.equal(
      100 - g.balance[id],
      g.slots[id].reduce((s, j) => s + g.deck[j].cost, 0),
    );
  }
}
console.log(
  "Budget rejection, maximum spend, score totals and target distances OK",
);
