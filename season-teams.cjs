const { games, ids, rosters } = require("./league.json");
const index = new Map(ids.map((id, i) => [id, i]));
function squads(year, rows) {
  const byGame = new Map(rows.map((r) => [Number(r.game), JSON.parse(r.box)])),
    groups = {};
  for (const g of games) {
    if (g[0] !== year || g[3] !== "RS") continue;
    for (const j of [0, 1]) {
      let club = g[5 + j],
        group = (groups[club] ??= { players: new Map(), valid: true });
      let team = byGame.get(g[1])?.[j];
      if (
        !team ||
        team.filter((p) => p[2]).length !== 5 ||
        team.some((p) => !index.has(p[0]) || !Number.isFinite(p[3]))
      ) {
        group.valid = false;
        continue;
      }
      for (const [id, no, start, secs, pts] of team) {
        if (!start && secs <= 0) continue;
        let i = index.get(id),
          p = group.players.get(i) || [i, no, 0, 0, 0, 0];
        p[1] = no;
        p[2] += Number(start);
        p[3] += secs;
        p[4]++;
        p[5] += pts || 0;
        group.players.set(i, p);
      }
    }
  }
  return Object.entries(groups)
    .filter(([, v]) => v.valid && v.players.size > 5)
    .map(([club, v]) => [
      year,
      club,
      [...v.players.values()].sort(
        (a, b) => b[2] - a[2] || b[3] - a[3] || b[4] - a[4] || a[0] - b[0],
      ),
    ]);
}
module.exports = squads;
if (require.main === module) {
  const db = new (require("node:sqlite").DatabaseSync)("dev.tmp", {
    readOnly: true,
  });
  const teams = Object.keys(rosters).flatMap((y) =>
    squads(
      +y,
      db.prepare("select game,box from br_stats where season=?").all(+y),
    ),
  );
  require("fs").writeFileSync(
    "squads.js",
    "const offlineSquads=" +
      JSON.stringify(teams) +
      ';\nif(typeof module!=="undefined")module.exports=offlineSquads\n',
  );
  console.log(teams.length, [...new Set(teams.map((t) => t[0]))]);
}
