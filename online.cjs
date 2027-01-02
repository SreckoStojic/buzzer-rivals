const { gridRules, statTitle } = require("./stat-rules");
const { validSpan, within, inPeriod, seasonModes } = require("./seasons.js");
const L = require("./league.json"),
  legacy = require("./players"),
  modes = require("./modes"),
  squads = require("./squads");
const { randomUUID } = require("node:crypto");
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function shuffle(list) {
  const a = [...new Set(list)];
  for (let n = a.length; n > 1; n--) {
    const i = Math.floor(Math.random() * n);
    [a[i], a[n - 1]] = [a[n - 1], a[i]];
  }
  return a;
}
const year = (y) => y + "/" + String(y + 1).slice(-2);
const club = (c) => L.teams[c] || c;
const names = L.names;
const career = L.history
  .map((h, i) => i)
  .filter((i) => new Set(L.history[i].map((x) => x[0])).size >= 3);
const labels = [
  "",
  "",
  "",
  "Poeni",
  "Skokovi",
  "Asistencije",
  "Trojke",
  "Ukradene lopte",
];

const teams = Object.keys(L.teams);
const played = L.games.filter(
  (g) => Number.isInteger(g[7]) && Number.isInteger(g[8]) && g[7] !== g[8],
);
const active = squads.filter((s) => s[2].length >= 8);

