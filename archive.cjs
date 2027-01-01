const fs = require("fs"),
  read = (s) => JSON.parse(fs.readFileSync(s + ".tmp")),
  ids = [],
  names = [],
  bio = [],
  teams = {},
  rosters = {},
  history = [],
  games = [],
  boxes = {},
  starts = [],
  coaches = {};
const pretty = (name) =>
  name
    .split(", ")
    .reverse()
    .join(" ")
    .toLowerCase()
    .replace(/(^|[ -])\p{L}/gu, (c) => c.toUpperCase())
    .replace(/[<>]/g, "")
    .trim();
for (let y = 2000; y <= 2026; y++) {
  const roster = read("season" + y);
  if (roster.total !== roster.data.length) throw Error(y);
  rosters[y] = [];
  for (let r of roster.data
    .filter((r) => r.type === "J")
    .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))) {
    const p = r.person,
      c = r.club.code;
    let i = ids.indexOf(p.code);
    if (i === -1) {
      i = ids.push(p.code) - 1;
      history[i] = [];
    }
    names[i] = pretty(p.name);
    bio[i] = [
      r.positionName || bio[i]?.[0],
      p.height || bio[i]?.[1],
      p.country?.code || bio[i]?.[2],
    ];
    teams[c] = (r.club.abbreviatedName || r.club.name).replace(/[<>]/g, "");
    let h = history[i];
    if (h.at(-1)?.[0] === c && y - h.at(-1)[2] <= 1) h.at(-1)[2] = y;
    else h.push([c, y, y]);
    rosters[y].push([i, c, r.dorsal, r.positionName]);
  }
}
const fields = [
  "timePlayed",
  "points",
  "totalRebounds",
  "assistances",
  "fieldGoalsMade3",
  "steals",
  "blocksFavour",
  "valuation",
  "fieldGoalsMade2",
  "fieldGoalsAttempted2",
  "fieldGoalsAttempted3",
  "freeThrowsMade",
  "freeThrowsAttempted",
  "offensiveRebounds",
  "defensiveRebounds",
  "turnovers",
  "blocksAgainst",
  "foulsCommited",
  "foulsReceived",
  "plusMinus",
];
for (let y = 2000; y <= 2026; y++) {
  let season = read("games" + y);
  if (season.total !== season.data.length) throw Error(y);
  for (let g of season.data) {
    const n = g.gameCode,
      ts = [g.local, g.road],
      clubs = ts.map((t) => t.club.code);
    games.push([
      y,
      n,
      g.round,
      g.phaseType.code,
      g.date.slice(0, 10),
      ...clubs,
      ...ts.map((t) => (g.played ? t.score : null)),
    ]);
    if (!g.played) continue;
    let box,
      legacy = y === 2023 && n <= 306;
    if (legacy) {
      box = read(n).Stats.map((t) =>
        t.PlayersStats.map((p) => [
          p.Player_ID.trim().slice(1),
          p.Dorsal,
          !!p.IsStarter,
          ...fields.map((field, i) =>
            i === 0
              ? +p.Minutes.split(":")[0] * 60 + +p.Minutes.split(":")[1] || 0
              : p[
                  field === "plusMinus"
                    ? "Plusminus"
                    : field[0].toUpperCase() + field.slice(1)
                ],
          ),
        ]),
      );
      if (read(n).Stats[0].PlayersStats[0].Team !== clubs[0]) box.reverse();
    } else if (fs.existsSync("box-" + y + "-" + n + ".tmp")) {
      let b = read("box-" + y + "-" + n);
      if (!b.local?.players || !b.road?.players) continue;
      box = [b.local, b.road].map((t) =>
        t.players
          .filter((p) => p.player?.person && p.stats)
          .map((p) => [
            p.player.person.code,
            p.player.dorsal,
            !!p.stats.startFive,
            ...fields.map((k) => p.stats[k]),
          ]),
      );
    } else continue;
    if (box.some((t) => !t.length)) continue;
    (boxes[y] ??= {})[n] = box;
    box.forEach((t, j) => {
      let five = t
        .filter((p) => p[2])
        .map((p) => [ids.indexOf(p[0]), p[1], p[4]]);
      if (
        five.length !== 5 ||
        new Set(five.map((p) => p[0])).size !== 5 ||
        five.some((p) => p[0] < 0)
      )
        return;
      starts.push([
        g.round,
        clubs[j],
        clubs[1 - j],
        five.sort((a, b) => (bio[b[0]][1] || 0) - (bio[a[0]][1] || 0)),
        y,
        n,
      ]);
    });
  }
}
fs.writeFileSync(
  "league.json",
  JSON.stringify({
    ids,
    names,
    bio,
    teams,
    history,
    rosters,
    games,
    boxes,
    fields,
  }),
);
const results = games.filter((g) => g[7] != null && g[8] != null);
fs.appendFileSync(
  "players.js",
  ";const league=" +
    JSON.stringify({ names, bio, teams, history, rosters, starts, results }),
);
console.log({
  people: names.length,
  teams: Object.keys(teams).length,
  registered: Object.values(rosters).flat().length,
  results: results.length,
  box: Object.values(boxes).reduce((n, b) => n + Object.keys(b).length, 0),
  starts: starts.length,
  unique: new Set(names).size,
});
