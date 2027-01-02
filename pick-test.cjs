const assert = require("node:assert/strict"),
  online = require("./online.cjs");
for (const mode of ["draft", "blind", "salary", "five", "hunter"]) {
  const g = online.create(mode, ["A", "B"]);
  g.ready = [true, true];
  online.act(g, 0, {}, 0);
  while (g.phase !== "done") online.act(g, 0, {}, g.until);
  assert.deepEqual(g.score, [0, 0]);
  assert(g.slots.every((s) => s.every((x) => x !== null)));
}
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    for (const width of [320, 390, 1366]) {
      const p = await b.newPage({ viewport: { width, height: 800 } });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(process.env.URL ? 30000 : 7000);
      for (const mode of process.env.URL
        ? ["salary", "five", "hunter"]
        : ["draft", "blind", "salary", "five", "hunter"]) {
        await p.goto(
          process.env.URL ||
            require("node:url").pathToFileURL(process.cwd() + "/index.html")
              .href,
        );
        await p.click('.tile[onclick*="' + mode + '"]');
        await p.click("section .go");
        await p.waitForSelector("[data-pick]");
        if (width === 390)
          await p.screenshot({ path: mode + "solo.tmp", type: "png" });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        for (let i = 0; i < 5; i++)
          await p.locator("[data-pick]:enabled").first().click();
        await p.waitForSelector(".pickVerdict");
        if (mode === "hunter")
          assert.equal(await p.locator(".nearest").count(), 5);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        assert.deepEqual(errors, []);
        console.log(mode, width, "OK");
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
