const assert = require("node:assert/strict"),
  d = require("./online.cjs");
for (const m of Object.keys(require("./modes")).slice(1)) {
  for (let t = 0; t < 5; t++) {
    let g = d.create(m, ["Ana", "Bob"]);
    const send = (id, type, index) =>
      d.act(g, id, { type, index, match: g.match, step: g.step }, 1000);
    send(0, "ready");
    send(1, "ready");
    for (let i = 0; i < 80 && g.phase !== "done"; i++) {
      if (g.phase === "review") d.act(g, 0, {}, g.until);
      if (g.phase === "shot") send(g.who, "shot", 3);
      const a = g.q.answer;
      assert.equal(d.view(g, 1).q.answer, undefined);
      assert.ok(g.q.choices[a]);
      if (g.turns) {
        send(g.who, "answer", g.who ? (a + 1) % g.q.choices.length : a);
        if (g.steal) send(g.who, "answer", a);
      } else {
        send(0, "answer", a);
        send(0, "answer", (a + 1) % g.q.choices.length);
        assert.equal(g.picks[0], a);
        assert.equal(d.view(g, 1).picked, null);
        send(1, "answer", (a + 1) % g.q.choices.length);
      }
    }
    assert.equal(g.phase, "done");
    assert.equal(g.score[1], 0);
    assert.ok(g.score[0] > 0);
  }
  console.log(m, "ok");
}
