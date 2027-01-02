const collections = [
  ["Sve", featuredOrder],
  ["Kvizovi", ["guess", "higher", "hunter", "grid", "euro"]],
  ["Draft", ["draft", "blind", "salary", "five"]],
  [
    "Klubovi",
    ["cross", "career", "lineup", "missing", "hidden", "both", "order"],
  ],
];
const motionOK = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
function catalog(grid) {
  const tools = document.createElement("div");
  tools.className = "filters";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", tr("Solo igre"));
  tools.innerHTML = collections
    .map(
      ([label], i) =>
        '<button aria-pressed="' + (i === 0) + '">' + label + "</button>",
    )
    .join("");
  grid.before(tools);
  const cards = [...grid.children];
  for (const card of cards) {
    // Positions in covers.png are independent of the lobby sort order.
    const index = [
      "cross",
      "draft",
      "blind",
      "salary",
      "guess",
      "five",
      "career",
      "higher",
      "hunter",
      "grid",
      "missing",
      "lineup",
      "both",
      "hidden",
      "order",
      "euro",
    ].indexOf(card.dataset.game);
    card.style.setProperty("--artX", ((index % 4) * 100) / 3 + "%");
    card.style.setProperty("--artY", (Math.floor(index / 4) * 100) / 3 + "%");
    const art = document.createElement("div");
    art.className = "cover";
    card.prepend(art);
  }
  const img = new Image();
  img.onload = () => grid.classList.add("illustrated");
  img.src = "covers.png?v=court";
  let active = 0;
  function choose(i) {
    if (i === active || !collections[i]) return;
    active = i;
    [...tools.children].forEach((b, j) =>
      b.setAttribute("aria-pressed", i === j),
    );
    const group = collections[i][1];
    for (const card of cards) card.hidden = !group.includes(card.dataset.game);
    if (motionOK())
      grid.animate(
        [
          { opacity: 0.6, translate: "0 5px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 180 },
      );
    if (tools.getBoundingClientRect().top < 0)
      tools.scrollIntoView({ block: "start" });
  }
  [...tools.children].forEach((b, i) => {
    b.onclick = () => choose(i);
    let down;
    b.onpointerdown = (e) => {
      down = e.pointerType === "touch" && e.isPrimary ? e : null;
    };
    b.onpointercancel = () => {
      down = null;
    };
    b.onpointerup = (e) => {
      if (
        down?.pointerId === e.pointerId &&
        Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 10
      )
        choose(i);
      down = null;
    };
  });
  let start;
  grid.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  grid.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const end = e.changedTouches[0],
        x = end.clientX - start.clientX,
        y = end.clientY - start.clientY;
      start = null;
      if (Math.abs(x) > 65 && Math.abs(x) > 2 * Math.abs(y))
        choose(active - Math.sign(x));
    },
    { passive: true },
  );
}
let lastScores;
function gameMotion() {
  const section = main.querySelector("section");
  const nodes = [
    ...section.querySelectorAll(
      ".score.side strong,.drill strong,.pickTotals b,.roundScore b,.pointsValue",
    ),
  ];
  const scores = nodes.map((node) => Number(node.textContent));
  const before = lastScores;
  lastScores = scores;
  if (!motionOK()) return;
  // Keep the search sheet fixed relative to the visual viewport.
  if (!section.querySelector("#pick,input,.matching") && !room)
    section.animate([{ opacity: 0.68 }, { opacity: 1 }], { duration: 155 });
  if (before?.length !== scores.length) return;
  nodes.forEach((el, i) => {
    const delta = scores[i] - before[i];
    if (!delta || !Number.isFinite(delta)) return;
    const goal = el.textContent;
    el.setAttribute("aria-label", goal);
    el.animate(
      [{ scale: 1 }, { scale: 1.12, color: "var(--orange)" }, { scale: 1 }],
      { duration: 340 },
    );
    const t = performance.now();
    function count(now) {
      if (!el.isConnected) return;
      const part = Math.min(1, Math.max(0, (now - t) / 330));
      el.textContent =
        part === 1
          ? goal
          : Math.round(before[i] + delta * (1 - (1 - part) ** 3));
      if (part < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  });
}
document.addEventListener("fullscreenchange", () => {
  document.body.classList.toggle(
    "focusPlay",
    !!document.fullscreenElement && document.body.classList.contains("playing"),
  );
});
