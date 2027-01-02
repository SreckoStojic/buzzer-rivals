const crypto = require("crypto"),
  P = require("../players"),
  { create, act } = require("../engine");
const online = require("../online.cjs"),
  modes = require("../modes.js");
function gameFor(r, names) {
  return !r.mode || r.mode === "euro"
    ? { ...create(names, r.total), match: crypto.randomUUID() }
    : online.create(r.mode, names, r.span);
}
let db;
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status, error) => res.status(status).json({ error });
  if (
    req.method !== "POST" ||
    req.headers["content-type"] !== "application/json"
  )
    return fail(405, "POST JSON");
  if (!process.env.TURSO_DATABASE_URL)
    return fail(503, "Sobe nisu aktivne u ovoj verziji.");
  try {
    db ??= require("../db.cjs")();
    const a = req.body;
    if (!a || JSON.stringify(a).length > 1500)
      return fail(400, "Neispravan zahtev");
    const profile = await require("../session.cjs").user(req, db);
    if (!profile) return fail(401, "Prijavi se za online duel.");
    if (
      ["new", "queue"].includes(a.type) &&
      a.span !== undefined &&
      !online.canPlay(a.mode, a.span)
    )
      return fail(
        400,
        "Nema dovoljno podataka u ovom periodu. Proširi raspon.",
      );
    if (["queue", "waiting", "cancel"].includes(a.type)) {
      const result = await require("../queue.cjs")(db, profile, a, gameFor);
      return res.status(result.error ? 400 : 200).json(result);
    }
    const name = profile.username;
    let { key, code } = a;
    const now = Date.now(),
      expiry = now + 3600000;
    let r, row;
    if (a.type === "new") {
      if (
        a.mode !== undefined &&
        (typeof a.mode !== "string" || !Object.hasOwn(modes, a.mode))
      )
        return fail(400, "Nepoznata igra");
      code = crypto.randomBytes(3).toString("hex").toUpperCase();
      key = crypto.randomUUID();
      r = {
        name,
        mode: a.mode || "euro",
        span: a.span,
        keys: [key],
        users: [profile.id],
        votes: [],
        total: [301, 501, 1001].includes(a.total) ? a.total : 501,
      };
      await db.batch(
        [
          { sql: "DELETE FROM br_rooms WHERE expires<?", args: [now] },
          {
            sql: "INSERT INTO br_rooms(code,state,expires) VALUES(?,?,?)",
            args: [code, JSON.stringify(r), expiry],
          },
        ],
        "write",
      );
    } else {
      if (!/^[A-F0-9]{6}$/.test(code)) return fail(400, "Proveri kod sobe");
      row = (
        await db.execute({
          sql: "SELECT state,version FROM br_rooms WHERE code=? AND expires>?",
          args: [code, now],
        })
      ).rows[0];
      if (!row) return fail(404, "Soba je istekla ili ne postoji");
      r = JSON.parse(row.state);
      if (a.type === "join") {
        if (r.game) return fail(409, "Soba je puna");
        key = crypto.randomUUID();
        if (!r.users || r.users.includes(profile.id))
          return fail(409, "Potreban je drugi profil.");
        r.users.push(profile.id);
        r.keys.push(key);
        r.game = gameFor(r, [r.name, name]);
      }
    }
    let id = r.keys.indexOf(key);
    if (id < 0 || r.users?.[id] !== profile.id)
      return fail(403, "Nevažeća sesija");
    if (r.game) {
      if (r.game.mode && r.game.phase !== "done")
        online.act(r.game, id, a, now);
      else if (r.game.phase === "live" && Date.now() >= r.game.until)
        act(r.game, r.game.who, {}, P);
      else if (a.type === "rematch" && r.game.phase === "done") {
        if (!r.votes.includes(id)) r.votes.push(id);
        if (r.votes.length === 2) {
          r.game = gameFor(r, r.game.names);
          r.votes = [];
        }
      } else if (!r.game.mode && a.seq === r.game.log.length)
        act(r.game, id, a, P);
    }
    let state = JSON.stringify(r);
    if (row && state !== row.state) {
      let update = await db.execute({
        sql: "UPDATE br_rooms SET state=?,version=version+1,expires=? WHERE code=? AND version=?",
        args: [state, expiry, code, row.version],
      });
      if (!update.rowsAffected)
        return fail(409, "Potez se promenio, pokušaj ponovo.");
    }
    res.status(200).json({
      id,
      key,
      code,
      mode: r.mode || "euro",
      span: r.span,
      game: r.game?.mode ? online.view(r.game, id) : r.game,
      voted: r.votes.includes(id),
      now: Date.now(),
    });
  } catch (e) {
    console.error("Room", e.code || e.name);
    return fail(500, "Greška pri povezivanju sa sobom");
  }
};
