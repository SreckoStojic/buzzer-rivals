function onlineMenu(random = false,friend=null) {
  page(`<small>${friend?friend.username:random ? "Nađi rivala" : "Privatna soba"} · 1 na 1</small><h2>Izaberi igru</h2>
 <div class="modeGrid">${Object.entries(duelModes)
   .map(
     ([key, [title, , limit]]) =>
       `${{ euro: "<h3>Dueli</h3>", higher: "<h3>Kvizovi</h3>", lineup: "<h3>Petorke i karijere</h3>" }[key] || ""}<button data-mode="${key}" aria-pressed="false"><span>${title}</span><small>${limit ? limit + " pitanja" : rosterRounds.is(key)?"5 rundi":pickGames.is(key)?"5 igrača":key==="cross"?"3 × 3":key === "euro" ? "Do nule" : key === "quick" ? "5 napada" : "Do 21"}</small></button>`,
   )
   .join("")}</div>
 <div class="modeInfo"><label>Početni rezultat<select id="total"><option>301</option><option selected>501</option><option>1001</option><option value="blitz">301 Blitz · 10 s</option><option value="random">501 · Nasumične kategorije</option><option value="series">501 · Na dve pobede</option></select></label><div id="period"></div><p id="rules"></p><button class="go">Otvori sobu →</button></div>`);
  function select(mode) {
    document
      .querySelectorAll("[data-mode]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    $("#total").parentElement.hidden = mode !== "euro";
    const read = filterSeasons("#period", mode);
    const [name, desc, n] = duelModes[mode];
    $("#rules").textContent =
      desc +
      (n
        ? " Oboje imate 24 sekunde po pitanju. Tačan odgovor vredi 100 poena."
        : "");
    $(".modeInfo .go").textContent =
      (friend?"Pošalji izazov · ":random ? "Nađi rivala · " : "Otvori sobu · ") + name + " →";
    $(".modeInfo .go").onclick = () =>
      friend?sendChallenge(friend,mode,selectedFormat(),read()):random
        ? findRival(mode, selectedFormat(), read())
        : connect({
            type: "new",
            mode,
            span: read(),
            total: selectedFormat(),
          });
  }
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => (b.onclick = () => select(b.dataset.mode)));
  select("euro");
}
function onlineAction(type, index) {
  remote({ type, index, step: g.step, match: g.match });
}
function renderOnline(voted) {
  if(g.mode==="cross")return drawCross(g,voted);
  if(pickGames.is(g.mode))return pickScreen(g,voted);
  const id = room.id,
    opp = 1 - id,
    [title, desc] = duelModes[g.mode],
    done = g.phase === "done",
    review = done || g.phase === "review",
    ready = g.phase === "ready",
    q = g.q;
  const mine = !g.turns || id === g.who;
  let html = duelBoard(
    room.ranked?"Ranked · "+title:title,
    (g.turns ? "Napad " : "Pitanje ") +
      g.round +
      (g.limit ? "/" + g.limit : ""),
  );
  if (ready)
    html += `<h2>${title}</h2><small>${g.season||periodText(g.span)}</small><p>${desc}</p><p>${g.limit ? "Ista pitanja za oboje · 100 poena za tačan odgovor" : "Naizmenični napadi"} · 24 sekunde</p><button class="go" onclick="onlineAction('ready')" ${g.ready[id] ? "disabled" : ""}>${g.ready[id] ? "Čekamo rivala…" : "Spreman sam →"}</button>`;
  else if (g.phase === "shot")
    html += mine
      ? `<h2>Izaberi šut</h2><p>Više poena znači više ponuđenih odgovora.</p><div class="actions">${[1, 2, 3].map((n) => `<button onclick="onlineAction('shot',${n})">+${n}</button>`).join("")}</div>`
      : `<h2>${g.names[opp]} bira šut</h2>`;
  else {
    if (g.turns)
      html += `<small>${g.steal ? "Krađa" : "Šut"} · +${g.value} · ${g.names[g.who]}</small>`;
    html += `<h3>${q.title}</h3><p>${q.detail}</p><div class="duelAnswers">${q.choices.map((choice, i) => `<button ${review || !mine || g.picked !== null ? "disabled" : ""} class="${review && i === q.answer ? "correct" : g.picked === i ? review?"missed":"picked" : ""}" onclick="onlineAction('answer',${i})">${review && i === q.answer ? "✓ " : g.picked === i ? "● " : ""}${choice}</button>`).join("")}</div>`;
    if (review)
      html += `<p class="solution">${q.result || "Tačno · " + q.choices[q.answer]}</p>`;
    else if (!mine || g.picked !== null) html += "<p>Čekamo rivala…</p>";
    if (done) {
      const diff = g.score[id] - g.score[opp];
      recordMatch(title, diff);
      html =
        duelBoard(title, "Kraj igre") +
        podium(diff) +
        '<div class="solution">Rešenje · ' +
        (q.result || q.choices[q.answer]) +
        "</div>" +
        (room.ranked?`<h3>${room.change>0?"+":""}${room.change??0} Elo</h3><button class="go" onclick="hub('rank')">Ranked →</button>`:
        `<button class="go" onclick="onlineAction('rematch')" ${voted ? "disabled" : ""}>${voted ? "Čekamo rivala…" : "Revanš"}</button>`);
    }
  }
  playFeedback();
  page(html);
  if ($("#clock"))
    updateClock(Math.ceil((g.until - Date.now() - offset) / 1000));
}
let currentSearch = null;
function queueRequest(type, search) {
  return fetch("/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type,
      guest:search.guest,ticket: search.ticket,
      mode: search.mode,
      ranked:search.ranked,total: search.total,
      span: search.span,
    }),
    keepalive: type === "cancel",
    signal: AbortSignal.timeout(10000),
  }).then((r) => r.json());
}
function stopSearch() {
  const search = currentSearch;
  if (!search) return;
  currentSearch = null;
  clearTimeout(search.timer);
  queueRequest("cancel", search).catch(() => {});
}
window.addEventListener("pagehide", stopSearch);
function findRival(mode, total, span, ranked=false) {
  reset();
  const search = (currentSearch = {
    ranked,mode,
    total,
    span,
    guest:guestPayload(),ticket: crypto.randomUUID(),
  });
  page((ranked?"<small>Ranked · Elo</small>":"")+searchFace(mode, total, span));
  async function check(type) {
    try {
      const data = await queueRequest(type, search);
      if (currentSearch !== search) {
        if (data.waiting) queueRequest("cancel", search).catch(() => {});
        return;
      }
      if (data.error) throw Error(data.error);
      if (data.waiting) {
        search.timer = setTimeout(() => check("waiting"), 3000);
        return;
      }
      if (!data.code || !data.key) throw Error("Pokušaj ponovo.");
      currentSearch = null;
      room = { key: data.key, code: data.code };
      page("<h2>Rival je pronađen</h2><p>Povezivanje…</p>");
      await connect({ type: "poll" });
    } catch (e) {
      if (currentSearch !== search) return;
      stopSearch();
      page(
        '<h2>Pretraga je prekinuta</h2><button class="go" onclick="setup(\'queue\')">Pokušaj ponovo</button>',
      );
      $("#error").textContent = e.message;
    }
  }
  check("queue");
}
