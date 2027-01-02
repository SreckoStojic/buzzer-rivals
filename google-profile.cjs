const { randomUUID } = require("node:crypto");
const valid = (name) =>
  typeof name === "string" &&
  /^[_\p{L}0-9]{3,16}$/u.test(name) &&
  !/^Rival_[a-f0-9]{8}$/i.test(name);
async function signIn(q, payload, requested) {
  const sub = payload.sub;
  const existing = await q(
    "SELECT id,username FROM br_users WHERE google_sub=?",
    sub,
  );
  if (existing && !/^Rival_[a-f0-9]{8}$/i.test(existing.username))
    return existing;
  const given = String(payload.given_name || payload.name?.split(/\s/)[0] || "")
    .normalize("NFC")
    .replace(/[^\p{L}0-9_]/gu, "");
  const base =
    requested === undefined ? [...given].slice(0, 16).join("") : requested;
  if (!valid(base)) return null;
  for (let i = 1; i <= 50; i++) {
    const tail = i === 1 ? "" : String(i);
    const name = [...base].slice(0, 16 - tail.length).join("") + tail;
    const profile = existing
      ? await q(
          "UPDATE OR IGNORE br_users SET username=?,normalized=? WHERE id=? AND username=? RETURNING id,username",
          name,
          name.toLowerCase(),
          existing.id,
          existing.username,
        )
      : await q(
          "INSERT OR IGNORE INTO br_users(id,username,normalized,google_sub,created) VALUES(?,?,?,?,?) RETURNING id,username",
          randomUUID(),
          name,
          name.toLowerCase(),
          sub,
          Date.now(),
        );
    if (profile) return profile;
    const concurrent = await q(
      "SELECT id,username FROM br_users WHERE google_sub=?",
      sub,
    );
    if (concurrent && concurrent.username !== existing?.username)
      return concurrent;
    if (requested !== undefined) return null;
  }
  return null;
}
module.exports = { valid, signIn };
