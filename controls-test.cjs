const assert = require("node:assert/strict");
process.env.PORT = "43778";
const server = process.env.URL ? null : require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    for (const width of [320, 390, 768, 1024, 1366]) {
      const mobile = width < 800;
      const p = await b.newPage({
        viewport: { width, height: 880 },
        hasTouch: mobile,
      });
      p.setDefaultTimeout(12000);
      if (width === 320 || width === 768)
        await p.addInitScript(() => (localStorage.brLang = "en"));
      await p.goto(process.env.URL || "http://127.0.0.1:43778", {
        waitUntil: "domcontentloaded",
      });
      await p.waitForSelector(".derby.loaded");
      await p.waitForFunction(() =>
        [...document.querySelectorAll(".derby img")].every(
          (i) => i.naturalWidth,
        ),
      );
      assert.deepEqual(
        await p
          .locator(".tiles .tile")
          .evaluateAll((cards) => cards.slice(0, 4).map((c) => c.dataset.game)),
        ["cross", "draft", "blind", "salary"],
      );
      assert.equal(await p.locator(".tile svg.poster").count(), 16);
      assert.equal(await p.locator(".tile svg.poster:visible").count(), 16);
      if (width === 320 || width === 390 || width === 1366)
        await p.locator(".tiles").screenshot({
          path: "tiles" + width + ".tmp",
          type: "png",
          animations: "disabled",
        });
      if (width <= 720) {
        await p.screenshot({
          path: "system" + width + ".tmp",
          type: "png",
          animations: "disabled",
        });
        assert(
          await p.evaluate(() =>
            [
              ...document.querySelectorAll(
                "header button,.filters button,#dock button,.hero button",
              ),
            ].every(
              (b) =>
                !b.offsetWidth || (b.offsetHeight >= 44 && b.offsetWidth >= 44),
            ),
          ),
        );
      }
      const hero = p.locator(".hero"),
        btn = hero.locator(".go");
      await hero.screenshot({
        path: "controls" + width + ".tmp",
        type: "png",
        animations: "disabled",
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.evaluate(
        () => (document.documentElement.dataset.theme = "light"),
      );
      if (width === 1366)
        await p.locator(".tiles").screenshot({
          path: "lightIcons.tmp",
          type: "png",
          animations: "disabled",
        });
      await btn.focus();
      assert.equal(
        await btn.evaluate((el) => getComputedStyle(el).outlineStyle),
        "solid",
      );
      await btn.hover();
      await p.mouse.down();
      await p.waitForTimeout(110);
      assert(
        Number(await btn.evaluate((el) => getComputedStyle(el).scale)) < 1,
      );
      await p.mouse.move(1, 1);
      await p.mouse.up();
      await p.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(
        await btn.evaluate((el) => getComputedStyle(el).transitionDuration),
        "0s",
      );
      if (mobile) await p.locator(".fav").first().tap();
      else await p.locator(".fav").first().click();
      await p.waitForSelector(".fav[aria-pressed=true]");
      assert(await p.isVisible("[data-game=cross] .fav[aria-pressed=true]"));
      await p.evaluate(async () => {
        googleClient = "test";
        loadGoogle = async () => ({
          renderButton(slot, opts) {
            slot.dataset.googleTheme = opts.theme;
          },
        });
        await account();
      });
      await p.waitForSelector("#google[data-google-theme=outline]", {
        state: "attached",
      });
      await p.evaluate(() => applyTheme(false));
      await p.waitForSelector("#google[data-google-theme=filled_black]", {
        state: "attached",
      });
      console.log(width, "ok");
      await p.close();
    }
  } finally {
    await b.close();
    server?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
