const accepted =
  "EXISTS(SELECT 1 FROM br_friends WHERE lo=min(?,?) AND hi=max(?,?) AND accepted=1)";
const pair = (id, peer) => [id, peer, id, peer];
async function social(db, id, a) {
  const now = Date.now(),
    peer = a.peer;
  const q = async (sql, ...args) => (await db.execute({ sql, args })).rows;
  const error = { error: "Zahtev više nije dostupan." };
  if (a.action === "inbox") {
    const [counts] = await q(
      "SELECT (SELECT count(*) FROM br_friends WHERE (lo=? OR hi=?) AND sender!=? AND accepted=0) requests,(SELECT count(*) FROM br_rooms WHERE invited_id=? AND version=1 AND expires>?) challenges",
      id,
      id,
      id,
      id,
      now,
    );
    return counts;
  }
  if (a.action === "search") {
    const text =
      typeof a.text === "string"
        ? a.text.trim().normalize("NFC").toLowerCase()
        : "";
    if (!/^[_\p{L}0-9]{2,16}$/u.test(text)) return { rows: [] };
    const pattern = text.replaceAll("_", "!_") + "%";
    return {
      rows: await q(
        `SELECT u.id,u.username,p.avatar FROM br_users u LEFT JOIN br_identity p ON p.user_id=u.id
   WHERE u.id!=? AND normalized LIKE ? ESCAPE '!' AND NOT EXISTS(SELECT 1 FROM br_friends WHERE lo=min(?,u.id) AND hi=max(?,u.id))
   ORDER BY length(username),normalized LIMIT 12`,
        id,
        pattern,
        id,
        id,
      ),
    };
  }
  if (a.action === "cancel") {
    if (typeof a.code !== "string") return error;
    const result = await db.execute({
      sql: "DELETE FROM br_rooms WHERE code=? AND version=1 AND (host_id=? OR invited_id=?)",
      args: [a.code, id, id],
    });
    return result.rowsAffected ? { ok: true } : error;
  }
  if (a.action === "list") {
    const rows = await q(
      `SELECT u.id,u.username,p.avatar,f.accepted,(f.sender=?) outgoing,
    CASE WHEN f.accepted THEN coalesce(b.seen>?,0) END online,
    CASE WHEN f.accepted THEN coalesce(t.elo,1000) END elo,CASE WHEN f.accepted THEN coalesce(t.games,0) END games
    FROM br_friends f JOIN br_users u ON u.id=CASE WHEN f.lo=? THEN f.hi ELSE f.lo END
    LEFT JOIN br_identity p ON p.user_id=u.id LEFT JOIN br_presence b ON b.user_id=u.id
    LEFT JOIN br_ratings t ON t.user_id=u.id AND t.month=?
    WHERE f.lo=? OR f.hi=? ORDER BY online DESC,u.normalized`,
      id,
      now - 180000,
      id,
      new Date(now).toISOString().slice(0, 7),
      id,
      id,
    );
    const invites = await q(
      `SELECT r.code,u.username,u.id,p.avatar,r.invite_mode mode,r.expires,r.version>1 active,r.host_id=? outgoing
    FROM br_rooms r JOIN br_users u ON u.id=CASE WHEN r.host_id=? THEN r.invited_id ELSE r.host_id END
    LEFT JOIN br_identity p ON p.user_id=u.id WHERE (r.invited_id=? OR r.host_id=?) AND r.expires>? ORDER BY r.expires DESC`,
      id,
      id,
      id,
      id,
      now,
    );
    const [self] = await q(
      "SELECT username,coalesce(elo,1000) elo,coalesce(games,0) games FROM br_users u LEFT JOIN br_ratings t ON t.user_id=u.id AND month=? WHERE id=?",
      new Date(now).toISOString().slice(0, 7),
      id,
    );
    return { rows, invites, self };
  }
  if (typeof peer !== "string" || peer === id || peer.length > 64) return error;
  const [lo, hi] = [peer, id].sort();
  if (a.action === "history") {
    if (!(await q("SELECT 1 WHERE " + accepted, ...pair(id, peer))).length)
      return error;
    return {
      rows: await q(
        "SELECT mode,score,against,outcome,played FROM br_results WHERE user_id=? AND opponent=? ORDER BY played DESC LIMIT 10",
        id,
        peer,
      ),
      totals: (
        await q(
          "SELECT count(*) games,count(CASE WHEN outcome=1 THEN 1 END) wins,count(CASE WHEN outcome=-1 THEN 1 END) losses FROM br_results WHERE user_id=? AND opponent=?",
          id,
          peer,
        )
      )[0],
    };
  }
  if (a.action === "request") {
    const r = await db.execute({
      sql: "INSERT OR IGNORE INTO br_friends(lo,hi,sender,created) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM br_users WHERE id=?) AND (SELECT count(*) FROM br_friends WHERE sender=? AND accepted=0)<50",
      args: [lo, hi, id, now, peer, id],
    });
    return r.rowsAffected ? { ok: true } : error;
  }
  if (a.action === "accept") {
    const r = await db.execute({
      sql: "UPDATE br_friends SET accepted=1 WHERE lo=? AND hi=? AND sender=? AND accepted=0",
      args: [lo, hi, peer],
    });
    return r.rowsAffected ? { ok: true } : error;
  }
  if (a.action === "withdraw" || a.action === "decline") {
    await q(
      "DELETE FROM br_friends WHERE lo=? AND hi=? AND accepted=0 AND sender=?",
      lo,
      hi,
      a.action === "withdraw" ? id : peer,
    );
    return { ok: true };
  }
  if (a.action === "remove") {
    await db.batch(
      [
        {
          sql: "DELETE FROM br_friends WHERE lo=? AND hi=? AND accepted=1",
          args: [lo, hi],
        },
        {
          sql: "DELETE FROM br_rooms WHERE version=1 AND ((host_id=? AND invited_id=?) OR (host_id=? AND invited_id=?))",
          args: [id, peer, peer, id],
        },
      ],
      "write",
    );
    return { ok: true };
  }
  return error;
}
module.exports = { social, accepted, pair };
