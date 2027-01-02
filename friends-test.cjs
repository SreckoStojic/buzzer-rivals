const assert = require("node:assert/strict");
process.env.PORT = "43771";
const server = require("./server.cjs");
const { randomBytes } = require("crypto");
(async () => {
  const browser = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    const errors = [];
    async function member(width) {
      const p = await browser.newPage({ viewport: { width, height: 820 } });
      p.setDefaultTimeout(8500);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("http://127.0.0.1:43771");
      await p.click("#profileBtn");
      await p.click("#toggle");
      await p.fill("#username", "Buzzer" + randomBytes(5).toString("hex"));
      await p.fill("#password", randomBytes(16).toString("hex"));
      await p.click("#login .go");
      await p.waitForSelector("#friendHome");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      return p;
    }
    const [a, b, c] = await Promise.all([
      member(390),
      member(320),
      member(1366),
    ]);
    const send = (p, data) =>
      p.evaluate(async (data) => {
        const res = await fetch("/room", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        return { status: res.status, data: await res.json() };
      }, data);
    const [alice, bob] = await Promise.all(
      [a, b].map((p) => p.evaluate(() => me)),
    );
    await a.click("#friendHome");
    await a.fill("#socialSearch input", bob.username);
    await a.click("#socialSearch button");
    await a.click("[data-social=request]");
    await a.waitForSelector("#socialNotice:not(:empty)");
    assert.equal(
      (await send(a, { type: "friends", action: "accept", peer: bob.id }))
        .status,
      409,
    );
    await b.evaluate(() => checkFriends());
    await b.click("#friendHome");
    await b.click("[data-pane=requests]");
    await b.click("[data-social=accept]");
    await b.waitForSelector("[data-social=challenge]");
    await a.evaluate(() => refreshSocial());
    await a.waitForSelector(".friendFace .live");
    await b.screenshot({ path: "friends320.tmp", type: "png" });
    await a.click("[data-social=challenge]");
    await a.click('[data-mode="blind"]');
    await a.click(".modeInfo .go");
    await a.waitForSelector(".matching");
    const code = await a.evaluate(() => room.code);
    assert.equal((await send(c, { type: "join", code })).status, 403);
    assert.equal((await send(c, { type: "resume", code })).status, 403);
    assert.equal(
      (await send(c, { type: "new", mode: "career", target: bob.id })).status,
      409,
    );
    await b.evaluate(() => refreshSocial());
    await b.waitForSelector("[data-social=join]");
    await b.screenshot({ path: "invite320.tmp", type: "png" });
    assert.equal(await b.locator("[data-social=challenge]").count(), 0);
    assert(
      await b.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await b.click("[data-social=join]");
    const both = (fn) => Promise.all([a, b].map(fn));
    await both((p) => p.click(".pickBoard .go"));
    for (let n = 1; n <= 5; n++) {
      await both((p) => p.waitForFunction((n) => g?.round === n, n));
      await both((p) => p.locator("[data-pick]:enabled").first().click());
    }
    await both((p) => p.waitForSelector(".pickVerdict"));
    assert.equal(
      (await send(a, { type: "friends", action: "history", peer: bob.id })).data
        .totals.games,
      1,
    );
    await b.click(".back");
    await b.click("#friendHome");
    await b.click("[data-social=history]");
    await b.waitForSelector(".drawer .leagueRow");
    await b.click(".dismiss");
    await b.click("[data-pane=ranking]");
    await c.click("#friendHome");
    await c.click("#language");
    await c.click("#theme");
    await c.fill("#socialSearch input", bob.username);
    await c.click("#socialSearch button");
    await c.waitForSelector("[data-social=request]");
    assert(
      await c.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await b.waitForSelector("#socialList h3");
    const invite = (
      await send(b, { type: "new", mode: "career", target: alice.id })
    ).data;
    assert(invite.code);
    assert.equal(
      (await send(a, { type: "friends", action: "cancel", code: invite.code }))
        .status,
      200,
    );
    assert.equal(
      (await send(b, { type: "resume", code: invite.code })).status,
      404,
    );
    assert.equal(
      (await send(b, { type: "friends", action: "remove", peer: alice.id }))
        .status,
      200,
    );
    assert.equal(
      (await send(a, { type: "friends", action: "history", peer: bob.id }))
        .status,
      409,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Social UI, status, private invitation, duel, history, removal and access checks OK",
    );
  } finally {
    await browser.close();
    server.close();
  }
})();
