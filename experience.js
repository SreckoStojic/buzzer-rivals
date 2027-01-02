const collections = [
  ["Sve", featuredOrder],
  ["Kvizovi", ["guess", "higher", "hunter", "grid", "euro"]],
  ["Taktika", ["draft", "blind", "salary", "five"]],
  [
    "Klubovi",
    ["cross", "career", "lineup", "missing", "hidden", "both", "order"],
  ],
];
collections.push(["1v1",[]]);
const motionOK = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
function catalog(grid) {
  const tools = document.createElement("div");
  tools.className = "filters";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", tr("Sve igre"));
  tools.innerHTML = collections
    .map(
      ([label], i) =>
        '<button aria-pressed="' + (i === 0) + '">' + label + "</button>",
    )
    .join("");
  grid.before(tools);
  const online=duelCatalog(grid);
  const cards = [...grid.children];
  for (const card of cards) {
    card.insertAdjacentHTML("afterbegin", gameIcon(card.dataset.game));
    const minutes={cross:6,draft:2,blind:2,salary:2,five:2,hunter:2,grid:4,lineup:5,euro:5}[card.dataset.game]||3;
    card.insertAdjacentHTML("beforeend",'<div class="gameInfo"><span>≈ '+minutes+' min</span><span>'+glyph("duel")+' 1v1</span></div>');
  }
  let active = 0;
  function choose(i) {
    if (i === active || !collections[i]) return;
    active = i;
    [...tools.children].forEach((b, j) =>
      b.setAttribute("aria-pressed", i === j),
    );
    const group = collections[i][1];
    online.hidden=group.length>0;
    tools.children[i].scrollIntoView({block:"nearest",inline:"nearest"});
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
// Shared court markings, jerseys and basketball seams at a 64 x 56 design size.
function gameIcon(mode) {
  const ink = "#101c30",
    white = "#fcfdff",
    accent = "currentColor";
  const path = (d, fill = "none", stroke = ink, w = 2.5) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const circle = (x, y, r, fill = white, stroke = ink, w = 2.5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const box = (x, y, w, h, r, fill = accent) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const at = (x, y, art, a = 0, s = 1) =>
    `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
  const ball = (x, y, s = 1, color = accent) =>
    at(
      x,
      y,
      circle(0, 0, 19, color) +
        path(
          "M-19 0H19M0-19V19M-13-14Q1 0-13 14M13-14Q-1 0 13 14",
          "none",
          ink,
          2.2,
        ),
      -26,
      s,
    );
  const shirt = (color = accent) =>
    path("M-8-22Q0-10 8-22L15-19Q12-8 19-5V21H-19V-5Q-12-8-15-19Z", color) +
    path("M-11-20Q0-3 11-20M-18 15H18", "none", ink, 2);
  const question =
    path("M-6-5C-6-13 7-13 6-5C6-1 0-2 0 3", "none", ink, 3.8) +
    circle(0, 9, 2.2, ink, "none");
  const plus =
    circle(0, 0, 11, ink, white, 2) + path("M-5 0H5M0-5V5", "none", white, 3);
  const shield = path("M0-22L19-15V-1Q19 13 0 23Q-19 13-19-1V-15Z", accent);
  const node = (x, y) => circle(x, y, 5, white);
  const art = {
    cross: () =>
      at(
        32,
        28,
        path("M-8-21V21M8-21V21M-23-8H23M-23 8H23", "none", accent, 3.3) +
          path(
            "M-20-19l7 7m0-7-7 7M-4-4l8 8m0-8-8 8M13 12l7 7m0-7-7 7",
            "none",
            white,
            3,
          ) +
          circle(16, -16, 4.5, "none", white, 2.8) +
          circle(-16, 16, 4.5, "none", white, 2.8),
        -8,
      ),
    draft: () =>
      at(18, 25, shirt(white), -12, 0.76) +
      at(44, 25, shirt(), 12, 0.83) +
      at(31, 39, plus),
    blind: () =>
      at(
        32,
        26,
        box(-28, -1, 16, 22, 3, white) +
          box(-10, -20, 20, 41, 3) +
          box(12, 5, 16, 16, 3, white) +
          at(0, -1, question, 0, 0.92),
        -5,
      ),
    salary: () =>
      at(
        29,
        24,
        box(-24, -16, 48, 32, 5, white) +
          box(-24, -10, 48, 7, 0, ink) +
          path("M-17 8h11", "none", ink, 3),
        -12,
      ) + ball(44, 35, 0.83),
    guess: () => at(32, 28, shirt() + at(0, 2, question, 0, 0.87), -8, 1.08),
    five: () =>
      at(
        32,
        27,
        box(-26, -20, 52, 40, 4) +
          path(
            "M-10-20V-8A10 10 0 0 0 10-8V-20M-26-13Q0 31 26-13",
            "none",
            ink,
            1.8,
          ) +
          [
            [-18, -11],
            [18, -11],
            [0, -3],
            [-13, 12],
            [13, 12],
          ]
            .map(([x, y]) => node(x, y))
            .join(""),
        -6,
      ),
    career: () =>
      path("M9 39L24 15L39 35L54 11", "none", accent, 5) +
      node(9, 39) +
      node(24, 15) +
      node(39, 35) +
      ball(51, 13, 0.62, white),
    higher: () =>
      at(
        31,
        28,
        path("M-25 9V-9H-31L-20-22-9-9H-15V9Z", accent) +
          path("M25-9V9H31L20 22 9 9H15V-9Z", white) +
          ball(0, 0, 0.69),
        -6,
      ),
    hunter: () =>
      circle(29, 30, 22, accent) +
      circle(29, 30, 15, white) +
      ball(29, 30, 0.46) +
      path("M30 29L52 7", "none", ink, 4) +
      path("M42 18V9L52 2V11H61L52 18Z", white),
    grid: () =>
      at(
        32,
        28,
        Array.from({ length: 9 }, (_, i) =>
          box(
            (i % 3) * 16 - 23,
            Math.floor(i / 3) * 16 - 23,
            14,
            14,
            3,
            i % 4 === 0 ? white : accent,
          ),
        ).join("") + ball(0, 0, 0.51),
        -7,
      ),
    missing: () =>
      ball(27, 26, 1.17) +
      at(46, 36, circle(0, 0, 14) + at(0, 0, question, 0, 0.83)),
    lineup: () =>
      at(21, 24, shirt(white), -14, 0.8) +
      at(
        40,
        29,
        shirt() +
          '<text y="11" text-anchor="middle" fill="' +
          ink +
          '">5</text>',
        9,
      ),
    both: () =>
      at(18, 28, shirt(), -14, 0.79) + at(46, 28, shirt(white), 14, 0.79),
    hidden: () =>
      at(
        32,
        27,
        shield +
          path("M-12-10L0-15L12-10", "none", white, 2) +
          at(0, 2, question, 0, 0.93),
        -8,
        1.09,
      ),
    order: () =>
      at(
        31,
        27,
        path("M-23-15H1M-23 0H9M-23 15H18", "none", accent, 6) +
          path("M20-19V3M13-3L20 4 27-3", "none", white, 4),
        -6,
      ),
    euro: () =>
      at(
        32,
        27,
        box(-28, -18, 56, 36, 6) +
          box(-24, -14, 48, 28, 4, ink) +
          '<text class="digits" y="8" x="1" text-anchor="middle" fill="white">501</text>' +
          path("M-15 18v4M15 18v4", "none", white, 3),
        -7,
      ),
  };
  return (
    '<svg class="poster" viewBox="0 0 64 56" aria-hidden="true" translate="no" stroke-linecap="round" stroke-linejoin="round">' +
    art[mode]() +
    "</svg>"
  );
}

function duelCatalog(grid){
 const list=document.createElement("div");
 list.className="duelCatalog";
 list.hidden=true;
 for(const mode of featuredOrder){
 const b=document.createElement("button"),card=grid.querySelector('[data-game="'+mode+'"]');
 b.dataset.duel=mode;
 b.style.setProperty("--c",card?.style.getPropertyValue("--c")||"var(--orange)");
 b.innerHTML=(card?gameIcon(mode):glyph("duel"))+"<b>"+tr(duelModes[mode][0])+"</b><span>→</span>";
 b.onclick=()=>{
 const d=sheet("<h2>"+tr(duelModes[mode][0])+'</h2><p>'+tr(duelModes[mode][1])+'</p><button class="go">Nađi rivala →</button><button class="privateDuel">Kreiraj sobu</button>');
 function enter(random){
 d.close();
 function open(){
 reset();
 onlineMenu(random,null,mode);
 $(".modeInfo").scrollIntoView({block:"center"});
 }
 if(me)open();else account(false,open)
 }
 d.querySelector(".go").onclick=()=>enter(true);
 d.querySelector(".privateDuel").onclick=()=>enter(false);
 };
 list.append(b);
 }
 grid.after(list);
 return list;
}
