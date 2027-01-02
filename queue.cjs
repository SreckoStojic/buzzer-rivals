const { randomUUID, randomBytes } = require("node:crypto");
const modes = require("./modes");
module.exports = async function queue(db, user, a, gameFor, dataset) {
  const now = Date.now();
  if (typeof a.ticket !== "string" || !/^[-a-f0-9]{36}$/.test(a.ticket))
    return { error: "Neispravna pretraga." };
  const execute = (conn, sql, ...args) => conn.execute({ sql, args });
  const args = [user.id, a.ticket];
  if (a.type === "cancel") {
    await execute(
      db,
      "DELETE FROM br_waiting WHERE user_id=? AND ticket=? AND code IS NULL",
      ...args,
    );
    return { cancelled: true };
  }
  if (a.type === "waiting") {
    const row = (
      await execute(
        db,
        "UPDATE br_waiting SET expires=? WHERE user_id=? AND ticket=? AND expires>? RETURNING code,room_key",
        now + 20000,
        ...args,
        now,
      )
    ).rows[0];
    if (!row) return { error: "Pretraga je istekla. Pokreni je ponovo." };
    return row.code ? { code: row.code, key: row.room_key } : { waiting: true };
  }
  if (typeof a.mode !== "string" || !Object.hasOwn(modes, a.mode))
    return { error: "Nepoznata igra" };
  const mode = a.mode,
    { total, variant } = require("./engine").format501(
      mode === "euro" ? a.total : 501,
    );
  const season =
    a.ranked === true
      ? require("./competition.cjs").dateKey(now).slice(0, 7)
      : null;
  const matchMode = season
    ? "ranked:" + season
    : (a.span ? mode + ":" + a.span.join("-") : mode) +
      (variant === "classic" ? "" : ":" + variant);
  const tx = await db.transaction("write");
  try {
    const q = (sql, ...args) => execute(tx, sql, ...args);
    await q("DELETE FROM br_waiting WHERE expires<=?", now);
    const current = (await q("SELECT * FROM br_waiting WHERE user_id=?", user.id))
      .rows[0];
    if (current?.ticket === a.ticket) {
      await tx.commit();
      return current.code
        ? { code: current.code, key: current.room_key }
        : { waiting: true };
    }
    await q("DELETE FROM br_waiting WHERE user_id=?", user.id);
    const other = (
      await q(
        "SELECT q.user_id,coalesce(u.username,'Gost') username FROM br_waiting q LEFT JOIN br_users u ON u.id=q.user_id WHERE q.mode=? AND q.total=? AND q.code IS NULL AND q.expires>? ORDER BY " +
          (season
            ? "abs(coalesce((SELECT elo FROM br_ratings WHERE month=? AND user_id=q.user_id),1000)-coalesce((SELECT elo FROM br_ratings WHERE month=? AND user_id=?),1000)),"
            : "") +
          "random() LIMIT 1",
        matchMode,
        total,
        now,
        ...(season ? [season, season, user.id] : []),
      )
    ).rows[0];
    let code = null,
      key = null;
    if (other) {
      code = randomBytes(3).toString("hex").toUpperCase();
      key = randomUUID();
      const r = {
        ranked: season,
        dataset,
        mode,
        span: a.span,
        total,
        variant,
        name: other.username,
        users: [other.user_id, user.id],
        keys: [randomUUID(), key],
        votes: [],
      };
      r.game = gameFor(r, [other.username, user.username]);
      await q("DELETE FROM br_rooms WHERE expires<?", now);
      await q(
        "INSERT INTO br_rooms(code,state,expires) VALUES(?,?,?)",
        code,
        JSON.stringify(r),
        now + 3600000,
      );
      await q(
        "UPDATE br_waiting SET code=?,room_key=?,expires=? WHERE user_id=?",
        code,
        r.keys[0],
        now + 60000,
        other.user_id,
      );
    }
    await q(
      "INSERT INTO br_waiting(user_id,ticket,mode,total,expires,code,room_key) VALUES(?,?,?,?,?,?,?)",
      ...args,
      matchMode,
      total,
      now + (code ? 60000 : 20000),
      code,
      key,
    );
    await tx.commit();
    return code ? { code, key } : { waiting: true };
  } finally {
    tx.close();
  }
};
