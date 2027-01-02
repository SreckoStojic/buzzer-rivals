const assert = require("node:assert/strict"),
  d = require("./online.cjs");
for (const m of Object.keys(require("./modes")).slice(1)) {
  for (let t = 0; t < 5; t++) {
    let g = d.create(m, ["Ana", "Bob"]);
    const send = (id, type, index) =>
      d.act(g, id, { type, index, match: g.match, step: g.step }, 1000);
    send(0, "ready");
    send(1, "ready");
    if(m==="cross"){
      assert.equal(g.until,61000);
      const start=g.who;
      for(const cell of [0,3,1,4,2]){
        const index=g.legal[cell].find(i=>!g.marks.some(x=>x?.player===i));
        d.act(g,g.who,{type:"answer",cell,index,step:g.step,match:g.match},2000);
      }
      assert.equal(g.phase,"done");
      assert.equal(g.score[start],1);continue;
    }
    if (require("./picks").is(m)) {
      if (require("./rounds").is(m)) {
        while (g.phase !== "done") {
          const round = g.round,
            ids = require("./picks").free(g, 0);
          assert(ids.length);
          const v = d.view(g, 0);
          assert(
            v.rounds[round - 1].indices.every(
              (i) => v.deck[i].value === undefined,
            ),
          );
          send(0, "answer", ids[0]);
          send(0, "answer", ids.at(-1));
          assert.equal(g.slots[0][round - 1], ids[0]);
          assert.equal(d.view(g, 1).slots[0][round - 1], null);
          send(1, "answer", ids[0]);
        }
        assert.equal(g.score[0], g.score[1]);
        assert(g.balance[0] >= 0);
        if (m === "five")
          assert.equal(new Set(g.rounds.map((r) => r.club)).size, 5);
        continue;
      }
      const draft = m === "draft";
      while (g.phase !== "done") {
        const first = d.view(g, 0);
        assert(first.deck.every((p) => p.value === undefined));
        assert.equal(first.deck.length, draft ? 10 : g.round);
        if (draft) {
          const step = g.step;
          send(1 - g.who, "answer", 0);
          assert.equal(step, g.step);
          send(g.who, "answer", require("./picks").free(g, g.who)[0]);
        } else {
          send(0, "answer", g.round - 1);
          assert(d.view(g, 1).slots[0].every((x) => x === null));
          send(1, "answer", 5 - g.round);
        }
      }
      assert.equal(g.slots[0].length, 5);
      if (draft)
        assert.equal(
          g.score[0] + g.score[1],
          g.deck.reduce((s, p) => s + p.value, 0),
        );
      else assert(g.score.every((n) => n >= 0 && n <= 500));
      continue;
    }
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
