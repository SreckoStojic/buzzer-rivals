process.env.PORT = "43765";
process.env.GOOGLE_CLIENT_ID = "local-test";
const server = require("./server.cjs"),
  assert = require("node:assert/strict");
require("google-auth-library").OAuth2Client.prototype.verifyIdToken = async ({
  idToken,
}) => {
  assert.equal(idToken, "mock");
  return { getPayload: () => ({ sub: "mock-user" }) };
};
(async () => {
  const browser = await require("playwright-core").chromium.launch({
    channel: "chrome",
  });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(4000);
    await p.route("https://accounts.google.com/gsi/client*", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: `window.google={accounts:{id:{initialize(o){this.o=o},renderButton(el){el.innerHTML='<button type="button">Test</button>';el.firstChild.onclick=()=>this.o.callback({credential:"mock"})}}}}`,
      }),
    );
    await p.goto("http://127.0.0.1:43765/?join=ABCD12");
    await p.click("#google button");
    await p.waitForSelector("#code");
    assert.equal(await p.inputValue("#code"), "ABCD12");
    await p.reload();
    await p.waitForSelector("#code");
    console.log("Mock Google session + invitation OK");
  } finally {
    await browser.close();
    server.close();
  }
})();
