const $ = (s) => document.querySelector(s),
  main = $("main");
const clean = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "dj");
const safe = (s) =>
  s
    .replace(/[^\p{L}0-9 _-]/gu, "")
    .trim()
    .slice(0, 16);
let choose,
  available,
  loop,
  epoch = 0,
  room,
  g,
  busy = false,
  again,
  offset = 0,
  previous = "",
  resultText = "";
const season = "Evroliga • 2023/24 • Regularna sezona";
const icons = [
  "M4 19V5m-3 3 3-3 3 3m10-3v14m-3-3 3 3 3-3",
  "M3 21v-2q0-5 7-5m-5-7a5 5 0 1 0 10 0 5 5 0 1 0-10 0m9 8a3 3 0 1 1 4 3v1m0 3h.1",
  "M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18",
  "M5 4h14l3 6-4 2v9H6v-9l-4-2zM9 4q3 8 6 0M10 12h4v5h-4z",
];
function reset() {
  if (room) sessionStorage.removeItem("brRoom");
  clearInterval(loop);
  epoch++;
  room = null;
  g = null;
  busy = false;
  previous = "";
  scrollTo(0, 0);
}
function page(html) {
  main.innerHTML =
    '<button class="back" onclick="home()">← Sve igre</button><section>' +
    html +
    '<div id="error" role="alert"></div></section>';
}

const yearName = (y) => y + "/" + String(+y + 1).slice(-2);
const archivePlayers = league.names.map((n, i) => [
  n +
    (league.names.indexOf(n) !== league.names.lastIndexOf(n)
      ? " (" + league.history[i][0][1] + ")"
      : ""),
  league.history[i].map((t) => t[0]),
]);
const byName = [...archivePlayers].sort((a, b) => a[0].localeCompare(b[0]));
const displayClub = (c) => clubs[c] || league.teams[c] || c;
const years = Object.keys(league.rosters).reverse();
let era = 0;
const seasonOptions = (years) =>
  years
    .map((y) => '<option value="' + y + '">' + yearName(y) + "</option>")
    .join("");
