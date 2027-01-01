const fs = require("fs"),
  db = require("./db.cjs")(),
  hash = (s) => require("crypto").createHash("sha256").update(s).digest("hex");
async function sync(part, table, columns, rows) {
  const sum = hash(JSON.stringify(rows));
  let old = await db.execute({
    sql: "SELECT hash FROM br_imports WHERE part=?",
    args: [part],
  });
  if (old.rows[0]?.hash === sum) return;
  const commands = [];
  for (let i = 0; i < rows.length; i += 125) {
    const values = rows.slice(i, i + 125);
    commands.push({
      sql:
        "INSERT INTO " +
        table +
        "(" +
        columns.join(",") +
        ") VALUES " +
        values
          .map((row) => "(" + row.map(() => "?").join(",") + ")")
          .join(",") +
        " ON CONFLICT DO UPDATE SET " +
        columns.map((c) => c + "=excluded." + c).join(","),
      args: values.flat(),
    });
  }
  commands.push({
    sql: "INSERT INTO br_imports VALUES (?,?) ON CONFLICT(part) DO UPDATE SET hash=excluded.hash",
    args: [part, sum],
  });
  await db.batch(commands, "write");
  console.log("Synced", part, rows.length);
}
async function run() {
  await db.execute(
    "CREATE TABLE IF NOT EXISTS br_migrations(version TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT DEFAULT CURRENT_TIMESTAMP)",
  );
  for (let version of fs
    .readdirSync("migrations")
    .filter((s) => /^\d+.*\.sql$/.test(s))
    .sort()) {
    let sql = fs
        .readFileSync("migrations/" + version, "utf8")
        .replaceAll("\r", ""),
      digest = hash(sql);
    let row = (
      await db.execute({
        sql: "SELECT checksum FROM br_migrations WHERE version=?",
        args: [version],
      })
    ).rows[0];
    if (row) {
      if (row.checksum !== digest) throw Error("Changed migration " + version);
      continue;
    }
    await db.batch(
      [
        ...sql.split(";").filter((x) => x.trim()),
        {
          sql: "INSERT INTO br_migrations(version,checksum) VALUES(?,?)",
          args: [version, digest],
        },
      ],
      "write",
    );
    console.log("Applied", version);
  }
  const d = require("./league.json");
  await sync("clubs", "br_clubs", ["code", "name"], Object.entries(d.teams));
  await sync(
    "players",
    "br_players",
    ["code", "name", "bio", "career"],
    d.names.map((name, i) => [
      d.ids[i],
      name,
      JSON.stringify(d.bio[i]),
      JSON.stringify(d.history[i]),
    ]),
  );
  await sync(
    "rosters",
    "br_seasons",
    ["year", "rosters"],
    Object.entries(d.rosters).map(([y, v]) => [+y, JSON.stringify(v)]),
  );
  await sync(
    "games",
    "br_games",
    ["season", "game", "details"],
    d.games.map(([y, n, ...v]) => [y, n, JSON.stringify(v)]),
  );
  for (let [y, boxes] of Object.entries(d.boxes))
    await sync(
      "stats" + y,
      "br_stats",
      ["season", "game", "box"],
      Object.entries(boxes).map(([n, v]) => [+y, +n, JSON.stringify(v)]),
    );
  for (let table of ["br_migrations", "br_players", "br_games", "br_stats"])
    console.log(
      table,
      (await db.execute("SELECT COUNT(*) AS n FROM " + table)).rows[0].n,
    );
}
run()
  .catch((err) => {
    console.error("Migration failed", err.code || err.name);
    process.exitCode = 1;
  })
  .finally(() => db.close());
