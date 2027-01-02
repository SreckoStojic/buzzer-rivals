const assert = require("node:assert/strict"),
  cross = require("./cross");
for (let n = 0; n < 50; n++) {
  const b = cross.board();
  assert.equal(new Set([...b.rows, ...b.cols]).size, 6);
  assert(
    b.legal.every((s, i) =>
      s.some((id) => b.legal.every((a, j) => i === j || !a.includes(id))),
    ),
  );
}
const engine = require("./online.cjs");
assert(!engine.canPlay("cross", [2020, 2023]));
for (let start = 2000; start <= 2022; start++) {
  const span = [start, start + 4];
  assert(engine.canPlay("cross", span));
  const { legal, rows, cols } = engine.create("cross", ["a", "b"], span);
  const history = require("./league.json").history;
  legal.forEach((list, i) => {
    assert(list.length);
    for (const p of list)
      for (const team of [rows[Math.floor(i / 3)], cols[i % 3]])
        assert(
          history[p].some(
            ([c, f, t]) => c === team && f <= span[1] && t >= span[0],
          ),
        );
  });
}
const game = { names: ["A", "CPU"], phase: "live", until: 60000 };
cross.setup(game);
cross.act(game, 0, {}, 60000);
assert.equal(game.until, 120000);
assert.equal(game.who, 1);
assert(!cross.view(game).legal);
process.env.PORT = "43775";
const server = process.env.URL ? null : require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    const errors = [];
    async function open(width) {
      const p = await b.newPage({ viewport: { width, height: 840 } });
      p.on("pageerror", (e) => {
        console.error(e.message);
        errors.push(e.message);
      });
      p.setDefaultTimeout(9500);
      await p.goto(process.env.URL || "http://127.0.0.1:43775", {
        waitUntil: "domcontentloaded",
      });
      await p.waitForSelector(".hero");
      assert(
        !(await p.locator(".gameTag").allTextContents()).some((s) =>
          /^(Novo|New)$/i.test(s),
        ),
      );
      return p;
    }
    async function play(p, cell, name) {
      await p.click('[data-cell="' + cell + '"]');
      await p.fill("#q", name);
      await p.locator("#opts button").first().click();
    }
    for (const width of [390, 320, 1366]) {
      const p = await open(width);
      await p.waitForFunction(
        () =>
          document.querySelectorAll(".derby img").length === 3 &&
          [...document.querySelectorAll(".derby img")].every(
            (i) => i.naturalWidth,
          ),
      );
      await p.locator(".hero").screenshot({
        path: "derby" + width + ".tmp",
        type: "png",
        animations: "disabled",
      });
      await p.click('[onclick="crossSetup()"]');
      if (width < 600) await p.click(".seasonSlide");
      await p.locator("#fromYear").press("End");
      assert.equal(await p.inputValue("#fromYear"), "2022");
      await p.locator("#fromYear").press("Home");
      await p.locator("#toYear").press("Home");
      assert.equal(await p.inputValue("#toYear"), "2004");
      if (width < 600) await p.click("dialog .go");
      await p.click("section .go");
      assert.deepEqual(await p.evaluate(() => soloCross.span), [2000, 2004]);
      await p.waitForSelector("#crossBoard");
      const until = await p.evaluate(() => soloCross.until);
      await p.evaluate(() => document.querySelector('[data-cell="1"]').click());
      assert.equal(await p.evaluate(() => soloCross.until), until);
      await p.keyboard.press("Escape");
      await p.evaluate(() => document.querySelector('[data-cell="0"]').click());
      await p.fill(
        "#q",
        await p.evaluate(() => archivePlayers[soloCross.legal[0][0]][0]),
      );
      await p.locator("#opts button").first().click();
      await p.waitForFunction(() => soloCross.round === 3);
      assert(
        await p.evaluate(
          () =>
            soloCross.hits[0] === 1 &&
            document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({ path: "board" + width + ".tmp", type: "png" });
      await p.close();
      console.log("solo", width);
    }
    if (server) {
      const pages = await Promise.all([open(390), open(1366)]);
      await Promise.all(
        pages.map(async (p, i) => {
          await p.click("#hello button");
          await p.fill("#guestName", "Test " + i);
          await p.click("#guestForm button");
          await p.waitForSelector(".hero");
        }),
      );
      const [host, rival] = pages;
      await host.click("#createRoom");
      await host.click("[data-mode=cross]");
      await host.click(".seasonSlide");
      await host.locator("#fromYear").press("End");
      await host.click("dialog .go");
      await host.click(".modeInfo .go");
      await host.waitForSelector("#invite");
      await rival.click("#joinRoom");
      await rival.fill(
        "#code",
        new URL(await host.inputValue("#invite")).searchParams.get("join"),
      );
      await rival.click("section .go");
      await host.waitForSelector(".tipOff");
      await host.screenshot({
        path: "duel390.tmp",
        type: "png",
        animations: "disabled",
      });
      await Promise.all(pages.map((p) => p.click(".crossGame .go")));
      await Promise.all(
        pages.map((p) =>
          p.waitForFunction(() => g?.phase === "countdown" && !g.rows),
        ),
      );
      await Promise.all(pages.map((p) => p.waitForSelector("#crossBoard")));
      await host.click(".emoteToggle");
      await host.click('[data-signal="0"]');
      await rival.waitForSelector("#reactionToast");
      assert((await rival.textContent("#reactionToast")).includes("🔥"));
      assert.deepEqual(await rival.evaluate(() => g.span), [2022, 2026]);
      const until = await host.evaluate(() => g.until);
      await host.context().setOffline(true);
      await host.waitForSelector("#networkState button");
      await host.context().setOffline(false);
      await host.waitForSelector("#networkState button", { state: "detached" });
      assert.equal(await host.evaluate(() => g.until), until);
      assert.equal(await rival.evaluate(() => g.until), until);
      let round = 0;
      for (const cell of [0, 3, 1, 4, 2]) {
        round++;
        await Promise.all(
          pages.map((p) =>
            p.waitForFunction(
              (n) => g?.round === n && g.phase === "live",
              round,
            ),
          ),
        );
        const active = (await host.evaluate(() => room.id === g.who))
          ? host
          : rival;
        const name = await active.evaluate((j) => {
          const id = league.history.findIndex(
            (h, k) =>
              !g.marks.some((m) => m?.player === k) &&
              h.some(
                (t) =>
                  t[2] >= g.span[0] &&
                  t[1] <= g.span[1] &&
                  t[0] === g.rows[Math.floor(j / 3)],
              ) &&
              h.some(
                (t) =>
                  t[2] >= g.span[0] &&
                  t[1] <= g.span[1] &&
                  t[0] === g.cols[j % 3],
              ),
          );
          return archivePlayers[id][0];
        }, cell);
        await play(active, cell, name);
      }
      await Promise.all(
        pages.map((p) =>
          p.waitForFunction(() => g.phase === "done" && g.line?.length === 3),
        ),
      );
      console.log("duel OK");
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
    server?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
