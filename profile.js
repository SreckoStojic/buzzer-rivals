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
  page(`<div class="authbox"><small>BUZZER RIVALS</small><h2>${register ? "Napravi profil" : "Prijavi se"}</h2><p>Jedno ime za sve igre i duele.</p>
 <div id="google"></div>
 <form id="login"><label>Korisničko ime<input required id="username" autocomplete="username" minlength="3" maxlength="16" placeholder="3–16 slova, brojeva ili _"></label><label>Lozinka<input id="password" required minlength="12" maxlength="128" type="password" placeholder="Najmanje 12 znakova" autocomplete="${register ? "new-password" : "current-password"}"></label><button class="go">${register ? "Napravi profil" : "Prijavi se"} →</button></form><button id="toggle">${register ? "Već imaš profil? Prijavi se" : "Nemaš profil? Registruj se"}</button></div>`);
  $("#toggle").onclick = () => account(!register, after);
  async function send(data) {
    if (token !== epoch) return;
    let button = $("#login button");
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
        shape: "pill",
        width: Math.min(340, $("#google").clientWidth),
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