function option(title, detail, right, others, n = 4) {
  const choices = shuffle([
    right,
    ...shuffle(others.filter((x) => x && x !== right)).slice(0, n - 1),
  ]);
  if (!right || choices.length < 2) throw Error("No answers");
  return { title, detail, choices, answer: choices.indexOf(right) };
}
function rosterIndices(span) {
  return active.map((_, i) => i).filter((i) => within(active[i][0], span));
}
const cross=require("./cross");
function canPlay(mode, span) {
  if(mode==="cross")return validSpan(span)&&span[1]-span[0]>=4&&!!cross.board(span);
  if (!seasonModes.includes(mode) || !validSpan(span)) return false;
  if (mode === "lineup" || mode === "missing")
    return rosterIndices(span).length >= (mode === "missing" ? 5 : 1);
  if (mode === "winner")
    return played.filter((t) => within(t[0], span)).length >= 5;
  return career.filter((i) => inPeriod(L.history[i], span)).length >= 5;
}
function question(g, data) {
  const P = data?.players || legacy,
    season = g.season || "Evroliga · 2023/24 · Regularna sezona";
  const m = g.mode,
    idx = g.round - 1;
  const draw = (list) => {
    const x = pick(list.filter((v) => !g.used.includes(v)));
    g.used.push(x);
    return x;
  };
  if (m === "winner") {
    const [y, , r, , date, a, b, x, z] =
      played[
        draw(
          played.map((_, i) => i).filter((i) => within(played[i][0], g.span)),
        )
      ];
    return {
      ...option(
        "Ko je pobedio?",
        year(y) + " · " + r + ". kolo · " + date.split("-").reverse().join("."),
        club(x > z ? a : b),
        [club(a), club(b)],
      ),
      result: club(a) + " " + x + " : " + z + " " + club(b),
    };
  }
  if (m === "basket" || m === "quick" || m === "higher") {
    const list = shuffle(P.slice(0, 180)),
      k = pick(
        [3, 4, 5, 6, 7].filter((k) => list.some((p) => p[k] !== list[0][k])),
      );
    if (m === "higher") {
      const a = list[0],
        b = list.find((p) => p[k] !== a[k]);
      return {
        ...option(
          b[0] + " · više ili manje?",
          season + " · " + labels[k] + " · " + a[0] + " (" + a[k] + ")",
          b[k] > a[k] ? "Više" : "Manje",
          ["Više", "Manje"],
        ),
        result: b[0] + " · " + b[k],
      };
    }
    const candidates = pickTop(list, k, g.value + 1);
    return {
      ...option(
        "Ko ima najviše?",
        season + " · " + labels[k],
        candidates[0][0],
        candidates.map((p) => p[0]),
      ),
      result: candidates[0][0] + " · " + candidates[0][k],
    };
  }
  if (m === "grid") {
    const [team, k, min] = g.cells[idx];
    const valid = (p) => p[1].includes(team) && p[k] >= min;
    return option(
      club(team) +
        " · " +
        min +
        "+ " +
        [
          "",
          "",
          "",
          "poena",
          "skokova",
          "asistencija",
          "trojki",
          "ukradenih",
          "",
          "",
          "mečeva",
        ][k],
      season + " · Polje " + (idx + 1),
      pick(P.filter(valid))[0],
      P.filter((p) => !valid(p)).map((p) => p[0]),
    );
  }
  if (m === "lineup" || m === "missing") {
    const [y, c, players] =
      active[m === "lineup" ? g.squad : draw(rosterIndices(g.span))];
    const all = players.map((p) => names[p[0]]),
      first = all.slice(0, 5),
      bench = all.slice(5);
    const info = club(c) + " · " + year(y);
    if (m === "missing") {
      const right = pick(first);
      return option(
        "Ko nedostaje?",
        info + " · " + first.filter((a) => a !== right).join(" · "),
        right,
        bench,
      );
    }
    const starter = idx % 2 === 0;
    return option(
      starter ? "Ko je bio u petorci?" : "Ko je bio rezerva?",
      info + " · Po broju startova",
      all[g.targets[idx]],
      starter ? bench : first,
    );
  }
  const candidates = career.filter((i) => inPeriod(L.history[i], g.span));
  const id = draw(candidates),
    h = L.history[id],
    route = h.map((t) => t[0]),
    person = names[id];
  const same = (i) => JSON.stringify(L.history[i]) === JSON.stringify(h);
  const path = h.map(
    ([c, y, e]) => club(c) + " " + year(y) + (y === e ? "" : "–" + year(e)),
  );
  if (m === "guess") {
    const [pos, height, nation] = L.bio[id];
    const hint = (i) => [...L.bio[i], ...L.history[i].at(-1)].join("|");
    return option(
      "Ko je igrač?",
      [
        path.at(-1),
        { Center: "Centar", Guard: "Bek", Forward: "Krilo" }[pos] || pos,
        height && height + " cm",
        nation,
      ]
        .filter(Boolean)
        .join(" · "),
      person,
      candidates.filter((i) => hint(i) !== hint(id)).map((i) => names[i]),
    );
  }
  if (m === "hidden") {
    const j = 1 + Math.floor(Math.random() * (h.length - 2));
    path[j] = "? " + year(h[j][1]);
    return option(
      person,
      path.join(" → "),
      club(route[j]),
      teams.filter((t) => !route.includes(t)).map(club),
    );
  }
  if (m === "both") {
    const [a, b] = shuffle(route);
    return option(
      "Ko je nosio oba dresa?",
      club(a) + " + " + club(b),
      person,
      candidates
        .filter(
          (i) => ![a, b].every((c) => L.history[i].some((t) => t[0] === c)),
        )
        .map((i) => names[i]),
    );
  }
  if (m === "order") {
    const seq = [...new Set(route)].slice(0, 3).map(club),
      [a, b, c] = seq;
    return option(
      person,
      "Prva tri različita kluba u Evroligi",
      seq.join(" → "),
      [
        [c, b, a],
        [b, c, a],
        [a, c, b],
      ].map((v) => v.join(" → ")),
    );
  }
  return option(
    "Čiji je ovo put?",
    path.join(" → "),
    person,
    candidates.filter((i) => !same(i)).map((i) => names[i]),
  );
}
function pickTop(list, k, count) {
  const sorted = list.sort((a, b) => b[k] - a[k]);
  const top = pick(sorted.slice(0, 30).filter((p) => p[k] > sorted.at(-1)[k]));
  return [
    top,
    ...shuffle(sorted.filter((p) => p[k] < top[k])).slice(0, count - 1),
  ];
}
const pickGames=require("./picks");
function create(mode, names, span, data) {
  const g = {
    mode,
    season: data ? statTitle(data) : undefined,
    span,
    names,
    match: randomUUID(),
    score: [0, 0],
    hits: [0, 0],
    phase: "ready",
    ready: [false, false],
    round: 1,
    step: 0,
    used: [],
    limit: modes[mode][2],
    turns: ["basket", "quick"].includes(mode),
    who: 0,
  };
  if(mode==="cross")cross.setup(g);
  if(pickGames.is(mode))pickGames.setup(g,data?.players||legacy);
  if (mode === "grid") {
    const { teams, cols } = gridRules(data?.players || legacy);
    g.cells = teams.flatMap((c) => cols.map((col) => [c, ...col]));
  }
  if (mode === "lineup") {
    g.squad = pick(rosterIndices(span));
    const first = shuffle([0, 1, 2, 3, 4]),
      bench = shuffle(active[g.squad][2].map((_, i) => i).slice(5));
    g.targets = first.slice(0, 3).flatMap((n, i) => [n, bench[i]]);
  }
  return g;
}
function phase(g, name, now, ms = 24000) {
  g.phase = name;
  g.step++;
  g.until = now + ms;
}
function begin(g, now, data) {
  g.picks = [null, null];
  g.award = [0, 0];
  g.steal = false;
  g.q = null;
  if (g.turns) {
    g.who = (g.round - 1) % 2;
    phase(g, "shot", now);
  } else {
    g.q = question(g, data);
    phase(g, "live", now);
  }
}
function act(g, id, a, now, data) {
  if(g.mode==="cross")return cross.act(g,id,a,now);
  if(pickGames.is(g.mode))return pickGames.act(g,id,a,now);
  const valid = a.match === g.match && a.step === g.step;
  if (g.phase === "ready") {
    if (valid && a.type === "ready") g.ready[id] = true;
    if (g.ready.every(Boolean)) begin(g, now, data);
    return;
  }
  if (g.phase === "review") {
    if (now >= g.until) {
      g.round++;
      begin(g, now, data);
    }
    return;
  }
  const expired = now >= g.until;
  if (g.phase === "shot") {
    if (
      !expired &&
      !(
        valid &&
        id === g.who &&
        a.type === "shot" &&
        [1, 2, 3].includes(a.index)
      )
    )
      return;
    g.value = expired ? 1 : a.index;
    g.q = question(g, data);
    phase(g, "live", now);
    return;
  }
  if (g.phase !== "live") return;
  if (!expired) {
    if (
      !valid ||
      a.type !== "answer" ||
      g.picks[id] !== null ||
      (g.turns && id !== g.who) ||
      !Number.isInteger(a.index) ||
      a.index < 0 ||
      a.index >= g.q.choices.length
    )
      return;
    g.picks[id] = a.index;
    if (!g.turns && g.picks.includes(null)) return;
  }
  if (g.mode === "basket" && !g.steal && g.picks[g.who] !== g.q.answer) {
    g.steal = true;
    g.who = 1 - g.who;
    phase(g, "live", now);
    return;
  }
  g.hits ??= [0, 0];
  g.award = g.picks.map((answer, i) => {
    if (answer !== g.q.answer) return 0;
    g.hits[i]++;
    const points = g.turns ? g.value : 100;
    g.score[i] += points;
    return points;
  });
  g.recap ??= [];
  g.recap.push({round:g.round,points:g.award,answer:g.q.choices[g.q.answer],title:g.q.title,
    attempted:g.picks.map((v,i)=>v!==null||!g.turns||g.steal||g.who===i)});
  if(g.recap.length>80)g.recap.shift();
  const diff = Math.abs(g.score[0] - g.score[1]);
  const end = !g.turns
    ? g.round >= g.limit
    : g.mode === "quick"
      ? g.round >= 10 && g.round % 2 === 0 && diff > 0
      : Math.max(...g.score) >= 21 && diff >= 2;
  phase(g, end ? "done" : "review", now, 3500);
}
function view(g, id) {
  if(g.mode==="cross")return cross.view(g);
  if(pickGames.is(g.mode))return pickGames.view(g,id);
  const { used, cells, targets, squad, picks, q, ...publicGame } = g;
  const reveal = ["review", "done"].includes(g.phase);
  return {
    ...publicGame,
    log: [],
    picked: picks?.[id],
    answered: picks?.map((x) => x !== null),
    q:
      q &&
      (reveal ? q : { title: q.title, detail: q.detail, choices: q.choices }),
  };
}
module.exports = { create, act, view, canPlay };
