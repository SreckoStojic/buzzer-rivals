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
  if (mode !== "directory" && !seasonModes.includes(mode)) {
    card.innerHTML = "";
    return () => undefined;
  }
  const key = "brSpan:" + mode;
  let span = [2000, 2026];
  try {
    const saved = JSON.parse(localStorage[key]);
    if (validSpan(saved)) span = saved;
  } catch {}
  const careers = ["career", "both", "order", "hidden", "guess"].includes(mode);
  card.innerHTML = `<div class="rangeBox"><div class="row"><small>Period</small><button type="button" class="allYears">Sve sezone</button></div>
 <div class="rangeLabels"><label for="fromYear">Od <b></b></label><label for="toYear">Do <b></b></label></div>
 <div class="rangeTrack"><div></div><input aria-label="Početna sezona" type="range" min="2000" max="2026" id="fromYear"><input aria-label="Završna sezona" type="range" min="2000" max="2026" id="toYear"></div>
 ${careers ? "<div class='rangeNote'>Igrači aktivni u izabranom periodu · Tragovi iz cele karijere.</div>" : ""}</div>`;
  const handles = [...card.querySelectorAll("input")],
    track = card.querySelector(".rangeTrack"),
    labels = card.querySelectorAll("label b");
  function draw() {
    handles.forEach((h, i) => {
      h.value = span[i];
      labels[i].textContent = yearName(span[i]);
      h.setAttribute("aria-valuetext", yearName(span[i]));
      h.style.zIndex = i === 0 && span[1] === 2026 ? 3 : 2;
    });
    track.style.setProperty("--lo", (100 * (span[0] - 2000)) / 26 + "%");
    track.style.setProperty("--hi", (100 * (2026 - span[1])) / 26 + "%");
    try {
      localStorage[key] = JSON.stringify(span);
    } catch {}
  }
  handles.forEach((h, i) => {
    h.oninput = () => {
      span[i] = i ? Math.max(+h.value, span[0]) : Math.min(+h.value, span[1]);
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
      else span[i] = i ? Math.max(span[0], y) : Math.min(span[1], y);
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
