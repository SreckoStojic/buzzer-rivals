const hubIcons = {
  home: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  games: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  duel: "M3 3l4 1 13 15m-5 1 5-5M21 3l-4 1L4 19m0-4 5 5",
  top: "M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v6m-5 0h10",
  profile: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  expand: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  star: "M12 2l3 6.5 7 1-5 5 1 7-6-3.4-6 3.4 1-7-5-5 7-1z",
  settings: "M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zm6 10h4v6h-4z",
};
function glyph(key) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    hubIcons[key] +
    '"/></svg>'
  );
}
// Stable indices used by existing local favorites and recent games.
const hubModes = [
  "higher",
  "guess",
  "grid",
  "euro",
  "draft",
  "blind",
  "salary","five","hunter",
  "lineup",
  "missing",
  "career",
  "hidden",
  "both",
  "order","cross",
];
function dock(active) {
  if (!$("#dock")) {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div id="dock">' +
        [
          ["home", "Početna", "home()"],
          ["games", "Igre", "allGames()"],
          ["duel", "Dueli", "duelSheet()"],
          ["top", "Rang-lista", "hub(\'top\')"],
          ["profile", "Profil", "account()"],
        ]
          .map(
            ([key, name, click]) =>
              `<button data-tab="${key}" onclick="${click}">${glyph(key)}${name}</button>`,
          )
          .join("") +
        "</div>",
    );
  }
  document
    .querySelectorAll("#dock button")
    .forEach(b=>{const selected=b.dataset.tab===active;b.classList.toggle("selected",selected);if(selected)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
}
function allGames() {
  if (!$(".hero")) home();
  dock("games");
  $(".catalogTitle").scrollIntoView({
    behavior: motionOK() ? "smooth" : "instant",
  });
}
function sheet(html) {
  const d = document.createElement("dialog");
  d.className = "drawer";
  d.innerHTML =
    '<button class="dismiss" aria-label="Zatvori">×</button>' + html;
  document.body.append(d);
  d.querySelector(".dismiss").onclick = () => d.close();
  d.onclick = (e) => {
    if (e.target === d) d.close();
  };
  d.onclose = () => d.remove();
  swipeDown(d,()=>d.close());
  d.showModal();
  return d;
}
function duelSheet() {
  const d = sheet(
    '<h2>Dueli</h2><button class="go">Nađi rivala →</button><button>Ranked · 1 na 1</button><button>Kreiraj sobu</button><button>Uđi u sobu</button><button>Prijatelji ↗</button>',
  );
  d.querySelectorAll("button:not(.dismiss)").forEach(
    (b, i) =>
      (b.onclick = () => {
        d.close();
        [
          () => setup("queue"),
          () => hub("rank"),
          () => setup("online"),
          join,
          () => friends(),
        ][i]();
      }),
  );
}
function settingsSheet() {
  const d = sheet(
    "<h2>Podešavanja</h2><button>" +
      $("#language").textContent +
      " · SR / EN</button><button>" +
      $("#theme").title +
      "</button>" +
      playerCard(),
  );
  d.children[2].onclick = () => {
    $("#language").click();
    d.close();
  };
  d.children[3].onclick = () => {
    $("#theme").click();
    d.close();
  };
}
function seasonSheet(card) {
  const box = card.querySelector(".rangeBox");
  const btn = document.createElement("button");
  btn.className = "seasonSlide";
  const refresh = () =>
    (btn.innerHTML =
      glyph("settings") +
      " " +
      Array.from(
        box.querySelectorAll(".rangeLabels b"),
        (b) => b.textContent,
      ).join(" – "));
  refresh();
  card.append(btn);
  btn.onclick = () => {
    const d = sheet('<h2>Period</h2><button class="go">Potvrdi</button>');
    d.insertBefore(box, d.lastChild);
    d.lastChild.onclick = () => d.close();
    d.addEventListener("close", () => {
      if (btn.isConnected) {
        card.prepend(box);
        refresh();
      }
    });
  };
}
function gameChrome() {
  const playing = !!main.querySelector(
    ".resultCard,.comparison,.tipOff,#clock,.crossGame,.pickBoard,.onlineBoard,.court,.matrix,.good,.route,.cluebox,.matching,#pick:not(#profile #pick),.grid button[onclick^='choose(']",
  );
  document.body.classList.toggle("playing", playing);
  if (playing) $("#socialToast")?.remove();
  if (!playing) document.body.classList.remove("focusPlay");
  dock(
    main.querySelector("#login,#passport")
      ? "profile"
      : main.querySelector("#leaguePanel")
        ? "top"
        : main.querySelector(".modeGrid,#code")
          ? "duel"
          : "games",
  );
  if (playing) {
    const b = document.createElement("button");
    b.className = "focusBtn";
    b.innerHTML = glyph("expand");
    b.title = "Ceo ekran";
    b.setAttribute("aria-label",b.title);
    b.onclick = async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (
        document.body.classList.toggle("focusPlay") &&
        document.documentElement.requestFullscreen
      )
        try {
          await document.documentElement.requestFullscreen();
        } catch {}
    };
    const settings = document.createElement("button");
    settings.className = "focusBtn";
    settings.innerHTML = glyph("settings");
    settings.onclick = settingsSheet;
    settings.setAttribute("aria-label", "Podešavanja");
    main.querySelector(".back").after(b, settings);
  }
}
document.addEventListener("fullscreenchange", () =>
  document.body.classList.toggle("focusPlay", !!document.fullscreenElement),
);
function updatePresence(data) {
  const n = $("#activeCount");
  if (n && Number.isFinite(data.online)) {
    n.hidden = false;
    n.textContent = data.online + " online";
  }
  const key = data.popular?.startsWith("Euro ") ? "euro" : data.popular;
  const label = hubModes.includes(key) && document.querySelector(`[data-game="${key}"] .gameTag`);
  if (label && !label.textContent) label.textContent = "Popularno";
}
function shelf() {
  const tiles = hubModes.map(key => document.querySelector(`[data-game="${key}"]`));
  const storage = "shelfV2:" + resultKey();
  let state = { stars: [], recent: [] };
  try {
    const old=localStorage["shelf:"+resultKey()];
    if(!localStorage[storage]&&old){
      const legacy=JSON.parse(old);
      for(const key of ["recent","stars"])legacy[key]=legacy[key].map(i=>i<6?i:i+3);
      localStorage[storage]=JSON.stringify(legacy);
    }
    state = JSON.parse(localStorage[storage]) || state;
  } catch {}
  const saveState = () => {
    try {
      localStorage[storage] = JSON.stringify(state);
    } catch {}
  };
  function paint() {
    for(const [id,indices] of [["shortcuts",state.recent],["starShelf",state.stars]]){
const rail=$("#"+id);
rail.replaceChildren();
for(const i of indices){
if(!tiles[i])continue;
const b=document.createElement("button");
b.dataset.jump=i;
b.style.setProperty("--c",tiles[i].style.getPropertyValue("--c"));
b.append(tiles[i].querySelector(".poster").cloneNode(true),tiles[i].querySelector("h3").textContent);
b.onclick=()=>tiles[i].click();
rail.append(b);
}
}
    tiles.forEach((tile, i) => {
      tile
        .querySelector(".fav")
        .setAttribute("aria-pressed", state.stars.includes(i));
      tile.querySelector(".gameTag").textContent = state.recent.includes(i)
        ? "Igrano"
        : "";
    });
  }
  tiles.forEach((tile, i) => {
    tile.insertAdjacentHTML(
      "beforeend",
      '<span class="gameTag"></span><span class="fav" role="button" aria-label="Omiljeno" tabindex="0">' +
        glyph("star") +
        "</span>",
    );
    const star = tile.querySelector(".fav");
    star.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        star.click();
      }
    };
    star.onclick = (e) => {
      e.stopPropagation();
      state.stars = state.stars.includes(i)
        ? state.stars.filter((v) => v !== i)
        : [i, ...state.stars];
      paint();
      saveState();
    };
    tile.addEventListener(
      "click",
      (e) => {
        if (star.contains(e.target)) return;
        state.recent = [i, ...state.recent.filter((v) => v !== i)].slice(0, 4);
        saveState();
      },
      { capture: true },
    );
  });
  paint();
}
function mountDashboard() {
  document.body.classList.remove("playing", "focusPlay");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  dock("home");
  const grid = $(".tiles");
  const cards = Array.from(grid.children);
  cards.forEach((card,i) => card.dataset.game = hubModes[i]);
  grid.append(...cards.sort((a,b) => gamePriority(a.dataset.game) - gamePriority(b.dataset.game)));
  const hero = $(".hero"),
    nav = $(".leagueNav");
  hero.insertAdjacentHTML(
    "beforebegin",
    '<div class="greeting"><div id="hello" class="shimmer"></div><span id="activeCount" title="3 min" hidden></span><button class="prefs" onclick="settingsSheet()" aria-label="Podešavanja">' +
      glyph("settings") +
      '</button></div><div class="feature"></div>',
  );
  $(".feature").append(hero, nav);
  nav.innerHTML = `<button onclick="hub('daily')"><span><small id="dailyState">5 pitanja</small><b>Dnevni izazov</b><em id="resetTime"></em></span>${glyph("games")}</button>
 <button onclick="hub('rank')"><span><small>1 NA 1 · ELO</small><b>Ranked</b><em id="homeTier">Put karijere</em></span>${glyph("duel")}</button>
 <button onclick="hub('top')">${glyph("top")} Rang-lista ↗</button>`;
  $(".era").after($(".tiles").previousElementSibling);
  grid.previousElementSibling.classList.add("catalogTitle");
  grid.previousElementSibling.insertAdjacentHTML("beforebegin", '<div class="resumeLabel">Nedavno igrano</div><div class="quickRail" id="shortcuts"></div><div class="resumeLabel">Omiljene igre</div><div class="quickRail" id="starShelf"></div>');
  catalog(grid);
  main.append($(".era"));
  friendButton();
  const target = $("#hello");
  function clock() {
    if (!target.isConnected) return;
    const left = 86400 - (Math.floor(Date.now() / 1000) % 86400);
    $("#resetTime").textContent = [
      Math.floor(left / 3600),
      Math.floor((left % 3600) / 60),
      left % 60,
    ]
      .map((v) => String(v).padStart(2, "0"))
      .join(":");
  }
  clock();
  loop = setInterval(clock, 1000);
  authReady.then(async () => {
    if (!target.isConnected) return;
    if (!me?.guest) shelf();
    target.classList.remove("shimmer");
    if (!me) {
      target.innerHTML =
        '<button onclick="openGuest()">Igraj kao gost →</button>';
      return;
    }
    if (me.guest) {
      target.innerHTML =
        portrait(me.username) +
        '<div><b translate="no">' +
        me.username +
        "</b><small>Gost</small></div>";
      return;
    }
    target.innerHTML =
      portrait(me.username) +
      "<div>Zdravo, <b translate='no'>" +
      me.username +
      "</b></div>";
    try {
      const d = await competitionRequest("passport");
      if (!target.isConnected) return;
      const xp =
        d.stats.games * 20 + (d.stats.wins || 0) * 30 + d.completed * 50;
      const elo = d.rating?.elo ?? 1000;
      target.innerHTML =
        portrait(me.username + String(d.identity?.avatar || 0)) +
        '<div>Zdravo, <b translate="no">' +
        me.username +
        "</b><small>Nivo " +
        (1 + Math.floor(xp / 250)) +
        " · " +
        tier(elo) +
        "</small></div>";
      $("#homeTier").textContent = tier(elo) + " · " + elo + " Elo";
      if (d.days[0]?.day === d.day)
        $("#dailyState").textContent = d.days[0].hits + "/5 ✓";
    } catch {}
  });
}
function heartbeat() {
  if (me && !me.guest && !document.hidden)
    competitionRequest("presence").catch(() => {});
}

