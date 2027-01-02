function crossPoster() {
  return '<svg class="poster" viewBox="0 0 120 64" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="4"><g transform="rotate(-9 60 32)"><path d="M50 3v58M70 3v58M30 22h60M30 42h60"/><path d="m35 7 10 10m0-10L35 17m20 10 10 10m0-10L55 37m20 10 10 10m0-10L75 57"/><g stroke="white"><circle cx="80" cy="12" r="6"/><circle cx="40" cy="52" r="6"/></g></g></svg>';
}
let soloCross, readCrossSpan;
function crossSetup() {
  reset();
  page(
    `<small>Evroliga · 3 × 3</small><h2>Klupski iks-oks</h2><p>${duelModes.cross[1]}</p><div id="period"></div><button class="go" onclick="startCross()">Protiv računara →</button>`,
  );
  readCrossSpan = filterSeasons("#period", "cross");
}
function startCross(span = readCrossSpan()) {
  reset();
  offset = 0;
  soloCross = {
    span,
    names: [displayName(), "CPU"],
    phase: "live",
    until: Date.now() + 60000,
  };
  if (!clubCross.setup(soloCross))
    return page(
      '<p>Nema dovoljno podataka u ovom periodu. Proširi raspon.</p><button class="go" onclick="crossSetup()">Period</button>',
    );
  drawCross(soloCross);
  loop = setInterval(() => {
    const t = Math.ceil((soloCross.until - Date.now()) / 1000);
    if (t <= 0) crossMove({});
    else updateClock(t);
  }, 180);
}
function crossMove(a) {
  const game = soloCross,
    step = game.step;
  clubCross.act(game, game.who, a, Date.now());
  if (game.step === step) return;
  if (game.phase === "done") {
    clearInterval(loop);
    save(
      duelModes.cross[0],
      game.hits[0],
      game.score[0] ? "Pobeda!" : game.score[1] ? "Poraz" : "Nerešeno",
    );
  }
  drawCross(game);
  if (game.phase === "live" && game.who === 1) {
    const token = epoch,
      turn = game.step;
    setTimeout(() => {
      if (token === epoch && game.step === turn) crossMove(clubCross.cpu(game));
    }, 1100);
  }
}
let lastCrossCue;
function drawCross(game, voted = false) {
  const id = room?.id ?? 0,
    done = game.phase === "done",
    mine = game.who === id;
  const cue = [epoch, game.match, game.step].join("/");
  if (game.last?.id === id && cue !== lastCrossCue) {
    lastCrossCue = cue;
    if (game.last.late) {
      if (!room) {
        buzzer();
        pulse([35, 45, 35]);
      }
    } else playCue(game.last.correct);
  }
  const symbol = (i) => (i === game.first ? "X" : "O");
  const title = duelModes.cross[0];
  if (game.phase === "ready") {
    page(
      `<div class="crossGame">${versus(game.names)}<h2>${title}</h2><p>${duelModes.cross[1]}</p><button class="go" onclick="onlineAction('ready')" ${game.ready[id] ? "disabled" : ""}>${game.ready[id] ? "Čekamo rivala…" : "Spreman sam →"}</button></div>`,
    );
    return;
  }
  const club = (c) => league.teams[c] || c;
  const badge = (c) =>
    `<div class="crossClub" translate="no">${crests[c] ? '<img src="' + crests[c] + '" alt="" onerror="this.remove()">' : ""}<span>${club(c)}</span></div>`;
  const pair = (j) =>
    club(game.rows[Math.floor(j / 3)]) + " × " + club(game.cols[j % 3]);
  const diff = game.score[id] - game.score[1 - id];
  if (room && done) recordMatch(title, diff);
  const status = done
    ? diff > 0
      ? "Pobeda!"
      : diff < 0
        ? "Poraz"
        : "Nerešeno"
    : mine
      ? "Tvoj potez"
      : "Na potezu je " + game.names[game.who];
  const last = game.last;
  page(`<div class="crossGame"><div class="pickTop"><div><small>${title} · ${game.round}</small><h2>${status}</h2></div>${done ? "" : '<span id="clock">60</span>'}</div>
 <div class="crossPeriod">${periodText(game.span)}</div><div class="crossPlayers">${game.names.map((n, i) => `<div class="mark${symbol(i)} ${i === game.who && !done ? "current" : ""}"><b>${symbol(i)}</b><span translate="no">${n}</span></div>`).join("")}</div>
 <div id="crossBoard"><div></div>${game.cols.map(badge).join("")}${game.rows
   .map(
     (c, row) =>
       badge(c) +
       game.marks
         .slice(row * 3, row * 3 + 3)
         .map((m, col) => {
           const j = row * 3 + col;
           return `<button data-cell="${j}" aria-label="${pair(j)}" ${m || done || !mine ? "disabled" : ""} class="${m ? "mark" + symbol(m.id) : ""} ${game.line?.includes(j) ? "winCell" : ""}">${m ? "<b>" + symbol(m.id) + '</b><span translate="no">' + league.names[m.player] + "</span>" : "＋"}</button>`;
         })
         .join(""),
   )
   .join("")}</div>
 ${last ? '<div class="crossLast">' + symbol(last.id) + " · " + (last.late ? "Isteklo vreme" : (last.correct ? "✓ " : "✗ ") + league.names[last.player]) + "</div>" : ""}
 ${done ? `<button class="go" onclick="${room ? "onlineAction('rematch')" : "startCross()"}" ${voted ? "disabled" : ""}>${voted ? "Čekamo rivala…" : "Revanš"}</button>` : mine ? '<div id="crossPair">Izaberi polje</div><div id="pick"></div>' : "<p>Čekamo rivala…</p>"}</div>`);
  document.querySelectorAll(".crossClub span").forEach((label) => {
    const width = label.parentElement.clientWidth;
    label.style.overflowWrap = "normal";
    for (
      let size = parseFloat(getComputedStyle(label).fontSize);
      size > 10 && label.scrollWidth > width;
      size--
    )
      label.style.fontSize = size - 1 + "px";
    label.style.overflowWrap = "anywhere";
  });
  if (done) return;
  updateClock(Math.ceil((game.until - Date.now() - offset) / 1000));
  if (!mine) return;
  document.querySelectorAll("[data-cell]:enabled").forEach(
    (b) =>
      (b.onclick = () => {
        const cell = Number(b.dataset.cell);
        document
          .querySelectorAll("[data-cell]")
          .forEach((x) => x.classList.toggle("selected", x === b));
        $("#crossPair").textContent = pair(cell);
        const eligible = new Set(
          archivePlayers.filter((_, i) =>
            inPeriod(league.history[i], game.span),
          ),
        );
        picker(
          byName.filter(
            (p) =>
              eligible.has(p) &&
              !game.marks.some((m) => m && archivePlayers[m.player] === p),
          ),
          (index) => {
            const a = {
              type: "answer",
              cell,
              index,
              step: game.step,
              match: game.match,
            };
            if (room) remote(a);
            else crossMove(a);
          },
          false,
          archivePlayers,
        );
        $("#q").focus({ preventScroll: true });
      }),
  );
}
