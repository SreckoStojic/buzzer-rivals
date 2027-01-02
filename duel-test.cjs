const assert = require("node:assert/strict"),
  duel = require("./duel.cjs"),
  online = require("./online.cjs"),
  engine = require("./engine"),
  players = require("./players");
for (const mode of Object.keys(require("./modes"))) {
  const names = ["Ana", "Bob"];
  const game =
    mode === "euro"
      ? { ...engine.create(names, 501), match: "start" }
      : online.create(mode, names);
  const r = { game };
  for (const id of [0, 1]) {
    const a = {
      type: "ready",
      match: game.match,
      intro: true,
      step: 0,
      seq: 0,
    };
    if (duel.prepare(r, id, a, 1000)) online.act(game, id, a, 1000);
    duel.launch(r, true, a, 1000, players);
    if (!id) assert.equal(game.phase, "ready");
  }
  const hidden = duel.snapshot(r, 0, 4799);
  assert.equal(hidden.phase, "countdown");
  assert(!hidden.q && !hidden.rows && !hidden.rounds);
  assert.equal(duel.prepare(r, 0, { type: "answer" }, 4799), false);
  assert.equal(game.until, 4800 + (mode === "cross" ? 60000 : 24000));
  assert(["shot", "live"].includes(duel.snapshot(r, 1, 4800).phase));
  for (const symbol of [99, 1, 2])
    duel.prepare(r, 0, { type: "react", symbol, match: game.match }, 4900);
  assert.equal(r.reactions[0].symbol, 1);
}
console.log("Countdown and reaction limits OK");
process.env.PORT = "43800";
const server = require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    const pages = await Promise.all(
      [320, 390].map(async (width) => {
        const p = await b.newPage({
          viewport: { width, height: 740 },
          hasTouch: true,
          isMobile: true,
        });
        p.setDefaultTimeout(14000);
        p.on("pageerror", (e) => console.log(e.message));
        await p.goto("http://127.0.0.1:43800", {
          waitUntil: "domcontentloaded",
        });
        await p.evaluate(async () => {
          await authReady;
          await authRequest({
            action: "register",
            username: "P" + crypto.randomUUID().slice(0, 8),
            password: crypto.randomUUID(),
          });
          home();
        });
        return p;
      }),
    );
    const [a, d] = pages;
    await a.tap("#createRoom");
    await a.tap(".modeInfo .go");
    await a.waitForSelector("#invite");
    await d.tap("#joinRoom");
    await d.fill("#code", await a.evaluate(() => room.code));
    await d.tap("section .go");
    await Promise.all(pages.map((p) => p.tap(".tipOff .go")));
    await a.waitForSelector("#tipTime");
    await a.waitForFunction(() => g?.phase === "countdown");
    await a.screenshot({ path: "euroIntro.tmp", type: "png" });
    await Promise.all(
      pages.map((p) => p.waitForFunction(() => g?.phase === "live")),
    );
    const active = (await a.evaluate(() => g.who === room.id)) ? a : d;
    const state = await active.evaluate(() => [g.match, g.until, room.id]);
    await active.reload({ waitUntil: "domcontentloaded" });
    await active.waitForSelector("#q");
    assert.deepEqual(
      await active.evaluate(() => [g.match, g.until, room.id]),
      state,
    );
    await active.tap("#q");
    await active.fill("#q", "mar");
    const other = active === a ? d : a;
    await other.tap(".emoteToggle");
    await other.tap("[data-signal='5']");
    await active.waitForSelector("#reactionToast");
    assert.equal(await active.inputValue("#q"), "mar");
    assert(
      await active.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log("Euro 501 reload and uninterrupted input OK");
  } finally {
    await b.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
