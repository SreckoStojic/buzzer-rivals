process.env.TURSO_DATABASE_URL = "file:dev.tmp";
require("node:child_process").execFileSync(process.execPath, ["migrate.cjs"]);
const http = require("http"),
  fs = require("fs"),
  crypto = require("crypto"),
  P = require("./players"),
  { create, act } = require("./engine");
const rooms = new Map(),
  types = {
    svg: "image/svg+xml",
    webmanifest: "application/manifest+json",
    html: "text/html",
    css: "text/css",
    js: "text/javascript",
    png: "image/png",
    woff2: "font/woff2",
  };
const files = [
  "index.html",
  "card-images.js","dashboard.css","dashboard.js","friends.js","friends.css","rounds.js","round-ui.js","rounds.css","picks.js","pick-ui.js","stat-rules.js","seasons.js","arena.js","arena.css","app.js","locale.js",
  "profile.js","crests.js","sw.js",
  "squads.js",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "manifest.webmanifest",
  "flags.js",
  "engine.js","modes.js","online.js",
  "players.js",
  "style.css",
  "hero.png","club-PAR.png","club-RED.png","cross.js","cross-ui.js","cross.css","controls.css","experience.js","results.js","results.css","ux.js","ux.css","duel-ui.js","duel.css","experience.css",
  ...fs.readdirSync(__dirname).filter((f) => f.endsWith(".woff2")),
];
const server = http.createServer(async (req, res) => {
  const send = (data, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  let file = req.url.split("?")[0].slice(1) || "index.html";
  if (files.includes(file)) {
    res.setHeader("Content-Type", types[file.split(".").pop()]);
    return fs
      .createReadStream(__dirname + "/" + file)
      .on("error", () => res.destroy())
      .pipe(res);
  }

  const routes = new Map([
    ["room", "room"],["api/feedback","feedback"],
    ["api/auth", "auth"],["api/overview","overview"],["api/seasons","seasons"],
    ["api/squads", "squads"],
  ]);
  if (!routes.has(file)) return send({}, 404);
  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 12000) return send({}, 413);
    }
    req.body = raw ? JSON.parse(raw) : {};
    req.query = Object.fromEntries(
      new URL(req.url, "http://localhost").searchParams,
    );
    res.status = (n) => {
      res.statusCode = n;
      return res;
    };
    res.json = (data) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
    };
    await require("./api/" + routes.get(file) + ".js")(req, res);
  } catch {
    send({}, 400);
  }
});
server.listen(process.env.PORT || 43241, process.env.HOST || "127.0.0.1");
server.once("listening", () =>
  console.log(
    "Buzzer Rivals http://" +
      server.address().address +
      ":" +
      server.address().port,
  ),
);
module.exports = server;
