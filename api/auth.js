const { randomBytes, randomUUID, timingSafeEqual } = require("node:crypto");
const scrypt = require("node:util").promisify(require("node:crypto").scrypt);
const { user, hash, setCookie, token } = require("../session.cjs");
const derive = (p, s) =>
  scrypt(p, s, 64, { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 });
let db, verifier;
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const fail = (status, error) => res.status(status).json({ error });
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  try {
    db ??= require("../db.cjs")();
    if (req.method === "GET")
      return res.status(200).json({ profile: await user(req, db), clientId });
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json" ||
      (req.headers["sec-fetch-site"] &&
        req.headers["sec-fetch-site"] !== "same-origin")
    )
      return fail(403, "Neispravan zahtev");
    if (
      process.env.VERCEL &&
      req.headers.origin !== "https://" + req.headers.host
    )
      return fail(403, "Neispravan izvor");
    const { action, username, password, credential } = req.body || {};
    const q = async (sql, ...args) => (await db.execute({ sql, args })).rows[0];
    const now = Date.now();
    if (action === "logout") {
      if (token(req))
        await q("DELETE FROM br_sessions WHERE digest=?", hash(token(req)));
      setCookie(res, "", 0);
      return res.status(200).json({ profile: null });
    }
    if (!["login", "register", "google"].includes(action))
      return fail(400, "Pogrešna akcija");
    const ip = req.headers["x-real-ip"] || req.socket?.remoteAddress || "local";
    const limit = await q(
      "INSERT INTO br_login_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits",
      hash(ip + ":" + Math.floor(now / 600000)),
      now + 600000,
    );
    if (limit.hits > 25) return fail(429, "Previše pokušaja. Pokušaj kasnije.");
    let profile;
    if (action === "google") {
      if (
        !clientId ||
        typeof credential !== "string" ||
        credential.length > 8000
      )
        return fail(400, "Google prijava nije dostupna.");
      const { OAuth2Client } = require("google-auth-library");
      verifier ??= new OAuth2Client(clientId);
      let sub;
      try {
        sub = (
          await verifier.verifyIdToken({
            idToken: credential,
            audience: clientId,
          })
        ).getPayload().sub;
      } catch {}
      if (!sub) return fail(401, "Google nije potvrdio prijavu.");
      profile = await q(
        "SELECT id, username FROM br_users WHERE google_sub=?",
        sub,
      );
      if (!profile) {
        const name = "Rival_" + randomBytes(4).toString("hex");
        await q(
          "INSERT INTO br_users(id,username,normalized,google_sub,created) VALUES(?,?,?,?,?) ON CONFLICT(google_sub) DO NOTHING",
          randomUUID(),
          name,
          name.toLowerCase(),
          sub,
          now,
        );
        profile = await q(
          "SELECT id,username FROM br_users WHERE google_sub=?",
          sub,
        );
      }
    } else {
      if (
        typeof username !== "string" ||
        !/^[_\p{L}0-9]{3,16}$/u.test(username) ||
        typeof password !== "string" ||
        password.length > 128 ||
        password.length < 12
      )
        return fail(
          400,
          "Koristi 3–16 slova, brojeva ili _ i lozinku od 12 do 128 znakova.",
        );
      const normalized = username.normalize("NFC").toLowerCase();
      if (action === "register") {
        const salt = randomBytes(16).toString("hex"),
          passhash =
            salt + ":" + (await derive(password, salt)).toString("hex");
        profile = await q(
          "INSERT INTO br_users(id,username,normalized,passhash,created) VALUES(?,?,?,?,?) ON CONFLICT(normalized) DO NOTHING RETURNING id,username",
          randomUUID(),
          username,
          normalized,
          passhash,
          now,
        );
        if (!profile) return fail(409, "Izaberi drugo korisničko ime.");
      } else {
        let u = await q(
          "SELECT id,username,passhash FROM br_users WHERE normalized=?",
          normalized,
        );
        let [salt, stored] = (
          u?.passhash || "00000000000000000000000000000000:"
        ).split(":");
        const digest = await derive(password, salt);
        if (!stored || !timingSafeEqual(digest, Buffer.from(stored, "hex")))
          return fail(401, "Pogrešno korisničko ime ili lozinka.");
        profile = { id: u.id, username: u.username };
      }
    }
    const session = randomBytes(32).toString("hex"),
      ttl = 30 * 86400;
    await db.batch(
      [
        {
          sql: "DELETE FROM br_sessions WHERE expires<=? OR digest=?",
          args: [now, hash(token(req) || "")],
        },
        { sql: "DELETE FROM br_login_limits WHERE expires<=?", args: [now] },
        {
          sql: "INSERT INTO br_sessions VALUES(?,?,?)",
          args: [hash(session), profile.id, now + ttl * 1000],
        },
      ],
      "write",
    );
    setCookie(res, session, ttl);
    return res.status(200).json({ profile });
  } catch (e) {
    console.error("Auth", e.code || e.name);
    return fail(500, "Prijava trenutno nije dostupna.");
  }
};
