const assert = require("node:assert/strict");
process.env.PORT = "43777";
const server = require("./server.cjs");
const db = require("./db.cjs")();
(async () => {
  const browser = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 740 },
      hasTouch: true,
      extraHTTPHeaders: { "x-real-ip": "test-" + Date.now() },
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => console.error(e.message));
    await p.goto("http://127.0.0.1:43777", { waitUntil: "domcontentloaded" });
    await p.waitForSelector(".gameInfo");
    assert.equal(await p.locator(".gameInfo").count(), 16);
    await p.tap("footer .feedbackBtn");
    await p.tap(".ratings label:last-child");
    await p.tap(".categories label:first-child");
    const value = "UX-" + Date.now();
    await p.fill("#thoughts textarea", value);
    await p.screenshot({ path: "feedback.tmp", type: "png" });
    const response = p.waitForResponse((r) => r.url().endsWith("/feedback"));
    await p.click("#thoughts button");
    assert.equal((await response).status(), 201);
    const rows = (
      await db.execute({
        sql: "SELECT * FROM br_feedback WHERE comment=?",
        args: [value],
      })
    ).rows;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].user_id, null);
    assert.equal(rows[0].rating, 5);
    assert.equal(
      (await p.request.get("http://127.0.0.1:43777/api/feedback")).status(),
      405,
    );
    const submit = async () =>
      p.evaluate(
        async () =>
          (
            await fetch("/api/feedback", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                rating: 4,
                game: "cross",
                comment: "test",
                category: "bug",
              }),
            })
          ).status,
      );
    assert.equal(await submit(), 429);
    await p.evaluate(() =>
      authRequest({
        action: "register",
        username: "T" + crypto.randomUUID().slice(0, 8),
        password: crypto.randomUUID(),
      }),
    );
    assert.equal(await submit(), 201);
    assert(
      (
        await db.execute(
          "SELECT user_id FROM br_feedback WHERE game='cross' ORDER BY id DESC LIMIT 1",
        )
      ).rows[0].user_id,
    );
    console.log("guest, rate limit, POST only, session ok");
  } finally {
    await browser.close();
    server.close();
    db.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
