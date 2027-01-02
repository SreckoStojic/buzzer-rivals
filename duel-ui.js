const signals = ["🔥", "👏", "😂", "😤", "🤝", "GG"];
let failures = 0,
  reactionSeen = [],
  nextSignal = 0,
  muted = false;
function clearDuel() {
  failures = 0;
  reactionSeen = [];
  nextSignal = 0;
  muted = false;
  poll = 0;
  $("#networkState")?.remove();
  $("#reactionToast")?.remove();
}
function networkNote(text, retry = false) {
  $("#networkState")?.remove();
  const el = document.createElement("div");
  el.id = "networkState";
  el.setAttribute("role", "status");
  el.textContent = tr(text);
  if (retry) {
    const b = document.createElement("button");
    b.textContent = tr("Poveži ponovo");
    b.onclick = wakeRoom;
    el.append(b);
  } else setTimeout(() => el.remove(), 2400);
  document.body.append(el);
}
function lostRoom() {
  if (!room || !room.key) return;
  failures++;
  poll = Date.now() + Math.min(8000, 900 * 2 ** Math.min(failures - 1, 4));
  networkNote("Veza je prekinuta. Povezivanje…", true);
}
function wakeRoom() {
  if (!room?.key || document.hidden) return;
  poll = 0;
  if (!busy) tick();
}
window.addEventListener("offline", lostRoom);
window.addEventListener("online", wakeRoom);
window.addEventListener("pageshow", wakeRoom);
document.addEventListener("visibilitychange", wakeRoom);
function countdown() {
  const n = $("#tipTime");
  if (!n) return;
  const ms = g.at - Date.now() - offset;
  const value =
    ms > 3000 ? "VS" : ms <= 0 ? "GO" : String(Math.ceil(ms / 1000));
  if (n.textContent !== value) {
    n.textContent = value;
    if (motionOK())
      n.animate(
        [
          { opacity: 0.5, scale: 1.22 },
          { opacity: 1, scale: 1 },
        ],
        { duration: 310, easing: "ease-out" },
      );
  }
  if (!failures && ms > 0) poll = Math.min(poll, Date.now() + ms);
}
function tipOff() {
  const mode = room.mode || "euro",
    [title, desc] = duelModes[mode];
  const starting = g.phase === "countdown",
    ready = g.ready || [false, false];
  const sides = g.names.map((name, i) => {
    const card = g.cards?.[i] || {},
      flag = playerFlags[card.country];
    if (card.guest) name = name.replace(/ · Gost$/, "");
    const level = card.guest
      ? "Gost"
      : tier(card.elo ?? 1000) + " · " + (card.elo ?? 1000);
    return (
      '<div class="tipSide">' +
      portrait(name + String(card.avatar ?? 0)) +
      '<strong translate="no">' +
      name +
      "</strong><span>" +
      (flag ? '<img src="' + flag[1] + '" alt=""> ' : "") +
      level +
      '</span><small class="' +
      (starting || ready[i] ? "locked" : "") +
      '">' +
      (starting || ready[i] ? "Spreman ✓" : "Čeka se") +
      "</small></div>"
    );
  });
  page(
    '<div class="tipOff ' +
      (mode === "cross" ? "crossGame" : "") +
      '"><small>' +
      (room.ranked ? "Ranked" : "Online duel") +
      " · 1 NA 1</small><h2>" +
      (mode === "euro" && !starting ? formatLabel(g) : title) +
      "</h2>" +
      (mode === "cross" ? "<p>" + periodText(room.span) + "</p>" : "") +
      '<div class="tipCourt">' +
      sides.join('<i id="tipTime">VS</i>') +
      "</div>" +
      (starting
        ? '<p role="status">Meč počinje…</p>'
        : "<p>" +
          desc +
          '</p><button class="go" ' +
          (ready[room.id] ? "disabled" : "") +
          ">" +
          (ready[room.id] ? "Čekamo rivala…" : "Spreman sam →") +
          "</button>") +
      "</div>",
  );
  if(!starting && !ready[room.id]) gameGuide(mode,$('.tipOff .go'));
  if (starting) countdown();
  else
    $(".tipOff .go").onclick = () =>
      remote({
        type: "ready",
        intro: true,
        match: g.match,
        step: g.step,
        seq: 0,
      });
}
function reactionBar() {
  if (!room || !g || !$(".back")) return;
  const panel = document.createElement("div");
  panel.className = "reactionBar";
  panel.innerHTML =
    '<button aria-label="' +
    tr("Reakcije") +
    '" aria-expanded="false" class="emoteToggle"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M9 9v2m6-2v2"/></svg></button><div hidden>' +
    signals
      .map((s, i) => '<button data-signal="' + i + '">' + s + "</button>")
      .join("") +
    '<button class="muteSignal"></button></div>';
  main.append(panel);
  const list = panel.lastChild,
    trigger = panel.firstChild,
    mute = list.lastChild;
  function show(open) {
    list.hidden = !open;
    trigger.setAttribute("aria-expanded", open);
  }
  function label() {
    mute.textContent = tr(muted ? "Uključi reakcije" : "Isključi reakcije");
  }
  label();
  trigger.onclick = () => show(list.hidden);
  mute.onclick = () => {
    muted = !muted;
    label();
    show(false);
    $("#reactionToast")?.remove();
  };
  panel.onkeydown = (e) => {
    if (e.key === "Escape") {
      show(false);
      trigger.focus();
    }
  };
  for (const b of panel.querySelectorAll("[data-signal]"))
    b.onclick = () => {
      show(false);
      if (failures || Date.now() < nextSignal) return;
      nextSignal = Date.now() + 2300;
      remote({
        type: "react",
        symbol: Number(b.dataset.signal),
        match: g.match,
        step: g.step,
      });
    };
}
document.addEventListener("pointerdown", (e) => {
  const open = $(".reactionBar button[aria-expanded=true]");
  if (open && !open.parentElement.contains(e.target)) open.click();
});
function received(items) {
  items?.forEach((item, i) => {
    if (!item || item.at === reactionSeen[i]) return;
    reactionSeen[i] = item.at;
    if (muted && room.id !== i) return;
    $("#reactionToast")?.remove();
    const el = document.createElement("div");
    el.id = "reactionToast";
    el.setAttribute("role", "status");
    el.textContent = g.names[i] + "  " + signals[item.symbol];
    document.body.append(el);
    setTimeout(() => el.remove(), 2050);
  });
}
