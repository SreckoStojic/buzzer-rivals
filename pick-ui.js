let practicePicks;
function startPicks(mode) {
  const names = mode === "draft" ? [displayName(), "CPU"] : [displayName()];
  practicePicks = {
    mode,
    names,
    season,
    phase: "live",
    round: 1,
    step: 0,
    until: Date.now() + 24000,
    score: names.map(() => 0),
    hits: names.map(() => 0),
  };
  pickGames.setup(practicePicks, statPlayers);
  if (mode === "draft") practicePicks.who = practicePicks.first = 0;
  offset = 0;
  pickScreen(pickGames.view(practicePicks, 0));
  loop = setInterval(() => {
    const game = practicePicks;
    const t = Math.ceil((game.until - Date.now()) / 1000);
    if (t <= 0) practiceMove(0, -1);
    else updateClock(t);
  }, 160);
}
function practiceMove(id, index) {
  const game = practicePicks;
  const step = game.step;
  pickGames.act(game, id, { type: "answer", index, step }, Date.now());
  if (step === game.step) return;
  if (game.phase === "done") {
    clearInterval(loop);
    save(
      duelModes[game.mode][0],
      game.score[0],
      game.season + " · " + game.score.join(" / "),
    );
  }
  pickScreen(pickGames.view(game, 0));
  if (game.phase === "live" && game.turns && game.who === 1) {
    const token = epoch,
      turn = game.step;
    setTimeout(() => {
      if (token !== epoch || practicePicks !== game || game.step !== turn)
        return;
      const options = pickGames
        .free(game, 1)
        .sort((a, b) => game.deck[b].value - game.deck[a].value);
      practiceMove(1, rand(options.slice(0, 3)));
    }, 850);
  }
}
function pickScreen(game, voted) {
  if(rosterRounds.is(game.mode))return roundScreen(game,voted);
  const id = room?.id ?? 0,
    draft = game.turns,
    done = game.phase === "done";
  const [title, description] = duelModes[game.mode];
  const can = draft ? id === game.who : !game.answered[id];
  const person = (p) => rosterBadge(p,game.season)+
    `<span class="pickPerson"><b translate="no">${p.name}</b><small>${playerLine(p,game.season)}</small></span>`;
  const head = `<div class="pickTop"><div><small>${title} · ${game.round}/${draft ? 10 : 5}</small><h2>${stats[game.k]}</h2></div>${game.phase === "live" ? '<span id="clock"></span>' : ""}</div><p class="pickSeason">${game.season}</p>`;
  let html = "";
  if (game.phase === "ready") {
    html =
      versus(game.names) +
      `<h2>${title}</h2><p>${description}</p><p>24 s · Ako vreme istekne, automatski izbor vredi 0.</p><button class="go" onclick="onlineAction('ready')" ${game.ready[id] ? "disabled" : ""}>${game.ready[id] ? "Čekamo rivala…" : "Spreman sam →"}</button>`;
  } else if (done) {
    const diff = game.score[id] - game.score[1 - id];
    if (room) recordMatch(title, diff);
    const verdict =
      game.names.length === 1
        ? game.score[0] + " / 500"
        : diff > 0
          ? "Pobeda!"
          : diff < 0
            ? "Poraz"
            : "Nerešeno";
    html = `<div class="pickVerdict"><small>${title}</small><h2>${verdict}</h2></div>
  <div class="pickTotals">${game.names.map((n, i) => `<div><span translate="no">${n}</span><b>${game.score[i]}</b></div>`).join("")}</div>
  <button class="go" onclick="${room ? "onlineAction('rematch')" : "statsSetup('" + game.mode + "')"}" ${voted ? "disabled" : ""}>${voted ? "Čekamo rivala…" : room ? "Revanš" : "Ponovi"}</button>
  <h3>${draft ? "Izabrane petorke" : "Tačan redosled"}</h3>`;
    if(draft)html+=teamCourt(game,id)+teamCourt(game,1-id);
    const sorted = game.deck
      .map((_, i) => i)
      .sort((a, b) => game.deck[b].value - game.deck[a].value);
    if (!draft)
      html +=
        '<div class="rankKey">' +
        game.names
          .map((n) => '<span translate="no">' + n + "</span>")
          .join("") +
        "</div>";
    html += sorted
      .map((index, rank) => {
        const p = game.deck[index];
        const cells = game.slots
          .map((s, i) => {
            const slot = s.indexOf(index);
            if (slot < 0) return "";
            const late = game.misses[i].includes(index);
            const points = game.recap[i * 5 + slot].points[i];
            return draft
              ? `<span class="owner team${i}" translate="no">${game.names[i]}${late ? " · 0" : ""}</span>`
              : `<span class="placed ${points === 100 ? "hit" : ""}">#${slot + 1}<small>+${points}</small></span>`;
          })
          .join("");
        return `<div class="pickResult" style="--reveal:${rank*48}ms"><i>${rank + 1}</i>${person(p)}<b>${p.value}</b>${cells}</div>`;
      })
      .join("");
  } else if (draft) {
    html = `<div class="pickTotals">${game.names.map((n, i) => `<div class="team${i} ${i === game.who ? "picking" : ""}"><span translate="no">${n}</span><b>${game.slots[i].filter((v) => v !== null).length}/5</b></div>`).join("")}</div>
   ${teamCourt(game,id)}<div class="turnLine">${can ? "Tvoj izbor" : "Na potezu je " + game.names[game.who]}</div>
   <div class="draftPool">${game.deck
     .map((p, i) => {
       const owner = game.slots.findIndex((s) => s.includes(i));
       return `<button class="team${owner}" data-pick="${i}" ${owner !== -1 || !can ? "disabled" : ""}>${person(p)}<i>${owner === -1 ? "+" : owner === id ? "✓" : "×"}</i></button>`;
     })
     .join("")}</div>`;
  } else {
    const current = game.deck[game.round - 1];
    html = `<div class="nextPlayer">${person(current)}</div>
   <div class="turnLine">${can ? "Izaberi mesto · 1 = najveći učinak" : "Zaključano · Čekamo rivala…"}</div>
   <div class="blindSlots">${game.slots[id].map((index, i) => `<button data-pick="${i}" ${index !== null || !can ? "disabled" : ""}><i>#${i + 1}</i>${index === null ? "<span>+</span>" : person(game.deck[index])}</button>`).join("")}</div>`;
  }
  page('<div class="pickBoard">' + head + html + "</div>");
  if (game.phase === "live") {
    updateClock(Math.ceil((game.until - Date.now() - offset) / 1000));
    document.querySelectorAll("[data-pick]:enabled").forEach(
      (b) =>
        (b.onclick = () => {
          const index = +b.dataset.pick;
          if (room) onlineAction("answer", index);
          else practiceMove(0, index);
        }),
    );
  }
}