function home() {
  reset();
  main.innerHTML = `<div class="hero"><div class="tag">1 NA 1 &nbsp; / &nbsp; 24 SEKUNDE</div><h1>EURO <span>501</span></h1><p>Biraj košarkaše i oduzimaj njihov učinak. Ko prvi stigne tačno do nule?</p><div class="actions"><button class="go" onclick="setup('duel')">Igraj duel &nbsp; →</button><button onclick="setup('online')">Kreiraj sobu</button></div></div>
 <div class="era"><div><small>ARHIVA EVROLIGE</small><h3>${league.names.length.toLocaleString("sr-Latn")} igrača · 27 sezona</h3></div><button onclick="directory()">Istraži igrače ↗</button><button onclick="scoreQuiz()">Ko je pobedio? →</button></div><div class="title">Solo igre <span>Evroliga</span></div><div class="tiles">${[
   [
     "Više ili manje",
     "Uporedi statistiku i produži niz.",
     "#b2a1ff",
     "higher()",
   ],
   ["Pogodi igrača", "Pet tragova za skriveno ime.", "#ff8e46", "guess()"],
   ["Dnevna mreža", "Devet polja, devet pokušaja.", "#62d9a8", "grid()"],
   ["Trening 501", "Vežbaj završnicu bez rivala.", "#74bcff", "setup(1)"],
 ]
   .map(
     ([title, desc, color, fn], i) =>
       `<button class="tile" style="--c:${color}" onclick="${fn}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[i]}"/></svg><h3>${title}</h3><p>${desc}</p></button>`,
   )
   .join(
     "",
   )}</div>${archiveTiles()}<div class="title">Još duela <span>Na istom uređaju</span></div><div class="grid"><button class="duo" onclick="basket()"><em>21</em><div><h3>Basket 21</h3>Biraj šut za 1, 2 ili 3 poena.</div></button><button class="duo" onclick="basket(true)"><em>5×</em><div><h3>Brzi duel</h3>Po pet napada za pobedu.</div></button></div>`;
}
function save(game, value, text) {
  resultText = "Buzzer Rivals • " + game + " • " + text;
  try {
    const list = JSON.parse(localStorage[resultKey()] || "[]");
    localStorage[resultKey()] = JSON.stringify(
      [
        {
          game,
          value,
          text,
          day: Math.floor(Date.now() / 86400000),
          date: new Date().toLocaleDateString("sr-Latn"),
        },
        ...list,
      ].slice(0, 100),
    );
  } catch {}
}
function records() {
  reset();
  let list = [];
  try {
    list = JSON.parse(localStorage[resultKey()] || "[]");
  } catch {}

  let today = Math.floor(Date.now() / 86400000),
    days = new Set(list.map((r) => r.day)),
    streak = 0;
  if (!days.has(today)) today--;
  while (days.has(today - streak)) streak++;
  let best = (game) =>
    Math.max(0, ...list.filter((r) => r.game === game).map((r) => r.value));
  page(
    '<small>Na ovom uređaju • do 100 poslednjih partija</small><h2>Moji rezultati</h2><div class="grid"><div class="score active">Partije<strong>' +
      list.length +
      '</strong></div><div class="score">Dani u nizu<strong>' +
      streak +
      '</strong></div></div><h3>Rekordi</h3><div class="notice">Više ili manje · ' +
      best("Više ili manje") +
      "<br>Pogodi igrača · " +
      best("Pogodi igrača") +
      "/500<br>Dnevna mreža · " +
      best("Dnevna mreža") +
      '/9</div><h3>Istorija</h3><div id="results"></div>',
  );
  $("#results").innerText = list.length
    ? ""
    : "Završi prvu partiju da vidiš rezultat.";
  for (let item of list) {
    let d = document.createElement("div");
    d.className = "result";
    d.innerText = item.date + " · " + item.game + " — " + item.text;
    $("#results").append(d);
  }
}
async function share(el) {
  try {
    await navigator.clipboard.writeText(resultText);
    el.textContent = "Kopirano ✓";
  } catch {
    prompt("Kopiraj rezultat", resultText);
  }
}
const shareBtn = '<button onclick="share(this)">Podeli rezultat</button>';
function picker(pool, cb, showClub = true, source = P) {
  available = pool;
  choose = cb;
  $("#pick").innerHTML =
    '<div class="searchbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input id="q" type="search" aria-label="Pretraži igrače" autocomplete="off" placeholder="Pretraži igrače…" oninput="filterNames()"></div><div id="opts"></div>';
  mobilePicker();
  window.filterNames = () => {
    $("#opts").innerHTML =
      available
        .filter((p) => clean(p[0]).includes(clean($("#q").value)))
        .slice(0, source === P ? 500 : 100)
        .map(
          (p) =>
            `<button class="row" onclick="choose(${source.indexOf(p)})"><span class="person"><i>${p[0]
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join(
                "",
              )}</i>${p[0]}</span><span class="muted">${showClub ? p[1].map((c) => clubs[c]).join(" / ") : ""}</span></button>`,
        )
        .join("") || "Nema rezultata";
  };
  filterNames();
}
function setup(mode) {
  if (mode === "online" && !me) return account(false, () => setup(mode));
  reset();
  again = mode;
  if(mode==="online")return onlineMenu();
  page(`<small>${season}</small><h2>${mode === 1 ? "Solo trening" : mode === "online" ? "Privatna soba" : "Duel na istom uređaju"}</h2>
 <div class="notice">${displayName()}${mode === "duel" ? " · Gost" : ""}</div>
 <label>Početni rezultat<select id="total"><option>301</option><option selected>501</option><option>1001</option></select></label>
 <p>Za 24 sekunde izaberi košarkaša. Njegov sezonski zbir se oduzima od tvog rezultata. Pređeš li nulu, gubiš potez. Svako ime možeš koristiti samo jednom u meču.</p><p>Na 50 ili manje biraš kategoriju. Posle 12 rundi bliži nuli pobeđuje. Oba igrača imaju jednak broj poteza.</p>
 <button class="go" onclick="start()">${mode === "online" ? "Otvori sobu" : "Počni"} →</button>`);
}
function join() {
  if (!me) return account(false, join);
  reset();
  page(
    '<small>Online duel</small><h2>Uđi u sobu</h2><input id="code" maxlength="6" placeholder="Kod sobe"><button class="go" onclick="connect({type:&#39;join&#39;,code:document.querySelector(&#39;#code&#39;).value.trim().toUpperCase()})">Pridruži se →</button>',
  );
}
function start() {
  let total = +$("#total").value;
  if (again === "online") return connect({ type: "new", total });
  g = create(again === 1 ? [displayName()] : [displayName(), "Gost"], total);
  offset = 0;
  render();
  loop = setInterval(tick, 150);
}
async function connect(a) {
  if (location.protocol === "file:") {
    $("#error").textContent = "Za sobe otvori igru preko servera (npm start).";
    return;
  }
  await remote(a);
  if (room) {
    sessionStorage.brRoom = JSON.stringify(room);if(location.search)history.replaceState(null,"",location.pathname);
    loop = setInterval(tick, 150);
  }
}
let poll = 0;
async function remote(a,retries=2) {
  if (busy) {
    if (a.type !== "poll" && (a.seq !== undefined || a.match)) {
      let token = epoch;
      setTimeout(() => {
        if (epoch === token && (a.match ? a.match===g?.match&&a.step===g.step : a.seq === g?.log.length)) remote(a);
      }, 120);
    }
    return;
  }
  busy = true;
  let token = epoch;
  try {
    let res = await fetch("/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...room, ...a, seq: g?.log.length }),
      signal: AbortSignal.timeout(5000),
    });
    let d = await res.json();
    if (token !== epoch) return;
    if (!res.ok) {
      if(res.status===409&&a.match&&retries>0){busy=false;return await remote(a,retries-1)}
      if (res.status === 404 || res.status === 403) {
        sessionStorage.removeItem("brRoom");
        clearInterval(loop);
      }
      throw Error(d.error || "Neuspešan ulazak");
    }
    room = { code: d.code, key: d.key, id: d.id, mode:d.mode||"euro" };
    offset = d.now - Date.now();
    g = d.game;
    let state = JSON.stringify([g, d.voted]);
    if (state !== previous) {
      previous = state;
      render(d.voted);
    }
    if ($("#error")) $("#error").textContent = "";
  } catch (e) {
    if (token === epoch && $("#error"))
      $("#error").textContent = " " + e.message;
  } finally {
    if (token === epoch) busy = false;
  }
}
function updateClock(t) {
  const el = $("#clock");
  if (!el) return;
  el.textContent = String(Math.max(0, t)).padStart(2, "0");
  el.classList.toggle("urgent", t <= 5);
  if ($(".expanded .seconds"))
    $(".expanded .seconds").textContent = el.textContent;
  el.style.setProperty(
    "--time",
    Math.min(1, Math.max(0, t / 24)) * 360 + "deg",
  );
}
function tick() {
  if (room && Date.now() > poll) {
    poll = Date.now() + 950;
    remote({ type: "poll" });
  }
  if(g?.mode){if($("#clock"))updateClock(Math.ceil((g.until-Date.now()-offset)/1000));return}
  if (g?.phase !== "live") return;
  let t = Math.max(0, Math.ceil((g.until - Date.now() - offset) / 1000));
  if ($("#clock")) updateClock(t);
  if (!room && !t) move("skip");
}
function move(type, index) {
  let a = { type, index, seq: g.log.length, k: +$("#category")?.value };
  if (room) return remote(a);
  if (act(g, g.who, a, P)) render();
}
function render(voted) {
  if(g?.mode)return renderOnline(voted);
  const restore =
    document.querySelector("#clock") &&
    document.querySelector("#q") &&
    g?.phase === "live"
      ? {
          value: document.querySelector("#q").value,
          category: document.querySelector("#category")?.value,
          scroll: document.querySelector("#opts").scrollTop,
        }
      : null;
  if (!restore) scrollTo(0, 0);
  if (!g)
    return page(
      `<small>${duelModes[room.mode||"euro"][0]} · 1 na 1</small><h2>Čekamo rivala</h2><p>Podeli link sa prijateljem ili mu pošalji kod sobe.</p><strong>${room.code}</strong><input id="invite" readonly aria-label="Link za poziv" value="${location.origin}/?join=${room.code}" onclick="this.select()"><div class="actions"><button class="go" onclick="sendInvite(this,true)">Pozovi prijatelja ↗</button><button onclick="sendInvite(this,false)">Kopiraj link</button></div>`,
    );
  let mine = !room || room.id === g.who,
    done = g.phase === "done",
    live = g.phase === "live";
  let board = `<div class="row game-head"><small>Euro ${g.total} &nbsp; / &nbsp; Runda ${g.round} od 12</small>${live ? '<span id="clock">24</span>' : ""}</div><div class="${g.names.length === 2 ? "grid" : ""}">${g.names.map((n, i) => `<div class="score ${!done && g.who === i ? "active" : ""}"><div class="score-name">${n}${room?.id === i ? " (ti)" : ""}</div><strong>${g.score[i]}</strong><div class="progress"><div style="width:${(100 * g.score[i]) / g.total}%"></div></div></div>`).join("")}</div>`;
  let history = g.log.map(
    (l) =>
      `<div class="history row"><span>${l.round}. ${g.names[l.id]} · ${l.name} ${l.k ? " / " + stats[l.k] : ""}</span><b>${l.bust ? "BUST " + l.v : "−" + l.v}</b></div>`,
  );
  let content = "";
  if (done) {
    let winner = g.score.indexOf(Math.min(...g.score)),
      title =
        g.names.length === 1
          ? g.score[0]
            ? "Kraj treninga"
            : "Tačno nula!"
          : g.score[0] === g.score[1]
            ? "Nerešeno"
            : g.names[winner] + " pobeđuje!";
    if (!voted)
      save("Euro " + g.total, g.score[0], title + " · " + g.score.join(" / "));
    content = `<h2>${title}</h2><div class="actions"><button class="go" onclick="room?move('rematch'):setup(again)" ${voted ? "disabled" : ""}>${voted ? "Čekamo rivala" : "Revanš"}</button>${shareBtn}</div>`;
  } else if (!mine) content = "<p>Na potezu je " + g.names[g.who] + ".</p>";
  else if (!live)
    content = `<h2>${g.names[g.who]}, na potezu si</h2><button class="go" onclick="move('ready')">Pokreni 24 s →</button>`;
  else
    content = `<div class="category"><div class="muted">${season}</div><label>${g.score[g.who] <= 50 ? (g.options.length > 1 ? "Završnica · izaberi kategoriju" : "Završnica") : "Kategorija"}<select id="category" ${g.options.length === 1 ? "disabled" : ""}>${g.options.map((k) => `<option value="${k}">${stats[k]}</option>`).join("")}</select></label></div><div id="pick"></div><div class="actions"><button onclick="move('skip')">Preskoči</button>${g.bonus[g.who] ? "<button onclick=\"move('bonus')\">Tajm-aut +15 s</button>" : ""}</div>`;
  page(
    board +
      content +
      (history.length ? "<h3>Potezi</h3>" + history.join("") : ""),
  );
  if (live && mine)
    picker(
      P.filter((p, i) => !g.used.includes(i)).sort((a, b) =>
        a[0].localeCompare(b[0]),
      ),
      (i) => move("pick", i),
    );
  if (restore && $("#q")) {
    $("#q").value = restore.value;
    filterNames();
    $("#opts").scrollTop = restore.scroll;
    if (restore.category) $("#category").value = restore.category;
  }
  tick();
}
const clubs = {
  RED: "Zvezda",
  PAR: "Partizan",
  MCO: "Monako",
  MAD: "Real",
  BAR: "Barselona",
  PAN: "Panatinaikos",
  OLY: "Olimpijakos",
  ULK: "Fener",
  MIL: "Milano",
  TEL: "Makabi",
  BAS: "Baskonija",
  ASV: "Asvel",
  BER: "Alba",
  PAM: "Valensija",
  VIR: "Virtus",
  IST: "Efes",
  ZAL: "Žalgiris",
  MUN: "Bajern",
};
function higher(a = rand(P.slice(0, 180)), n = 0, last = "") {
  reset();
  let k = rand([3, 4, 5, 6, 7, 8, 10]),
    b = rand(
      P.filter((p) => p[10] >= 10 && p[k] !== a[k])
        .sort((p, q) => Math.abs(p[k] - a[k]) - Math.abs(q[k] - a[k]))
        .slice(0, Math.max(15, 250 - n * 24)),
    );
  page(
    `<small>Niz ${n} / ${season}</small><h2>${stats[k]}</h2><p class="good">${last}</p>${a[0]}<strong>${a[k]}</strong><p>Da li je ${b[0]} imao više ili manje?</p><div class="grid"><button class="go" onclick="choose(true)">↑ Više</button><button onclick="choose(false)">↓ Manje</button></div>`,
  );
  choose = (up) => {
    let msg = b[0] + " · " + stats[k] + " " + b[k];
    if (up === b[k] > a[k]) higher(b, n + 1, "Tačno! " + msg);
    else {
      save("Više ili manje", n, "Niz " + n);
      page(
        `<small>Kraj niza</small><h2>${n} tačnih</h2><p>${stats[k]} · ${a[0]} ${a[k]} / ${b[0]} ${b[k]}</p><div class="actions"><button class="go" onclick="higher()">Ponovi</button>${shareBtn}</div>`,
      );
    }
  };
}
function guess(used = [], pts = 0, last = "") {
  reset();

  const P = archivePlayers;
  const pool = era ? league.rosters[era].map((r) => r[0]) : P.map((_, i) => i);
  const id = rand(pool.filter((i) => !used.includes(P[i]))),
    a = P[id],
    h = league.history[id],
    b = league.bio[id];
  let i = 0,
    season = era
      ? "Evroliga · " + yearName(era)
      : "Evroliga · 2000/01 – 2026/27";

 const registration=league.rosters[h.at(-1)[2]].find(p=>p[0]===id&&p[1]===h.at(-1)[0])
 const teammate=league.rosters[h.at(-1)[2]].find(p=>p[0]!==id&&p[1]===h.at(-1)[0])
 const country=playerFlags[b[2]?.trim()]
 const clues=['Klubovi',posName[b[0]]||'Prva sezona · '+yearName(h[0][1]),country?'<img width="22" height="16" alt="" src="'+country[1]+'"> '+country[0]:'Saigrač · '+(P[teammate?.[0]]?.[0]||'—'),b[1]?b[1]+' cm':'Saigrač · '+(P[teammate?.[0]]?.[0]||'—'),registration?.[2]?'Broj na poslednjem dresu · '+registration[2]:'Poslednji saigrač · '+(P[teammate?.[0]]?.[0]||'—')]
  function show() {
    page(
      `<small>Pogodi igrača · ${used.length + 1}/5 · ${pts} PTS</small><p>${season}</p>${!used.length && !i ? '<select aria-label="Sezona" onchange="era=+this.value;guess()"><option value="0">Sve sezone</option>' + seasonOptions(years) + "</select>" : ""}${last ? '<div class="notice">' + last + "</div>" : ""}<div class="cluebox"><div class="row"><small>Klubovi</small><div class="markers" aria-label="Trag ${i + 1} od 5">${clues.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div></div>${timeline(h)}${clues
        .slice(1, i + 1)
        .map((h) => `<div class="clueline">${h}</div>`)
        .join(
          "",
        )}</div><div class="row"><button onclick="choose(-1)">${i < 4 ? "Novi trag" : "Predaj se"}</button><b>${100 - i * 20} pts</b></div><div id="pick"></div>`,
    );
    if ($("section select")) $("section select").value = era;
    picker(
      byName,
      (idx) => {
        let correct = P[idx] === a;
        if (!correct && ++i < 5) {
          last =
            idx === -1
              ? "Sledeći trag"
              : "Nije " + P[idx][0] + ". Pokušaj ponovo.";
          return show();
        }
        pts += correct ? 100 - i * 20 : 0;
        let msg = (correct ? "Tačno! " : "Rešenje · ") + a[0];
        if (used.length < 4) guess([...used, a], pts, msg);
        else {
          save("Pogodi igrača", pts, pts + " / 500");
          page(
            `<p>${msg}</p><h2>${pts} / 500</h2><div class="actions"><button class="go" onclick="guess()">Ponovi</button>${shareBtn}</div>`,
          );
        }
      },
      false,
      P,
    );
  }
  show();
}
function grid() {
  reset();
  let day = Math.floor(Date.now() / 86400000),
    teams = Object.keys(clubs),
    cols = [
      "150+ poena",
      "60+ skokova",
      "30+ asist.",
      "15+ trojki",
      "20+ mečeva",
      "10+ ukradenih",
    ],
    test = [
      (p) => p[3] >= 150,
      (p) => p[4] >= 60,
      (p) => p[5] >= 30,
      (p) => p[6] >= 15,
      (p) => p[10] >= 20,
      (p) => p[7] >= 10,
    ];
  let order = [day % 6, (day + 1) % 6, (day + 3) % 6],
    rows = [];
  function ok(p, i) {
    return p[1].includes(rows[Math.floor(i / 3)]) && test[order[i % 3]](p);
  }
  function solve(i, u) {
    return (
      i === rows.length * 3 ||
      P.some((p) => ok(p, i) && !u.includes(p) && solve(i + 1, [...u, p]))
    );
  }
  for (let t of teams.slice(day % 18).concat(teams.slice(0, day % 18))) {
    rows.push(t);
    if (!solve(0, [])) rows.pop();
    if (rows.length === 3) break;
  }
  let cells = Array(9).fill(""),
    taken = [],
    tries = 9,
    msg = "";
  function draw() {
    page(
      `<small>${season}</small><h2>Dnevna mreža · ${taken.length}/9</h2><p>Izaberi polje pa košarkaša. Svako ime važi jednom. Preostalo pokušaja: ${tries}.</p><div class="matrix">${cells.map((c, i) => `<button class="${c ? "filled" : ""}" ${c || !tries ? "disabled" : ""} onclick="chooseCell(${i})">${clubs[rows[Math.floor(i / 3)]]}<span>${cols[order[i % 3]]}</span><b>${c || "+"}</b></button>`).join("")}</div><p>${msg}</p><div id="pick"></div>${!tries ? shareBtn : ""}`,
    );
  }
  window.chooseCell = (i) => {
    document
      .querySelectorAll(".matrix button")
      .forEach((e, j) => e.classList.toggle("active", i === j));
    picker(
      P.filter((p) => !taken.includes(p)).sort((a, b) =>
        a[0].localeCompare(b[0]),
      ),
      (idx) => {
        let p = P[idx];
        tries--;
        msg = p[0];
        if (ok(p, i)) {
          cells[i] = p[0];
          taken.push(p);
          msg += " ✓";
        } else msg += " ✗";
        if (!tries) {
          msg += " · Kraj igre";
          save(
            "Dnevna mreža",
            taken.length,
            taken.length + "/9 " + cells.map((c) => (c ? "🟩" : "⬛")).join(""),
          );
        }
        draw();
      },
      false,
    );
  };
  draw();
}
home();

