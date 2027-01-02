const crypto = require("node:crypto");
const hash = (s) => crypto.createHash("sha256").update(s).digest("hex");
const cookie = process.env.VERCEL ? "__Host-br" : "br_session";
const token = (req) =>
  (req.headers.cookie || "")
    .split(";")
    .map((t) => t.trim())
    .find((t) => t.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
async function user(req, db) {
  const t = token(req);
  if (!t) return null;
  const r = await db.execute({
    sql: "SELECT id,username,google_sub IS NOT NULL AS google FROM br_users u JOIN br_sessions s ON u.id=s.user_id WHERE digest=? AND expires>?",
    args: [hash(t), Date.now()],
  });
  return r.rows.length
    ? {
        id: r.rows[0].id,
        username: r.rows[0].username,
        google: !!r.rows[0].google,
      }
    : null;
}
const setCookie = (res, value, ttl) =>
  res.setHeader(
    "Set-Cookie",
    cookie +
      "=" +
      value +
      "; Max-Age=" +
      ttl +
      "; HttpOnly; SameSite=Lax; Path=/" +
      (process.env.VERCEL ? "; Secure" : ""),
  );
module.exports = { user, hash, setCookie, token };
