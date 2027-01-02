const statModes = ["euro", "higher", "grid", "basket", "quick","draft","blind","salary","five","hunter"];
// Each selected team has three distinct players above all three thresholds.
function gridRules(players, day = Math.floor(Date.now() / 86400000)) {
  const clubs = [...new Set(players.flatMap((p) => p[1]))].sort();
  const candidates = clubs
    .map((c) => [
      c,
      players
        .filter((p) => p[1].length === 1 && p[1][0] === c)
        .sort((a, b) => b[3] - a[3]),
    ])
    .filter(([, ps]) => ps.length >= 3 && ps[2][3] > 0);
  if (candidates.length < 3) return null;
  const start = day % candidates.length;
  const selected = candidates.concat(candidates).slice(start, start + 3);
  const cols = [];
  for (const [k, cap] of [
    [3, 150],
    [4, 60],
    [5, 30],
    [6, 15],
    [7, 10],
    [10, 20],
  ]) {
    const min = Math.min(
      cap,
      ...selected.map(([, ps]) => ps.map((p) => p[k]).sort((a, b) => b - a)[2]),
    );
    if (min > 0) cols.push([k, min]);
  }
  if (cols.length < 3) return null;
  return {
    teams: selected.map(([c]) => c),
    cols: cols.concat(cols).slice(day % cols.length, (day % cols.length) + 3),
  };
}
function statTitle(data) {
  return (
    "Evroliga · " +
    data.year +
    "/" +
    String(data.year + 1).slice(-2) +
    " · Regularna sezona · " +
    data.count +
    "/" +
    data.total +
    " utakmica"
  );
}
if (typeof module !== "undefined")
  module.exports = { statModes, gridRules, statTitle };
