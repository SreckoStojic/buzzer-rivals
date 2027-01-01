const duelModes = {
  euro: ["Euro 501", "Spusti rezultat tačno na nulu.", 0],
  basket: [
    "Basket 21",
    "Biraj šut za 1, 2 ili 3. Posle promašaja rival može da ukrade poene. Pobeda na dva razlike.",
    0,
  ],
  quick: ["Brzi duel", "Po pet napada, zatim po jedan do odluke.", 0],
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
  winner: ["Ko je pobedio?", "Pogodi pobednika utakmice.", 5],
};
if (typeof module !== "undefined") module.exports = duelModes;
