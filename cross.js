const clubCross = (() => {
  const archive = () =>
    typeof module === "undefined" ? league : require("./league.json");
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const cache = new Map();
  function pairs(span) {
    const key = span.join("-");
    if (cache.has(key)) return cache.get(key);
    const links = new Map();
    archive().history.forEach((h, id) => {
      const clubs = [
        ...new Set(
          h
            .filter(([, from, to]) => from <= span[1] && to >= span[0])
            .map((t) => t[0]),
        ),
      ];
      for (const a of clubs)
        for (const b of clubs) {
          if (a === b) continue;
          if (!links.has(a)) links.set(a, new Map());
          const row = links.get(a);
          if (!row.has(b)) row.set(b, []);
          row.get(b).push(id);
        }
    });
    if (cache.size >= 10) cache.delete(cache.keys().next().value);
    cache.set(key, links);
    return links;
  }
  // Every cell must retain an answer even if all other cells have already been played.
  function exclusive(sets) {
    const count = new Map();
    for (const set of sets)
      for (const id of set) count.set(id, (count.get(id) || 0) + 1);
    return sets.every((s) => s.some((id) => count.get(id) === 1));
  }
  function board(span = [2000, 2026]) {
    const edges = pairs(span),
      clubs = shuffle([...edges.keys()].filter((c) => edges.get(c).size >= 3));
    function choose(items, fn, partial = [], start = 0) {
      if (partial.length === 3) return fn(partial);
      for (let i = start; i <= items.length - (3 - partial.length); i++) {
        const result = choose(items, fn, partial.concat(items[i]), i + 1);
        if (result) return result;
      }
      return null;
    }
    return choose(clubs, (rows) => {
      const common = clubs.filter(
        (c) =>
          rows.every((r) => edges.get(r).has(c)) &&
          exclusive(rows.map((r) => edges.get(r).get(c))),
      );
      return choose(common, (cols) => {
        const legal = rows.flatMap((r) => cols.map((c) => edges.get(r).get(c)));
        return exclusive(legal) ? { rows, cols, legal } : null;
      });
    });
  }
  function setup(g) {
    const b = board(g.span);
    if (!b) return false;
    const first = g.names[1] === "CPU" && !g.match ? 0 : pick([0, 1]);
    Object.assign(g, b, {
      seconds: 60,
      first,
      who: first,
      turns: true,
      marks: Array(9).fill(null),
      recap: [],
      score: [0, 0],
      hits: [0, 0],
      step: 0,
      round: 1,
    });
    return true;
  }
  function act(g, id, a, now) {
    const valid = a.match === g.match && a.step === g.step;
    if (g.phase === "ready") {
      if (valid && a.type === "ready") g.ready[id] = true;
      if (g.ready.every(Boolean)) {
        g.phase = "live";
        g.step++;
        g.until = now + 60000;
      }
      return;
    }
    if (g.phase !== "live") return;
    const late = now >= g.until,
      turn = g.who,
      cell = a.cell,
      player = a.index;
    if (
      !late &&
      (!valid ||
        id !== turn ||
        a.type !== "answer" ||
        !Number.isInteger(cell) ||
        g.marks[cell] !== null ||
        !Number.isInteger(player) ||
        player < 0 ||
        player >= archive().names.length ||
        g.marks.some((m) => m?.player === player))
    )
      return;
    const correct = !late && g.legal[cell].includes(player);
    if (correct) {
      g.marks[cell] = { id: turn, player };
      g.hits[turn]++;
    }
    g.last = {
      id: turn,
      late,
      correct,
      player: late ? null : player,
      cell: late ? null : cell,
    };
    g.recap.push({ attempted: [turn === 0, turn === 1] });
    g.step++;
    g.line = lines.find((line) => line.every((i) => g.marks[i]?.id === turn));
    if (g.line || g.marks.every(Boolean)) {
      if (g.line) g.score[turn] = 1;
      g.phase = "done";
      return;
    }
    g.round++;
    g.who = 1 - turn;
    g.until = now + 60000;
  }
  function cpu(g) {
    const open = shuffle(
      g.marks.map((m, i) => (m === null ? i : -1)).filter((i) => i >= 0),
    );
    const wins = (id) =>
      open.find((i) =>
        lines.some(
          (l) =>
            l.includes(i) && l.every((c) => c === i || g.marks[c]?.id === id),
        ),
      );
    const cell = wins(1) ?? wins(0) ?? pick(open);
    return {
      type: "answer",
      step: g.step,
      cell,
      index: pick(
        g.legal[cell].filter((p) => !g.marks.some((m) => m?.player === p)),
      ),
    };
  }
  function view(g) {
    const { legal, recap, ...rest } = g;
    return { ...rest, log: [] };
  }
  function answers(game, i) {
    if (game.phase !== "done") return [];
    return (
      pairs(game.span || [2000, 2026])
        .get(game.rows[Math.floor(i / 3)])
        ?.get(game.cols[i % 3]) || []
    );
  }
  return { board, setup, act, view, cpu, lines, answers };
})();
if (typeof module !== "undefined") module.exports = clubCross;
