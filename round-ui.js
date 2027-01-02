function roundPoster(i) {
  const art = [
    '<g fill="currentColor" stroke="#122336" stroke-width="3"><rect x="-40" y="-20" width="63" height="42" rx="7"/><rect x="-27" y="-24" width="63" height="42" rx="7"/><circle cx="18" cy="6" r="19"/></g><path fill="none" stroke="#122336" stroke-width="4" d="M24 0a9 9 0 1 0 0 12"/>',
    '<path d="M-43 23v-45h86v45zM-15-22v19a15 15 0 0 0 30 0v-19" stroke="currentColor" fill="none" stroke-width="3"/>' +
      [
        [-30, 9],
        [30, 9],
        [-22, -11],
        [22, -11],
        [0, 1],
      ]
        .map(
          ([x, y]) =>
            '<circle fill="currentColor" stroke="#172131" stroke-width="2" r="8" cx="' +
            x +
            '" cy="' +
            y +
            '"/>',
        )
        .join(""),
    '<g fill="none" stroke="currentColor" stroke-width="4"><circle r="25"/><circle r="14"/><path d="M0 0 32-22M24-21l10-3-5 10"/></g><circle fill="currentColor" r="6"/>',
  ];
  return (
    '<svg class="poster" viewBox="-65 -32 130 64" aria-hidden="true"><g transform="rotate(-9)">' +
    art[i - 6] +
    "</g></svg>"
  );
}
function roundScreen(game, voted) {
  const id = room?.id ?? 0,
    other = 1 - id,
    mode = game.mode;
  const [title, description] = duelModes[mode];
  const salary = mode === "salary",
    hunter = mode === "hunter";
  const n = game.round - 1,
    r = game.rounds[n],
    live = game.phase === "live";
  const pos = { Guard: "Bek", Forward: "Krilo", Center: "Centar" };
  const name = (i) => game.names[i];
  const player = (p) =>
    `${rosterBadge(p, game.season)}<span class="pickPerson"><b translate="no">${p.name}</b><small>${playerLine(p, game.season)}</small></span>`;
  const score = `<div class="roundScore">${game.names.map((u, i) => `<div><span translate="no">${u}</span><b>${game.score[i]}</b></div>`).join("")}</div>`;
  const header = `<div class="pickTop"><div><small>${title} · ${game.round}/5</small><h2>${stats[game.k]}</h2></div>${live ? '<span id="clock"></span>' : ""}</div><p class="pickSeason">${game.season}</p>`;
  const pick = (j, i) => game.deck[game.slots[i][j]];
  function review(j) {
    const q = game.rounds[j];
    const candidates = q.indices.map((i) => game.deck[i]);
    const error = (p) => Math.abs(p.value - q.target);
    const min = hunter ? Math.min(...candidates.map(error)) : 0;
    const best = hunter
      ? '<p class="nearest">Najbliže · ' +
        candidates
          .filter((p) => error(p) === min)
          .map((p) => '<span translate="no">' + p.name + "</span> · " + p.value)
          .join(" / ") +
        "</p>"
      : "";
    return `<div class="roundReview"><small>${j + 1} / 5 · ${hunter ? "Cilj · " + q.target : salary ? "Salary Cap" : displayClub(q.club) + " · " + pos[q.role]}</small>${game.names
      .map((user, i) => {
        const p = pick(j, i);
        return `<div><span>${room ? '<span translate="no">' + user + "</span> · " : ""}${p ? '<span translate="no">' + p.name + "</span>" : "Isteklo vreme"}${p && hunter ? " · " + p.value + " (Δ " + Math.abs(p.value - q.target) + ")" : p && salary ? " · " + p.cost + " cr" : ""}</span><b>+${game.recap[j].points[i]}</b></div>`;
      })
      .join("")}${best}</div>`;
  }
  let html = header;
  if (game.phase === "ready") {
    html +=
      versus(game.names) +
      `<p>${description}</p><p>5 rundi · 24 s</p><button class="go" onclick="onlineAction('ready')" ${game.ready[id] ? "disabled" : ""}>${game.ready[id] ? "Čekamo rivala…" : "Spreman sam →"}</button>`;
  } else if (!live) {
    const diff = game.score[id] - game.score[other];
    if (room) recordMatch(title, diff);
    const verdict = room
      ? diff > 0
        ? "Pobeda!"
        : diff < 0
          ? "Poraz"
          : "Nerešeno"
      : game.score[id] + (hunter ? " / 500" : " pts");
    html += `<div class="pickVerdict"><small>${title}</small><h2>${verdict}</h2></div>${room ? score : ""}
   ${salary ? '<div class="spent">Potrošeno · ' + (100 - game.balance[id]) + " / 100 cr</div>" : ""}
   <button class="go" onclick="${room ? "onlineAction('rematch')" : "statsSetup('" + mode + "')"}" ${voted ? "disabled" : ""}>${voted ? "Čekamo rivala…" : room ? "Revanš" : "Ponovi"}</button>
   ${hunter ? "" : teamCourt(game, id)}<h3>Pregled partije</h3>${game.rounds.map((_, i) => review(i)).join("")}`;
  } else {
    const locked = game.answered[id],
      available = rosterRounds.free(game, id);
    html += score;
    if (!hunter) html += teamCourt(game, id);
    html += `<div class="roundGoal">${salary ? `<div>Budžet <b>${game.balance[id]} cr</b></div><span>Rezerva · ${r.reserve} cr</span>` : hunter ? `<div>Cilj <b>${r.target}</b></div><span>± 0 = 100 pts</span>` : `<div translate="no">${displayClub(r.club)}</div><b>${pos[r.role]}</b>`}</div>
   ${locked ? '<p class="turnLine">Zaključano · Čekamo rivala…</p>' : ""}
   <div class="roundChoices">${r.indices
     .map((index) => {
       const p = game.deck[index],
         selected = game.slots[id][n] === index;
       return `<button data-pick="${index}" class="${selected ? "chosen" : ""}" ${available.includes(index) ? "" : "disabled"}>${player(p)}${salary ? "<em>" + p.cost + " cr</em>" : ""}</button>`;
     })
     .join("")}</div>
    ${salary ? '<p class="roundHint">Rezerva pokriva najjeftinije preostale izbore.</p>' : ""}
    ${n ? review(n - 1) : ""}`;
  }
  page('<div class="pickBoard roundBoard">' + html + "</div>");
  if (live) {
    updateClock(Math.ceil((game.until - Date.now() - offset) / 1000));
    document.querySelectorAll("[data-pick]:enabled").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.pick;
          if (room) onlineAction("answer", i);
          else practiceMove(0, i);
        }),
    );
  }
}
