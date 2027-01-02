const seasonModes = [
  "guess",
  "career",
  "both",
  "order",
  "hidden",
  "lineup",
  "missing",
  "winner",
];
function validSpan(span) {
  return (
    Array.isArray(span) &&
    span.length === 2 &&
    span.every((n) => Number.isInteger(n) && n >= 2000 && n <= 2026) &&
    span[0] <= span[1]
  );
}
function within(y, span) {
  return !span || (y >= span[0] && y <= span[1]);
}
function inPeriod(history, span) {
  return (
    !span || history.some(([, from, to]) => from <= span[1] && to >= span[0])
  );
}
if (typeof module !== "undefined")
  module.exports = { validSpan, within, inPeriod, seasonModes };
function periodText(span) {
  return !span
    ? ""
    : span[0] === span[1]
      ? yearName(span[0])
      : span.map(yearName).join(" – ");
}
function filterSeasons(root, mode, changed = () => {}) {
  const card = $(root);
  if(mode !== 'directory') gameGuide(mode,card);
  if (
    mode !== "directory" && mode !== "cross" &&
    !seasonModes.includes(mode) &&
    !statModes.includes(mode)
  ) {
    card.innerHTML = "";
    return () => undefined;
  }
  const gap = mode==="cross" ? 4 : 0;
  const key = "brSpan:" + mode;
  let span = [2000, 2026];
  try {
    const saved = me?.guest?null:JSON.parse(localStorage[key]);
    if (validSpan(saved)&&saved[1]-saved[0]>=gap) span = saved;
  } catch {}
  const careers = ["career", "both", "order", "hidden", "guess"].includes(mode);
  card.innerHTML = `<div class="rangeBox"><div class="row"><small>Period</small><button type="button" class="allYears">Sve sezone</button></div>
 <div class="rangeLabels"><label for="fromYear">Od <b></b></label><label for="toYear">Do <b></b></label></div>
 <div class="rangeTrack"><div></div><input aria-label="Početna sezona" type="range" min="2000" max="2026" id="fromYear"><input aria-label="Završna sezona" type="range" min="2000" max="2026" id="toYear"></div>
 ${careers ? "<div class='rangeNote'>Igrači aktivni u izabranom periodu · Tragovi iz cele karijere.</div>" : ""}</div>`;
  let catalog;
  const note = document.createElement("div");
  if(gap){note.className="rangeNote";note.textContent="Najmanje 5 sezona · Oba kluba u izabranom periodu.";card.firstChild.append(note);}
  if (statModes.includes(mode)) {
    note.className = "rangeNote";
    card.firstChild.append(note);
    if (location.protocol === "file:")
      catalog = [{ year: 2023, count: 306, total: 306 }];
    else
      fetch("/api/seasons")
        .then((r) => r.json())
        .then((rows) => {
          if (Array.isArray(rows)) {
            catalog = rows;
            describe();
          }
        })
        .catch(() => {});
  }
  function describe() {
    if (!catalog) return;
    const matches = catalog.filter((t) => within(t.year, span));
    note.replaceChildren();
    if (!matches.length) {
      note.textContent =
        "Nema dovoljno podataka u ovom periodu. Proširi raspon.";
      return;
    }
    const list = document.createElement("details");
    list.className = "statCoverage";
    const heading = document.createElement("summary");
    const full = matches.filter((t) => t.count === t.total).length;
    heading.textContent =
      matches.length === 1
        ? yearName(matches[0].year) +
          " · " +
          matches[0].count +
          "/" +
          matches[0].total +
          " utakmica"
        : "Dostupne sezone: " + matches.length + " · Kompletne: " + full;
    list.append(heading);
    for (const t of matches) {
      const row = document.createElement("div");
      row.className = "row";
      const label = document.createElement("span");
      label.textContent = yearName(t.year);
      const bar = document.createElement("progress");
      bar.max = t.total;
      bar.value = t.count;
      bar.setAttribute("aria-label", yearName(t.year));
      row.append(label, bar, t.count + "/" + t.total);
      list.append(row);
    }
    note.append(list);
    if (matches.length > 1) note.append("Jedna sezona po meču");
  }
  const handles = [...card.querySelectorAll("input")],
    track = card.querySelector(".rangeTrack"),
    labels = card.querySelectorAll("label b");
  function draw() {
    describe();
    handles.forEach((h, i) => {
      h.value = span[i];
      labels[i].textContent = yearName(span[i]);
      h.setAttribute("aria-valuetext", yearName(span[i]));
      h.style.zIndex = i === 0 && span[1] === 2026 ? 3 : 2;
    });
    track.style.setProperty("--lo", (100 * (span[0] - 2000)) / 26 + "%");
    track.style.setProperty("--hi", (100 * (2026 - span[1])) / 26 + "%");
    try {
      if(!me?.guest)localStorage[key] = JSON.stringify(span);
    } catch {}
  }
  const clampYear=(i,y)=>i?Math.max(y,span[0]+gap):Math.min(y,span[1]-gap);
  handles.forEach((h, i) => {
    h.oninput = () => {
      span[i] = clampYear(i,+h.value);
      draw();
    };
    h.onchange = () => changed([...span]);
  });
  track.addEventListener("pointerdown", (e) => {
    if (e.target.tagName === "INPUT" && span[0] !== span[1]) return;
    e.preventDefault();
    track.setPointerCapture(e.pointerId);
    const r = track.getBoundingClientRect(),
      y =
        2000 +
        Math.round(
          26 *
            Math.max(
              0,
              Math.min(1, (e.clientX - r.left - 12) / (r.width - 24)),
            ),
        );
    const i = y < (span[0] + span[1]) / 2 ? 0 : 1;
    const overlap = span[0] === span[1];
    const anchor = span[0];
    const move = (y) => {
      if (overlap) span = [Math.min(anchor, y), Math.max(anchor, y)];
      else span[i] = clampYear(i,y);
      draw();
    };
    move(y);
    track.onpointermove = (ev) =>
      move(
        2000 +
          Math.round(
            26 *
              Math.max(
                0,
                Math.min(1, (ev.clientX - r.left - 12) / (r.width - 24)),
              ),
          ),
      );
    track.onlostpointercapture = () => {
      track.onpointermove = null;
      changed([...span]);
    };
  });
  card.querySelector("button").onclick = () => {
    span = [2000, 2026];
    draw();
    changed([...span]);
  };
  draw();
  if(mode!=="directory")seasonSheet(card);
  return () => [...span];
}
function playerSetup(mode) {
  reset();
  const key = mode < 0 ? "guess" : ["career", "hidden", "both", "order"][mode];
  page(
    `<small>Evroliga</small><h2>${duelModes[key][0]}</h2><div id="period"></div><button class="go" id="playPeriod">Igraj →</button>`,
  );
  const read = filterSeasons("#period", key);
  $("#playPeriod").onclick = () =>
    mode < 0 ? guess([], 0, "", read()) : career(mode, read());
}
let statPlayers = typeof P !== "undefined" ? P : [],
  loadedCode = "",
  readTraining;
