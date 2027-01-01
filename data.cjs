const fs = require("fs"),
  players = new Map();
for (let i = 1; i <= 306; i++) {
  const game = JSON.parse(fs.readFileSync(i + ".tmp"));
  if (game.Stats.length !== 2) throw Error(i);
  for (let t of game.Stats)
    for (let p of t.PlayersStats) {
      if (!/^\d+:\d+$/.test(p.Minutes) || p.Minutes === "00:00") continue;
      let id = p.Player_ID.trim(),
        name = p.Player.split(", ")
          .reverse()
          .join(" ")
          .toLowerCase()
          .replace(/(^|[ -])\p{L}/gu, (c) => c.toUpperCase());
      let row = players.get(id) || [name, [], 0, 0, 0, 0, 0, 0, 0, 0, 0];
      if (!row[1].includes(p.Team)) row[1].push(p.Team);
      row[2] = +p.Dorsal;
      [
        p.Points,
        p.TotalRebounds,
        p.Assistances,
        p.FieldGoalsMade3,
        p.Steals,
        p.BlocksFavour,
        +p.Minutes.split(":")[0] * 60 + +p.Minutes.split(":")[1],
        1,
      ].forEach((v, j) => (row[j + 3] += v));
      players.set(id, row);
    }
}
const all = [...players.values()].sort((a, b) => b[3] - a[3]);
for (let p of all) {
  p[9] = Math.floor(p[9] / 60);
  if (!p.slice(2).every(Number.isFinite) || p[10] > 34) throw Error(p);
}
console.log(all.length, all[0], new Set(all.flatMap((p) => p[1])));
fs.writeFileSync(
  "players.js",
  "const P=" +
    JSON.stringify(all) +
    ';if(typeof module!=="undefined")module.exports=P',
);
const history = all.map(() => []),
  bio = all.map(() => []),
  teams = {},
  lineups = [];
const indexOf = (code) => all.indexOf(players.get("P" + code));
for (let y = 2010; y <= 2023; y++) {
  let roster = JSON.parse(fs.readFileSync("season" + y + ".tmp"));
  if (roster.total !== roster.data.length) throw Error("Partial roster");
  for (let r of roster.data
    .filter((r) => r.type === "J")
    .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))) {
    let i = indexOf(r.person.code);
    if (i < 0) continue;
    let c = r.club.code,
      h = history[i];
    teams[c] = r.club.abbreviatedName || r.club.name;
    if (h.at(-1)?.[0] === c && y - h.at(-1)[2] <= 1) h.at(-1)[2] = y;
    else h.push([c, y, y]);
    if (y === 2023)
      bio[i] = [r.positionName, r.person.height, r.person.country.code];
  }
}
for (let i = 1; i <= 306; i++) {
  let ts = JSON.parse(fs.readFileSync(i + ".tmp")).Stats;
  for (let [j, t] of ts.entries()) {
    let starters = t.PlayersStats.filter((p) => p.IsStarter === 1).map((p) => [
      indexOf(p.Player_ID.trim().slice(1)),
      p.Dorsal,
      p.Points,
    ]);
    if (starters.length !== 5 || starters.some(([idx]) => idx < 0)) continue;
    lineups.push([
      Math.ceil(i / 9),
      t.PlayersStats[0].Team,
      ts[1 - j].PlayersStats[0].Team,
      starters.sort((a, b) => (bio[b[0]][1] || 0) - (bio[a[0]][1] || 0)),
    ]);
  }
}
console.log(
  lineups.length,
  bio.filter((b) => !b.length).length,
  history.filter((h) => h.length >= 3).length,
  history[1],
  teams,
);
fs.appendFileSync(
  "players.js",
  ";const archive=" + JSON.stringify({ history, bio, teams, lineups }),
);
require('./archive.cjs')