const invited=new URLSearchParams(location.search).get('join')?.trim().toUpperCase()
if(location.protocol!=='file:'&&/^[0-9A-F]{6}$/.test(invited)&&JSON.parse(sessionStorage.brRoom||'null')?.code!==invited){
 const accept=()=>{join();$('#code').value=invited;$('#code').readOnly=true;$('section h2').textContent='Poziv na duel 1 na 1'}
 authReady.then(()=>{if(me)accept();else account(false,accept)})
}else if(location.protocol!=='file:'&&sessionStorage.brRoom){

  room = JSON.parse(sessionStorage.brRoom);
  page("Povezivanje…");
  remote({ type: "poll" });
  loop = setInterval(tick, 150);
}
function basket(quick = false) {
  reset();
  page(`<small>Na istom uređaju • ${season}</small><h2>${quick ? "Brzi duel" : "Basket 21"}</h2>
 <div class="notice">${displayName()} · Gost</div>
 <p>${quick ? "Svako ima pet napada. Pogodi ko je najbolji u prikazanoj kategoriji. Ako ste izjednačeni, oboje dobijate novi pokušaj." : "Biraj šut za 1, 2 ili 3 poena. Što više vredi, to su razlike manje. Ako promašiš, rival može da ukrade poene. Igra se do 21, uz dva razlike."}</p><button class="go" id="start">Počni →</button>`);
  $("#start").onclick = () => {
    let names = [displayName(), "Gost"],
      total = [0, 0],
      attacker = rand([0, 1]),
      pos = 0,
      feedback = "",
      question,
      steal = false;
    const board = () =>
      `<small>${quick ? "Brzi duel" : "Basket 21"} • Napad ${pos + 1}</small><div class="grid">${names.map((n, i) => `<div class="score ${i === (steal ? 1 - attacker : attacker) ? "active" : ""}">${n}<strong>${total[i]}</strong></div>`).join("")}</div>`;
    function prepare() {
      let over = quick
        ? pos >= 10 && pos % 2 === 0 && total[0] !== total[1]
        : Math.max(...total) >= 21 && Math.abs(total[0] - total[1]) >= 2;
      if (over) {
        let winner = names[total[0] > total[1] ? 0 : 1];
        save(
          quick ? "Brzi duel" : "Basket 21",
          Math.max(...total),
          winner + " pobeđuje · " + total.join(" / "),
        );
        return page(
          board() +
            `<h2>${winner} pobeđuje!</h2><p>${feedback}</p><div class="actions"><button class="go" onclick="basket(${quick})">Revanš</button>${shareBtn}</div>`,
        );
      }
      page(
        board() +
          `<p>${feedback}</p><h3>${names[steal ? 1 - attacker : attacker]} · ${steal ? "Ukradi " + question.value + "!" : quick ? "Na potezu" : "Izaberi šut"}</h3><div class="actions">${(quick || steal ? [1] : [1, 2, 3]).map((v) => `<button class="go" onclick="choose(${v})">${quick || steal ? "Kreni" : "+" + v}</button>`).join("")}</div>`,
      );
      choose = (v) => {
        if (!steal) {
          let k = rand([3, 4, 5, 6, 7]),
            sorted = P.filter((p) => p[10] > 12).sort((a, b) => b[k] - a[k]);
          sorted = sorted.filter((p, i) => !i || p[k] !== sorted[i - 1][k]);
          let start = Math.floor(
              Math.random() * Math.min(35, sorted.length - 5),
            ),
            step = Math.max(
              1,
              Math.floor(
                (sorted.length - start - 1) / [1, 4, 10, 35][quick ? 2 : v],
              ),
            );
          let picks = [0, 1, 2, 3].map((i) => sorted[start + step * i]);
          question = {
            k,
            value: v,
            best: picks[0],
            choices: picks.sort(() => Math.random() - 0.5),
          };
        }
        let { k, value, best, choices } = question;
        page(
          board() +
            `<div class="row"><h3>Ko ima najviše?</h3><span id="clock">24</span></div><small>${stats[k]} / ${season}</small><div class="answers">${choices.map((p, i) => `<button onclick="choose(${i})">${p[0]}</button>`).join("")}</div>`,
        );
        let end = Date.now() + 24000;
        loop = setInterval(() => {
          let t = Math.ceil((end - Date.now()) / 1000);
          updateClock(t);
          if (t <= 0) choose(-1);
        }, 100);
        choose = (i) => {
          clearInterval(loop);
          if (Date.now() >= end) i = -1;
          let ok = choices[i] === best;
          if (ok) total[steal ? 1 - attacker : attacker] += value;
          if (!ok && !quick && !steal) {
            if (i >= 0) choices.splice(i, 1);
            steal = true;
            feedback = "Promašaj! Rival ima šansu za krađu.";
          } else {
            feedback =
              (ok ? "Pogodak! " : "Promašaj. ") +
              best[0] +
              " · " +
              stats[k] +
              " " +
              best[k];
            steal = false;
            attacker = 1 - attacker;
            pos++;
          }
          prepare();
        };
      };
    }
    prepare();
  };
}
function archiveTiles() {
  const games = [
    [
      "Sezonski sastav",
      "Pogodi pet startera i celu klupu.",
      "lineup(false)",
      "#ff8545",
      "M3 3h18v18H3zM8 3v6a4 4 0 0 0 8 0V3M3 9a9 9 0 0 0 18 0",
    ],
    [
      "Ko nedostaje?",
      "Pronađi skrivenog člana sezonske petorke.",
      "lineup(true)",
      "#72c5ff",
      icons[3],
    ],
    [
      "Put karijere",
      "Otkrij ime iz niza klubova.",
      "career(0)",
      "#c4a5ff",
      "M4 6h12a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h12m-4-4 4 4-4 4M2 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
    ],
    [
      "Skriveni klub",
      "Popuni prazninu u karijeri.",
      "career(1)",
      "#73e5be",
      "M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM9 9a3 3 0 1 1 4 3v1m0 3h.1",
    ],
    [
      "Oba dresa",
      "Pronađi igrača koji povezuje klubove.",
      "career(2)",
      "#f3ce77",
      "M10 14l4-4m-7 1-3 3a5 5 0 0 0 7 7l3-3m-4-12 3-3a5 5 0 0 1 7 7l-3 3",
    ],
    [
      "Poređaj klubove",
      "Složi karijeru od prve do poslednje stanice.",
      "career(3)",
      "#ffa590",
      "M9 5h12M9 12h9M9 19h6M3 3v18m-2-3 2 3 3-3",
    ],
  ];
  return (
    '<div class="title">Petorke i karijere <span>2000/01 – 2026/27</span></div><div class="tiles extra">' +
    games
      .map(
        ([title, desc, fn, color, path]) =>
          `<button class="tile" style="--c:${color}" onclick="${fn}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg><h3>${title}</h3><p>${desc}</p></button>`,
      )
      .join("") +
    "</div>"
  );
}
const posName = { Guard: "Bek", Forward: "Krilni igrač", Center: "Centar" };
function lineup(missing) {
  reset();
  const P = archivePlayers,
    clubs = {
      ...league.teams,
      ...Object.fromEntries(
        Object.keys(league.teams).map((c) => [c, displayClub(c)]),
      ),
    },
    archive = { ...league, lineups: league.starts };
  const title = missing ? "Ko nedostaje?" : "Sezonski sastav";
  let current,
    target = -1,
    missed = new Set(),
    tries,
    clues,
    over,
    solved,
    points = 0,
    message = "",
    pool = [];
  page(`<small>Evroliga · Regularna sezona</small><h2>${title}</h2><p>${missing ? "Pogodi ko nedostaje u petorci." : "Pogodi pet najčešćih startera i sve rezerve koje su nastupile za klub."} Kod istog broja startova prednost ima veća minutaža. Klikni na dres za zastavu i visinu. Dodatni trag vredi −20 bodova.</p>
 <label>Sezona<select id="year">${seasonOptions(years)}</select></label><label>Klub<select id="team"></select></label><p class="muted" id="coverage"></p><button class="go" id="begin">Igraj →</button>`);
  const selector = $("#year");
  selector.value = "2023";
  function fill(arr) {
    pool = arr;
    $("#team").innerHTML = pool.length
      ? '<option value="">Nasumičan klub</option>' +
        pool
          .map(([, c]) => '<option value="' + c + '">' + clubs[c] + "</option>")
          .join("")
      : "<option>Nema potpunih podataka</option>";
    $("#coverage").textContent = pool.length
      ? "Dostupni su samo klubovi sa potpunim podacima o starterima."
      : "Zapisnici za ovu sezonu još nisu kompletni. Izaberi drugu sezonu.";
    $("#begin").disabled = !pool.length;
  }
  selector.onchange = async () => {
    const y = +selector.value;
    fill(offlineSquads.filter((t) => t[0] === y));
    if (location.protocol === "file:") return;
    try {
      let r = await fetch("/api/squads?year=" + y);
      if (!r.ok) return;
      let data = await r.json();
      if (
        !selector.isConnected ||
        +selector.value !== y ||
        data.length <= pool.length
      )
        return;
      const previous = $("#team").value;
      fill(data);
      if (previous) $("#team").value = previous;
    } catch {}
  };
  selector.onchange();
  $("#begin").onclick = () => {
    current = rand(
      pool.filter((t) => !$("#team").value || t[1] === $("#team").value),
    );
    if (!current) return;
    let list = current[2];
    current = [
      current[0],
      current[1],
      [
        ...list
          .slice(0, 5)
          .sort((a, b) => archive.bio[b[0]][1] - archive.bio[a[0]][1]),
        ...(missing ? [] : list.slice(5)),
      ],
    ];
    solved = current[2].map(() => missing);
    if (missing) solved[Math.floor(Math.random() * 5)] = false;
    clues = solved.map(() => 0);
    tries = missing ? 3 : 5;
    scrollTo(0, 0);
    draw();
  };
  function draw() {
    const [y, c, five] = current,
      max = missing ? 100 : five.length * 100;
    if (over)
      save(
        title,
        points,
        clubs[c] + " " + yearName(y) + " · " + points + "/" + max,
      );
    const position = (j) => posName[archive.bio[five[j][0]][0]] || "Igrač";
    const court = `<div class="court"><svg class="lines" viewBox="0 0 500 360" preserveAspectRatio="none" aria-hidden="true"><path d="M25 0v94a225 196 0 0 0 450 0V0M170 0v132h160V0M250 0v25m-34 0h68M194 360a56 56 0 0 1 112 0"/><circle cx="250" cy="132" r="49"/><circle cx="250" cy="39" r="11"/><path d="M214 39a36 36 0 0 0 72 0"/></svg>${five
      .slice(0, 5)
      .map(([i, d], j) => {
        const revealed = solved[j] || over;
        return `<button data-slot="${j}" class="jersey ${solved[j] ? "hit" : over ? "miss" : ""}" aria-pressed="false" aria-label="${revealed ? P[i][0] : position(j) + " " + (j + 1) + ", prikaži trag"}">
      <svg viewBox="0 0 72 80" aria-hidden="true"><path fill="currentColor" d="M23 3Q36 19 49 3L60 7Q58 28 69 34L67 76Q36 81 5 76L3 34Q14 28 12 7Z"/>
      <path d="M19 5Q36 27 53 5M16 7Q18 27 4 38M56 7Q54 27 68 38M5 70Q36 74 67 70" stroke="var(--trim)" stroke-width="3" fill="none"/>
      <path fill="#0001" d="M6 74L64 35L67 76Q36 80 6 74Z"/>
      <text x="36" y="58" text-anchor="middle">${revealed ? d : "?"}</text></svg>
      <span>${revealed ? P[i][0] : position(j)}</span></button>`;
      })
      .join("")}</div>`;
    const bench = missing
      ? ""
      : `<div class="row benchTitle"><h3>Rezerve</h3><span>${solved.slice(5).filter(Boolean).length} / ${five.length - 5}</span></div><div class="bench">${five
          .slice(5)
          .map(([i, d], n) => {
            const j = n + 5;
            return `<button data-slot="${j}" class="${solved[j] ? "hit" : ""}"><b>${over || solved[j] ? "#" + d : "?"}</b>${over || solved[j] ? P[i][0] : position(j)}</button>`;
          })
          .join("")}</div>`;
    page(`<div class="match-top"><div><small>${title} · ${yearName(y)}</small><h2>${clubs[c]}</h2><div class="muted">Petorka po broju startova · Regularna sezona</div></div><div class="tally">${points}<span> / ${max}</span></div></div>
 <div class="formation"><div>${court}<div class="row statusline"><span>${solved.slice(0, 5).filter(Boolean).length} / 5 startera</span><span class="lives">${Array.from({ length: missing ? 3 : 5 }, (_, i) => '<i class="' + (i < tries ? "left" : "") + '">♥</i>').join("")}</span></div>${bench}</div>
 <div class="roster"><div class="row"><h3>${over ? "Kraj igre" : "Ko je u timu?"}</h3>${over ? "" : '<button id="give">Otkrij rešenje</button>'}</div><div id="guide" aria-live="polite"></div>
 ${message ? '<div class="feedback ' + (message.includes("nije traženi") ? "danger" : "good") + '">' + message + "</div>" : ""}
 ${over ? '<div class="actions"><button id="next" class="go">Nova igra</button>' + shareBtn + "</div>" : '<div id="pick"></div>'}</div></div>`);
    const buttons = [...document.querySelectorAll("[data-slot]")];
    function guide() {
      buttons.forEach((b, j) =>
        b.setAttribute("aria-pressed", String(j === target)),
      );
      const el = $("#guide");
      if (target < 0) {
        el.innerHTML = over
          ? "Klikni na dres za učinak igrača."
          : "Klikni na dres za zastavu i visinu.";
        return;
      }
      let [idx, num, pts] = five[target],
        bio = archive.bio[idx],
        known = solved[target] || over;

      const country = playerFlags[bio[2]?.trim()];
      const flag = country
        ? '<img width="24" height="18" src="' + country[1] + '" alt="">'
        : "";
      buttons.forEach((b, j) => {
        b.querySelector("img")?.remove();
        if (j === target && flag) b.insertAdjacentHTML("beforeend", flag);
      });
      let hints = [
        flag +
          (country?.[0] || "Država nije navedena") +
          (bio[1] ? " · " + bio[1] + " cm" : ""),
        "Nastupi · " + five[target][4],
        "Poeni · " + five[target][5],
        "Dres · " + num,
      ];
      el.innerHTML = `<div class="row"><b>${known ? P[idx][0] : position(target) + " · " + (100 - 20 * clues[target]) + " bodova"}</b>${!known && clues[target] < 3 ? '<button id="hint">Trag −20</button>' : ""}</div><div class="chips">${hints
        .slice(0, known ? 4 : 1 + clues[target])
        .map((h) => "<span>" + h + "</span>")
        .join("")}</div>`;
      if ($("#hint"))
        $("#hint").onclick = () => {
          clues[target]++;
          guide();
        };
    }
    buttons.forEach(
      (btn, j) =>
        (btn.onclick = () => {
          target = j;
          guide();
        }),
    );
    guide();
    if (over) {
      $("#next").onclick = () => lineup(missing);
      return;
    }
    $("#give").onclick = () => {
      over = true;
      message = "Rešenje";
      draw();
    };
    picker(
      byName.filter(
        (p) =>
          !missed.has(p) && !five.some(([i], j) => solved[j] && P[i] === p),
      ),
      (id) => {
        let j = five.findIndex(([i]) => i === id);
        if (j >= 0) {
          solved[j] = true;
          points += 100 - 20 * clues[j];
          message = "Pogodak! " + P[id][0] + " +" + (100 - 20 * clues[j]);
          if (target === j) target = -1;
        } else {
          tries--;
          missed.add(P[id]);
          message = P[id][0] + " nije traženi igrač.";
        }
        over = !tries || solved.every(Boolean);
        draw();
      },
      false,
      P,
    );
  }
}
function career(mode) {
  reset();
  const P = archivePlayers,
    archive = league;
  let names = ["Put karijere", "Skriveni klub", "Oba dresa", "Poređaj klubove"],
    title = names[mode],
    score = 0,
    round = 0,
    used = [],
    route,
    id,
    level,
    wrong,
    feedback,
    choices,
    answer,
    accept,
    chosen,
    hidden;
  const club = (c) => clubs[c] || archive.teams[c],
    path = (i) => archive.history[i].map((a) => a[0]);
  function next() {
    round++;
    level = wrong = 0;
    feedback = "";
    chosen = [];
    id = rand(
      P.map((p, i) => i).filter(
        (i) =>
          !used.includes(i) &&
          path(i).length >= 3 &&
          (mode !== 2 || path(i)[0] !== path(i).at(-1)) &&
          (mode !== 3 || new Set(path(i)).size === path(i).length),
      ),
    );
    used.push(id);
    route = path(id);
    hidden = 1 + Math.floor(Math.random() * (route.length - 2));
    answer = route[hidden];
    accept = P.map((p, i) => i).filter((i) =>
      mode === 2
        ? [route[0], route.at(-1)].every((c) => path(i).includes(c))
        : JSON.stringify(archive.history[i]) ===
          JSON.stringify(archive.history[id]),
    );
    if (mode === 1)
      choices = [
        answer,
        ...[...new Set(
          league.rosters[archive.history[id][hidden][1]]
            .map((p) => p[1])
            .filter((c) => !route.includes(c)),
        )]
          .sort(() => Math.random() - 0.5)
          .slice(0, 3),
      ].sort(() => Math.random() - 0.5);
    if (mode === 3) {
      choices = [...route].sort(() => Math.random() - 0.5);
      if (choices.join() === route.join()) choices.reverse();
    }
    draw();
  }
  function draw(end = false) {
    let bios = archive.bio[id],
      hint =
        mode === 1
          ? [
              "Broj sezona u klubu · " +
                (archive.history[id][hidden][2] -
                  archive.history[id][hidden][1] +
                  1),
              "Saigrač iz rostera · " +
                (P[
                  league.rosters[archive.history[id][hidden][1]].find(
                    ([i, c]) => i !== id && c === answer,
                  )?.[0]
                ]?.[0] || "nema podataka"),
            ]
          : mode === 3
            ? [
                "Prvi klub · " + club(route[0]),
                "Poslednji klub · " + club(route.at(-1)),
              ]
            : [
                [posName[bios[0]], bios[1] ? bios[1] + " cm" : null]
                  .filter(Boolean)
                  .join(" · ") ||
                  "Prva sezona · " + yearName(archive.history[id][0][1]),
                bios[2]
                  ? "Država · " + bios[2]
                  : "Broj etapa · " + route.length,
                "Prva sezona u arhivi · " + yearName(archive.history[id][0][1]),
              ];
    let reveal = mode === 0 || mode === 2;
    let list=timeline(archive.history[id], mode===1&&!end?hidden:-1);
    let promptText = [
      "Koji igrač je u pitanju?",
      P[id][0],
      "Ko povezuje ove klubove?",
      P[id][0],
    ][mode];
    if (!end && mode === 2)
      list = "<h3>" + club(route[0]) + " + " + club(route.at(-1)) + "</h3>";
    if (!end && mode === 3)
      list =
        "<p>Biraj klubove redom od najranijeg. " +
        chosen.map(club).join(" → ") +
        "</p>";
    let done = end && round === 5;
    if (done) save(title, score, score + "/500");
    page(`<small>${title} · ${round}/5 · ${score} pts</small><h2>${promptText}</h2><div class="muted">Registracije u Evroligi od 2000/01. do 2026/27.</div><div class="route">${list}</div>
 ${end ? `<h3>${reveal ? P[id][0] : mode === 1 ? club(answer) : "Redosled klubova"}</h3><p>${feedback}</p><div class="actions"><button id="next" class="go">${done ? "Ponovo" : "Dalje →"}</button>${done ? shareBtn : ""}</div>` : `<div class="row"><b>${feedback || "3 pokušaja"}</b><button id="hint" ${level >= hint.length ? "disabled" : ""}>Trag −20</button></div><p>${hint.slice(0, level).join(" · ")}</p>${reveal ? '<div id="pick"></div>' : '<div class="grid">' + choices.map((c, i) => `<button onclick="choose(${i})" ${chosen.includes(c) ? "disabled" : ""}>${club(c)}</button>`).join("") + "</div>"}<br><button id="give">Otkrij rešenje</button>`}`);
    if (end) {
      $("#next").onclick = () => (done ? career(mode) : next());
      return;
    }
    $("#hint").onclick = () => {
      level++;
      draw();
    };
    $("#give").onclick = () => {
      feedback = "Bez poena";
      draw(true);
    };
    function pick(i) {
      let correct = reveal
        ? accept.includes(i)
        : mode === 1
          ? choices[i] === answer
          : route[chosen.length] === choices[i];
      if (correct && mode === 3) {
        chosen.push(choices[i]);
        if (chosen.length < route.length) {
          feedback = "Tačno, nastavi!";
          return draw();
        }
      }
      if (correct) {
        if (reveal) id = i;
        let earned = Math.max(10, 100 - level * 20 - wrong * 20);
        score += earned;
        feedback = "Tačno! +" + earned;
        draw(true);
      } else {
        wrong++;
        feedback =
          wrong === 3 ? "Bez poena" : "Pokušaj ponovo · " + (3 - wrong);
        draw(wrong === 3);
      }
    }
    if (reveal) picker(byName, pick, false, P);
    else choose = pick;
  }
  next();
}
function directory() {
  reset();
  page(
    '<small>Evroliga · 2000/01 – 2026/27</small><h2>Arhiva igrača</h2><div class="grid"><select id="yr"><option value="0">Sve sezone</option>' +
      seasonOptions(years) +
      '</select><select id="cl"><option value="">Svi klubovi</option>' +
      Object.keys(league.teams)
        .sort((a, b) => displayClub(a).localeCompare(displayClub(b)))
        .map((c) => '<option value="' + c + '">' + displayClub(c) + "</option>")
        .join("") +
      '</select></div><div id="count"></div><div id="pick"></div><div id="profile"></div>',
  );
  function update() {
    const y = +$("#yr").value,
      c = $("#cl").value;
    let pool = byName.filter((p) =>
      league.history[archivePlayers.indexOf(p)].some(
        ([club, start, end]) =>
          (!y || (start <= y && y <= end)) && (!c || club === c),
      ),
    );
    $("#profile").innerHTML = "";
    $("#count").textContent = pool.length + " igrača · pretraži po imenu";
    picker(
      pool,
      (i) => {
        let [pos, height, nat] = league.bio[i];
        $("#profile").innerHTML =
          "<h3>" +
          league.names[i] +
          "</h3><p>" +
          [posName[pos], height ? height + " cm" : "", nat]
            .filter(Boolean)
            .join(" • ") +
          "</p>" +
          league.history[i]
            .map(
              ([team, start, end]) =>
                '<div class="stop"><small>' +
                yearName(start) +
                (start === end ? "" : " – " + yearName(end)) +
                "</small>" +
                displayClub(team) +
                "</div>",
            )
            .join("");
        $("#profile").scrollIntoView({ block: "nearest" });
      },
      false,
      archivePlayers,
    );
  }
  $("#yr").onchange = $("#cl").onchange = update;
  update();
}
function scoreQuiz() {
  reset();
  let n = 0,
    points = 0,
    used = [],
    y = 0;
  page(
    "<small>Arhiva rezultata · " +
      league.results.length +
      ' utakmica</small><h2>Ko je pobedio?</h2><p>Pet utakmica. Za svaki tačan odgovor dobijaš 100 poena.</p><select id="yr"><option value="0">Sve sezone</option>' +
      seasonOptions(years) +
      '</select><button id="start" class="go">Igraj →</button>',
  );
  $("#start").onclick = () => {
    y = +$("#yr").value;
    next();
  };
  function next() {
    const game = rand(
      league.results.filter(
        (g) => (!y || g[0] === y) && !used.includes(g) && g[7] !== g[8],
      ),
    );
    used.push(game);
    n++;
    const [year, no, round, phase, date, h, a, x, z] = game;
    page(
      "<small>Ko je pobedio? · " +
        n +
        "/5 · " +
        points +
        " pts</small><h2>" +
        yearName(year) +
        " · " +
        round +
        ". kolo</h2><p>" +
        date.split("-").reverse().join(".") +
        '</p><div class="grid"><button onclick="choose(true)">' +
        displayClub(h) +
        '</button><button onclick="choose(false)">' +
        displayClub(a) +
        "</button></div>",
    );
    choose = (homeWin) => {
      let right = homeWin === x > z;
      if (right) points += 100;
      if (n === 5) save("Ko je pobedio?", points, points + "/500");
      page(
        "<small>" +
          (right ? "Tačno!" : "Netačno") +
          " · " +
          points +
          " pts</small><h2>" +
          displayClub(h) +
          " " +
          x +
          " : " +
          z +
          " " +
          displayClub(a) +
          '</h2><div class="actions"><button class="go" id="next">' +
          (n < 5 ? "Dalje" : "Nova igra") +
          "</button>" +
          (n === 5 ? shareBtn : "") +
          "</div>",
      );
      $("#next").onclick = n < 5 ? next : scoreQuiz;
    };
  }
}
function fitSearch() {
  const panel = $("#pick.expanded");
  if (!panel) return;
  if (
    !matchMedia("(max-width: 850px), (max-height:500px) and (pointer:coarse)")
      .matches
  ) {
    panel.classList.remove("expanded");
    return;
  }
  const viewport = window.visualViewport;
  panel.style.setProperty(
    "--visible-height",
    (viewport?.height || innerHeight) + "px",
  );
  panel.style.setProperty("--visible-top", (viewport?.offsetTop || 0) + "px");
}
window.visualViewport?.addEventListener("resize", fitSearch);
window.visualViewport?.addEventListener("scroll", fitSearch);
window.addEventListener("resize", fitSearch);
function mobilePicker() {
  const panel = $("#pick"),
    input = $("#q");
  panel.classList.remove("expanded");
  const bar = document.createElement("div");
  bar.className = "search-context";
  bar.innerHTML =
    '<div></div><span class="seconds"></span><button type="button" aria-label="Zatvori pretragu">×</button>';
  panel.prepend(bar);
  const close = () => {
    panel.classList.remove("expanded");
    input.blur();
  };
  bar.querySelector("button").onclick = close;
  panel.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };
  panel.onclick = (e) => {
    if (e.target.closest("#opts button")) close();
  };
  input.onfocus = () => {
    const cat = $("#category");
    const txt = (sel) => $(sel)?.innerText.replaceAll("\n", " · ");
    bar.firstChild.textContent = cat
      ? txt(".score.active") + " · " + cat.selectedOptions[0].textContent
      : txt(".matrix .active")?.replace(" · +", "") ||
        txt("#guide .chips") ||
        txt(".cluebox .timeline") ||
        txt(".route") ||
        txt("section h2") ||
        "Pretraga";
    bar.querySelector(".seconds").textContent = $("#clock")?.textContent || "";
    panel.classList.add("expanded");
    fitSearch();
  };
}
async function sendInvite(button,share){
 const url=$('#invite').value
 try{
 if(share&&navigator.share)await navigator.share({title:'Buzzer Rivals',text:'Izazivam te na duel 1 na 1!',url})
 else{await navigator.clipboard.writeText(url);button.textContent='Link kopiran ✓'}
 }catch(e){if(e.name!=='AbortError')prompt('Kopiraj poziv',url)}
}
function timeline(steps,hidden=-1){
 return '<div class="timeline">'+steps.map(([code,start,end],i)=>{
 const gap=i?start-steps[i-1][2]-1:0
 const period=yearName(start)+(start!==end?' – '+yearName(end):'')
 const name=hidden===i?'Skriveni klub':league.teams[code]||displayClub(code)
 const icon=hidden===i?'?':'<img src="'+crests[code]+'" alt="" referrerpolicy="no-referrer" onload="this.classList.add(&quot;loaded&quot;)" onerror="this.remove()"><span>'+code+'</span>'
 return (gap>0?'<div class="pause">Pauza u Evroligi · '+(gap===1?'1 sezona':gap+' sezone')+'</div>':'')+
 '<div class="transfer"><div class="crest">'+icon+'</div><div><b>'+name+'</b><div class="period">'+period+'</div></div><div class="arrival">'+(i===0?'Od ':start===steps[i-1][2]?'Ista sezona · ':'Od ')+start+'.</div></div>'
 }).join('')+'</div>'
}
