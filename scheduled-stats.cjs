const fs = require("node:fs");
const { setTimeout: sleep } = require("node:timers/promises");
const { compact, readBox } = require("./sync-stats.cjs");
const endpoint = "https://buzzer-rivals.vercel.app/api/stats";
async function request(rows) {
  const url = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set("audience", endpoint);
  const token = await fetch(url, {
    headers: {
      Authorization: "Bearer " + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN,
    },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!token.ok) throw Error("OIDC " + token.status);
  const { value } = await token.json();
  const r = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + value,
    },
    body: JSON.stringify({ at: Date.now(), rows }),
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw Error("Stats API " + r.status);
  return r.json();
}
async function run() {
  const known = new Set((await request([])).known);
  const games = require("./league.json").games.filter(
    ([y, n, , , , , , score]) => score != null && !known.has(y + "-" + n),
  );
  console.log("Already stored", known.size, "remaining", games.length);
  let rows = [],
    added = 0,
    skipped = 0;
  async function flush() {
    if (!rows.length) return;
    added += (await request(rows)).added;
    console.log("Inserted", added);
    rows = [];
  }
  // Rotate through gaps so missing box scores cannot block subsequent games.
  const offset = games.length
    ? (Number(process.env.GITHUB_RUN_NUMBER) * 50) % games.length
    : 0;
  const batch = games.slice(offset).concat(games.slice(0, offset)).slice(0, 50);
  for (const game of batch) {
    const [y, n] = game;
    const file = require("node:path").join(require("node:os").tmpdir(),require("node:crypto").randomUUID()+".tmp");
    try {
      const response = await fetch(
        "https://api-live.euroleague.net/v2/competitions/E/seasons/E" +
          y +
          "/games/" +
          n +
          "/stats",
        {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(15000),
          redirect: "error",
        },
      );
      if (!response.ok && response.status !== 404) {
        console.log("Source paused", response.status);
        const retry = response.headers.get("retry-after");
        const seconds =
          Number(retry) || Math.ceil((Date.parse(retry) - Date.now()) / 1000);
        await flush();
        if (seconds > 900)
          console.warn("::warning::Long Retry-After from source", seconds);
        throw Error("Source unavailable " + response.status);
      }
      if (response.ok) {
        fs.writeFileSync(file, await response.text());
        rows.push([y, n, JSON.stringify(compact(readBox(file), game))]);
      } else skipped++;
    } catch (e) {
      if (!fs.existsSync(file)) {
        await flush();
        throw e;
      }
      console.log("Incomplete game", y, n);
      skipped++;
    } finally {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    if (rows.length >= 10) await flush();
    await sleep(4000);
  }
  await flush();
  console.log("Skipped", skipped);
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
