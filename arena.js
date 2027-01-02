const teamColors = {
  "101318 ffffff": "PAR VIR ASV BES BIL PAU",
  "d92237 ffffff": "RED OLY MIL MUN BAM H TIV CSK SOP",
  "007951 ffffff": "ZAL PAO MAL JOV UNK SIE DAR LJU",
  "164da2 f9c837": "FEN ULK TEL KHI BER",
  "143583 d21949": "BAR BAS",
  "162656 ffffff": "IST BUD CIB ZAD PET DYN",
  "fafafa 372880": "MAD",
  "ca1f35 ffcd46": "GAL MCO",
  "ffc62a 1c2034": "AEK ARI",
  "ee7326 101827": "PAM CED",
};
function kit(code) {
  const colors =
    Object.keys(teamColors).find((key) =>
      teamColors[key].split(" ").includes(code),
    ) || "f1f4fc 263854";
  const [base, trim] = colors.split(" ");
  return (
    "--kit:#" +
    base +
    ";--edge:#" +
    trim +
    ";--digit:" +
    (["fafafa", "ffc62a", "ee7326", "f1f4fc"].includes(base)
      ? "#141a29"
      : "#fff")
  );
}
function portrait(name) {
  let seed = 0;
  for (const c of name) seed = (seed * 31 + c.codePointAt(0)) >>> 0;
  const skin = ["#df9763", "#9a543c", "#efbe95", "#b77249"][seed % 4],
    hair = [
      "M14 27V16L23 9L41 10L50 17V26L42 19L24 22L18 20Z",
      "M13 26Q6 17 14 13Q12 5 23 7Q30 0 36 7Q46 2 48 12Q57 14 50 27L46 20Q31 24 17 20Z",
      "M14 25Q15 5 33 8Q52 9 50 26L44 17H21Z",
    ][seed % 3];
  return `<svg class="portrait" aria-hidden="true" viewBox="0 0 64 64"><rect width="64" height="64" fill="currentColor"/><path fill="#12162230" d="M0 54L64 0V64H0"/><path fill="#171f30" d="M0 64L6 53L25 45H39L58 53L64 64"/><path fill="${skin}" d="M25 38H39V47L32 54L25 47Z"/><path fill="${skin}" d="M14 22Q12 10 32 10T50 22L46 37L38 45H26L18 37Z"/><path fill="#161b28" d="${hair}"/><path stroke="#201c21" stroke-linecap="round" stroke-width="3" d="M22 27l5 1m10 0 5-1M25 31h.2M39 31h.2"/><path d="M28 38h8" stroke="#70392f" stroke-width="2"/><path d="M18 49Q32 69 46 49" fill="none" stroke="currentColor" stroke-width="3"/></svg>`;
}
function versus(names, loading = false) {
  return `<div class="matchup">${names.map((name, i) => `<div class="rival">${loading && i === 1 ? '<div class="radar">?</div>' : portrait(name)}<span translate="no">${name}</span></div>`).join("<i>VS</i>")}</div>`;
}
function searchFace(mode, total,span) {
  return `<div class="matching"><small>${mode === "euro" ? formatLabel(format501(total)) : duelModes[mode][0]} · Online ${periodText(span)}</small><h2>Tražimo rivala…</h2>${versus([displayName(), "•••"], true)}<p>Meč počinje čim se poveže drugi igrač.</p><button id="cancelSearch" onclick="setup('queue')">Otkaži pretragu</button></div>`;
}
function duelBoard(title, subtitle) {
  const done = g.phase === "done",
    ready = g.phase === "ready",
    review = done || g.phase === "review";
  const scores = g.names.map((n, i) => {
    const active =
      !review &&
      (!g.mode || g.turns ? g.who === i : !g.answered?.[i] && !ready);
    const label = !g.mode
      ? active
        ? "Na potezu"
        : ""
      : ready
        ? g.ready[i]
          ? "Spreman ✓"
          : "Čeka se"
        : review
          ? g.award?.[i]
            ? "✓ +" + g.award[i]
            : g.answered?.[i]
              ? "Netačno"
              : g.turns && !g.steal && g.who !== i
                ? "—"
                : "Isteklo vreme"
          : g.answered?.[i]
            ? "Zaključano ✓"
            : active
              ? g.turns
                ? "Na potezu"
                : i!==room.id?"Rival bira odgovor":""
              : "";
    const card=g.cards?.[i],flag=playerFlags[card?.country];
    return `<div class="score side ${active ? "active" : ""}"><div class="face">${portrait(n+String(card?.avatar??0))}<div class="score-name">${flag?'<img width="16" src="'+flag[1]+'" alt="'+card.country+'"> ':""}<span translate="no">${n}</span>${room.id === i ? " · ti" : ""}</div></div><strong>${g.score[i]}</strong><div class="turnTag ${review && g.award?.[i] ? "earned" : ""}">${label}</div>${formStrip(i)}${room.ranked?"<small>"+card.elo+" Elo</small>":""}</div>`;
  });
  return `<div class="arena onlineBoard"><div class="row"><small>${title}</small><span>${subtitle}</span></div><div class="faceoff">${scores[0]}<div class="midClock">${ready || done ? "VS" : '<span id="clock">24</span>'}</div>${scores[1]}</div></div>`;
}
function preference(key) {
  try {
    return localStorage[key] === "yes";
  } catch {
    return false;
  }
}
let soundContext;
function buzzer() {
  if (
    !preference("brSound") ||
    !soundContext ||
    soundContext.state !== "running"
  )
    return;
  const tone = soundContext.createOscillator(),
    volume = soundContext.createGain(),
    now = soundContext.currentTime;
  tone.type = "sawtooth";
  tone.frequency.value = 145;
  volume.gain.setValueAtTime(0.045, now);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
  tone.connect(volume).connect(soundContext.destination);
  tone.start(now);
  tone.stop(now + 0.33);
}
function pulse(pattern = 38) {
  if (preference("brHaptic") && navigator.vibrate) navigator.vibrate(pattern);
}
function unlockSound() {
  if (!preference("brSound") || !window.AudioContext) return;
  soundContext ??= new AudioContext();
  if (soundContext.state === "suspended") soundContext.resume().catch(() => {});
}
document.addEventListener("click", unlockSound);
let signalKey = "";
function timerSignal(t) {
  if (!g || g.phase !== "live" || t > 0) return;
  const key = (room?.code||"solo") + g.until;
  if (key === signalKey) return;
  signalKey = key;
  buzzer();
  pulse([35,45,35]);
}
function recordMatch(title, diff) {
  if(me?.guest)return;
  const key = g.match || room.code + "-" + g.log.length;
  if (sessionStorage.lastDuel === key) return;
  const i = room.id;
  const label = diff > 0 ? "Pobeda!" : diff < 0 ? "Poraz" : "Nerešeno";
  save(
    title + " · Online",
    g.score[i],
    label + " · " + g.score[i] + " : " + g.score[1 - i],
    Math.sign(diff),
  );
  sessionStorage.lastDuel = key;
  pulse();
}
function podium(diff) {
  const id = room.id;
  const figures = g.mode
    ? g.hits
    : g.names.map(
        (n, i) => g.log.filter((l) => l.id === i && l.v > 0 && !l.bust).length,
      );
  return `<div class="finish ${diff > 0 ? "winner" : ""}"><div class="medal">${diff > 0 ? "★" : diff === 0 ? "=" : "↻"}</div><h2>${diff > 0 ? "Pobeda!" : diff === 0 ? "Nerešeno" : "Poraz"}</h2>${figures ? `<p>${g.mode ? "Tačni odgovori" : "Uspešni potezi"} · ${figures[id]} / ${figures[1 - id]}<br>Runda · ${g.round}</p>` : ""}</div>${summaryRows()}`;
}
function playerCard(){
 return `<div class="playerCard"><div class="preferences">${[
   ["brSound", "Zvuk igre"],
   ["brHaptic", "Vibracija"],
 ]
   .filter(([k]) => k === "brSound" || navigator.vibrate)
   .map(
     ([k, label]) =>
       `<label><input type="checkbox" ${preference(k) ? "checked" : ""} onchange="setFeedback('${k}',this.checked)">${label}</label>`,
   )
   .join("")}</div></div>`;
}
function setFeedback(key, on) {
  localStorage[key] = on ? "yes" : "no";
  if (on && key === "brSound") {
    unlockSound();
    buzzer();
  }
  if (on && key === "brHaptic") pulse();
}
function gamePoster(index) {
  const ball =
    '<circle r="20" fill="currentColor"/><g stroke="#121a29" stroke-width="2.6" fill="none"><path d="M-20 0H20M0-20V20M-14-14Q3 0-14 14M14-14Q-3 0 14 14"/></g>';
  const kit =
    '<path fill="currentColor" stroke="#121a29" stroke-width="2" d="M-11-21Q0-9 11-21L20-18Q18-8 24-2L21 22H-21L-24-2Q-18-8-20-18Z"/><path d="M-14-20Q0 0 14-20M-21 16H21" fill="none" stroke="#151c29" stroke-width="2"/>';
  const route =
    '<path d="M-29 14L-8-11 11 10 29-13" fill="none" stroke="currentColor" stroke-width="5"/>' +
    [
      [-29, 14],
      [-8, -11],
      [11, 10],
      [29, -13],
    ]
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="6" stroke="#121a29" stroke-width="2" fill="white"/>`,
      )
      .join("");
  const number = (n) =>
    `<text y="9" fill="#121a29" font-family="D" font-size="24" text-anchor="middle">${n}</text>`;
  if(index==="blind"||index==="draft"){
    const art=index==="blind"?'<path fill="currentColor" d="M-47 24v-28h29v28zm33 0v-47h28v47zm33 0V6h28v18z"/><text x="0" y="10" text-anchor="middle" font-size="32" font-family="D" fill="#142234">?</text>':
    '<g transform="translate(-21 -1) rotate(-13) scale(.72)">'+kit+'</g><g transform="translate(21 -1) rotate(13) scale(.72)">'+kit+'</g><circle r="12" fill="#152335"/><path stroke="white" stroke-width="3" d="M-6 0H6M0 -6V6"/>';
    return '<svg class="poster" viewBox="-65 -32 130 64" aria-hidden="true"><g transform="rotate(-7)">'+art+'</g></svg>';
  }
  const illustrations = [
    '<path fill="currentColor" d="M-25 15V-9H-34L-18-25 -2-9H-11V15ZM11-15H25V9H34L18 25 2 9H11Z"/>',
    kit + number("?"),
    Array.from(
      { length: 9 },
      (_, i) =>
        `<rect x="${(i % 3) * 16 - 23}" y="${Math.floor(i / 3) * 16 - 23}" width="14" height="14" rx="3" fill="${[0, 4, 8].includes(i) ? "#fff" : "currentColor"}"/>`,
    ).join(""),
    '<rect x="-31" y="-18" width="62" height="36" rx="6" fill="currentColor"/>' +
      number(501),
    '<g transform="translate(-16 -2) scale(.76)" opacity=".7">' +
      kit +
      '</g><g transform="translate(10 1)">' +
      kit +
      number(5) +
      "</g>",
    '<g transform="rotate(-20)">' +
      ball +
      '</g><circle r="14" fill="white"/>' +
      number("?"),
    route,
    '<path fill="currentColor" d="M0-25L23-18V-3Q23 14 0 25Q-23 14-23-3V-18Z"/>' +
      number("?"),
    '<g transform="translate(-16) rotate(-14) scale(.8)">' +
      kit +
      '</g><g transform="translate(14) rotate(15) scale(.8)" color="white">' +
      kit +
      "</g>",
    '<path d="M-30-15H12M-30 0H4M-30 15H22" stroke="currentColor" stroke-width="8"/><g transform="translate(23 -9) scale(.55)" color="white">' +
      ball +
      "</g>",
  ];
  return `<svg class="poster" aria-hidden="true" viewBox="-65 -32 130 64"><g transform="rotate(-9)"><ellipse rx="55" ry="18" stroke="currentColor" fill="none" opacity=".44"/><path d="M-59 5H-21M20 -9H59M-44 12H-22" stroke="currentColor" opacity=".7" stroke-width="2"/>${illustrations[index]}</g></svg>`;
}
function selectedFormat(){
  const v=$("#total").value;
  return Number(v)||v;
}
function formatLabel(game){
  return ({blitz:"301 Blitz",random:"501 · Mix",series:"501 · BO3"})[game.variant]||"Euro "+game.total;
}
function formStrip(i){
  const plays=g.mode?(g.recap||[]).filter(r=>r.attempted[i]).map(r=>r.points[i]):
    g.log.filter(l=>l.id===i).reverse().map(l=>!l.bust&&l.v);
  return '<div class="formStrip">'+Array.from({length:5},(_,j)=>{
    const value=plays.slice(-5)[j];
    return '<i class="'+(value===undefined?'':value?'hit':'miss')+'">'+(value===undefined?'·':value?'✓':'×')+'</i>';
  }).join("")+'</div>';
}
function trainingBoard(){
  return `<div class="arena drill"><div><small>${formatLabel(g)} · ${g.round}/12</small><strong>${g.score[0]}</strong>${formStrip(0)}</div>
  ${g.phase==="done"?"":'<span id="clock"></span>'}</div>`;
}
function previewPick(i){
  const p=statPlayers[i], v=p[+$("#category").value], left=g.score[0]-v;
  $("#preview")?.remove();
  const bar=document.createElement("div");
  bar.id="preview";
  bar.innerHTML=`<div>${p[0]}<b>${g.score[0]} − ${v} = ${left<0?"BUST":left}</b></div><button class="go">Potvrdi</button><button aria-label="Zatvori">×</button>`;
  bar.querySelector(".go").onclick=()=>move("pick",i);
  bar.lastChild.onclick=()=>bar.remove();
  $("#category").onchange=()=>bar.remove();
  $("#pick").before(bar);
  bar.scrollIntoView({block:"nearest"});
}
let lastCue="";
function playCue(ok){
  pulse(ok ? 16 : [28,35,28]);
  if(!preference("brSound")||soundContext?.state!=="running")return;
  const c=soundContext,o=c.createOscillator(),amp=c.createGain(),t=c.currentTime;
  o.type="sine";
  o.frequency.setValueAtTime(ok?420:200,t);
  o.frequency.exponentialRampToValueAtTime(ok?870:85,t+.14);
  amp.gain.setValueAtTime(.055,t);
  amp.gain.exponentialRampToValueAtTime(.001,t+.19);
  o.connect(amp).connect(c.destination);
  o.start(t);o.stop(t+.2);
}
function playFeedback(){
  const id=room?.id??0, l=g.log[0], r=g.recap?.at(-1);
  if(g.mode?!r?.attempted[id]:!l)return "";
  const key=[epoch,g.match,g.mode?r.round:g.log.length].join("/");
  const ok=g.mode?r.points[id]:!l.bust&&l.v;
  if(lastCue!==key){
    lastCue=key;
    if(g.mode||l.id===id)playCue(ok);
  }
  if(room)return "";
  return `<div class="lastPlay ${ok?'made':'over'}"><span>${l.name}</span><b>${l.bust?'BUST · '+l.v:'−'+l.v}</b></div>`;
}
function summaryRows(){
  const rows=g.mode?(g.recap||[]).map(r=>[r.title,r.answer,r.points]):
    g.log.slice().reverse().map(l=>[g.names[l.id],l.name,g.names.map((_,i)=>i!==l.id?"—":l.bust?"BUST":"−"+l.v)]);
  if(!rows.length)return "";
  const i=room.id;
  return `<details class="recap"><summary>Pregled partije</summary><div><span></span><b>${g.names[i]}</b><b>${g.names[1-i]}</b></div>${rows.map(([title,label,v])=>`<div><span>${title}<br><b>${label}</b></span><b>${v[i]}</b><b>${v[1-i]}</b></div>`).join("")}</details>`;
}
