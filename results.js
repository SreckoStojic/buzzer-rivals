let personalBest = false;
function resultCard(
  mode,
  value,
  max = 0,
  title = "Kraj igre",
  detail = "",
  win = false,
) {
  const label = duelModes[mode]?.[0] || mode;
  const full = max > 0 && Number(value) === max;
  const icon = hubModes.includes(mode) ? gameIcon(mode) : gameIcon("hunter");
  const sparks =
    win || full
      ? Array.from(
          { length: 20 },
          (_, i) =>
            '<i style="--x:' +
            ((i * 37) % 99) +
            "%;--delay:" +
            (i % 6) * 62 +
            'ms"></i>',
        ).join("")
      : "";
  return `<div data-result-mode="${mode}" class="resultCard ${win || full ? "gold" : ""}">${sparks}<div class="resultIcon">${icon}</div><div class="resultCopy"><small>${label}</small><h2>${title}</h2></div><div class="finalNumber">${value}${max ? "<span> / " + max + "</span>" : ""}</div>${max ? '<progress value="' + value + '" max="' + max + '"></progress>' : ""}${detail ? '<div class="resultDetail">' + detail + "</div>" : ""}<div class="resultBadges">${personalBest && !room ? "<b>Lični rekord</b>" : ""}${room?.ranked && room.change != null ? "<b>" + (room.change > 0 ? "+" : "") + room.change + " Elo</b>" : ""}</div></div>`;
}
function matchResult(game, id, diff, mode = game.mode) {
  const rival = 1 - id,
    label = diff > 0 ? "Pobeda!" : diff < 0 ? "Poraz" : "Nerešeno";
  const names = game.names.map((n) => '<span translate="no">' + n + "</span>");
  const scores = mode === "cross" ? game.hits : game.score;
  const detail =
    names[id] +
    " · " +
    names[rival] +
    (mode === "cross" ? " · Osvojena polja" : "");
  return resultCard(
    mode || "euro",
    scores[id] + " : " + scores[rival],
    0,
    label,
    detail,
    diff > 0,
  );
}
function answerBook(rows) {
  return (
    '<details class="answerBook"><summary>Pregled partije</summary>' +
    rows
      .map(
        ([label, points], i) =>
          "<div><i>" +
          (i + 1) +
          '</i><span translate="no">' +
          label +
          "</span><b>" +
          (points ? "+" + points : "—") +
          "</b></div>",
      )
      .join("") +
    "</details>"
  );
}
function stageResult() {
  const card = main.querySelector(".resultCard");
  if (!card) return;
  if(card.classList.contains("gold")) pulse([22,55,22,55,65]);
  const section = card.closest("section");
  section.classList.add("resultsPage");
  const row = document.createElement("div");
  row.className = "exportActions";
  row.innerHTML = '<button class="saveImage">Slika rezultata ↓</button>';
  row.firstChild.onclick = () => exportResult(card);
  const shareControl =
    section.querySelector('[onclick="share(this)"]') ||
    document.createElement("button");
  shareControl.textContent = "Podeli rezultat";
  shareControl.onclick = () => share(shareControl);
  row.prepend(shareControl);
  const again = section.querySelector("button.go");
  if (again) row.prepend(again);
  card.after(row);
  const feedback=document.createElement("button");feedback.className="feedbackBtn";feedback.textContent="Pošalji utisak";feedback.onclick=()=>sendThoughts(card.dataset.resultMode);section.append(feedback);
  resultText =
    "Buzzer Rivals · " +
    [...card.querySelectorAll("small,h2,.finalNumber,.resultDetail")]
      .map((el) => el.textContent)
      .join(" · ");
  scrollTo(0, 0);
  if (!room || me?.guest || g?.cards?.some((c) => c.guest) || !g?.cards) return;
  competitionRequest("passport")
    .then((data) => {
      if (!card.isConnected || !data.stats) return;
      const xp =
        data.stats.games * 20 +
        (data.stats.wins || 0) * 30 +
        data.completed * 50;
      const gained =
        20 +
        (g.score[room.id] === g.score[1 - room.id]
          ? 0
          : g.score[room.id] > g.score[1 - room.id] === !!g.mode
            ? 30
            : 0);
      card
        .querySelector(".resultBadges")
        .insertAdjacentHTML(
          "beforeend",
          "<b>+" +
            gained +
            " XP</b><span>Nivo " +
            (1 + Math.floor(xp / 250)) +
            " · " +
            (xp % 250) +
            "/250 XP</span>",
        );
    })
    .catch(() => {});
}
async function exportResult(card) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
  grad.addColorStop(0, "#243044");
  grad.addColorStop(1, "#090e19");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = "#ff803422";
  ctx.lineWidth = 10;
  for (const radius of [340, 510, 650]) {
    ctx.beginPath();
    ctx.arc(1010, 10, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#ff793b";
  ctx.fillRect(68, 70, 90, 12);
  function line(value, y, size, color = "#fff") {
    ctx.fillStyle = color;
    ctx.font = size + "px D, sans-serif";
    ctx.fillText(value, 68, y, 944);
  }
  line("BUZZER RIVALS", 163, 62);
  line(
    card.querySelector("small").textContent.toUpperCase(),
    335,
    68,
    "#ff884b",
  );
  line(card.querySelector("h2").textContent, 456, 106);
  line(card.querySelector(".finalNumber").textContent, 711, 212);
  line(
    card.querySelector(".resultDetail")?.textContent || "",
    820,
    53,
    "#b7c6db",
  );
  line(location.host || "Buzzer Rivals", 992, 45, "#ff884b");
  const blob = await new Promise((resolve) => canvas.toBlob(resolve));
  if (!blob) return;
  const files = [new File([blob], "buzzer-rivals.png", { type: "image/png" })];
  try {
    if (navigator.canShare?.({ files })) {
      await navigator.share({ files });
      return;
    }
  } catch (e) {
    if (e.name === "AbortError") return;
  }
  const link = document.createElement("a");
  link.download = files[0].name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function stages(current, total) {
  return (
    '<div class="stages" aria-hidden="true">' +
    Array.from(
      { length: total },
      (_, i) =>
        '<i class="' +
        (i + 1 < current ? "passed" : i + 1 === current ? "now" : "") +
        '"></i>',
    ).join("") +
    "</div>"
  );
}
function trainingRecap(game) {
  let remaining = game.total;
  return (
    '<details class="answerBook"><summary>Pregled partije</summary>' +
    game.log
      .slice()
      .reverse()
      .map((l, i) => {
        if (!l.bust) remaining -= l.v || 0;
        return (
          "<div><i>" +
          (i + 1) +
          "</i><span>" +
          l.name +
          " · " +
          (l.bust ? "BUST" : "−" + (l.v || 0)) +
          "</span><b>" +
          remaining +
          "</b></div>"
        );
      })
      .join("") +
    "</details>"
  );
}
function bestLineup(game) {
  let best = { score: -1 };
  function fill(index, budget, score, choices) {
    if (index === game.rounds.length) {
      if (score > best.score) best = { score, choices, cost: 100 - budget };
      return;
    }
    for (const i of game.rounds[index].indices) {
      const p = game.deck[i];
      if (p.cost <= budget)
        fill(index + 1, budget - p.cost, score + p.value, [...choices, p]);
    }
  }
  fill(0, 100, 0, []);
  return best;
}
function optimalPanel(game) {
  const best = bestLineup(game);
  return (
    '<details class="answerBook"><summary>Optimalna petorka · ' +
    best.score +
    " pts · " +
    best.cost +
    " cr</summary>" +
    best.choices
      .map(
        (p, i) =>
          "<div><i>" +
          (i + 1) +
          '</i><span translate="no">' +
          p.name +
          " · " +
          p.cost +
          " cr</span><b>" +
          p.value +
          "</b></div>",
      )
      .join("") +
    "</details>"
  );
}
function blindDrag() {
  const source = $(".nextPlayer");
  if (!source) return;
  source.classList.add("draggable");
  source.insertAdjacentHTML("beforeend", '<span aria-hidden="true">⠿</span>');
  let target, ghost;
  function clear() {
    ghost?.remove();
    target?.classList.remove("dropHere");
    ghost = target = null;
  }
  source.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    clear();
    source.setPointerCapture(e.pointerId);
    ghost = document.createElement("span");
    ghost.className = "dragPlayer";
    ghost.textContent = source.querySelector("b").textContent;
    source.append(ghost);
    move(e);
  };
  function move(e) {
    if (!ghost) return;
    ghost.style.left = e.clientX + "px";
    ghost.style.top = e.clientY + "px";
    target?.classList.remove("dropHere");
    target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest(".blindSlots button:enabled");
    target?.classList.add("dropHere");
  }
  source.onpointermove = move;
  source.onpointerup = (e) => {
    move(e);
    const button = target;
    clear();
    button?.click();
  };
  source.onlostpointercapture = clear;
}
function draftComparison(game, id) {
  return (
    '<div class="draftCompare">' +
    game.slots[id]
      .map((a, i) => {
        const b = game.slots[1 - id][i],
          p = game.deck[a],
          q = game.deck[b];
        const left = game.misses[id].includes(a) ? 0 : p.value,
          right = game.misses[1 - id].includes(b) ? 0 : q.value;
        return (
          '<div><span translate="no">' +
          p.name +
          '</span><b class="' +
          (left > right ? "better" : "") +
          '">' +
          left +
          '</b><b class="' +
          (right > left ? "better" : "") +
          '">' +
          right +
          '</b><span translate="no">' +
          q.name +
          "</span></div>"
        );
      })
      .join("") +
    "</div>"
  );
}
function remainingBar(game, id) {
  const n = game.score[id];
  return (
    '<div class="remaining ' +
    (n <= 50 ? "closeOut" : "") +
    '"><span style="width:' +
    Math.min(100, (100 * (game.total - n)) / game.total) +
    '%"></span></div>'
  );
}
