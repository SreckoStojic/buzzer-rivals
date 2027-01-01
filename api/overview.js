let db;
module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Samo GET" });
  }
  try {
    db ??= require("../db.cjs")();
    // details omits season and game. Index 5 is the home score.
    const {
      rows: [counts],
    } = await db.execute(`
 SELECT (SELECT count(*) FROM br_players) AS players,
 (SELECT count(*) FROM br_seasons) AS seasons,
 (SELECT count(*) FROM br_clubs) AS clubs,
 count(*) AS played, count(s.game) AS imported
 FROM br_games g LEFT JOIN br_stats s USING (season,game)
 WHERE json_extract(g.details,'$[5]') IS NOT NULL`);
    const coverage = counts.played
      ? Math.round((counts.imported * 1000) / counts.played) / 10
      : 0;
    res.setHeader("Cache-Control", "public, max-age=15, s-maxage=60");
    return res.status(200).json({ ...counts, coverage });
  } catch (e) {
    console.error("Overview", e.code || e.name);
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ error: "Pregled trenutno nije dostupan." });
  }
};
