const crypto = require("node:crypto");
const verifyKey = crypto.createPublicKey({
  key: require("../stats-public.json"),
  format: "jwk",
});
const data = require("../league.json");
const games = new Set(
  data.games.filter((g) => g[7] != null).map((g) => g[0] + "-" + g[1]),
);
let db;
function valid([y, n, raw]) {
  if (
    !Number.isInteger(y) ||
    !Number.isInteger(n) ||
    !games.has(y + "-" + n) ||
    typeof raw !== "string" ||
    raw.length > 18000
  )
    return false;
  const box = JSON.parse(raw);
  return (
    Array.isArray(box) &&
    box.length === 2 &&
    box.every(
      (t) =>
        Array.isArray(t) &&
        t.length > 0 &&
        t.length <= 30 &&
        t.every(
          (p) =>
            Array.isArray(p) &&
            p.length === data.fields.length + 3 &&
            typeof p[0] === "string" &&
            typeof p[2] === "boolean" &&
            Number.isFinite(p[4]) &&
            p.slice(3).every((v) => v === null || Number.isFinite(v)),
        ),
    )
  );
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status) => res.status(status).json({ ok: false });
  if (req.method !== "POST") return fail(405);
  const { at, rows } = req.body || {};
  if (
    !Number.isSafeInteger(at) ||
    Math.abs(Date.now() - at) > 180000 ||
    !Array.isArray(rows) ||
    rows.length > 50
  )
    return fail(400);
  const signature = Buffer.from(
    String(req.headers["x-br-signature"] || ""),
    "base64",
  );
  if (
    (signature.length !== 64 ||
      !crypto.verify(
        null,
        Buffer.from(JSON.stringify({ at, rows })),
        verifyKey,
        signature,
      )) &&
    !(await require("../runner-auth.cjs")(req.headers.authorization))
  )
    return fail(403);
  try {
    if (!rows.every(valid)) return fail(400);
  } catch {
    return fail(400);
  }
  try {
    db ??= require("../db.cjs")();
    if (!rows.length) {
      const known = (
        await db.execute("SELECT season,game FROM br_stats")
      ).rows.map((r) => r.season + "-" + r.game);
      return res.status(200).json({ known });
    }
    const result = await db.execute({
      sql:
        "INSERT INTO br_stats(season,game,box) VALUES " +
        rows.map(() => "(?,?,?)").join(",") +
        " ON CONFLICT(season,game) DO NOTHING",
      args: rows.flat(),
    });
    res.status(200).json({ added: result.rowsAffected });
  } catch (e) {
    console.error("Stats", e.code || e.name);
    return fail(500);
  }
};