setInterval(heartbeat, 90000);
document.addEventListener("visibilitychange", heartbeat);
function playerDetails(p, season) {
  const year = Number(season.match(/\d{4}(?=\/)/)?.[0]);
  const id =
    p.person ??
    league.names.findIndex(
      (name, i) =>
        name === p.name && league.history[i].some((h) => h[0] === p.club),
    );
  const bio = league.bio[id] || [];
  const reg = league.rosters[year]?.find((r) => r[0] === id && r[1] === p.club);
  return {
    flag: playerFlags[bio[2]?.trim()],
    no: reg?.[2] || p.number,
    position: (reg?.[3] || bio[0] || "").slice(0, 1),
    photo: playerImages[[year, p.club, id].join(":")],
  };
}
function rosterBadge(p, season) {
  const d = playerDetails(p, season);
  return `<span class="headshot" style="${kit(p.club)}"><span>${d.no ?? "–"}</span>${d.photo ? '<img alt="" src="' + d.photo + '" referrerpolicy="no-referrer" onload="this.parentElement.classList.add(\'loaded\')" onerror="this.remove()">' : ""}</span>`;
}
function playerLine(p, season) {
  const d = playerDetails(p, season);
  return (
    (crests[p.club]
      ? '<img class="crestTiny" alt="" src="' +
        crests[p.club] +
        '" onerror="this.remove()">'
      : "") +
    displayClub(p.club) +
    (d.flag
      ? ' <img alt="' +
        d.flag[0] +
        '" title="' +
        d.flag[0] +
        '" src="' +
        d.flag[1] +
        '">'
      : "") +
    [d.position, d.no != null ? "#" + d.no : ""]
      .filter(Boolean)
      .map((s) => " · " + s)
      .join("")
  );
}
function teamCourt(game, id) {
  return `<div class="wood"><small translate="no">${game.names[id]}</small>${game.slots[
    id
  ]
    .map((index, i) => {
      const p = game.deck[index];
      return p
        ? `<span title="${p.name}">${rosterBadge(p, game.season)}<b translate="no">${p.name.split(" ").at(-1)}</b></span>`
        : '<span class="openSpot">' + (i + 1) + "</span>";
    })
    .join("")}</div>`;
}
