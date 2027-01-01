const fs = require("node:fs"),
  { execFileSync } = require("node:child_process");
const league = require("./league.json");
const games = new Map(
  league.games.filter((g) => g[7] != null).map((g) => [g[0] + "-" + g[1], g]),
);
function readBox(file) {
  const raw = fs.readFileSync(file, "utf8").trim();
  if (!raw.startsWith("<ClubsGameStatsModel")) return JSON.parse(raw);
  const json = execFileSync(
    process.platform === "win32" ? "powershell.exe" : "pwsh",
    [
      "-NoProfile",
      "-NonInteractive",
      "-File",
      __dirname + "/xml-box.ps1",
      file,
    ],
    { encoding: "utf8", windowsHide: true },
  );
  return JSON.parse(json);
}
function compact(data, game) {
  return [data.local, data.road].map((team, j) => {
    if (!team?.players?.length) throw Error("empty");
    return team.players.map(({ player, stats }) => {
      if (
        !player?.person?.code ||
        !stats ||
        player.club.code !== game[5 + j] ||
        Number(player.season.year) !== game[0]
      )
        throw Error("mismatch");
      const values = league.fields.map((k) => stats[k] ?? null);
      if (
        !Number.isFinite(stats.points) ||
        !values.every((v) => v === null || Number.isFinite(v))
      )
        throw Error("invalid");
      return [player.person.code, player.dorsal, !!stats.startFive, ...values];
    });
  });
}
function pending(known, cache = new Map()) {
  let rows = [],
    bad = [];
  for (const file of fs.readdirSync(__dirname)) {
    let match = /^box-(\d{4})-(\d+)\.tmp$/.exec(file);
    if (!match) continue;
    let key = match[1] + "-" + match[2],
      game = games.get(key);
    if (!game || known.has(key)) continue;
    let path = __dirname + "/" + file;
    try {
      let stamp = fs.statSync(path).mtimeMs;
      if (cache.get(file) === stamp) {
        bad.push(file);
        continue;
      }
      try {
        rows.push([
          game[0],
          game[1],
          JSON.stringify(compact(readBox(path), game)),
        ]);
      } catch {
        cache.set(file, stamp);
        bad.push(file);
      }
    } catch {
      bad.push(file);
    }
  }
  return { rows, bad };
}
const crypto = require("node:crypto");
async function run(request, cache = new Map()) {
  const keys = new Set((await request([])).known);
  const { rows, bad } = pending(keys, cache);
  let added = 0;
  for (let i = 0; i < rows.length; i += 50)
    added += (await request(rows.slice(i, i + 50))).added;
  const after = rows.length ? new Set((await request([])).known) : keys;
  if (rows.some(([y, n]) => !after.has(y + "-" + n)))
    throw Error("verification");
  return { before: keys.size, added, total: after.size, invalid: bad };
}
function sign(key, rows) {
  const body = JSON.stringify({ at: Date.now(), rows });
  return {
    body,
    headers: {
      "Content-Type": "application/json",
      "x-br-signature": crypto
        .sign(null, Buffer.from(body), key)
        .toString("base64"),
    },
  };
}
module.exports = { pending, run, readBox, sign, compact };
if (require.main === module) {
  process.chdir(__dirname);
  const watch = process.argv.includes("--watch"),
    key = require("./stats-key.cjs")(),
    cache = new Map();
  async function request(rows) {
    const r = await fetch("https://buzzer-rivals.vercel.app/api/stats", {
      method: "POST",
      ...sign(key, rows),
      redirect: "error",
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) throw Error("HTTP " + r.status);
    return r.json();
  }
  let last = "",
    count = 0;
  async function poll() {
    try {
      const files = fs
        .readdirSync(__dirname)
        .filter((f) => /^box-\d+-\d+\.tmp$/.test(f));
      const stamp =
        files.length +
        ":" +
        Math.max(...files.map((f) => fs.statSync(f).mtimeMs));
      if (stamp !== last || ++count >= 30) {
        const result = await run(request, cache);
        console.log(
          JSON.stringify({ time: new Date().toISOString(), ...result }),
        );
        last = stamp;
        count = 0;
      }
    } catch (e) {
      last = "";
      console.error(
        new Date().toISOString(),
        "Sync failed",
        e.message.slice(0, 100),
      );
      if (!watch) process.exitCode = 1;
    } finally {
      if (watch) setTimeout(poll, 30000);
    }
  }
  poll();
}
