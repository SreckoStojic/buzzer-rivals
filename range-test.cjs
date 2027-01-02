const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const engine = require("./online.cjs");
for (const mode of require("./seasons.js").seasonModes) {
  const span = [2023, 2023];
  assert(engine.canPlay(mode, span));
  const game = engine.create(mode, ["A", "B"], span);
  game.ready = [true, true];
  engine.act(game, 0, {}, 0);
  if (["lineup", "winner", "missing"].includes(mode))
    assert.match(game.q.detail, /2023\/24/);
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 390, 1366]) {
      const p = await b.newPage({ viewport: { width, height: 850 } });
      p.setDefaultTimeout(4000);
      p.on("pageerror", (e) => console.error(e.message));
      await p.goto(
        require("node:url").pathToFileURL(process.cwd() + "/index.html").href,
      );
      await p.click(".tiles .tile:nth-child(2)");
      if(width<=600)await p.click(".seasonSlide");
      const r = await p.locator(".rangeTrack").boundingBox();
      async function drag(a, c) {
        const x = (t) => r.x + 12 + ((r.width - 24) * t) / 26;
        await p.mouse.move(x(a), r.y + 22);
        await p.mouse.down();
        await p.mouse.move(x(c), r.y + 22, { steps: 12 });
        await p.mouse.up();
      }
      await drag(0, 10);
      await drag(26, 21);
      assert.equal(await p.inputValue("#fromYear"), "2010");
      assert.equal(await p.inputValue("#toYear"), "2021");
      if (width === 390)
        await p
          .locator("section")
          .screenshot({ path: "range390.tmp", type: "png" });
      await drag(21, 10);
      await drag(10, 3);
      assert.equal(await p.inputValue("#fromYear"), "2003");
      assert.equal(await p.inputValue("#toYear"), "2010");
      if(width<=600)await p.click(".drawer .go");
      await p.click("#playPeriod");
      await p.waitForSelector("#opts button");
      await p.evaluate(() => setup(1));
      await p.click(".go");
      await p.waitForSelector("#clock");
      await p.click("#opts button:first-child");
      await p.waitForSelector("#clock");
      assert.equal(await p.evaluate(() => g.round), 2);
      console.log("Slider and training", width);
    }
  } finally {
    await b.close();
  }
})();
