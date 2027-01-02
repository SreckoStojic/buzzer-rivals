const online = require("./online.cjs");
const league = require("./league.json");
const dateKey = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
const query =
  (db) =>
  async (sql, ...args) =>
    (await db.execute({ sql, args })).rows;
async function finish(db, update, r) {
  const tx = await db.transaction("write");
  try {
    const result = await tx.execute(update);
    if (!result.rowsAffected) return result;
    const q = query(tx),
      g = r.game,
      season = r.ranked;
    const diff = Math.sign(g.score[0] - g.score[1]) * (g.mode ? 1 : -1);
    let delta = null;
    if (season) {
      const ratings = await q(
        "SELECT user_id,elo FROM br_ratings WHERE month=? AND user_id IN (?,?)",
        season,
        ...r.users,
      );
      const [a, b] = r.users.map(
        (id) => ratings.find((x) => x.user_id === id)?.elo ?? 1000,
      );
      delta = Math.round(
        32 * ((diff + 1) / 2 - 1 / (1 + 10 ** ((b - a) / 400))),
      );
    }
    for (let i = 0; i < 2; i++) {
      const id = r.users[i],
        change = season ? (i ? -delta : delta) : null;
      const plays = g.log?.filter((x) => x.id === i) || [];
      const hits = g.mode
        ? g.hits[i]
        : plays.filter((x) => !x.bust && x.v).length;
      const attempts = g.mode
        ? (g.recap || []).filter((x) => x.attempted[i]).length
        : plays.length;
      await q(
        "INSERT INTO br_results VALUES(?,?,?,?,?,?,?,?,?,?,?)",
        id,
        g.match,
        r.users[1 - i],
        g.mode || "Euro " + g.total,
        g.score[i],
        g.score[1 - i],
        i ? -diff : diff,
        change,
        Date.now(),
        hits,
        attempts,
      );
      if (season)
        await q(
          "INSERT INTO br_ratings VALUES(?,?,?,1) ON CONFLICT(month,user_id) DO UPDATE SET elo=elo+?,games=games+1",
          season,
          id,
          1000 + change,
          change,
        );
    }
    await tx.commit();
    return result;
  } finally {
    tx.close();
  }
}
function generate() {
  return ["career", "winner", "both", "missing", "order"].map((mode) => {
    const g = online.create(mode, ["A", "B"], [2000, 2026]);
    g.ready = [true, true];
    online.act(g, 0, {}, 0);
    return g.q;
  });
}
async function daily(db, id, a, day) {
  const q = query(db);
  const read = async () =>
    (await q("SELECT questions FROM br_daily_set WHERE day=?", day))[0];
  let row = await read();
  if (!row) {
    await q(
      "INSERT OR IGNORE INTO br_daily_set VALUES(?,?)",
      day,
      JSON.stringify(generate()),
    );
    row = await read();
  }
  const questions = JSON.parse(row.questions);
  async function picks() {
    return JSON.parse(
      (
        await q("SELECT picks FROM br_daily WHERE user_id=? AND day=?", id, day)
      )[0]?.picks || "[]",
    );
  }
  let list = await picks();
  const question = questions[list.length];
  if (
    question &&
    a.day === day &&
    a.index === list.length &&
    Number.isInteger(a.choice) &&
    question.choices[a.choice] != null
  ) {
    const next = [...list, a.choice];
    const hits = next.filter((v, i) => v === questions[i].answer).length;
    await q(
      "INSERT INTO br_daily VALUES(?,?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET picks=excluded.picks,hits=excluded.hits WHERE br_daily.picks=?",
      id,
      day,
      JSON.stringify(next),
      hits,
      JSON.stringify(list),
    );
    list = await picks();
  }
  const current = questions[list.length];
  return {
    day,
    question: current && {
      title: current.title,
      detail: current.detail,
      choices: current.choices,
    },
    results: list.map((v, i) => ({
      ok: v === questions[i].answer,
      label: questions[i].choices[questions[i].answer],
    })),
  };
}
async function handle(db, user, a) {
  const q = query(db),
    day = dateKey(),
    month = day.slice(0, 7),
    id = user.id;
  if (a.type === "daily") return daily(db, id, a, day);
  if (a.type === "standings") {
    const byDay = a.daily === true;
    const sql = byDay
      ? "SELECT user_id,hits AS value FROM br_daily WHERE day=? AND json_array_length(picks)=5"
      : "SELECT user_id,elo AS value FROM br_ratings WHERE month=?";
    const rows = await q(
      "WITH scores AS (" +
        sql +
        "), places AS (SELECT user_id,value,rank() OVER (ORDER BY value DESC) AS pos FROM scores) SELECT username,value,pos,(user_id=?) AS mine FROM places JOIN br_users ON id=user_id ORDER BY pos,username LIMIT 50",
      byDay ? day : month,
      id,
    );
    return { rows, period: byDay ? day : month };
  }
  if (a.type === "identity") {
    if (
      !Number.isInteger(a.avatar) ||
      a.avatar < 0 ||
      a.avatar > 7 ||
      typeof a.country !== "string" ||
      !/^([A-Z]{3})?$/.test(a.country) ||
      typeof a.club !== "string" ||
      (a.club && !Object.hasOwn(league.teams, a.club))
    )
      return { error: "Neispravan profil" };
    await q(
      "INSERT OR REPLACE INTO br_identity VALUES(?,?,?,?)",
      id,
      a.club,
      a.country,
      a.avatar,
    );
  }
  const identity = (
    await q("SELECT club,country,avatar FROM br_identity WHERE user_id=?", id)
  )[0];
  const stats = (
    await q(
      "SELECT count(*) games,sum(outcome=1) wins,sum(outcome=-1) losses,sum(hits) hits,sum(attempts) attempts FROM br_results WHERE user_id=?",
      id,
    )
  )[0];
  const best = (
    await q(
      "SELECT mode FROM br_results WHERE user_id=? AND outcome=1 GROUP BY mode ORDER BY count(*) DESC,mode LIMIT 1",
      id,
    )
  )[0]?.mode;
  const recent = await q(
    "SELECT username,mode,score,against,outcome,delta FROM br_results JOIN br_users ON id=opponent WHERE user_id=? ORDER BY played DESC LIMIT 8",
    id,
  );
  const rating = (
    await q(
      "SELECT elo,games FROM br_ratings WHERE user_id=? AND month=?",
      id,
      month,
    )
  )[0];
  const days = await q(
    "SELECT day,hits FROM br_daily WHERE user_id=? AND json_array_length(picks)=5 ORDER BY day DESC",
    id,
  );
  const streak =
    (
      await q(
        "WITH runs AS (SELECT outcome,sum(outcome!=1) OVER(ORDER BY played,match_id) AS grp FROM br_results WHERE user_id=?) SELECT count(*) n FROM runs WHERE outcome=1 GROUP BY grp ORDER BY n DESC LIMIT 1",
        id,
      )
    )[0]?.n || 0;
  let chain = 0,
    t = Date.parse(day) - (days[0]?.day === day ? 0 : 86400000);
  for (const d of days) {
    if (dateKey(t) !== d.day) break;
    chain++;
    t -= 86400000;
  }
  return {
    identity,
    stats,
    best,
    recent,
    rating,
    day,
    chain,
    streak,
    perfect: days.some((x) => x.hits === 5),
    completed: days.length,
    days: days.slice(0, 7),
  };
}
module.exports = { handle, finish, dateKey };
