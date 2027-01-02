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
  const mark = (i) =>
    '<svg class="token" role="img" aria-label="' +
    symbol(i) +
    '" viewBox="0 0 40 40">' +
    (symbol(i) === "X"
      ? '<path pathLength="1" d="M5 5L35 35M35 5L5 35"/>'
      : '<circle pathLength="1" cx="20" cy="20" r="15"/>') +
    "</svg>";
  const title = duelModes.cross[0];
  if (game.phase === "ready") {
    page(
      `<div class="crossGame">${versus(game.names)}<h2>${title}</h2><p>${duelModes.cross[1]}</p><button class="go" onclick="onlineAction('ready')" ${game.ready[id] ? "disabled" : ""}>${game.ready[id] ? "Čekamo rivala…" : "Spreman sam →"}</button></div>`,
    );
    return;
  }
  const club = (c) => league.teams[c] || c;
  const badge = (c) =>
    `<button class="crossClub" title="${club(c)}" translate="no">${crests[c] ? '<img src="' + crests[c] + '" alt="" onerror="this.remove()">' : ""}<span>${club(c)}</span></button>`;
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
  page(`<div class="crossGame">${done ? matchResult(game, id, diff, "cross") : ""}<div class="pickTop" ${done ? "hidden" : ""}><div><small>${title} · ${game.round}</small><h2>${status}</h2></div>${done ? "" : '<span id="clock">60</span>'}</div>
 <div class="crossPeriod">${periodText(game.span)}</div><div class="crossPlayers">${game.names.map((n, i) => `<div class="mark${symbol(i)} ${i === game.who && !done ? "current" : ""}">${mark(i)}<span translate="no">${n}</span></div>`).join("")}</div>
 <div id="crossBoard"><div class="crossCount">${game.marks.filter(Boolean).length}/9</div>${game.cols.map(badge).join("")}${game.rows
   .map(
     (c, row) =>
       badge(c) +
       game.marks
         .slice(row * 3, row * 3 + 3)
         .map((m, col) => {
           const j = row * 3 + col;
           return `<button data-cell="${j}" aria-label="${pair(j)}${m ? " · " + symbol(m.id) + " · " + league.names[m.player] : ""}" ${m || done || !mine ? "disabled" : ""} class="${m ? "mark" + symbol(m.id) : ""} ${game.line?.includes(j) ? "winCell" : ""}">${m ? mark(m.id) + '<span translate="no">' + league.names[m.player] + "</span>" : "＋"}</button>`;
         })
         .join(""),
   )
   .join("")}</div>
 ${last ? '<div class="crossLast mark' + symbol(last.id) + '">' + mark(last.id) + " · " + (last.late ? "Isteklo vreme" : (last.correct ? "✓ " : "✗ ") + league.names[last.player]) + "</div>" : ""}
 ${done ? `<button class="go" onclick="${room ? "onlineAction('rematch')" : "startCross()"}" ${voted ? "disabled" : ""}>${voted ? "Čekamo rivala…" : "Revanš"}</button>` : mine ? '<div id="crossPair">Izaberi polje</div><div id="pick"></div>' : "<p>Čekamo rivala…</p>"}</div>`);
  document.querySelectorAll(".crossClub").forEach(
    (b) =>
      (b.onclick = () => {
        const d = sheet('<h2 translate="no"></h2>');
        d.querySelector("h2").textContent = b.title;
      }),
  );
  if (last?.correct)
    document
      .querySelector('[data-cell="' + last.cell + '"]')
      ?.classList.add("fresh");
  if (done) {
    if (game.line) {
      const [a, , b] = game.line;
      const pos = (i) => [(i % 3) + 1.5, Math.floor(i / 3) + 1.34];
      const [x, y] = pos(a),
        [u, v] = pos(b);
      $("#crossBoard").insertAdjacentHTML(
        "beforeend",
        '<svg aria-hidden="true" class="winningLine mark' +
          symbol(game.marks[a].id) +
          '" viewBox="0 0 4 4"><path pathLength="1" d="M' +
          x +
          " " +
          y +
          "L" +
          u +
          " " +
          v +
          '"/></svg>',
      );
    }
    const answers = game.marks
      .map((m, i) => {
        const ids = clubCross.answers(game, i),
          names = ids.map((k) => league.names[k]);
        return (
          '<details><summary translate="no">' +
          pair(i) +
          " (" +
          ids.length +
          ')</summary><p translate="no">' +
          [
            ...(m ? ["✓ " + league.names[m.player]] : []),
            ...names.filter((_, j) => ids[j] !== m?.player),
          ].join(", ") +
          "</p></details>"
        );
      })
      .join("");
    $(".crossGame").insertAdjacentHTML(
      "beforeend",
      '<details class="solutions"><summary>Mogući odgovori</summary>' +
        answers +
        "</details>",
    );
    return;
  }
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
