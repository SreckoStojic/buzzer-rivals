const { user, hash } = require("../session.cjs");
const modes = require("../modes");
let db;
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status) => res.status(status).json({ ok: false });
  if (req.method !== "POST") return fail(405);
  if (req.headers["content-type"]?.split(";")[0] !== "application/json")
    return fail(415);
  const { rating, category, comment, game = null } = req.body || {};
  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    !["design", "play", "bug", "idea", "other"].includes(category) ||
    typeof comment !== "string" ||
    !comment.trim() ||
    comment.length > 1000 ||
    comment.includes("\0") ||
    (game !== null && (typeof game !== "string" || !Object.hasOwn(modes, game)))
  )
    return fail(400);
  try {
    db ??= require("../db.cjs")();
    const profile = await user(req, db),
      now = Date.now();
    const ip =
      req.headers["x-real-ip"] ||
      req.headers["x-forwarded-for"]?.split(",")[0] ||
      req.socket?.remoteAddress ||
      "local";
    const bucket = hash(profile?.id || "guest:" + ip);
    const results = await db.batch(
      [
        { sql: "DELETE FROM br_feedback_limit WHERE until_ms<=?", args: [now] },
        {
          sql: "INSERT OR IGNORE INTO br_feedback_limit VALUES (?,?)",
          args: [bucket, now + 60000],
        },
        {
          sql: "INSERT INTO br_feedback(rating,category,comment,game,user_id) SELECT ?,?,?,?,? WHERE changes()=1",
          args: [rating, category, comment.trim(), game, profile?.id || null],
        },
      ],
      "write",
    );
    if (!results[2].rowsAffected) return fail(429);
    return res.status(201).json({ ok: true });
  } catch {
    return fail(500);
  }
};
