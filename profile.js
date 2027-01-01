let me = null,
  googleClient = "",
  resumeAfterLogin = null;
const resultKey = () => (me ? "brResults:" + me.id : "brResults");
const displayName = () => me?.username || "Igrač 1";
function updateProfile(profile) {
  me = profile;
  const btn = document.querySelector("#profileBtn");
  btn.textContent = me?.username || "Prijava";
  btn.title = me?.username || "Prijavi se";
}
async function authRequest(body) {
  const response = await fetch(
    "/api/auth",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const reply = await response.json();
  if (!response.ok) throw Error(reply.error || "Pokušaj ponovo.");
  if (!body) googleClient = reply.clientId || "";
  updateProfile(reply.profile);
}
const authReady =
  location.protocol === "file:"
    ? Promise.resolve()
    : authRequest().catch(() => {});
async function account(register = false, after = null) {
  reset();
  const token = epoch;
  await authReady;
  if (token !== epoch) return;
  if (location.protocol === "file:")
    return page(
      "<h2>Profil</h2><p>Otvori igru preko sajta da bi koristio profil.</p>",
    );
  if (me) {
    page(
      "<small>Moj profil</small><h2>" +
        me.username +
        '</h2><p>Ovo ime koristiš u svim igrama. Rezultati su sačuvani na ovom uređaju.</p><div class="actions"><button class="go" onclick="records()">Moji rezultati</button><button id="logout">Odjavi se</button></div>',
    );
    $("#logout").onclick = async () => {
      try {
        await authRequest({ action: "logout" });
        sessionStorage.removeItem("brRoom");
        home();
      } catch (e) {
        $("#error").textContent = e.message;
      }
    };
    return;
  }
  const glyph = (path) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    path +
    "</svg>";
  const title = register ? "Napravi profil" : "Prijavi se";
  page(`<div class="authbox">
    <img src="icon.svg?v=2" alt="" width="56" height="56">
    <h2>${title}</h2>
    <p>${after ? "Prijavi se da nastaviš duel." : "Jedan profil za sve igre i duele."}</p>
    <div id="google"></div>
    <div class="divider">ili</div>
    <form id="login">
      <label for="username">Korisničko ime</label>
      <div class="entry">${glyph('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')}
        <input required id="username" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="16" placeholder="${register ? "3–16 slova, brojeva ili _" : "Tvoje korisničko ime"}">
      </div>
      <label for="password">Lozinka</label>
      <div class="entry">${glyph('<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>')}
        <input id="password" required minlength="12" maxlength="128" type="password" placeholder="${register ? "Najmanje 12 znakova" : "Tvoja lozinka"}" autocomplete="${register ? "new-password" : "current-password"}">
        <button type="button" id="reveal" aria-label="Prikaži lozinku">${glyph('<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3l18 18"/>')}</button>
      </div>
      <button type="submit" class="go">${title} ${glyph('<path d="M4 12h16m-7-7 7 7-7 7"/>')}</button>
    </form>
    <div class="switchAuth">${register ? "Već imaš profil?" : "Nemaš profil?"} <button id="toggle">${register ? "Prijavi se" : "Registruj se"}</button></div>
  </div>`);
  $("#reveal").onclick = (e) => {
    const input = $("#password"),
      show = input.type === "password";
    input.type = show ? "text" : "password";
    e.currentTarget.setAttribute(
      "aria-label",
      show ? "Sakrij lozinku" : "Prikaži lozinku",
    );
  };
  $("#toggle").onclick = () => account(!register, after);
  async function send(data) {
    if (token !== epoch) return;
    let button = $("#login .go");
    button.disabled = true;
    try {
      await authRequest(data);
      if (token === epoch) (after || home)();
    } catch (e) {
      if (token === epoch) $("#error").textContent = e.message;
    } finally {
      button.disabled = false;
    }
  }
  $("#login").onsubmit = (e) => {
    e.preventDefault();
    send({
      action: register ? "register" : "login",
      username: $("#username").value.trim(),
      password: $("#password").value,
    });
  };
  if (googleClient) {
    const renderGoogle = () => {
      if (token !== epoch) return;
      google.accounts.id.initialize({
        client_id: googleClient,
        callback: (r) => send({ action: "google", credential: r.credential }),
        auto_select: false,
      });
      google.accounts.id.renderButton($("#google"), {
        theme: "filled_black",
        size: "large",
        shape: "rectangular",
        locale: "sr-Latn",
        text: "continue_with",
        width: Math.min(400, $("#google").clientWidth),
      });
    };
    if (window.google?.accounts) renderGoogle();
    else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = renderGoogle;
      script.onerror = () => {
        if (token === epoch)
          $("#google").textContent = "Google trenutno nije dostupan.";
      };
      document.head.append(script);
    }
  }
}
