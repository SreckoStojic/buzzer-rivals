const stats = [
  "Ime",
  "Klub",
  "Poslednji broj na dresu",
  "Poeni",
  "Skokovi",
  "Asistencije",
  "Trojke",
  "Ukradene lopte",
  "Blokade",
  "Celi minuti",
  "Utakmice",
];
const rand = (a) => a[Math.floor(Math.random() * a.length)];
function format501(value) {
  const variant = ["blitz","random","series"].includes(value) ? value : "classic";
  return {variant,total:variant==="blitz"?301:[301,501,1001].includes(value)?value:501};
}
function create(names, total, variant="classic") {
  return {
    names, variant, seconds:variant==="blitz"?10:24,
    total,
    score: names.map(() => total),
    used: [],
    log: [],
    round: 1,
    turn: 0,
    who: names.length === 1 ? 0 : rand([0, 1]),
    base: rand([4, 5, 6]),
    bonus: names.map(() => true),
    phase: "ready",
  };
}
function categories(g, players) {
  let n = g.score[g.who],
    free = players.filter((p, i) => !g.used.includes(i));
  let possible = (k) => free.some((p) => p[k] === n);
  if (n <= 50) return [10, 7, 8, 6, 5, 4, 3, 9].filter(possible).slice(0, 3);
  if(g.variant==="random")return [g.base];
  let k = n > 220 ? g.base : rand(n < 100 ? [6, 7, 10] : [4, 5, 6]);
  return [k];
}
function act(g, id, a, players, now = Date.now()) {
  if (g.phase === "done" || id !== g.who) return false;
  if (g.phase === "ready") {
    if (a.type !== "ready") return false;
    g.options = categories(g, players);
    if (!g.options.length) g.options = [10];
    g.phase = "live";
    g.until = now + (g.seconds||24)*1000;
    return true;
  }
  let late = now >= g.until;
  if (!late && g.variant!=="blitz" && a.type === "bonus" && g.bonus[id]) {
    g.bonus[id] = false;
    g.until += 15000;
    return true;
  }
  let p = players[a.index];
  if (
    !late &&
    a.type !== "skip" &&
    !(
      a.type === "pick" &&
      Number.isInteger(a.index) &&
      p &&
      !g.used.includes(a.index) &&
      g.options.includes(a.k)
    )
  )
    return false;
  if (late || a.type === "skip") p = null;
  let v = p ? p[a.k] : 0,
    bust = v > g.score[id];
  if (p) g.used.push(a.index);
  if (!bust) g.score[id] -= v;
  g.log.unshift({
    id,
    round: g.round,
    name: p ? p[0] : late ? "Isteklo vreme" : "Preskočeno",
    k: p ? a.k : null,
    v,
    bust,
  });
  g.phase = "ready";
  if (++g.turn === g.names.length) {
    if (g.score.includes(0) || g.round === 12) {
      g.phase = "done";
      return true;
    }
    g.turn = 0;
    g.round++;
    g.base = rand((g.variant==="random"?[3,4,5,6,7,8,10]:[4,5,6]).filter(k=>g.variant!=="random"||k!==g.base));
  }
  g.who = (id + 1) % g.names.length;
  return true;
}
if (typeof module !== "undefined") module.exports = { create, act, format501 };
