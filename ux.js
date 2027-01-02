function sendThoughts(game = null) {
  const categories = [
    ["design", "Dizajn"],
    ["play", "Gameplay"],
    ["bug", "Greška"],
    ["idea", "Predlog"],
    ["other", "Ostalo"],
  ];
  const d =
    sheet(`<form id="thoughts"><small>${game ? duelModes[game][0] : "Buzzer Rivals"}</small><h2>Pošalji utisak</h2>
 <p>Utisak je privatan i neće biti objavljen.</p>
 <fieldset><legend>Kako ti se dopada igra?</legend><div class="ratings">${["😞", "🙁", "😐", "🙂", "😍"].map((s, i) => '<label><input required type="radio" name="rating" value="' + (i + 1) + '" aria-label="' + (i + 1) + '/5">' + s + "</label>").join("")}</div></fieldset>
 <fieldset><legend>Kategorija</legend><div class="categories">${categories.map(([k, v]) => '<label><input required type="radio" name="category" value="' + k + '">' + v + "</label>").join("")}</div></fieldset>
 <label>Komentar<textarea name="comment" required rows="4" maxlength="1000"></textarea></label>
 <div class="row"><span role="status"></span><output>0/1000</output></div><button class="go">Pošalji utisak</button></form>`);
  const form = d.querySelector("form"),
    status = form.querySelector("[role=status]"),
    button = form.querySelector("button");
  form.comment.oninput = () => {
    form.querySelector("output").textContent =
      form.comment.value.length + "/1000";
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    const payload = Object.fromEntries(new FormData(form));
    if (!payload.comment.trim()) {
      form.comment.focus();
      return;
    }
    button.disabled = true;
    status.textContent = "Slanje…";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          rating: Number(payload.rating),
          game,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.status === 429) {
        status.textContent = "Sačekaj minut pre sledećeg utiska.";
        return;
      }
      if (!res.ok || !(await res.json()).ok) throw Error();
      form.innerHTML =
        '<h2 role="status">Hvala na utisku!</h2><button class="go" type="button">Zatvori</button>';
      form.querySelector("button").onclick = () => d.close();
    } catch {
      status.textContent = "Slanje nije uspelo. Pokušaj ponovo.";
    } finally {
      button.disabled = false;
    }
  };
}
const nicknames = new Map([
  ["milos teodosic", "teo"],
  ["vasilije micic", "vasa"],
  ["juan carlos navarro", "la bomba"],
  ["vassilis spanoulis", "kill bill"],
  ["luka doncic", "luka magic"],
  ["bogdan bogdanovic", "bogi"],
  ["dimitris diamantidis", "3d"],
]);
function nearName(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length
      ? a.slice(i + 1) === b.slice(i)
      : a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
function playerSearch(pool, query) {
  const q = clean(query).trim().replace(/\s+/g, " ");
  if (!q) return pool;
  const words = q.split(" "),
    buckets = [[], [], [], []];
  for (const p of pool) {
    const name = clean(p[0]).replace(/ \(\d+\)$/, ""),
      alias = nicknames.get(name);
    if (q === name || alias === q || name.endsWith(" " + q)) buckets[0].push(p);
    else if (name.includes(q)) buckets[1].push(p);
    else {
      const tokens = name.split(/[ .-]/);
      if (words.every((w) => tokens.some((t) => t.startsWith(w))))
        buckets[2].push(p);
      else if (
        q.length >= 4 &&
        words.every((w) =>
          tokens.some(
            (t) => t.startsWith(w) || (w.length >= 4 && nearName(w, t)),
          ),
        )
      )
        buckets[3].push(p);
    }
  }
  return buckets.flat();
}
function uxNotice(message) {
  document.querySelector(".uxNotice")?.remove();
  const el = document.createElement("div");
  el.className = "uxNotice";
  el.setAttribute("role", "status");
  el.textContent = tr(message);
  document.body.append(el);
  setTimeout(() => el.remove(), 2300);
}
function swipeDown(node, close) {
  let start;
  node.addEventListener(
    "touchstart",
    (e) => {
      start =
        e.touches.length === 1 &&
        e.touches[0].clientY - node.getBoundingClientRect().top < 62 &&
        !e.target.closest("input,textarea,button,select")
          ? e.touches[0]
          : null;
    },
    { passive: true },
  );
  node.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const end = e.changedTouches[0],
        dy = end.clientY - start.clientY;
      if (dy > 65 && dy > Math.abs(end.clientX - start.clientX) * 1.6) close();
      start = null;
    },
    { passive: true },
  );
}
function inMatch() {
  return (
    document.body.classList.contains("playing") &&
    !$(".resultsPage,.matching,#profile") &&
    (!room || (g && g.phase !== "done"))
  );
}
function leaveMatch(e) {
  if (!inMatch()) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const d = sheet(
    "<h2>Napusti partiju?</h2><p>" +
      (room
        ? "Vreme u duelu nastavlja da teče."
        : "Trenutni napredak će biti izgubljen.") +
      '</p><button class="go">Nastavi igru</button><button>Napusti partiju</button>',
  );
  d.querySelector(".go").onclick = () => d.close();
  d.lastChild.onclick = () => {
    d.close();
    home();
  };
}
document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("main>.back,header .logo,header .navlink"))
      leaveMatch(e);
  },
  true,
);
function replayTraining(total, coach) {
  reset();
  again = 1;
  startTraining(total, coach);
}

