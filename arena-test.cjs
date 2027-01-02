const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (let width of [320, 390, 844, 1366]) {
      const p = await b.newPage({ viewport: { width, height: 844 } });
      p.on("pageerror", (e) => console.error(e.message));
      await p.goto(
        require("node:url").pathToFileURL(process.cwd() + "/index.html").href,
      );
      const snap = async (n, sel = "section") => {
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          n + width,
        );
        if (width === 390)
          await p
            .locator(sel)
            .first()
            .screenshot({ path: n + ".tmp", type: "png" });
      };
      await snap("posters", ".tiles");
      await p.evaluate(() => {
        page(searchFace("higher", 501));
      });
      await snap("looking");
      await p.evaluate(() => {
        room = { id: 0, code: "ABCDD1" };
        g = {
          mode: "winner",
          names: ["Aleksandar_12345", "Srecko"],
          phase: "live",
          score: [300, 200],
          hits: [3, 2],
          picked: null,
          answered: [false, true],
          round: 5,
          limit: 5,
          until: Date.now() + 17000,
          q: {
            title: "Ko je pobedio?",
            detail: "2023/24 · 5. kolo",
            choices: ["Partizan", "Crvena zvezda"],
          },
        };
        renderOnline(false);
      });
      await snap("livearena");
      await p.evaluate(() => {
        g.phase = "done";
        g.q.answer = 0;
        g.match = "demo";
        g.award = [100, 0];
        renderOnline(false);
      });
      await snap("arenaend");
      await p.evaluate(() => {
        me = { username: "Aleksandar_12345", id: "example" };
        page(playerCard());
      });
      await snap("profiledemo");
      await p.click("#theme");
      await p.click("#language");
      await snap("lightprofile");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
