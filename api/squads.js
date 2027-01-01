const squads = require("../season-teams.cjs");
let db;
module.exports = async (req, res) => {
  const year = Number(req.query.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2026)
    return res.status(400).end();
  try {
    db ??= require("../db.cjs")();
    const rows = (
      await db.execute({
        sql: "SELECT game,box FROM br_stats WHERE season=?",
        args: [year],
      })
    ).rows;
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=120");
    res.status(200).json(squads(year, rows));
  } catch {
    return res.status(503).json([]);
  }
};
