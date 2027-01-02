let me = null,
  googleClient = "",
  resumeAfterLogin = null;
const resultKey = () => (me ? "brResults:" + me.id : "brResults");
const displayName = () => me?.username || "Igrač 1";
function updateProfile(profile) {
  me = profile;
  const btn = document.querySelector("#profileBtn");
  btn.translate = !me;
  btn.textContent = me?.username || "Prijava";
  if (profile && !profile.guest && !document.hidden)
    competitionRequest("presence").catch(() => {});
  window.dispatchEvent(new Event("profilechange"));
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
          signal: AbortSignal.timeout(20000),
        }
      : { cache: "no-store" },
  );
  const reply = await response.json();
  if (reply.chooseName) return "chooseName";
  if (!response.ok) throw Error(reply.error || "Pokušaj ponovo.");
  if (!body) googleClient = reply.clientId || "";
  updateProfile(reply.profile);
}
const authReady =
  location.protocol === "file:"
    ? Promise.resolve()
    : authRequest().catch(() => {});
async function openGuest() {
  await account();
  const details = $(".guestJoin");
  if (details) {
    details.open = true;
    $("#guestName").focus();
  }
}
async function account(register = false, after = null, membersOnly = false) {
  reset();
  const token = epoch;
  await authReady;
  if (token !== epoch) return;
  if (location.protocol === "file:")
    return page(
      "<h2>Profil</h2><p>Otvori igru preko sajta da bi koristio profil.</p>",
    );
  if (me?.guest && !membersOnly) {
    page(
      '<small>Gost</small><h2 translate="no">' +
        me.username +
        '</h2><p>Bez čuvanja rezultata i rangiranja.</p><button class="go" onclick="account(false,null,true)">Prijavi se</button><button id="logout">Odjavi se</button>',
    );
    $("#logout").onclick = () => {
      updateProfile(null);
      home();
    };
    return;
  }
  if (me && !me.guest) {
    page(
      '<button class="friendsLink" onclick="friends()">Prijatelji ↗ <b class="friendCount" hidden></b></button><div id="passport" aria-busy="true">Učitavanje…</div>' +
        playerCard() +
        '<div class="actions"><button class="go" onclick="records()">Moji rezultati</button><button id="logout">Odjavi se</button></div>',
    );
    notificationCount(socialCount);
    showPassport();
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
    <div id="googleState" role="status"></div>
    <button hidden type="button" id="alternate">Otvori izbor naloga na ovoj stranici</button>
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
    ${register || membersOnly ? "" : '<details class="guestJoin"><summary>Igraj kao gost →</summary><form autocomplete="off" id="guestForm"><label>Ime u igri<input id="guestName" required maxlength="16" autocomplete="off" placeholder="Nadimak"></label><p>Bez čuvanja rezultata i rangiranja.</p><button type="submit">Nastavi kao gost</button></form></details>'}
    <div class="switchAuth">${register ? "Već imaš profil?" : "Nemaš profil?"} <button id="toggle">${register ? "Prijavi se" : "Registruj se"}</button></div>
  </div>`);
  if ($("#guestForm"))
    $("#guestForm").onsubmit = (e) => {
      e.preventDefault();
      const username = $("#guestName").value.normalize("NFC").trim();
      if (!/^[-_\p{L}\p{N} ]{1,16}$/u.test(username)) {
        $("#error").textContent = "Koristi slova, brojeve, razmak, - ili _.";
        return;
      }
      updateProfile({ guest: true, username });
      (after || home)();
    };
  $("#reveal").onclick = (e) => {
    const input = $("#password"),
      show = input.type === "password";
    input.type = show ? "text" : "password";
    e.currentTarget.setAttribute(
      "aria-label",
      show ? "Sakrij lozinku" : "Prikaži lozinku",
    );
  };
  $("#toggle").onclick = () => account(!register, after, membersOnly);
  async function send(data) {
    if (token !== epoch) return;
    let button = $("#login .go");
    if (button.disabled) return;
    $("#error").textContent = "";
    button.disabled = true;
    try {
      if (data.action === "google")
        $("#googleState").textContent = "Proveravamo Google prijavu…";
      if ((await authRequest(data)) === "chooseName") {
        if (token !== epoch) return;
        const slot = $("#googleState");
        slot.innerHTML =
          '<label>Korisničko ime<input maxlength="16" placeholder="3–16 slova, brojeva ili _"></label><button type="button">Potvrdi</button>';
        slot.querySelector("button").onclick = () =>
          send({ ...data, username: slot.querySelector("input").value.trim() });
        return;
      }
      if (data.action === "google") {
        await authRequest();
        if (!me)
          throw Error(
            "Sesija nije sačuvana. Dozvoli kolačiće za ovaj sajt i pokušaj ponovo.",
          );
      }
      if (token === epoch) (after || home)();
    } catch (e) {
      if (token === epoch) {
        if (data.action === "google") $("#googleState").textContent = e.message;
        else $("#error").textContent = e.message;
      }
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
    const slot = $("#google"),
      status = $("#googleState"),
      alternate = $("#alternate");
    let pending;
    const clicked = () => {
      clearTimeout(pending);
      status.textContent = "Nastavi u Google prozoru.";
      pending = setTimeout(() => {
        if (epoch !== token) return;
        status.textContent =
          "Ako se prozor nije otvorio, dozvoli iskačuće prozore ili probaj ovde.";
        alternate.hidden = false;
      }, 4500);
    };
    const load = async () => {
      slot.textContent = "Povezivanje sa Google-om…";
      try {
        const id = await loadGoogle();
        if (token !== epoch) return;
        googleCallback = (credential) => {
          clearTimeout(pending);
          alternate.hidden = true;
          send({ action: "google", credential });
        };
        alternate.onclick = () => {
          status.textContent =
            "Izaberi nalog. Ako nema izbora, otvori sajt u pregledaču i dozvoli Google prijavu.";
          id.prompt();
        };
        slot.replaceChildren();
        const draw = () => {
          if (token !== epoch) return;
          slot.replaceChildren();
          id.renderButton(slot, {
            type: "standard",
            click_listener: clicked,
            theme: document.documentElement.dataset.theme === "light" ? "outline" : "filled_black",
            size: "large",
            shape: "pill",
            locale: english ? "en" : "sr-Latn",
            text: "continue_with",
            logo_alignment: "left",
            width: Math.min(400, slot.clientWidth),
          });
        };
        draw();
        window.addEventListener("brlanguage", draw);
        window.addEventListener("brtheme", draw);
        const observer = new ResizeObserver((entries) => {
          if (!slot.isConnected) {
            observer.disconnect();
            window.removeEventListener("brlanguage", draw);
            window.removeEventListener("brtheme", draw);
            return;
          }
          const width = Math.floor(entries[0].contentRect.width);
          if (width && width !== lastWidth) {
            lastWidth = width;
            draw();
          }
        });
        let lastWidth = slot.clientWidth;
        observer.observe(slot);
      } catch {
        if (token !== epoch) return;
        slot.innerHTML =
          '<button type="button">Google nije dostupan · Pokušaj ponovo</button>';
        slot.firstChild.onclick = load;
      }
    };
    load();
  }
}
let googleLoader, googleCallback;
function loadGoogle() {
  if (googleLoader) return googleLoader;
  googleLoader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      reject(Error("Google"));
    };
    const timer = setTimeout(fail, 10000);
    script.src =
      "https://accounts.google.com/gsi/client?hl=" +
      (english ? "en" : "sr-Latn");
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timer);
      try {
        const id = window.google.accounts.id;
        id.initialize({
          client_id: googleClient,
          callback: (r) => googleCallback?.(r.credential),
          auto_select: false,
          ux_mode: "popup",
          use_fedcm_for_button: true,
        });
        resolve(id);
      } catch {
        fail();
      }
    };
    document.head.append(script);
  }).catch((e) => {
    googleLoader = null;
    throw e;
  });
  return googleLoader;
}

async function competitionRequest(type, data = {}) {
  const response = await fetch("/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, ...data }),
  });
  const reply = await response.json();
  if (!response.ok) throw Error(reply.error || "Pokušaj ponovo.");
  return reply;
}
function tier(n) {
  return n < 1000
    ? "Bronze"
    : n < 1200
      ? "Silver"
      : n < 1400
        ? "Gold"
        : n < 1600
          ? "Diamond"
          : n < 1800
            ? "All-Star"
            : "MVP";
}
function rankFace(d) {
  const elo = d.rating?.elo ?? 1000;
  return `<div class="rankFace"><div>${portrait(me.username + String(d.identity?.avatar || 0))}<div><small>${tier(elo)} · ${d.day.slice(0, 7)}</small><h2 translate="no">${me.username}</h2></div></div><div><b>${elo}</b> Elo</div></div>`;
}
async function showPassport(data) {
  const el = $("#passport");
  try {
    const d = await competitionRequest(data ? "identity" : "passport", data);
    const s = d.stats,
      w = s.wins || 0,
      xp = s.games * 20 + w * 30 + d.completed * 50;
    const { club = "", country = "", avatar = 0 } = d.identity || {};
    const options = (items, value) =>
      '<option value="">—</option>' +
      items
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(
          ([id, label]) =>
            `<option value="${id}" ${id === value ? "selected" : ""}>${label}</option>`,
        )
        .join("");
    const metrics = [
      [w, "Pobede"],
      [s.losses || 0, "Porazi"],
      [s.games - w - s.losses, "Nerešeno"],
      [
        s.attempts ? Math.round((100 * s.hits) / s.attempts) + "%" : "—",
        "Preciznost",
      ],
      [d.streak, "Najbolji niz"],
      [d.chain, "Dnevni niz"],
    ];
    const badges = [
      [s.games, 1, "Prvi duel"],
      [w, 1, "Prva pobeda"],
      [w, 10, "10 pobeda"],
      [d.streak, 3, "Tri u nizu"],
      [d.completed, 7, "7 izazova"],
      [+d.perfect, 1, "Savršen dan"],
      [d.rating?.games || 0, 1, "Ranked"],
      [d.rating?.elo || 0, 1200, "Gold"],
    ];
    el.innerHTML =
      rankFace(d) +
      `
 <div class="identity">${country ? '<img width="24" alt="' + country + '" src="' + playerFlags[country][1] + '"> ' + playerFlags[country][0] : ""} ${club ? displayClub(club) : ""}</div>
 <details class="recap"><summary>Uredi profil</summary>
 ${me.google ? '<label>Korisničko ime<input id="publicName" maxlength="16" value="' + me.username + '"></label><div role="alert" id="nameError"></div>' : ""}
 <div class="avatars">${Array.from({ length: 8 }, (_, i) => `<label><input name="face" type="radio" value="${i}" ${i === avatar ? "checked" : ""}>${portrait(me.username + String(i))}</label>`).join("")}</div>
 <label>Država<select id="country">${options(
   Object.entries(playerFlags)
     .filter(([id]) => /^[A-Z]{3}$/.test(id))
     .map(([id, v]) => [id, v[0]]),
   country,
 )}</select></label>
 <label>Omiljeni klub<select id="fave">${options(Object.entries(league.teams), club)}</select></label>
 <button id="saveIdentity" class="go">Sačuvaj</button></details>
 <div class="levelLine"><span>Nivo ${1 + Math.floor(xp / 250)}</span><span>${xp} XP</span></div><progress max="250" value="${xp % 250}"></progress>
 <div class="statSix">${metrics.map(([v, label]) => `<div><b>${v}</b>${label}</div>`).join("")}</div>
 ${d.best ? "<p>Najviše pobeda · " + (duelModes[d.best]?.[0] || d.best) + "</p>" : ""}
 <div class="week">${Array.from({ length: 7 }, (_, i) => {
   const day = new Date(Date.parse(d.day) - (6 - i) * 86400000)
     .toISOString()
     .slice(0, 10);
   const result = d.days.find((x) => x.day === day);
   return `<span class="${result ? "played" : ""}">${day.slice(8)}.${day.slice(5, 7)}<b>${result ? result.hits + "/5" : "·"}</b></span>`;
 }).join("")}</div>
 <h3>Dostignuća · ${badges.filter(([n, k]) => n >= k).length}/8</h3>
 <div class="badges">${badges.map(([n, k, label]) => `<div class="${n >= k ? "won" : ""}"><b>${n >= k ? "★" : "◇"}</b>${label}<small>${Math.min(n, k)}/${k}</small></div>`).join("")}</div>
 <h3>Poslednji dueli</h3>
 ${d.recent.map((r) => `<div class="leagueRow"><i>${r.outcome > 0 ? "✓" : r.outcome < 0 ? "×" : "="}</i><div><b translate="no">${r.username}</b><small>${duelModes[r.mode]?.[0] || r.mode}</small></div><b>${r.score} : ${r.against}</b>${r.delta === null ? "" : "<span>" + signedElo(r.delta) + "</span>"}</div>`).join("") || "<p>Još nema duela</p>"}
 <button class="go" onclick="hub('rank')">Ranked →</button>`;
    el.querySelector("#saveIdentity").onclick = async () => {
      const field = el.querySelector("#publicName");
      if (field && field.value.trim() !== me.username) {
        try {
          await authRequest({ action: "rename", username: field.value.trim() });
        } catch (e) {
          el.querySelector("#nameError").textContent = e.message;
          return;
        }
      }
      if (el.isConnected)
        showPassport({
          club: $("#fave").value,
          country: $("#country").value,
          avatar: +$("input[name=face]:checked").value,
        });
    };
  } catch (e) {
    el.textContent = e.message;
  }finally{el.removeAttribute("aria-busy");}
}
function signedElo(v) {
  return (v > 0 ? "+" : "") + v + " Elo";
}
async function hub(tab, data = {}) {
  reset();
  const token = epoch;
  await authReady;
  if (token !== epoch) return;
  if (!me || me.guest) return account(false, () => hub(tab), true);
  page('<div id="leaguePanel" aria-busy="true">Učitavanje…</div>');
  const el = $("#leaguePanel");
  try {
    const d = await competitionRequest(
      tab === "rank" ? "passport" : tab === "daily" ? "daily" : "standings",
      data,
    );
    if (token !== epoch) return;
    const nav = `<div class="leagueTabs">${[
      ["daily", "Dnevni izazov"],
      ["rank", "Ranked"],
      ["top", "Rang-lista"],
    ]
      .map(
        ([k, name]) =>
          `<button class="${tab === k ? "on" : ""}" onclick="hub('${k}')">${name}</button>`,
      )
      .join("")}</div>`;
    if (tab === "rank") {
      el.innerHTML =
        nav +
        rankFace(d) +
        `<h2>Put karijere</h2><p>5 pitanja · 24 s · 1 na 1</p><p>Tražimo najbliži dostupan rejting. Svakog meseca krećeš sa 1000 Elo. Privatni dueli ne menjaju rejting.</p><button class="go" onclick="findRival('career',501,[2000,2026],true)">Nađi rivala →</button>
 <div class="ladder">${[0, 1000, 1200, 1400, 1600, 1800].map((n) => `<span class="${tier(d.rating?.elo ?? 1000) === tier(n) ? "on" : ""}">${tier(n)} · ${n}+</span>`).join("")}</div>`;
    } else if (tab === "top") {
      el.innerHTML =
        nav +
        `<h2>Top 50</h2><small>${d.period} · UTC</small><div class="leagueTabs"><button class="${data.daily ? "" : "on"}" onclick="hub('top')">Elo</button><button class="${data.daily ? "on" : ""}" onclick="hub('top',{daily:true})">Dnevni izazov</button></div>` +
        (d.rows
          .map(
            (r) =>
              `<div class="leagueRow ${r.mine ? "mine" : ""}"><i>#${r.pos}</i><div><b translate="no">${r.username}</b>${data.daily ? "" : "<small>" + tier(r.value) + "</small>"}</div><b>${r.value}${data.daily ? "/5" : " Elo"}</b></div>`,
          )
          .join("") || "<p>Još nema rezultata</p>");
    } else {
      const q = d.question,
        n = d.results.length,
        score = d.results.filter((r) => r.ok).length;
      const dots = Array.from({ length: 5 }, (_, i) =>
        i >= n ? "⬜" : d.results[i].ok ? "🟩" : "🟥",
      ).join("");
      el.innerHTML =
        nav +
        `<div class="dailyStrip"><small>${d.day} · UTC</small><b>${score}/5</b></div><div class="dailyDots">${dots}</div>` +
        (q
          ? `<small>Pitanje ${n + 1}/5</small><h2>${q.title}</h2><p>${q.detail}</p><div class="duelAnswers">${q.choices.map((v) => `<button>${v}</button>`).join("")}</div><p>Jedan pokušaj dnevno · 00:00 UTC</p>`
          : `<h2>Izazov završen</h2><div class="actions"><button class="go" id="shareDay">Podeli rezultat</button><button onclick="hub('top',{daily:true})">Rang-lista</button></div>`) +
        d.results
          .map(
            (r, i) =>
              `<div class="leagueRow"><i>${r.ok ? "✓" : "×"}</i><div>${i + 1}. ${r.label}</div></div>`,
          )
          .join("");
      el.querySelectorAll(".duelAnswers button").forEach(
        (b, choice) =>
          (b.onclick = () => {
            hub("daily", { choice, index: n, day: d.day });
          }),
      );
      if (data.day === d.day && n === data.index + 1)
        playCue(d.results[n - 1].ok);
      if (!q)
        $("#shareDay").onclick = async (e) => {
          const text =
            "Buzzer Rivals · " +
            d.day +
            " · " +
            score +
            "/5\n" +
            dots +
            "\n" +
            location.origin;
          try {
            if (navigator.share) await navigator.share({ text });
            else {
              await navigator.clipboard.writeText(text);
              e.target.textContent = "Kopirano";
            }
          } catch (err) {
            if (err.name !== "AbortError") e.target.textContent = text;
          }
        };
    }
  } catch (e) {
    el.textContent = e.message;
  }finally{el.removeAttribute("aria-busy");}
}
