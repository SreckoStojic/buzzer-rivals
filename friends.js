const socialApi = (action, data = {}) =>
  competitionRequest("friends", { action, ...data });
let socialCount = 0,
  previousInbox = "",
  socialBusy = false;
function notificationCount(n) {
  socialCount = n;
  document.querySelectorAll(".friendCount").forEach((el) => {
    el.hidden = !n;
    el.textContent = n || "";
  });
}
function friendButton() {
  const el = $("#activeCount");
  if (!me || me.guest || !el || $("#friendHome")) return;
  el.insertAdjacentHTML(
    "beforebegin",
    '<button id="friendHome" onclick="friends()" aria-label="Prijatelji"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="7" r="3.5"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4a3.5 3.5 0 0 1 0 7m2 3q4 1 4 6"/></svg><span>Prijatelji</span><b class="friendCount" hidden></b></button>',
  );
  notificationCount(socialCount);
}
async function checkFriends() {
  const u = me;
  if (
    !u ||
    u.guest ||
    document.readyState === "loading" ||
    socialBusy ||
    document.hidden ||
    room ||
    document.body.classList.contains("playing")
  )
    return;
  socialBusy = true;
  try {
    if ($("#social")) return await refreshSocial?.();
    const counts = await socialApi("inbox");
    if (u !== me) return;
    notificationCount(counts.requests + counts.challenges);
    const key = counts.requests + "/" + counts.challenges;
    if (
      socialCount &&
      previousInbox !== key &&
      !room &&
      !document.body.classList.contains("playing")
    ) {
      $("#socialToast")?.remove();
      const t = document.createElement("button");
      t.id = "socialToast";
      t.setAttribute("role", "status");
      t.textContent =
        [
          counts.challenges ? "Izazovi · " + counts.challenges : "",
          counts.requests ? "Zahtevi · " + counts.requests : "",
        ]
          .filter(Boolean)
          .join(" / ") + " ↗";
      t.onclick = () => {
        t.remove();
        if (!room && !document.body.classList.contains("playing")) friends();
      };
      document.body.append(t);
      setTimeout(() => t.remove(), 6000);
    }
    previousInbox = key;
  } catch {
  } finally {
    socialBusy = false;
  }
}
window.addEventListener("profilechange", () => {
  notificationCount(0);
  previousInbox = "";
  document.getElementById("socialToast")?.remove();
  checkFriends();
});
window.addEventListener("DOMContentLoaded", () =>
  authReady.then(() => {
    friendButton();
    checkFriends();
  }),
);
setInterval(checkFriends, 15000);
document.addEventListener("visibilitychange", checkFriends);
let refreshSocial;
function directLobby() {
  return (
    '<div class="matching"><small>1 NA 1 · ' +
    duelModes[room.mode][0] +
    '</small><h2>Izazov poslat</h2><p>Čekamo prijatelja. Poziv važi pet minuta.</p><button onclick="cancelDirect()">Otkaži izazov</button></div>'
  );
}
async function cancelDirect() {
  if (!room?.direct || g) return;
  const code = room.code;
  try {
    await socialApi("cancel", { code });
    if (room?.code === code) friends();
  } catch {
    if (room?.code === code) remote({ type: "poll" });
  }
}
async function openDirect(code, join) {
  reset();
  page(
    '<small>1 NA 1</small><h2>Povezivanje…</h2><button onclick="friends()">Prijatelji</button>',
  );
  await connect({ type: join ? "join" : "resume", code });
}
async function sendChallenge(friend, mode, total, span) {
  const btn = $(".modeInfo .go"),
    token = epoch;
  btn.disabled = true;
  try {
    const { code } = await competitionRequest("new", {
      target: friend.id,
      mode,
      total,
      span,
    });
    if (epoch === token) await openDirect(code, false);
  } catch (e) {
    if (epoch === token) {
      $("#error").textContent = e.message;
      btn.disabled = false;
    }
  }
}
async function friends(message = "") {
  reset();
  const token = epoch;
  await authReady;
  if (token !== epoch) return;
  if (!me || me.guest) return account(false, () => friends(), true);
  $("#socialToast")?.remove();
  page(`<div id="social">
 <div class="socialHero"><div><small>BUZZER RIVALS</small><h2>Prijatelji</h2></div><span id="onlineFriends"></span></div>
 <form id="socialSearch"><input type="search" aria-label="Pretraži prijatelje" placeholder="Korisničko ime" autocomplete="off" maxlength="16" minlength="2" required><button class="go">Traži</button></form>
 <div id="socialNotice" role="status"></div><div id="socialMatches"></div>
 <div class="leagueTabs"><button data-pane="all">Prijatelji</button><button data-pane="requests">Zahtevi</button><button data-pane="ranking">Rang-lista</button></div>
 <div id="socialList">Učitavanje…</div></div>`);
  dock("profile");
  const root = $("#social"),
    note = $("#socialNotice"),
    list = $("#socialList"),
    matches = $("#socialMatches");
  note.textContent = message;
  let data,
    tab = "all",
    serial = 0,
    query = 0;
  const button = (action, label, primary = false) =>
    `<button data-social="${action}" class="${primary ? "primary" : ""}">${label}</button>`;
  function row(u, detail, actions = "", rank = "") {
    return `<div class="friendRow" data-peer="${u.id}" data-code="${u.code || ""}">${rank}<div class="friendFace">${portrait(u.username + String(u.avatar || 0))}${u.accepted ? '<i class="' + (u.online ? "live" : "") + '"></i>' : ""}</div>
 <div class="friendName"><b translate="no">${u.username}</b><span>${detail}</span></div><div class="friendActs">${actions}</div></div>`;
  }
  function draw() {
    if (!data || !root.isConnected) return;
    const people = data.rows.filter((u) => u.accepted),
      requests = data.rows.filter((u) => !u.accepted);
    const count = requests.filter((u) => !u.outgoing).length;
    notificationCount(
      count + data.invites.filter((u) => !u.active && !u.outgoing).length,
    );
    previousInbox = count + "/" + (socialCount - count);
    $("#onlineFriends").textContent =
      people.filter((u) => u.online).length + " / " + people.length + " online";
    root
      .querySelectorAll("[data-pane]")
      .forEach((b) => b.classList.toggle("on", b.dataset.pane === tab));
    root.querySelector('[data-pane="requests"]').textContent =
      "Zahtevi" + (requests.length ? " · " + requests.length : "");
    let html = "";
    if (tab === "all") {
      if (data.invites.length)
        html +=
          "<h3>Izazovi</h3>" +
          data.invites
            .map((u) =>
              row(
                u,
                (duelModes[u.mode]?.[0] || u.mode) +
                  " · " +
                  (u.active ? "U toku" : u.outgoing ? "Poslato" : "Poziv"),
                u.active
                  ? button("resume", "Nastavi", true)
                  : u.outgoing
                    ? button("cancel", "Otkaži")
                    : button("join", "Prihvati", true) +
                      button("cancel", "Odbij"),
              ),
            )
            .join("");
      if (count)
        html += button("requests", "Zahtevi za prijateljstvo · " + count, true);
      html += "<h3>Prijatelji · " + people.length + "</h3>";
      html +=
        people
          .map((u) =>
            row(
              u,
              (u.online ? "Online" : "Offline") + " · " + u.elo + " Elo",
              (data.invites.some((x) => x.id === u.id)
                ? ""
                : button("challenge", "Pozovi na duel", true)) +
                button("history", "Skor"),
            ),
          )
          .join("") || "<p>Pronađi prijatelja po korisničkom imenu.</p>";
      html += '<p class="socialHint">Online · aktivan u poslednja 3 minuta</p>';
    } else if (tab === "requests") {
      html =
        requests
          .map((u) =>
            row(
              u,
              u.outgoing ? "Poslato" : "Primljeno",
              u.outgoing
                ? button("withdraw", "Povuci")
                : button("accept", "Prihvati", true) +
                    button("decline", "Odbij"),
            ),
          )
          .join("") || "<p>Nema zahteva.</p>";
    } else {
      const ranked = [...people, { ...data.self, id: me.id }]
        .filter((u) => u.games > 0)
        .sort((a, b) => b.elo - a.elo);
      html =
        "<h3>Ranked · " +
        new Date().toISOString().slice(0, 7) +
        "</h3>" +
        (ranked
          .map((u) =>
            row(
              u,
              tier(u.elo),
              "<b>" + u.elo + " Elo</b>",
              "<i>#" + (1 + ranked.findIndex((x) => x.elo === u.elo)) + "</i>",
            ),
          )
          .join("") || "<p>Još nema rezultata</p>");
    }
    if (list.previousMarkup !== html) {
      list.previousMarkup = html;
      list.innerHTML = html;
    }
  }
  refreshSocial = async () => {
    if (!root.isConnected) return;
    const n = ++serial;
    try {
      const reply = await socialApi("list");
      if (n === serial) {
        data = reply;
        draw();
      }
    } catch (e) {
      note.textContent = e.message;
    }
  };
  const input = root.querySelector("input");
  input.oninput = () => {
    query++;
    matches.replaceChildren();
  };
  $("#socialSearch").onsubmit = async (e) => {
    e.preventDefault();
    const n = ++query;
    try {
      const { rows } = await socialApi("search", { text: input.value });
      if (n === query)
        matches.innerHTML =
          rows
            .map((u) => row(u, "", button("request", "Dodaj", true)))
            .join("") || "<p>Nema novih igrača.</p>";
    } catch (err) {
      note.textContent = err.message;
    }
  };
  root.onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const action = b.dataset.social;
    if (b.dataset.pane || action === "requests") {
      tab = b.dataset.pane || "requests";
      draw();
      return;
    }
    if (!action) return;
    const { peer, code } = b.closest(".friendRow").dataset;
    const u = data?.rows.find((f) => f.id === peer);
    if (action === "challenge") {
      reset();
      onlineMenu(false, u);
      return;
    }
    if (action === "join" || action === "resume") {
      openDirect(code, action === "join");
      return;
    }
    b.disabled = true;
    try {
      if (action === "history") {
        const h = await socialApi("history", { peer });
        if (!root.isConnected) return;
        const d = sheet(
          `<h2 translate="no">${u.username}</h2><small>Međusobni skor</small><h3>${h.totals.wins} – ${h.totals.losses}</h3><p>Nerešeno · ${h.totals.games - h.totals.wins - h.totals.losses}</p>${h.rows.map((r) => `<div class="leagueRow"><i>${r.outcome === 1 ? "✓" : r.outcome ? "×" : "="}</i><div>${duelModes[r.mode]?.[0] || r.mode}</div><b>${r.score} : ${r.against}</b></div>`).join("")}<button id="removeFriend">Ukloni prijatelja</button>`,
        );
        d.querySelector("#removeFriend").onclick = async (ev) => {
          if (!ev.target.dataset.confirm) {
            ev.target.dataset.confirm = "yes";
            ev.target.textContent = "Potvrdi uklanjanje";
            return;
          }
          try {
            await socialApi("remove", { peer });
            d.close();
            await refreshSocial();
          } catch (err) {
            ev.target.textContent = err.message;
          }
        };
        return;
      }
      await socialApi(action, { peer, code });
      if (!root.isConnected) return;
      if (action === "request") {
        input.value = "";
        matches.replaceChildren();
        note.textContent = "Zahtev je poslat.";
      } else note.textContent = "";
      if (action === "accept") tab = "all";
      await refreshSocial();
    } catch (err) {
      note.textContent = err.message;
    } finally {
      b.disabled = false;
    }
  };
  await refreshSocial();
}
