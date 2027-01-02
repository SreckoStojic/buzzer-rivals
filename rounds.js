const rosterRounds = (() => {
  const is = (m) => ["salary", "five", "hunter"].includes(m);
  const archive = () =>
    typeof module === "undefined" ? league : require("./league.json");
  const roles = ["Guard", "Guard", "Forward", "Forward", "Center"];
  function mix(a) {
    const result = a.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function groups(players, year, random) {
    const l = archive(),
      byTeam = new Map();
    for (const p of players) {
      if (p[1].length !== 1 || p[10] < 1) continue;
      const id = p[11] ?? l.names.indexOf(p[0]);
      if (id < 0) continue;
      byTeam.set(p[1][0] + ":" + id, p);
    }
    const sets = new Map();
    for (const [id, c, , pos] of l.rosters[year] || []) {
      const p = byTeam.get(c + ":" + id);
      if (!p || !roles.includes(pos)) continue;
      if (!sets.has(c)) sets.set(c, { Guard: [], Forward: [], Center: [] });
      const pool = sets.get(c)[pos];
      if (!pool.includes(p)) pool.push(p);
    }
    const clubs = [...sets.keys()],
      choices = roles.map((r) =>
        clubs.filter((c) => sets.get(c)[r].length >= 2),
      );
    const order = [0, 1, 2, 3, 4].sort(
      (i, j) => choices[i].length - choices[j].length,
    );
    const assigned = Array(5);
    function match(n) {
      if (n === 5) return true;
      const i = order[n];
      for (const c of random ? mix(choices[i]) : choices[i]) {
        if (assigned.includes(c)) continue;
        assigned[i] = c;
        if (match(n + 1)) return true;
        assigned[i] = null;
      }
      return false;
    }
    if (new Set(choices.flat()).size < 5 || !match(0)) return null;
    return assigned.map((c, i) => ({
      club: c,
      role: roles[i],
      pool: sets.get(c)[roles[i]],
    }));
  }
  const categories = (players, mode, year = 2023) => {
    if (mode === "five") return groups(players, year, false) ? [3, 4, 5] : [];
    return [3, 4, 5, 6, 7].filter(
      (k) =>
        new Set(
          players.filter((p) => p[k] > 0 && p[1].length === 1).map((p) => p[k]),
        ).size >= 20,
    );
  };
  function setup(g, players) {
    const year = Number(g.season?.match(/\d{4}(?=\/)/)?.[0] || 2023);
    const k = mix(categories(players, g.mode, year))[0];
    if (!k) throw Error("Nema dovoljno podataka");
    const player = (p, cost = 0) => ({
      name: p[0],
      club: p[1][0],
      number: p[2],
      person: p[11],
      value: p[k],
      cost,
    });
    const deck = [],
      rounds = [];
    function add(pool, info = {}) {
      const indices = mix(pool).map((p) => deck.push(p) - 1);
      rounds.push({ ...info, indices });
    }
    if (g.mode === "five") {
      for (const { club, role, pool } of groups(players, year, true)) {
        add(
          mix(pool)
            .slice(0, 4)
            .map((p) => player(p)),
          { club, role },
        );
      }
    } else {
      const pool = players.filter((p) => p[k] > 0 && p[1].length === 1);
      if (g.mode === "salary") {
        const impact = (p) => p[3] + p[4] + p[5];
        const sorted = pool.sort((a, b) => impact(b) - impact(a)).slice(0, 100);
        const tiers = [[], [], [], []];
        sorted.forEach((p, i) => {
          const rank = i;
          tiers[Math.floor((i * 4) / sorted.length)].push(
            player(p, Math.round(32 - (24 * rank) / (sorted.length - 1))),
          );
        });
        const rows = tiers.map(mix);
        for (let i = 0; i < 5; i++) add(rows.map((t) => t[i]));
      } else {
        const unique = new Map();
        for (const p of mix(pool)) unique.set(p[k], p);
        const options = mix(
          [...unique.values()].sort((a, b) => b[k] - a[k]).slice(0, 70),
        );
        for (let i = 0; i < 5; i++) {
          const batch = options.slice(i * 4, i * 4 + 4).map((p) => player(p));
          const values = batch.map((p) => p.value).sort((a, b) => a - b);
          const target = Math.floor(
            values[1] + Math.random() * (values[2] - values[1] + 1),
          );
          add(batch, { target });
        }
      }
    }
    const minimum = (r) => Math.min(...r.indices.map((i) => deck[i].cost));
    if (
      g.mode === "salary" &&
      rounds.reduce((sum, r) => sum + minimum(r), 0) > 100
    )
      throw Error("Nema dovoljno podataka");
    rounds.forEach(
      (r, i) =>
        (r.reserve = rounds.slice(i + 1).reduce((s, t) => s + minimum(t), 0)),
    );
    Object.assign(g, {
      k,
      deck,
      rounds,
      slots: g.names.map(() => Array(5).fill(null)),
      balance: g.names.map(() => 100),
      recap: [],
      turns: false,
    });
  }
  function free(g, id) {
    const r = g.rounds[g.round - 1];
    if (g.slots[id][g.round - 1] !== null) return [];
    return r.indices.filter((i) => g.deck[i].cost + r.reserve <= g.balance[id]);
  }
  function award(p, r) {
    return r.target === undefined
      ? p.value
      : Math.max(
          0,
          100 - Math.round((100 * Math.abs(p.value - r.target)) / r.target),
        );
  }
  function act(g, id, a, now) {
    if (g.phase !== "live") return;
    const n = g.round - 1,
      r = g.rounds[n];
    if (now < g.until) {
      if (
        a.type !== "answer" ||
        a.match !== g.match ||
        a.step !== g.step ||
        !free(g, id).includes(a.index)
      )
        return;
      g.slots[id][n] = a.index;
      if (g.slots.some((s) => s[n] === null)) return;
    }
    const points = g.slots.map((slots, i) => {
      if (slots[n] === null) {
        slots[n] = -1;
        return 0;
      }
      const p = g.deck[slots[n]],
        amount = award(p, r);
      const best = Math.max(
        ...r.indices
          .filter((j) => g.deck[j].cost + r.reserve <= g.balance[i])
          .map((j) => award(g.deck[j], r)),
      );
      if (amount === best) g.hits[i]++;
      g.balance[i] -= p.cost;
      g.score[i] += amount;
      return amount;
    });
    g.recap.push({
      round: g.round,
      points,
      attempted: g.names.map(() => true),
    });
    g.step++;
    if (g.round === 5) g.phase = "done";
    else {
      g.round++;
      g.until = now + 24000;
    }
  }
  function view(g, id) {
    const { rounds, deck, slots, ...state } = g;
    const done = g.phase === "done",
      n = g.round - 1;
    const shown = rounds.slice(0, g.round);
    const visible = new Set(shown.flatMap((r) => r.indices));
    return {
      ...state,
      log: [],
      rounds: shown,
      deck: deck.map((p, i) => {
        if (!visible.has(i)) return null;
        if (!done && rounds[n].indices.includes(i)) {
          const { value, ...safe } = p;
          return safe;
        }
        return p;
      }),
      slots: slots.map((s, i) =>
        s.map((v, j) => (!done && id !== i && n === j ? null : v)),
      ),
      answered: slots.map((s) => s[n] !== null),
    };
  }
  return { is, setup, categories, act, view, free, award };
})();
if (typeof module !== "undefined") module.exports = rosterRounds;