function useDataset(data) {
  statPlayers = data.players;
  season = statTitle(data);
  loadedCode = "";
}
function statsSetup(mode) {
  reset();
  page(
    `<small>Evroliga · Regularna sezona</small><h2>${duelModes[mode][0]}</h2><div id="period"></div><button class="go">Igraj →</button>`,
  );
  const read = filterSeasons("#period", mode);
  $("section .go").onclick = () =>
    loadMatch(mode, read(), pickGames.is(mode)?()=>startPicks(mode):mode === "grid" ? grid : higher);
}
async function loadMatch(mode, span, play) {
  if (location.protocol === "file:") {
    if (!within(2023, span)) {
      $("#error").textContent = "Za statistiku otvori sajt.";
      return;
    }
    statPlayers = P;
    season = "Evroliga · 2023/24 · Regularna sezona";
    return play();
  }
  const token = epoch,
    button = $("section .go");
  button.disabled = true;
  const loading = loadingRows(button);
  try {
    const res = await fetch(
      "/api/seasons?mode=" + mode + "&from=" + span[0] + "&to=" + span[1],
      { signal: AbortSignal.timeout(18000) },
    );
    const data = await res.json();
    if (token !== epoch) return;
    if (!res.ok) throw Error(data.error);
    useDataset(data);
    play();
  } catch (e) {
    if (token === epoch)
      $("#error").textContent = e.message || "Pokušaj ponovo.";
  } finally {
    loading.remove();
    button.disabled = false;
  }
}
