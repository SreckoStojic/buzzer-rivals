const fs = require("fs");
const codes =
  "ALB:al ALG:dz AND:ad ANG:ao ARG:ar AUS:au AUT:at BAH:bs BEL:be BIH:ba BIZ:bz BLR:by BRA:br BUL:bg BUR:bf CAF:cf CAN:ca CGO:cg CHA:td CHI:cl CHN:cn CIV:ci CMR:cm COD:cd COL:co CPV:cv CRO:hr CUB:cu CYP:cy CZE:cz DEN:dk DOM:do ENG:gb-eng ESP:es EST:ee FIN:fi FRA:fr GAB:ga GBR:gb GEO:ge GER:de GHA:gh GRE:gr GUI:gn HUN:hu IRI:ir IRL:ie ISL:is ISR:il ITA:it IVO:ci JAM:jm LAT:lv LTU:lt LUX:lu MEX:mx MKD:mk MLI:ml MNE:me NED:nl NGR:ng NIG:ne NZL:nz PAN:pa POL:pl POR:pt PUR:pr ROU:ro RUS:ru SEN:sn SEY:sc SLE:sl SLO:si SRB:rs SSD:ss SUI:ch SVK:sk SWE:se TRI:tt TUN:tn TUR:tr UK:gb UKR:ua URU:uy USA:us VEN:ve ZAI:cd";
const names = new Intl.DisplayNames("sr-Latn", { type: "region" });
const flags = {};
for (let item of codes.split(" ")) {
  const [code, iso] = item.split(":");
  const src = fs.readFileSync(
    "node_modules/flag-icons/flags/4x3/" + iso + ".svg",
  );
  flags[code] = [
    iso === "gb-eng" ? "Engleska" : names.of(iso.toUpperCase()),
    "data:image/svg+xml;base64," + src.toString("base64"),
  ];
}
for (let [, , code] of require("./league.json").bio)
  if (code && code !== "NAT" && !flags[code.trim()]) throw Error(code);
fs.writeFileSync("flags.js", "const playerFlags=" + JSON.stringify(flags));
fs.copyFileSync("node_modules/flag-icons/LICENSE", "flags-LICENSE.txt");
