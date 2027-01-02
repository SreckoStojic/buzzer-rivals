const fs = require("fs");
if (
  process.env.VERCEL_ENV === "production" ||
  (!process.env.VERCEL && process.env.TURSO_DATABASE_URL)
)
  require("child_process").execFileSync(process.execPath, ["migrate.cjs"], {
    stdio: "inherit",
  });
fs.mkdirSync("dist", { recursive: true });
for (let name of [
  "index.html",
  "style.css",
  "hero.png","club-PAR.png","club-RED.png","cross.js","cross-ui.js","cross.css","controls.css","experience.js","results.js","results.css","ux.js","ux.css","duel-ui.js","duel.css","experience.css",
  "players.js",
  "engine.js","modes.js","online.js",
  "card-images.js","dashboard.css","dashboard.js","friends.js","friends.css","rounds.js","round-ui.js","rounds.css","picks.js","pick-ui.js","stat-rules.js","seasons.js","arena.js","arena.css","app.js","locale.js",
  "profile.js","crests.js","sw.js",
  "squads.js",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "manifest.webmanifest",
  "flags.js",
  ...fs
    .readdirSync(".")
    .filter((x) => x.endsWith(".woff2") || x.endsWith("-LICENSE.txt")),
])
  fs.copyFileSync(name, "dist/" + name);
