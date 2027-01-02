const duel=require("../duel.cjs");
const { statModes, statTitle } = require("../stat-rules");
const { select } = require("../season-data.cjs");
const crypto = require("crypto"),
  P = require("../players"),
  { create, act, format501 } = require("../engine");
const online = require("../online.cjs"),
  modes = require("../modes.js");
function gameFor(r, names) {
  const game =
    !r.mode || r.mode === "euro"
      ? { ...create(names, r.total, r.variant), match: crypto.randomUUID() }
      : online.create(r.mode, names, r.span, r.dataset);
  if (r.dataset) game.season = statTitle(r.dataset);
  if (r.variant === "series") {
    game.wins = r.game?.seriesOver ? [0, 0] : r.game?.wins || [0, 0];
    game.first = r.game && !r.game.seriesOver ? 1 - r.game.first : game.who;
    game.who = game.first;
  }
  return game;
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
    const guests = require("../guest.cjs");
    if (
      a.guest &&
      (a.ranked ||
        ![
          "new",
          "queue",
          "waiting",
          "cancel",
          "join",
          "poll",
          "react",
          "answer",
          "shot",
          "ready",
          "rematch",
          "pick",
          "bonus",
          "skip",
        ].includes(a.type))
    )
      return fail(403, "Prijava je obavezna.");
    const profile = a.guest
      ? guests.guest(a)
      : await require("../session.cjs").user(req, db);
    if (!profile) return fail(401, "Prijavi se za online duel.");
    const { social, accepted, pair } = require("../friends.cjs");
    if (a.type === "friends") {
      const data = await social(db, profile.id, a);
      return res.status(data.error ? 409 : 200).json(data);
    }
    if (a.type === "presence") {
      await db.execute({
        sql: "INSERT INTO br_presence VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET seen=excluded.seen WHERE excluded.seen-seen>=55000",
        args: [profile.id, Date.now()],
      });
      return res.status(200).json({ ok: true });
    }
    const competition = require("../competition.cjs");
    if (["daily", "standings", "passport", "identity"].includes(a.type)) {
      const data = await competition.handle(db, profile, a);
      return res.status(data.error ? 400 : 200).json(data);
    }
    if (a.type === "queue" && a.ranked === true) {
      a.mode = "career";
      a.span = [2000, 2026];
      a.total = 501;
    }
    let dataset;
    if (
      ["new", "queue"].includes(a.type) &&
      statModes.includes(a.mode ?? "euro")
    ) {
      dataset = await select(db, a.mode ?? "euro", a.span);
      if (!dataset)
        return fail(
          422,
          "Nema dovoljno podataka u ovom periodu. Proširi raspon.",
        );
    } else if (
      ["new", "queue"].includes(a.type) &&
      a.span !== undefined &&
      !online.canPlay(a.mode, a.span)
    )
      return fail(
        400,
        "Nema dovoljno podataka u ovom periodu. Proširi raspon.",
      );
    if (["queue", "waiting", "cancel"].includes(a.type)) {
      const result = await require("../queue.cjs")(
        db,
        profile,
        a,
        gameFor,
        dataset,
      );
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
        dataset,
        mode: a.mode || "euro",
        span: a.span,
        keys: [key],
        users: [profile.id],
        votes: [],
        ...format501(a.mode === "euro" ? a.total : 501),
      };
      if (a.target !== undefined) {
        if (a.guest || typeof a.target !== "string" || a.target === profile.id)
          return fail(403, "Samo za prijatelje.");
        const label =
          r.mode === "euro"
            ? r.variant === "classic"
              ? "Euro " + r.total
              : { blitz: "301 Blitz", random: "501 Mix", series: "501 BO3" }[
                  r.variant
                ]
            : r.mode;
        const [, insert] = await db.batch(
          [
            { sql: "DELETE FROM br_rooms WHERE expires<=?", args: [now] },
            {
              sql:
                "INSERT INTO br_rooms(code,state,expires,host_id,invited_id,invite_mode) SELECT ?,?,?,?,?,? WHERE " +
                accepted +
                " AND NOT EXISTS(SELECT 1 FROM br_rooms WHERE version=1 AND ((host_id=? AND invited_id=?) OR (host_id=? AND invited_id=?))) ON CONFLICT DO NOTHING",
              args: [
                code,
                JSON.stringify(r),
                now + 300000,
                profile.id,
                a.target,
                label,
                ...pair(profile.id, a.target),
                profile.id,
                a.target,
                a.target,
                profile.id,
              ],
            },
          ],
          "write",
        );
        if (!insert.rowsAffected)
          return fail(409, "Proveri prijateljstvo i postojeće pozive.");
        return res.status(200).json({ ok: true, code });
      }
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
          sql: "SELECT state,version,host_id,invited_id FROM br_rooms WHERE code=? AND expires>?",
          args: [code, now],
        })
      ).rows[0];
      if (!row) return fail(404, "Soba je istekla ili ne postoji");
      r = JSON.parse(row.state);
      if (row.host_id) {
        if (![row.host_id, row.invited_id].includes(profile.id))
          return fail(403, "Samo za pozvanog prijatelja.");
        if (a.type === "resume" && r.users.includes(profile.id))
          key = r.keys[r.users.indexOf(profile.id)];
        if (a.type === "join" && profile.id !== row.invited_id)
          return fail(403, "Samo za pozvanog prijatelja.");
      }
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
    if (r.game && !r.game.cards) {
      const cards = (
        await db.execute({
          sql: "SELECT id,avatar,country,elo FROM br_users u LEFT JOIN br_identity p ON p.user_id=u.id LEFT JOIN br_ratings t ON t.user_id=u.id AND t.month=? WHERE u.id IN (?,?)",
          args: [r.ranked || competition.dateKey().slice(0, 7), ...r.users],
        })
      ).rows;
      r.game.cards = r.users.map((id) => {
        const card = cards.find((c) => c.id === id);
        return {
          guest: id.startsWith("guest:"),
          avatar: card?.avatar ?? 0,
          country: card?.country,
          elo: card?.elo ?? 1000,
        };
      });
    }
    const wasDone = r.game?.phase === "done";
    const players = r.dataset?.players || P;
    const wasReady=r.game?.phase==="ready";
    if (duel.prepare(r,id,a,now)) {
      if (r.game.mode && r.game.phase !== "done")
        online.act(r.game, id, a, now, r.dataset);
      else if (r.game.phase === "live" && Date.now() >= r.game.until)
        act(r.game, r.game.who, {}, players);
      else if (a.type === "rematch" && r.game.phase === "done") {
        if (r.ranked) return fail(400, "Pokreni novu pretragu");
        if (!r.votes.includes(id)) r.votes.push(id);
        if (r.votes.length === 2) {
          const cards=r.game.cards;
          r.game = gameFor(r, r.game.names);
          if(!r.ranked)r.game.cards=cards;
          delete r.intro;delete r.reactions;
          r.votes = [];
        }
      } else if (!r.game.mode && a.seq === r.game.log.length)
        act(r.game, id, a, players);
    }
    duel.launch(r,wasReady,a,now,players);
    if (r.game?.wins && r.game.phase === "done" && !r.game.counted) {
      const game = r.game,
        diff = game.score[0] - game.score[1];
      if (diff) game.wins[diff < 0 ? 0 : 1]++;
      game.counted = true;
      game.seriesOver = game.wins.includes(2);
    }
    let state = JSON.stringify(r);
    if (row && state !== row.state) {
      const command = {
        sql:
          "UPDATE br_rooms SET state=?,version=version+1,expires=?" +
          (r.game?.phase === "done" ? ",host_id=NULL,invited_id=NULL" : "") +
          " WHERE code=? AND version=?",
        args: [state, expiry, code, row.version],
      };
      const update =
        !r.users.some((uid) => uid.startsWith("guest:")) &&
        !wasDone &&
        r.game?.phase === "done" &&
        r.game.match
          ? await competition.finish(db, command, r)
          : await db.execute(command);
      if (!update.rowsAffected)
        return fail(409, "Potez se promenio, pokušaj ponovo.");
    }
    if (r.game)
      r.users.forEach((uid, i) => {
        if (uid.startsWith("guest:")) r.game.names[i] = guests.label(uid);
      });
    res.status(200).json({
      id,
      key,
      code,
      mode: r.mode || "euro",
      season: r.dataset && statTitle(r.dataset),
      players:
        r.mode === "euro" && a.loaded !== code ? r.dataset?.players : undefined,
      span: r.span,
      game: duel.snapshot(r,id,Date.now()),
      reactions:r.reactions?.map(item=>item?.match===r.game?.match&&now-item.at<4500?item:null),
      direct: !!row?.host_id,
      ranked: !!r.ranked,
      change:
        r.ranked && r.game?.phase === "done"
          ? (
              await db.execute({
                sql: "SELECT delta FROM br_results WHERE user_id=? AND match_id=?",
                args: [profile.id, r.game.match],
              })
            ).rows[0]?.delta
          : undefined,
      voted: r.votes.includes(id),
      now: Date.now(),
    });
  } catch (e) {
    console.error("Room", e.code || e.name);
    return fail(500, "Greška pri povezivanju sa sobom");
  }
};
