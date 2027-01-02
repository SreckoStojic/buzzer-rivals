const { list, select } = require("../season-data.cjs");
let db;
module.exports = async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({});
  try {
    db ??= require("../db.cjs")();
    const { mode, from, to } = req.query;
    if (!mode) {
      res.setHeader("Cache-Control", "public,max-age=20,s-maxage=60");
      return res.status(200).json(await list(db));
    }
    res.setHeader("Cache-Control", "no-store");
    const data = await select(db, mode, [Number(from), Number(to)]);
    if (!data)
      return res
        .status(422)
        .json({
          error: "Nema dovoljno podataka u ovom periodu. Proširi raspon.",
        });
    return res.status(200).json(data);
  } catch (e) {
    console.error("Season", e.code || e.name);
    return res.status(503).json({ error: "Pregled trenutno nije dostupan." });
  }
};
