const http = require("http"),
  fs = require("fs"),
  crypto = require("crypto"),
  P = require("./players"),
  { create, act } = require("./engine");
const rooms = new Map(),
  types = {
    html: "text/html",
    css: "text/css",
    js: "text/javascript",
    png: "image/png",
    woff2: "font/woff2",
  };
const files = [
  "index.html",
  "app.js",
  "engine.js",
  "players.js",
  "style.css",
  "hero.png",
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
  if (
    file !== "room" ||
    req.method !== "POST" ||
    req.headers["content-type"] !== "application/json"
  )
    return send({}, 404);
  try {
    let body = "";
    for await (const part of req) {
      body += part;
      if (body.length > 1500) return send({}, 413);
    }
    let a = JSON.parse(body),
      code = a.code,
      r = rooms.get(code),
      key = a.key,
      name =
        String(a.name || "")
          .replace(/[^\p{L}0-9 _-]/gu, "")
          .trim()
          .slice(0, 16) || "Gost";
    if (a.type === "new") {
      if (rooms.size >= 500) return send({ error: "Server je pun." }, 429);
      do {
        code = crypto.randomBytes(3).toString("hex").toUpperCase();
      } while (rooms.has(code));
      key = crypto.randomUUID();
      r = {
        keys: [key],
        name,
        total: [301, 501, 1001].includes(a.total) ? a.total : 501,
      };
      rooms.set(code, r);
    } else if (!r)
      return send({ error: "Soba ne postoji ili je istekla." }, 404);
    if (a.type === "join") {
      if (r.game) return send({ error: "Soba je puna." }, 409);
      key = crypto.randomUUID();
      r.keys.push(key);
      r.game = create([r.name, name], r.total);
    }
    let id = r.keys.indexOf(key);
    if (id < 0) return send({}, 403);
    r.last = Date.now();
    if (r.game) {
      if (r.game.phase === "live" && Date.now() >= r.game.until)
        act(r.game, r.game.who, {}, P);
      else if (a.type === "rematch" && r.game.phase === "done") {
        r.votes ??= new Set();
        r.votes.add(id);
        if (r.votes.size === 2) {
          r.game = create(r.game.names, r.total);
          r.votes = null;
        }
      } else if (a.seq === r.game.log.length) act(r.game, id, a, P);
    }
    send({
      code,
      key,
      id,
      game: r.game,
      now: Date.now(),
      voted: r.votes?.has(id),
    });
  } catch {
    send({ error: "Neispravan zahtev." }, 400);
  }
});
setInterval(() => {
  for (let [c, r] of rooms) if (Date.now() - r.last > 3600000) rooms.delete(c);
}, 60000).unref();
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
