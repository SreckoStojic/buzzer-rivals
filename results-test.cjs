const assert = require("node:assert/strict");
process.env.PORT = "43808";
const server = process.env.URL ? null : require("./server.cjs");
(async () => {
  const b = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    for (const width of [320, 390, 768, 1366]) {
      const p = await b.newPage({
        viewport: { width, height: 800 },
        hasTouch: width < 800,
      });
      const errors = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.message);
      });
      p.setDefaultTimeout(12000);
      if (width === 320)
        await p.addInitScript(() => {
          localStorage.brTheme = "light";
          localStorage.brLang = "en";
        });
      await p.goto(process.env.URL || "http://127.0.0.1:43808", {
        waitUntil: "domcontentloaded",
      });
      await p.waitForSelector(".tiles");
      async function snap(name) {
        await p.waitForTimeout(370);
        await p.screenshot({
          path: name + width + ".tmp",
          type: "png",
          animations: "disabled",
        });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + " overflow",
        );
      }
      await snap("homeUI");
      if (width < 900)
        assert.equal(await p.locator(".navlink:visible").count(), 0);
      await p.click("[data-game=cross]");
      await p.click("section .go");
      await p.waitForSelector("#crossBoard");
      await p.evaluate(() => {
        clearInterval(loop);
        const game = soloCross;
        const longest = Object.keys(league.teams).sort(
          (a, b) => league.teams[b].length - league.teams[a].length,
        );
        game.cols = longest.slice(0, 3);
        game.rows = longest.slice(3, 6);
        const players = league.names
          .map((name, i) => i)
          .sort((a, b) => league.names[b].length - league.names[a].length);
        [0, 1, 4, 5].forEach(
          (j, i) => (game.marks[j] = { id: i % 2, player: players[i] }),
        );
        drawCross(game);
      });
      await snap("long");
      const boxes = await p
        .locator("[data-cell]")
        .evaluateAll((nodes) =>
          nodes.map((n) => [n.offsetWidth, n.offsetHeight]),
        );
      assert.equal(boxes.length, 9);
      assert(
        boxes.every(
          ([w, h]) => Math.abs(w - h) <= 1 && Math.abs(w - boxes[0][0]) <= 1,
        ),
      );
      assert.equal(
        await p.locator("#crossBoard svg[aria-label=O] circle").count(),
        2,
      );
      await p.locator(".crossClub").first().click();
      await p.waitForSelector("dialog h2");
      await p.click(".dismiss");
      await p.evaluate(() => {
        startCross();
        clearInterval(loop);
        for (const cell of [0, 3, 1, 4, 2]) {
          const game = soloCross;
          clubCross.act(
            game,
            game.who,
            {
              type: "answer",
              index: game.legal[cell].find(
                (i) => !game.marks.some((m) => m?.player === i),
              ),
              cell,
              step: game.step,
            },
            Date.now(),
          );
        }
        drawCross(soloCross);
      });
      await snap("win");
      assert.equal(await p.locator(".solutions details").count(), 9);
      if (width === 390) {
        await p.evaluate(() =>
          Object.defineProperty(navigator, "canShare", {
            value: () => false,
            configurable: true,
          }),
        );
        const download = p.waitForEvent("download");
        await p.click(".saveImage");
        assert.equal((await download).suggestedFilename(), "buzzer-rivals.png");
      }
      await p.evaluate(() => {
        reset();
        statPlayers = P;
        startPicks("salary");
      });
      for (let i = 0; i < 5; i++)
        await p.locator("[data-pick]:enabled").first().click();
      await p.waitForSelector(".resultCard");
      await snap("salaryEnd");
      assert(
        await p.evaluate(() => {
          const best = bestLineup(practicePicks);
          return best.cost <= 100 && best.score >= practicePicks.score[0];
        }),
      );
      await p.evaluate(() => {
        reset();
        startPicks("blind");
      });
      await p.locator(".nextPlayer").dragTo(p.locator("[data-pick]").nth(2));
      await p.waitForFunction(() => practicePicks.slots[0][2] === 0);
      await snap("blindUI");
      if (width === 390 && !process.env.URL) {
        await p.evaluate(() => {
          function check(label) {
            if (
              !document.querySelector(".resultCard") ||
              !document.querySelector(".exportActions .go") ||
              document.documentElement.scrollWidth > innerWidth
            )
              throw Error(label);
          }
          reset();
          statPlayers = P;
          for (let m = 0; m < 4; m++) {
            career(m);
            for (let i = 0; i < 5; i++) {
              $("#give").click();
              if (i < 4) $("#next").click();
            }
            check("career " + m);
          }
          guess();
          for (let i = 0; i < 25; i++) choose(-1);
          check("guess");
          scoreQuiz();
          $("#start").click();
          for (let i = 0; i < 5; i++) {
            choose(true);
            if (i < 4) $("#next").click();
          }
          check("winner");
          grid();
          for (let i = 0; i < 9; i++) {
            document.querySelector(".matrix button:enabled").click();
            $("#opts button").click();
          }
          check("grid");
          setup(1);
          startTraining();
          for (let n = 0; n < 12 && g.phase !== "done"; n++) move("skip");
          check("training");
        });
        for (const missing of [true, false]) {
          await p.evaluate((x) => lineup(x), missing);
          await p.click("#begin");
          await p.click("#give");
          await p.waitForSelector(".resultCard");
        }
      }
      assert.deepEqual(errors, []);
      console.log(width, "OK");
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
