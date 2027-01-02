const featuredOrder = [
  "cross", "draft", "blind", "salary",
  "guess", "five", "career", "higher",
  "quick", "basket", "hunter", "grid", "missing", "lineup",
  "both", "hidden", "order", "winner", "euro"
];
function gamePriority(key) {
  const index = featuredOrder.indexOf(key);
  return index < 0 ? featuredOrder.length : index;
}
const duelModes = {
  euro: ["Euro 501", "Spusti rezultat tačno na nulu.", 0],
  basket: [
    "Basket 21",
    "Biraj šut za 1, 2 ili 3. Posle promašaja rival može da ukrade poene. Pobeda na dva razlike.",
    0,
  ],
  quick: ["Brzi duel", "Po pet napada, zatim po jedan do odluke.", 0],
  draft:["Draft Battle","Birajte naizmenično po pet igrača. Posle prvog izbora svako bira po dva zaredom. Veći zbir pobeđuje.",0],
  blind:["Blind Ranking","Rasporedi pet igrača od najvećeg učinka do najmanjeg. Tačno mesto vredi 100, susedno 50. Izbor je konačan.",0],
  salary:["Salary Cap","Sastavi petorku za 100 kredita. Cene zavise od zbira poena, skokova i asistencija u sezoni. Pobeđuje veći zbir u zadatoj kategoriji.",0],
  five:["Starting Five","Iz pet klubova izaberi dva beka, dva krila i centra. Pobeđuje veći zbir u zadatoj kategoriji.",0],
  hunter:["Stat Hunter","Izaberi igrača najbližeg cilju. Od 100 poena oduzimamo procenat odstupanja, najmanji rezultat je 0.",0],
  higher: ["Više ili manje", "Uporedi statistiku dvojice igrača.", 5],
  guess: ["Pogodi igrača", "Prepoznaj igrača po klubu, visini i poziciji.", 5],
  grid: [
    "Dnevna mreža",
    "Poveži tri kluba i tri statistička uslova kroz devet polja.",
    9,
  ],
  lineup: ["Sezonski sastav", "Prepoznaj startere i rezerve istog kluba.", 6],
  missing: [
    "Ko nedostaje?",
    "Pronađi petog startera uz četiri poznata imena.",
    5,
  ],
  career: ["Put karijere", "Prepoznaj igrača po klubovima i sezonama.", 5],
  hidden: ["Skriveni klub", "Otkrij koji klub nedostaje u karijeri.", 5],
  both: ["Oba dresa", "Ko je igrao za oba kluba?", 5],
  order: ["Poređaj klubove", "Izaberi tačan redosled klubova.", 5],
  cross:["Klupski iks-oks","Imaš 60 sekundi za potez. Pronađi igrača registrovanog za oba kluba. Svaki igrač može zauzeti samo jedno polje. Promašaj ili istek vremena prepušta potez rivalu. Spoji tri polja u liniji.",0],
  winner: ["Ko je pobedio?", "Pogodi pobednika utakmice.", 5],
};
if (typeof module !== "undefined") module.exports = duelModes;
