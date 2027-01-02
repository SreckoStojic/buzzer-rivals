// Build a lookup of official roster image references from the local archive.
const ids = require("./league.json").ids;
const fs = require("node:fs"),
  photos = {};
for (let year = 2000; year <= 2026; year++) {
  const entries = JSON.parse(fs.readFileSync("season" + year + ".tmp")).data;
  for (const r of entries) {
    if (r.type !== "J" || !r.images?.headshot) continue;
    const url = new URL(r.images.headshot);
    if (
      url.protocol === "https:" &&
      ["media-cdn.incrowdsports.com", "media-cdn.cortextech.io"].includes(
        url.host,
      )
    )
      photos[[year, r.club.code, ids.indexOf(r.person.code)].join(":")] =
        url.href;
  }
}
fs.writeFileSync(
  "card-images.js",
  "const playerImages=" + JSON.stringify(photos) + ";\n",
);
