function onlineMenu() {
  page(`<small>Online · 1 na 1</small><h2>Izaberi igru</h2>
 <div class="modeGrid">${Object.entries(duelModes)
   .map(
     ([key, [title, , limit]]) =>
       `<button data-mode="${key}" aria-pressed="false"><span>${title}</span><small>${limit ? limit + " pitanja" : key === "euro" ? "Do nule" : key === "quick" ? "5 napada" : "Do 21"}</small></button>`,
   )
   .join("")}</div>
 <div class="modeInfo"><label>Početni rezultat<select id="total"><option>301</option><option selected>501</option><option>1001</option></select></label><p id="rules"></p><button class="go">Otvori sobu →</button></div>`);
  function select(mode) {
    document
      .querySelectorAll("[data-mode]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    $("#total").parentElement.hidden = mode !== "euro";
    const [name, desc, n] = duelModes[mode];
    $("#rules").textContent =
      desc +
      (n
        ? " Oboje imate 24 sekunde po pitanju. Tačan odgovor vredi 100 poena."
        : "");
    $(".modeInfo .go").textContent = "Otvori sobu · " + name + " →";
    $(".modeInfo .go").onclick = () =>
      connect({ type: "new", mode, total: +$("#total").value });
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
  const id = room.id,
    opp = 1 - id,
    [title, desc] = duelModes[g.mode],
    done = g.phase === "done",
    review = done || g.phase === "review",
    ready = g.phase === "ready",
    q = g.q;
  const mine = !g.turns || id === g.who;
  let html = `<div class="row"><small>${title} · ${g.turns ? "Napad" : "Pitanje"} ${g.round}${g.limit ? "/" + g.limit : ""}</small>${ready || done ? "" : '<span id="clock">24</span>'}</div>
 <div class="grid onlineBoard">${g.names.map((name, i) => `<div class="score ${g.turns && g.who === i && !review ? "active" : ""}"><div class="score-name">${name}${i === id ? " · ti" : ""}</div><strong>${g.score[i]}</strong><div>${ready ? (g.ready[i] ? "Spreman ✓" : "Čeka se") : review ? (g.answered[i] ? "Odgovorio" : "—") : g.answered[i] ? "Zaključano ✓" : ""}</div></div>`).join("")}</div>`;
  if (ready)
    html += `<h2>${title}</h2><p>${desc}</p><p>${g.limit ? "Ista pitanja za oboje · 100 poena za tačan odgovor" : "Naizmenični napadi"} · 24 sekunde</p><button class="go" onclick="onlineAction('ready')" ${g.ready[id] ? "disabled" : ""}>${g.ready[id] ? "Čekamo rivala…" : "Spreman sam →"}</button>`;
  else if (g.phase === "shot")
    html += mine
      ? `<h2>Izaberi šut</h2><p>Više poena znači više ponuđenih odgovora.</p><div class="actions">${[1, 2, 3].map((n) => `<button onclick="onlineAction('shot',${n})">+${n}</button>`).join("")}</div>`
      : `<h2>${g.names[opp]} bira šut</h2>`;
  else {
    if (g.turns)
      html += `<small>${g.steal ? "Krađa" : "Šut"} · +${g.value} · ${g.names[g.who]}</small>`;
    html += `<h3>${q.title}</h3><p>${q.detail}</p><div class="duelAnswers">${q.choices.map((choice, i) => `<button ${review || !mine || g.picked !== null ? "disabled" : ""} class="${review && i === q.answer ? "correct" : g.picked === i ? "picked" : ""}" onclick="onlineAction('answer',${i})">${review && i === q.answer ? "✓ " : g.picked === i ? "● " : ""}${choice}</button>`).join("")}</div>`;
    if (review)
      html += `<p>${q.result || "Tačno · " + q.choices[q.answer]}</p>`;
    else if (!mine || g.picked !== null) html += "<p>Čekamo rivala…</p>";
    if (done) {
      const diff = g.score[id] - g.score[opp];
      const result = diff === 0 ? "Nerešeno" : diff > 0 ? "Pobeda!" : "Poraz";
      if (sessionStorage.lastDuel !== g.match) {
        save(
          title + " · Online",
          g.score[id],
          result + " · " + g.score[id] + " : " + g.score[opp],
        );
        sessionStorage.lastDuel = g.match;
      }
      html += `<h2>${result}</h2><button class="go" onclick="onlineAction('rematch')" ${voted ? "disabled" : ""}>${voted ? "Čekamo rivala…" : "Revanš"}</button>`;
    }
  }
  page(html);
  if ($("#clock"))
    updateClock(Math.ceil((g.until - Date.now() - offset) / 1000));
}
