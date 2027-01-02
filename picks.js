const pickGames = (() => {
  const rounds=typeof module!=="undefined"?require("./rounds"):rosterRounds;
  const is = (mode) => rounds.is(mode)|| mode === "draft" || mode === "blind";
  function shuffle(values) {
    const a = values.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function categories(players, mode, year) {
    if(rounds.is(mode))return rounds.categories(players,mode,year);
    return [3, 4, 5, 6, 7].filter(
      (k) =>
        new Set(players.filter((p) => p[k] > 0).map((p) => p[k])).size >=
        (mode === "draft" ? 10 : 5),
    );
  }
  function setup(g, players) {
    if(rounds.is(g.mode))return rounds.setup(g,players);
    const draft = g.mode === "draft",
      k = shuffle(categories(players, g.mode))[0];
    if (!k) throw Error("Nema dovoljno podataka");
    const pool = players.filter((p) => p[k] > 0).sort((a, b) => b[k] - a[k]);
    const unique = new Map();
    for (const p of pool) if (!unique.has(p[k])) unique.set(p[k], p);
    const top = [...unique.values()].slice(0, draft ? 45 : 70);
    const deck = shuffle(top)
      .slice(0, draft ? 10 : 5)
      .map((p) => ({ name:p[0],club:p[1].at(-1),number:p[2],person:p[11],value:p[k] }));
    Object.assign(g, {
      deck,
      k,
      first: Math.random() < 0.5 ? 0 : 1,
      slots: g.names.map(() => Array(5).fill(null)),
      misses: g.names.map(() => []),
      recap: [],
      turns: draft,
    });
    if (draft) g.who = g.first;
  }
  function free(g, id) {
    if(rounds.is(g.mode))return rounds.free(g,id);
    return g.turns
      ? g.deck
          .map((_, i) => i)
          .filter((i) => !g.slots.some((s) => s.includes(i)))
      : [0, 1, 2, 3, 4].filter((i) => g.slots[id][i] === null);
  }
  function finish(g) {
    g.phase = "done";
    g.step++;
    const ranks = g.deck.map(
      (p) => g.deck.filter((t) => t.value > p.value).length,
    );
    g.slots.forEach((slots, id) => {
      slots.forEach((index, slot) => {
        const p = g.deck[index],
          gap = Math.abs(ranks[index] - slot),
          late = g.misses[id].includes(index);
        const points = late
          ? 0
          : g.turns
            ? p.value
            : gap === 0
              ? 100
              : gap === 1
                ? 50
                : 0;
        if (!late && (g.turns ? ranks[index] < 5 : gap === 0)) g.hits[id]++;
        g.score[id] += points;
        g.recap.push({
          title: g.names[id],
          answer: p.name,
          attempted: g.names.map((_, i) => i === id),
          points: g.names.map((_, i) => (i === id ? points : 0)),
        });
      });
    });
  }
  function act(g, id, a, now) {
    if (g.phase === "done") return;
    const valid = a.match === g.match && a.step === g.step;
    if (g.phase === "ready") {
      if (valid && a.type === "ready") g.ready[id] = true;
      if (g.ready.every(Boolean)) {
        g.phase = "live";
        g.step++;
        g.until = now + 24000;
      }
      return;
    }
    if(rounds.is(g.mode))return rounds.act(g,id,a,now);
    const late = now >= g.until;
    if (
      !late &&
      (!valid ||
        a.type !== "answer" ||
        (g.turns && id !== g.who) ||
        !free(g, id).includes(a.index))
    )
      return;
    if (g.turns) {
      const i = g.who,
        pick = late ? shuffle(free(g, i))[0] : a.index;
      if (late) g.misses[i].push(pick);
      g.slots[i][g.slots[i].indexOf(null)] = pick;
      if (g.round === 10) return finish(g);
      g.who = [g.first, 1 - g.first, 1 - g.first, g.first][g.round % 4];
    } else {
      for (let i = 0; i < g.names.length; i++) {
        if (g.slots[i].includes(g.round - 1) || (!late && id !== i)) continue;
        if (late) g.misses[i].push(g.round - 1);
        g.slots[i][late ? free(g, i).at(-1) : a.index] = g.round - 1;
      }
      if (!g.slots.every((s) => s.includes(g.round - 1))) return;
      if (g.round === 5) return finish(g);
    }
    g.round++;
    g.step++;
    g.until = now + 24000;
  }
  function view(g, id) {
    if(rounds.is(g.mode))return rounds.view(g,id);
    const { deck, slots, misses, ...state } = g,
      done = g.phase === "done";
    return {
      ...state,
      log: [],
      deck: done
        ? deck
        : deck
            .slice(0, g.turns ? 10 : g.round)
            .map(({name,club,number,person})=>({name,club,number,person})),
      slots: slots.map((s, i) =>
        done || g.turns || i === id ? s : Array(5).fill(null),
      ),
      misses: misses.map((s, i) => (done || i === id ? s : [])),
      answered: slots.map((s) => s.includes(g.round - 1)),
    };
  }
  return { is, setup, act, view, free, categories };
})();
if (typeof module !== "undefined") module.exports = pickGames;