let guideMode;
const seenGuides = new Set();
const moveSamples = {
  euro: ["501", "− 120", "381"],
  basket: ["12", "＋ 3", "15"],
  quick: ["1 / 5", "✓", "2 / 5"],
  draft: ["120", "＋ 85", "205"],
  blind: ["#2", "→ #3", "+50"],
  salary: ["100", "− 23", "77"],
  five: ["G G", "F F", "C"],
  hunter: ["100", "97", "97 pts"],
  higher: ["18", "↑", "21"],
  guess: ["Real Madrid", "221 cm", "E. Tavares"],
  grid: ["Real Madrid", "100+ pts", "E. Tavares"],
  lineup: ["Real Madrid", "C", "E. Tavares"],
  missing: ["G G F F", "?", "C"],
  career: ["Partizan", "Fenerbahçe", "B. Bogdanović"],
  hidden: ["B. Bogdanović", "2014/15 · ?", "Fenerbahçe"],
  both: ["Partizan", "Fenerbahçe", "B. Bogdanović"],
  order: ["Partizan 2013/14", "→", "Fenerbahçe 2014/15"],
  cross: ["Partizan × Fenerbahçe", "B. Bogdanović", "X"],
  winner: ["85", "78", "✓ 85"],
};
function exampleMove(mode, showRule = true) {
  return (
    (showRule ? "<p>" + tr(duelModes[mode][1]) + "</p>" : "") +
    "<small>" +
    tr("Primer poteza") +
    '</small><div class="sampleMove">' +
    moveSamples[mode].map((v) => "<span>" + v + "</span>").join("") +
    "</div>"
  );
}
function gameGuide(mode, anchor) {
  if (!moveSamples[mode]) return;
  guideMode = mode;
  main.querySelector(".guide")?.remove();
  const key = "brGuide:" + mode,
    box = document.createElement("details");
  box.className = "guide";
  box.open = !seenGuides.has(mode) && !localStorage.getItem(key);
  box.innerHTML =
    "<summary>" +
    tr("Kako se igra?") +
    "</summary>" +
    exampleMove(mode, !$(".modeInfo,.tipOff")) +
    '<button type="button">' +
    tr("Preskoči") +
    "</button>";
  box.querySelector("button").onclick = () => {
    box.open = false;
    box.querySelector("summary").focus({ preventScroll: true });
  };
  anchor.before(box);
  if (box.open) {
    seenGuides.add(mode);
    if (!me?.guest) localStorage.setItem(key, "1");
  }
}
function mountRules() {
  const mode = room?.mode || guideMode;
  if (!inMatch() || !moveSamples[mode] || $(".tipOff") || !$("main>.back")) {
    document.querySelector("dialog.moveHelp")?.close();
    return;
  }
  const b = document.createElement("button");
  b.className = "rulesHelp";
  b.textContent = "?";
  b.setAttribute("aria-label", tr("Kako se igra?"));
  b.onclick = () => {
    const d = sheet(
      "<h2>" +
        tr(duelModes[mode][0]) +
        "</h2>" +
        exampleMove(mode) +
        (room || $("#clock") ? "<p>" + tr("Vreme i dalje teče.") + "</p>" : ""),
    );
    d.classList.add("moveHelp");
  };
  $("main>.back").after(b);
}

let releasePicker = () => {};
function thumbSearch(panel, input) {
  releasePicker();
  input.enterKeyHint = "search";
  input.spellcheck = false;
  input.autocapitalize = "words";
  input.addEventListener("input", () => {
    panel.querySelector("#opts").scrollTop = 0;
  });
  if (
    !document.body.classList.contains("playing") ||
    !window.IntersectionObserver
  )
    return;
  const quick = document.createElement("button");
  quick.type = "button";
  quick.className = "thumbSearch";
  quick.hidden = true;
  quick.innerHTML =
    panel.querySelector("svg").outerHTML + tr("Pretraži igrače");
  quick.onclick = () => input.focus({ preventScroll: true });
  panel.append(quick);
  const observer = new IntersectionObserver(
    ([item]) => {
      quick.hidden =
        item.isIntersecting ||
        panel.classList.contains("expanded") ||
        !input.getClientRects().length;
    },
    { rootMargin: "0px 0px -40px 0px" },
  );
  observer.observe(input);
  releasePicker = () => {
    observer.disconnect();
    quick.remove();
    releasePicker = () => {};
  };
}
function loadingRows(button) {
  $("#error").textContent = "";
  const box = document.createElement("div");
  box.className = "loadingRows";
  box.setAttribute("role", "status");
  box.innerHTML =
    "<small>" + tr("Učitavanje…") + "</small><i></i><i></i><i></i>";
  button.before(box);
  return box;
}
