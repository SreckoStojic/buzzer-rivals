const assert = require("node:assert/strict");
process.env.PORT = "43814";
const server = process.env.URL ? null : require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    for (const width of [320, 390, 1366]) {
      const p = await b.newPage({
        viewport: { width, height: 800 },
        hasTouch: width < 800,
      });
      const errors = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.message);
      });
      p.setDefaultTimeout(9000);
      await p.goto(process.env.URL || "http://127.0.0.1:43814", {
        waitUntil: "domcontentloaded",
      });
      await p.waitForSelector(".tiles");
      assert(
        await p.evaluate(() =>
          ["teo", "teodosci", "teodosic milos", "teodosić"].every(
            (q) => playerSearch(byName, q)[0][0] === "Milos Teodosic",
          ),
        ),
      );
      await p.evaluate(() => guess([], 0, "", [2010, 2014]));
      if (width < 800) {
        await p.setViewportSize({ width, height: 330 });
        await p.evaluate(() => {
          document
            .querySelector("#pick")
            .insertAdjacentHTML(
              "beforebegin",
              '<div style="height:400px"></div>',
            );
          window.scrollTo(0, 0);
        });
        await p.click(".thumbSearch");
        await p.fill("#q", "teo");
        await p.waitForSelector(".expanded #opts button");
        await p.waitForFunction(
          () =>
            document.querySelector("#opts button").getBoundingClientRect()
              .bottom <= innerHeight,
        );
        await p.press("#q", "Enter");
        assert(
          await p.evaluate(() =>
            document.activeElement.matches("#opts button"),
          ),
        );
        await p.click(".search-context button");
        await p.setViewportSize({ width, height: 800 });
      }
      await p.click("main>.back");
      await p.click("dialog .go");
      await p.waitForSelector("#q");
      await p.evaluate(() => {
        for (let i = 0; i < 25; i++) choose(-1);
      });
      await p.click(".exportActions .go");
      assert((await p.textContent("section")).includes("2010/11"));
      await p.evaluate(() => {
        setup(1);
        startTraining("blitz", true);
        for (let i = 0; i < 12 && g.phase !== "done"; i++) move("skip");
      });
      await p.click(".exportActions .go");
      assert(await p.evaluate(() => g.variant === "blitz" && g.coach));
      await p.click("main>.back");
      await p.click("dialog button:last-child");
      await p.waitForSelector(".hero");
      assert.deepEqual(errors, []);
      await p.close();
      console.log(width, "ok");
    }
  } finally {
    await b.close();
    server?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
