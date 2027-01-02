const assert = require("node:assert/strict");
process.env.PORT = "43781";
const server = process.env.URL ? null : require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    for (const width of [320, 390, 768]) {
      const p = await b.newPage({
        viewport: { width, height: 820 },
        isMobile: true,
        hasTouch: true,
      });
      p.setDefaultTimeout(11000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript((w) => {
        if (w === 320) {
          localStorage.brTheme = "light";
          localStorage.brLang = "en";
        }
      }, width);
      await p.goto(process.env.URL || "http://127.0.0.1:43781", {
        waitUntil: "domcontentloaded",
      });
      await p.waitForSelector(".illustrated .cover");
      const snap = async (name) =>
        p.screenshot({
          path: name + width + ".tmp",
          type: "png",
          animations: "disabled",
        });
      await snap("lobby");
      for (const [i, n] of [
        [1, 5],
        [2, 4],
        [3, 7],
        [0, 16],
      ]) {
        await p.locator(".filters button").nth(i).tap();
        assert.equal(await p.locator(".tile:visible").count(), n);
      }
      await p.locator(".filters").evaluate((el) => el.scrollIntoView());
      const c = await p.context().newCDPSession(p);
      for (const [type, x] of [
        ["touchStart", 250],
        ["touchMove", 140],
        ["touchEnd", 0],
      ])
        await c.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: x ? [{ x, y: 145 }] : [],
        });
      await p.waitForSelector(
        ".filters button:nth-child(2)[aria-pressed=true]",
      );
      await p.waitForTimeout(200);
      await p.locator(".filters button").nth(3).tap();
      await p.waitForSelector(
        ".filters button:nth-child(4)[aria-pressed=true]",
      );
      await p.tap("[data-game=cross]");
      await p.tap("section .go");
      await p.tap("[data-cell='0']");
      await p.waitForSelector("#pick.expanded");
      await p.setViewportSize({ width, height: 340 });
      await p.waitForTimeout(320);
      await p.fill("#q", "mar");
      await snap("keyboard");
      const input = await p.locator("#q").boundingBox(),
        opt = await p.locator("#opts button").first().boundingBox();
      assert(input.y > 0 && opt.y + opt.height <= 340);
      await p.tap(".search-context button");
      await p.setViewportSize({ width, height: 820 });
      await p.waitForSelector("#pick:not(.expanded)");
      await p.tap(".focusBtn + .focusBtn");
      await p.waitForSelector("dialog");
      await p.tap(".dismiss");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.deepEqual(errors, []);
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
