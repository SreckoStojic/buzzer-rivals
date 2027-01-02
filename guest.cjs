const { hash } = require("./session.cjs");
// Nicknames are kept only in process memory. Room snapshots use a generic label.
const live = new Map();
function guest(a) {
  const { key, name } = a.guest || {};
  if (
    typeof key !== "string" ||
    !/^[0-9a-f-]{36}$/.test(key) ||
    typeof name !== "string" ||
    !/^[-_\p{L}\p{N} ]{1,16}$/u.test(name) ||
    !name.trim()
  )
    return null;
  const id = "guest:" + hash(key);
  const now = Date.now();
  if (live.size >= 1024) live.delete(live.keys().next().value);
  live.set(id, { name: name.trim(), until: now + 90000 });
  return { id, username: "Gost" };
}
function label(id) {
  const entry = live.get(id);
  return entry && entry.until > Date.now() ? entry.name + " · Gost" : "Gost";
}
const timer = setInterval(() => {
  for (const [id, s] of live) if (s.until <= Date.now()) live.delete(id);
}, 90000);
timer.unref();
module.exports = { guest, label };
