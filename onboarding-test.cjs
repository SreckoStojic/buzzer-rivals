const assert = require("node:assert/strict");
process.env.PORT = "43817";
const server = process.env.URL ? null : require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    for (const width of [320, 390, 1366]) {
      const p = await b.newPage({
        viewport: { width, height: 810 },
        hasTouch: width < 800,
      });
      p.setDefaultTimeout(6000);
      p.on("pageerror", (e) => console.error(e.message));
      if (width === 320)
        await p.addInitScript(() => (localStorage.brLang = "en"));
      await p.goto(process.env.URL || "http://127.0.0.1:43817", {
        waitUntil: "domcontentloaded",
      });
      await p.click(".tiles [data-game=cross]");
      await p.waitForSelector(".guide[open]");
      await p.click(".guide button");
      await p.evaluate(() => crossSetup());
      assert.equal(await p.locator(".guide[open]").count(), 0);
      await p.click("section .go");
      await p.click(".rulesHelp");
      await p.waitForSelector("dialog.moveHelp .sampleMove");
      await p.click(".moveHelp .dismiss");
      await p.evaluate(() => {
        home();
        onlineMenu(false);
      });
      for (const mode of await p.evaluate(() => Object.keys(duelModes))) {
        await p.locator('[data-mode="' + mode + '"]').click();
        assert.equal(await p.locator(".guide .sampleMove span").count(), 3);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          mode,
        );
      }
      console.log(width, "OK");
      await p.close();
    }
  } finally {
    await b.close();
    server?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
