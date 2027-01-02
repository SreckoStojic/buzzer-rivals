const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (let width of [320, 390, 768, 844, 1366]) {
      const p = await b.newPage({
        viewport: { width, height: width === 844 ? 390 : 844 },
        isMobile: width <= 844,
        hasTouch: width <= 844,
        deviceScaleFactor: width > 600 ? 0.7 : 1,
      });
      p.on("pageerror", (e) => console.error(e.message));
      await p.goto(
        require("node:url").pathToFileURL(process.cwd() + "/index.html").href,
      );
      await p.evaluate(() => document.fonts.ready);
      async function snap(n) {
        const extra = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (extra > 0) throw Error(n + " overflow " + width + ": " + extra);
        if ([390, 1366].includes(width))
          await p.screenshot({
            path: n + width + ".tmp",
            type: "jpeg",
            fullPage: true,
          });
      }
      await p.evaluate(() => {
        lineup(false);
        $("#year").value = "2023";
        $("#year").onchange();
        $("#team").value = "PAR";
        $("#begin").click();
      });
      await p.click('[data-slot="1"]');
      assert.match(await p.innerText("#guide"), /100 bodova/);
      await p.click("#hint");
      assert.match(await p.innerText("#guide"), /80 bodova/);
      await p.click('[data-slot="4"]');
      assert.match(await p.innerText("#guide"), /100 bodova/);
      await p.click('[data-slot="1"]');
      assert.match(await p.innerText("#guide"), /80 bodova/);
      await p.waitForTimeout(280);
      await snap("lineup");
      await p.evaluate(() => {
        setup(1);
        start();
        if (g.phase !== "live" || !document.querySelector("#q"))
          throw Error("Training should start automatically");
      });
      await snap("score");
      await p.fill("#q", "James");
      if (width <= 844) {
        await p.waitForSelector("#pick.expanded");
        await snap("mobileSearch");
        await p.tap(".search-context button");
        assert.equal(await p.locator("#pick.expanded").count(), 0);
      }
      const k = await p.inputValue("#category");
      await p.evaluate(() => move("bonus"));
      assert.equal(await p.inputValue("#q"), "James");
      assert.equal(await p.inputValue("#category"), k);
      await p.evaluate(() => {
        guess();
      });
      await snap("guess");
      await p.evaluate(() => {
        grid();
      });
      await snap("grid");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
