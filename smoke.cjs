process.env.PORT = "43761";
const server = process.env.URL ? null : require("./server.cjs");
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const errors = [];
    async function open(width, height, scale) {
      let p = await b.newPage({
        viewport: { width, height },
        deviceScaleFactor: scale,
      });
      p.setDefaultTimeout(5500);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(process.env.URL || "http://127.0.0.1:43761");
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: width + ".tmp",
        type: "jpeg",
        fullPage: true,
      });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      return p;
    }
    let p = await open(1366, 830, 0.6),
      q = await open(390, 844, 1);
    await q.evaluate(() => {
      directory();
      $("#toYear").value = "2000";
      $("#toYear").oninput();
      $("#toYear").onchange();
      if (available.length < 300) throw Error("2000 roster");
      $(".allYears").click();
      $("#q").value = "Bodiroga";
      filterNames();
      $("#opts button").click();
      if (!$("#profile").textContent.includes("Bodiroga"))
        throw Error("profile");
      scoreQuiz();
      $("#start").click();
      choose(true);
      for (let yr = 2000; yr <= 2026; yr++) {
        guess([], 0, "", [yr, yr]);
        if (!$("#opts button")) throw Error("no guesses");
      }

      home();
    });

    if (process.env.URL)
      throw Error("Run profile tests on local test database only");
    for (const x of [p, q]) {
      await x.click("#profileBtn");
      await x.click("#toggle");
      await x.fill(
        "#username",
        "test" + require("crypto").randomBytes(5).toString("hex"),
      );
      await x.fill("#password", require("crypto").randomUUID());
      await x.click("#login .go");
      await x.waitForSelector(".hero");
    }
    for (const width of [320, 390, 1366]) {
      await q.setViewportSize({ width, height: 800 });
      const fit = async () =>
        assert(
          await q.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      await q.click("#profileBtn");
      await q.waitForSelector(".badges");
      await fit();
      await q.click("#passport summary");
      await q.selectOption("#country", "SRB");
      await q.click("#saveIdentity");
      await q.waitForSelector(".identity img");
      await fit();
      if (width === 390)
        await q.screenshot({ path: "passport.tmp", type: "png" });
      await q.locator(".logo:visible, .back:visible").first().click();
      await q.click(".leagueNav button:first-child");
      await q.waitForSelector(".dailyDots");
      for (
        let j = 0;
        j < 5 && (await q.locator("#leaguePanel .duelAnswers").count());
        j++
      ) {
        await fit();
        await q.click(".duelAnswers button:first-child");
        await q.waitForSelector(".dailyDots");
      }
      await q.waitForSelector("#shareDay");
      await q.click(".leagueTabs button:last-child");
      await q.waitForSelector(".leagueTabs + h2");
      await fit();
      await q.click(".leagueTabs button:nth-child(2)");
      await q.waitForSelector(".ladder");
      await fit();
      await q.locator(".logo:visible, .back:visible").first().click();
      console.log("Profile and daily OK", width);
    }
    await q.setViewportSize({ width: 390, height: 844 });
    await p.click("#createRoom");
    await p.click(".go");
    await p.waitForSelector("strong");
    let code = await p.innerText("strong");
    await q.goto(await p.inputValue("#invite"));
    await q.waitForSelector("#code");
    assert.equal(await q.inputValue("#code"), code);
    await q.click(".go");
    await Promise.all([p, q].map((x) => x.waitForSelector(".score")));
    let [a, c] = (await p.locator(".go").count()) ? [p, q] : [q, p];
    await a.click(".go");
    await a.waitForSelector("#q");
    await a.click("#opts button:first-child");
    await c.waitForSelector(".go");
    await c.click(".go");
    await c.waitForSelector("#q");
    await q.screenshot({ path: "duel.tmp", type: "jpeg" });
    await c.click("#opts button:first-child");
    await a.waitForSelector(".go");
    assert.deepEqual(
      await p.locator("strong").allTextContents(),
      await q.locator("strong").allTextContents(),
    );

    await p.locator(".logo:visible, .back:visible").first().click();
    await p.click("#createRoom");
    await p.click('[data-mode="winner"]');
    await p.click(".modeInfo .go");
    await p.waitForSelector("#invite");
    await q.goto(await p.inputValue("#invite"));
    await q.click(".go");
    const both = (fn) => Promise.all([p, q].map(fn));
    await both((x) => x.waitForSelector(".onlineBoard"));
    await both((x) => x.click(".go"));
    await both((x) => x.waitForSelector(".duelAnswers"));
    assert.deepEqual(
      await p.locator(".duelAnswers button").allTextContents(),
      await q.locator(".duelAnswers button").allTextContents(),
    );
    await both((x) => x.click(".duelAnswers button:first-child"));
    await both((x) => x.waitForSelector(".correct", { timeout: 6500 }));
    await p.reload();
    await p.waitForSelector(".onlineBoard");
    console.log("Online quiz OK");

    await both((x) => x.locator(".logo:visible, .back:visible").first().click());
    await q.waitForSelector("#overview progress");
    await q
      .locator(".era")
      .screenshot({ path: "overview390.tmp", type: "png" });
    await q.locator("header").screenshot({ path: "head390.tmp", type: "png" });
    await q.locator(".hero").screenshot({ path: "hero390.tmp", type: "png" });
    await q.click("#language");
    await q.waitForSelector("html[lang=en]");
    assert.equal(
      await q.innerText("#joinRoom").then((s) => s.toLowerCase()),
      "join room",
    );
    await q.locator(".era").screenshot({ path: "enoverview.tmp", type: "png" });
    await both((x) => x.click(".hero .go"));
    await both((x) => x.click('[data-mode="higher"]'));
    await p.click(".modeInfo .go");
    await p.waitForSelector("#cancelSearch");
    await p.waitForTimeout(400);
    await q.click(".modeInfo .go");
    await both((x) => x.waitForSelector(".onlineBoard", { timeout: 10000 }));
    assert.equal(
      await p.evaluate(() => room.code),
      await q.evaluate(() => room.code),
    );
    assert.notEqual(
      await p.evaluate(() => room.id),
      await q.evaluate(() => room.id),
    );
    assert.equal(await q.getAttribute("html", "lang"), "en");
    assert.equal(await p.getAttribute("html", "lang"), "sr-Latn");
    await q.locator("section").screenshot({ path: "enqueue.tmp", type: "png" });
    await q.click(".focusBtn[aria-label]");
    await q.click(".drawer button:nth-child(3)");
    assert.equal(
      await p.evaluate(() => room.code),
      await q.evaluate(() => room.code),
    );
    console.log("Queue OK");
    await q.locator(".logo:visible, .back:visible").first().click();
    await q.click(".extra button:nth-child(2)");
    await q.click("#begin");
    await q.click(".jersey:not(.hit)");
    await q.click("#hint");
    await q.waitForTimeout(350);
    await q.screenshot({ path: "court.tmp", type: "jpeg", fullPage: true });
    await q.evaluate(() => {
      for (let m of [true, false]) {
        lineup(m);
        $("#begin").click();
        $(".jersey:not(.hit)").click();
        $("#hint").click();
        if (document.querySelectorAll(".jersey").length !== 5)
          throw Error("formation");
        $("#give").click();
        $("#next").click();
      }
      for (let m = 0; m < 4; m++) {
        career(m);
        for (let r = 0; r < 5; r++) {
          $("#hint").click();
          choose(0);
          $("#give")?.click();
          $("#next").click();
        }
      }
    });
    await q.evaluate(async () => {
      grid();
      chooseCell(0);
      choose(0);
      guess();
      choose(-1);
      higher();
      choose(true);
      setup(1);
      await start();
      while (g.phase !== "done") {
        if (g.phase !== "live" || !document.querySelector("#q"))
          throw Error("Training should start automatically");
        move("skip");
      }
    });
    await both((x) => x.locator(".logo:visible, .back:visible").first().click());
    await both((x) => x.click(".leagueNav button:nth-child(2)"));
    await both((x) => x.click("#leaguePanel .go"));
    await both((x) => x.waitForSelector(".onlineBoard", { timeout: 10000 }));
    await both((x) => x.click(".go"));
    for (let round = 0; round < 5; round++) {
      await both((x) =>
        x.waitForSelector(".duelAnswers button:enabled", { timeout: 10000 }),
      );
      await both((x) => x.click(".duelAnswers button:first-child"));
      await both((x) =>
        x.waitForSelector(round === 4 ? ".finish" : ".correct", {
          timeout: 9000,
        }),
      );
    }
    await q.locator(".logo:visible, .back:visible").first().click();
    await q.click("#language");
    await q.click(".leagueNav button:last-child");
    await q.waitForSelector(".leagueRow");
    assert(
      await q.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log("Ranked browser match OK");
    for(const mode of ["draft","blind","salary","five","hunter"]){
      await both(x=>x.locator(".logo:visible, .back:visible").first().click());
      await p.click("#createRoom");
      await p.click('[data-mode="'+mode+'"]');
      await p.click(".modeInfo .go");
      await q.goto(await p.inputValue("#invite"));
      await q.click("section .go");
      await both(x=>x.click(".pickBoard .go"));
      await both(x=>x.waitForSelector("[data-pick]"));
      await q.screenshot({path:mode+".tmp",type:"png"});
      for(let round=1;round<=(mode==="draft"?10:5);round++){
        await both(x=>x.waitForFunction(r=>g.round===r,round));
        const active=mode==="draft"?[await p.evaluate(()=>room.id===g.who)?p:q]:[p,q];
        await Promise.all(active.map(x=>x.locator("[data-pick]:enabled").first().click()));
      }
      await both(x=>x.waitForSelector(".pickVerdict"));
      assert.deepEqual(await p.evaluate(()=>g.score),await q.evaluate(()=>g.score));
      assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      console.log(mode,"duel OK");
    }
    assert.deepEqual(errors, []);
    console.log("Chrome OK", code);
  } finally {
    await b.close();
    server?.close();
  }
})();
