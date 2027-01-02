// Room-only metadata stays outside the game state and its ranking calculations.
function prepare(r, id, a, now) {
  const game = r.game;
  if (!game) return false;
  if (a.match !== undefined && a.match !== game.match) return false;
  if (a.type === "react") {
    if (
      a.match === game.match &&
      Number.isInteger(a.symbol) &&
      a.symbol >= 0 &&
      a.symbol < 6
    ) {
      r.reactions ??= [null, null];
      if (!r.reactions[id] || now - r.reactions[id].at >= 2200)
        r.reactions[id] = { at: now, symbol: a.symbol, match: game.match };
    }
    return false;
  }
  if (r.intro?.match === game.match && now < r.intro.at) return false;
  if (
    !game.mode &&
    game.phase === "ready" &&
    !game.log.length &&
    a.type === "ready" &&
    (a.intro || game.ready)
  ) {
    if (!a.intro || a.match !== game.match || a.seq !== 0) return false;
    game.ready ??= [false, false];
    game.ready[id] = true;
    return false;
  }
  return true;
}
function launch(r, wasReady, a, now, players) {
  const game = r.game;
  if (
    !wasReady ||
    !game ||
    a.type !== "ready" ||
    !a.intro ||
    a.match !== game.match
  )
    return;
  if (
    !game.mode &&
    game.ready?.every(Boolean) &&
    !game.log.length &&
    game.phase === "ready"
  ) {
    require("./engine").act(game, game.who, { type: "ready" }, players, now);
    delete game.ready;
  }
  if (!["live", "shot"].includes(game.phase)) return;
  r.intro = { match: game.match, at: now + 3800 };
  game.until += 3800;
}
function snapshot(r, id, now) {
  const game = r.game;
  if (!game) return game;
  if (r.intro?.match === game.match && now < r.intro.at)
    return {
      phase: "countdown",
      match: game.match,
      names: game.names,
      cards: game.cards,
      mode: game.mode,
      at: r.intro.at,
      log: [],
    };
  return game.mode ? require("./online.cjs").view(game, id) : game;
}
module.exports = { prepare, launch, snapshot };
