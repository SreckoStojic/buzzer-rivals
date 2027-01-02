const { gridRules, statModes } = require("./stat-rules");
const { within, validSpan } = require("./seasons");
const schedule =
  "json_extract(g.details,'$[1]')='RS' AND json_extract(g.details,'$[5]') IS NOT NULL";
async function list(db) {
  const { rows } = await db.execute(
    `SELECT g.season AS year,count(*) AS total,count(s.game) AS count FROM br_games g LEFT JOIN br_stats s USING(season,game) WHERE ${schedule} GROUP BY g.season HAVING count(s.game)>0 ORDER BY g.season`,
  );
  return rows.map(({ year, total, count }) => ({ year, total, count }));
}
const rosterIndex=new Map(require("./league.json").ids.map((id,i)=>[id,i]));
const cache = new Map();
async function load(db, entry) {
  const { year, total, count } = entry;
  const cached = cache.get(year);
  if (cached?.count === count) return cached;
  const { rows } = await db.execute({
    sql: `SELECT s.box,json_extract(g.details,'$[3]') AS home,json_extract(g.details,'$[4]') AS away FROM br_games g JOIN br_stats s USING(season,game) WHERE g.season=? AND ${schedule} ORDER BY g.game`,
    args: [year],
  });
  const names = new Map(
    (await db.execute("SELECT code,name FROM br_players")).rows.map((r) => [
      r.code,
      r.name,
    ]),
  );
  const players = new Map();
  for (const row of rows) {
    const box = JSON.parse(row.box);
    for (let side = 0; side < 2; side++) {
      const team = side ? row.away : row.home;
      for (const [id, no, , secs, pts, reb, ast, three, steals, blocks] of box[
        side
      ]) {
        if (!(secs > 0) || !names.has(id)) continue;
        const p = players.get(id) || [
          names.get(id),
          [],
          no,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
        ];
        if (!p[1].includes(team)) p[1].push(team);
        p[2] = no;
        p[11]=rosterIndex.get(id)??-1;
        [pts, reb, ast, three, steals, blocks, secs, 1].forEach(
          (n, i) => (p[i + 3] += n ?? 0),
        );
        players.set(id, p);
      }
    }
  }
  const pool = [...players.values()].sort((a, b) => b[3] - a[3]);
  for (const p of pool) p[9] = Math.floor(p[9] / 60);
  const data = { year, total, count: rows.length, players: pool };
  cache.set(year, data);
  return data;
}
const pickGames = require("./picks");
async function select(db, mode, span = [2000, 2026]) {
  if (!statModes.includes(mode) || !validSpan(span)) return null;
  const choices = (await list(db)).filter((t) => within(t.year, span));
  const day = Math.floor(Date.now() / 86400000);
  const start =
    mode === "grid"
      ? day % choices.length
      : Math.floor(Math.random() * choices.length);
  for (const season of choices.slice(start).concat(choices.slice(0, start))) {
    const data = await load(db, season),
      p = data.players;
    if (
      pickGames.is(mode)
        ? pickGames.categories(p, mode,data.year).length
        : mode === "grid"
          ? gridRules(p, day)
          : mode === "euro"
            ? p.length >= 24
            : p.length >= 4 && p.some((a) => a[3] !== p[0][3])
    )
      return data;
  }
  return null;
}
module.exports = { list, load, select };
