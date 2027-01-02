const assert = require("node:assert/strict");
process.env.PORT = "43767";
const server = process.env.URL ? null : require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    for (const width of [320, 390, 1366]) {
      const p = await b.newPage({ viewport: { width, height: 840 } });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(8000);
      await p.goto(process.env.URL || "http://127.0.0.1:43767");
      await p.waitForSelector(".fav");
      await p.locator(".fav").first().click();
      await p.waitForSelector("#shortcuts button");
      if (width === 390) await p.click("#theme");
      await p.click("#hello button");
      await p.fill("#guestName", "Čika 23");
      await p.click("#guestForm button");
      await p.waitForSelector(".hero");
      assert.equal(await p.innerText("#profileBtn"), "Čika 23");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width === 390)
        await p.screenshot({ path: "lightguest.tmp", type: "png" });
      if (width < 720) {
        await p.click("#dock [data-tab=duel]");
        await p.click(".drawer .dismiss");
      }
      await p.click('.tile[onclick*="blind"]');
      if (width < 600) {
        await p.click(".seasonSlide");
        await p.click(".drawer .go");
      }
      await p.click("section .go");
      await p.waitForSelector(".blindSlots");
      assert(!(await p.isVisible("#dock")));
      for (let i = 0; i < 5; i++)
        await p.locator("[data-pick]:enabled").first().click();
      await p.waitForSelector(".pickVerdict");
      assert(
        await p.evaluate(
          () =>
            ![
              JSON.stringify(localStorage),
              JSON.stringify(sessionStorage),
            ].some((v) => v.includes("Čika 23")),
        ),
      );
      await p.click(".back");
      await p.click(".leagueNav button:nth-child(2)");
      await p.waitForSelector("#login");
      assert(!(await p.isVisible("#guestForm")));
      await p.reload();
      await p.waitForSelector(".hero");
      assert(!(await p.evaluate(() => me)));
      assert.deepEqual(errors, []);
      console.log("Guest OK", width);
      await p.close();
    }
  } finally {
    await b.close();
    server?.close();
  }
})();
