/* ============================================================
   Oppskrifter. `base` er antall porsjoner mengdene gjelder for.
   `type` brukes til filtrering (fisk / kjøtt / kylling / vegetar).
   ============================================================ */

import { hentData } from "../kjerne/lager.js";

export const OPPSKRIFTER = [
  { id: "taco", navn: "Taco", em: "🌮", tid: 25, base: 4, sunn: false, type: "kjott",
    ing: [["Tortilla/lefser", 8, "stk"], ["Kjøttdeig", 400, "g"], ["Tacokrydder", 1, "pose"], ["Mais", 1, "boks"], ["Agurk", 1, "stk"], ["Tomat", 2, "stk"], ["Revet ost", 150, "g"], ["Salat", 0.5, "hode"], ["Rømme", 1, "beger"]],
    frem: ["Brun kjøttdeigen.", "Tilsett tacokrydder + litt vann, småkok 5 min.", "Kutt grønnsaker.", "Alle lager sin egen."] },
  { id: "pizza", navn: "Hjemmelaget pizza", em: "🍕", tid: 30, base: 4, sunn: false, type: "annet",
    ing: [["Pizzabunn (ferdig)", 2, "stk"], ["Tomatsaus", 1, "boks"], ["Revet ost", 250, "g"], ["Skinke", 150, "g"], ["Paprika", 1, "stk"], ["Sopp", 100, "g"]],
    frem: ["Ovn 250°C.", "Smør tomatsaus på bunnene.", "Fordel ost og topping.", "Stek 8–10 min."] },
  { id: "fiskeburger", navn: "Fiskeburger", em: "🍔", tid: 25, base: 4, sunn: true, type: "fisk",
    ing: [["Fiskeburger/fiskekaker", 4, "stk"], ["Grovt hamburgerbrød", 4, "stk"], ["Salat", 4, "blad"], ["Tomat", 1, "stk"], ["Agurk", 0.5, "stk"], ["Remulade", 4, "ss"]],
    frem: ["Stek fiskeburgerne 3–4 min på hver side.", "Rist brødene lett.", "Legg på salat, tomat, agurk og remulade."] },
  { id: "kjottboller", navn: "Kjøttboller med poteter", em: "🍲", tid: 30, base: 4, sunn: true, type: "kjott",
    ing: [["Kjøttboller", 500, "g"], ["Poteter", 8, "stk"], ["Brun saus", 1, "pose"], ["Erter", 200, "g"], ["Gulrot", 2, "stk"], ["Tyttebær", 2, "ss"]],
    frem: ["Kok poteter og gulrot.", "Varm kjøttbollene.", "Lag brun saus.", "Server med erter og tyttebær."] },
  { id: "bolognese", navn: "Pasta bolognese", em: "🍝", tid: 30, base: 4, sunn: false, type: "kjott",
    ing: [["Spaghetti", 350, "g"], ["Kjøttdeig", 400, "g"], ["Tomatsaus/passata", 1, "boks"], ["Løk", 1, "stk"], ["Hvitløk", 1, "fedd"], ["Revet ost", 80, "g"]],
    frem: ["Kok spaghetti.", "Brun kjøttdeig med løk.", "Tilsett tomatsaus, småkok 10 min.", "Server med ost."] },
  { id: "lakspasta", navn: "Laks med pasta og pesto", em: "🐟", tid: 25, base: 4, sunn: true, type: "fisk",
    ing: [["Laksefilet", 400, "g"], ["Pasta", 350, "g"], ["Pesto (uten koriander)", 3, "ss"], ["Rømme/fløte", 2, "dl"], ["Brokkoli", 1, "hode"]],
    frem: ["Kok pasta, ha i brokkoli siste 4 min.", "Stek laksen 3–4 min per side.", "Bland pesto og rømme.", "Vend sammen, legg laks på toppen."] },
  { id: "lasagne", navn: "Rask lasagne", em: "🧀", tid: 30, base: 4, sunn: false, type: "kjott",
    ing: [["Lasagneplater", 9, "stk"], ["Kjøttdeig", 400, "g"], ["Tomatsaus", 1, "boks"], ["Hvit ostesaus (ferdig)", 1, "beger"], ["Revet ost", 150, "g"]],
    frem: ["Brun kjøttdeig, rør inn tomatsaus.", "Legg lag i form.", "Topp med ost.", "Stek 20 min på 200°C."] },
  { id: "hamburger", navn: "Hamburgere", em: "🍔", tid: 25, base: 4, sunn: false, type: "kjott",
    ing: [["Hamburgere", 4, "stk"], ["Hamburgerbrød", 4, "stk"], ["Ost i skiver", 4, "stk"], ["Salat", 4, "blad"], ["Tomat", 1, "stk"], ["Dressing", 4, "ss"]],
    frem: ["Stek burgerne 3–4 min per side.", "Smelt ost på siste minutt.", "Rist brødene.", "Sett sammen."] },
  { id: "polser", navn: "Pølser og potetstappe", em: "🌭", tid: 20, base: 4, sunn: false, type: "kjott",
    ing: [["Pølser", 8, "stk"], ["Poteter", 6, "stk"], ["Smør", 30, "g"], ["Melk", 1, "dl"], ["Gulrot", 2, "stk"]],
    frem: ["Kok/stek pølsene (fint på bål/grill).", "Lag potetstappe med smør og melk.", "Server med gulrotstaver."] },
  { id: "fiskepinner", navn: "Fiskepinner med poteter", em: "🐠", tid: 25, base: 4, sunn: true, type: "fisk",
    ing: [["Fiskepinner", 16, "stk"], ["Poteter", 8, "stk"], ["Erter/gulrot", 200, "g"], ["Remulade", 4, "ss"]],
    frem: ["Stek fiskepinner i ovn.", "Kok poteter og grønnsaker.", "Server med remulade."] },
  { id: "kyllingpasta", navn: "Kremet kyllingpasta", em: "🍗", tid: 25, base: 4, sunn: true, type: "kylling",
    ing: [["Kyllingfilet", 400, "g"], ["Pasta", 350, "g"], ["Matfløte", 3, "dl"], ["Vårløk", 2, "stk"], ["Revet ost", 80, "g"], ["Brokkoli", 1, "hode"]],
    frem: ["Kok pasta.", "Stek kylling i biter.", "Hell over fløte, putre 5 min, smelt i ost.", "Vend inn pasta og dampet brokkoli."] },
  { id: "wraps", navn: "Kyllingwraps", em: "🌯", tid: 25, base: 4, sunn: true, type: "kylling",
    ing: [["Tortillalefser", 8, "stk"], ["Kyllingfilet", 400, "g"], ["Salat", 0.5, "hode"], ["Agurk", 1, "stk"], ["Mais", 1, "boks"], ["Rømmedressing", 1, "beger"]],
    frem: ["Stek kyllingstrimler.", "Kutt grønnsaker.", "Fyll og rull lefsene."] },
  { id: "tomatsuppe", navn: "Tomatsuppe med makaroni", em: "🍅", tid: 20, base: 4, sunn: true, type: "annet",
    ing: [["Tomatsuppe", 1, "pk"], ["Makaroni", 150, "g"], ["Kjøttboller (små)", 250, "g"], ["Grovt brød", 4, "skiver"]],
    frem: ["Lag tomatsuppe.", "Kok makaroni og ha i.", "Varm kjøttbollene i suppa.", "Server med brød."] },
  { id: "eggerore", navn: "Eggerøre med brød og bacon", em: "🍳", tid: 15, base: 4, sunn: false, type: "annet",
    ing: [["Egg", 8, "stk"], ["Melk", 1, "dl"], ["Bacon", 150, "g"], ["Grovt brød", 8, "skiver"], ["Smør", 20, "g"]],
    frem: ["Stek bacon sprøtt.", "Visp egg + melk, stek rolig til eggerøre.", "Server på ristet brød."] },
  { id: "ovnslaks", navn: "Ovnsbakt laks med poteter & brokkoli", em: "🐟", tid: 30, base: 4, sunn: true, type: "fisk",
    ing: [["Laksefilet", 500, "g"], ["Småpoteter", 800, "g"], ["Brokkoli", 1, "hode"], ["Sitron", 0.5, "stk"], ["Olivenolje", 2, "ss"], ["Smør", 20, "g"]],
    frem: ["Ovn 200°C.", "Del potetene, vend i olje, stek 15 min.", "Legg til laks og brokkoli, stek 12–15 min.", "Dryp over sitron og smør."] },
  { id: "kyllinggryte", navn: "Mild kyllinggryte med ris", em: "🍛", tid: 30, base: 4, sunn: true, type: "kylling",
    ing: [["Kyllingfilet", 450, "g"], ["Ris", 3, "dl"], ["Paprika", 1, "stk"], ["Gulrot", 2, "stk"], ["Kokosmelk", 1, "boks"], ["Mild karri", 1, "ts"], ["Løk", 1, "stk"]],
    frem: ["Kok ris.", "Stek kylling og løk.", "Ha i grønnsaker og kokosmelk + litt karri.", "Putre 12 min, server med ris."] },
  { id: "fiskegrateng", navn: "Fiskegrateng med gulrot", em: "🥘", tid: 30, base: 4, sunn: true, type: "fisk",
    ing: [["Hvit fisk", 400, "g"], ["Makaroni", 200, "g"], ["Melk", 4, "dl"], ["Egg", 2, "stk"], ["Revet ost", 100, "g"], ["Gulrot", 2, "stk"]],
    frem: ["Kok makaroni.", "Lag enkel ostesaus av melk, egg og ost.", "Bland med fisk, gulrot og makaroni.", "Gratiner 15 min på 200°C."] },
  { id: "gronnsakssuppe", navn: "Grønnsakssuppe med brød", em: "🥣", tid: 25, base: 4, sunn: true, type: "vegetar",
    ing: [["Gulrot", 3, "stk"], ["Potet", 3, "stk"], ["Purre", 1, "stk"], ["Buljong", 1, "l"], ["Fløte", 1, "dl"], ["Grovt brød", 4, "skiver"], ["Revet ost", 80, "g"]],
    frem: ["Kutt grønnsaker.", "Kok i buljong 15 min.", "Kjør glatt, rør inn litt fløte.", "Server med ostebrød."] },
  { id: "torskpotet", navn: "Torsk med potetmos og gulrot", em: "🐟", tid: 25, base: 4, sunn: true, type: "fisk",
    ing: [["Torskefilet", 500, "g"], ["Poteter", 8, "stk"], ["Melk", 1, "dl"], ["Smør", 30, "g"], ["Gulrot", 3, "stk"]],
    frem: ["Kok poteter til mos.", "Damp torsken 8–10 min.", "Kok gulrotstaver.", "Server med smeltet smør."] },
  { id: "frittata", navn: "Frittata med skinke & grønnsaker", em: "🍳", tid: 25, base: 4, sunn: true, type: "annet",
    ing: [["Egg", 8, "stk"], ["Skinke", 150, "g"], ["Paprika", 1, "stk"], ["Squash", 0.5, "stk"], ["Revet ost", 100, "g"], ["Grovt brød", 4, "skiver"]],
    frem: ["Stek grønnsaker og skinke i panne.", "Hell over sammenvispet egg.", "Strø på ost, stek under lokk til fast.", "Server med brød."] },
  { id: "quesadilla", navn: "Quesadilla med kylling & mais", em: "🫓", tid: 20, base: 4, sunn: true, type: "kylling",
    ing: [["Tortillalefser", 8, "stk"], ["Kyllingfilet", 350, "g"], ["Mais", 1, "boks"], ["Revet ost", 200, "g"], ["Paprika", 1, "stk"], ["Rømme", 1, "beger"]],
    frem: ["Stek kylling i biter.", "Legg kylling, mais, paprika og ost på en lefse, legg en oppå.", "Stek 2 min per side til osten smelter.", "Del i båter, server med rømme."] },
  { id: "fullkornpasta", navn: "Fullkornspasta med skjulte grønnsaker", em: "🍝", tid: 30, base: 4, sunn: true, type: "kjott",
    ing: [["Fullkornspasta", 350, "g"], ["Kjøttdeig", 400, "g"], ["Tomatsaus", 1, "boks"], ["Gulrot", 2, "stk"], ["Squash", 0.5, "stk"], ["Revet ost", 80, "g"]],
    frem: ["Kok pasta.", "Brun kjøttdeig.", "Riv gulrot/squash fint, ha i med tomatsaus, putre 10 min.", "Server med ost."] },
  { id: "kyllingwok", navn: "Mild kyllingwok med ris", em: "🥢", tid: 25, base: 4, sunn: true, type: "kylling",
    ing: [["Kyllingfilet", 450, "g"], ["Ris", 3, "dl"], ["Wokgrønnsaker", 400, "g"], ["Soyasaus (mild)", 2, "ss"], ["Hvitløk", 1, "fedd"], ["Olje", 1, "ss"]],
    frem: ["Kok ris.", "Wok kylling til gjennomstekt.", "Ha i grønnsaker og litt soya, wok 4–5 min.", "Server med ris."] },
  { id: "fiskesuppe", navn: "Mild kremet fiskesuppe", em: "🍲", tid: 25, base: 4, sunn: true, type: "fisk",
    ing: [["Hvit fisk", 400, "g"], ["Poteter", 4, "stk"], ["Gulrot", 2, "stk"], ["Purre", 1, "stk"], ["Fiskebuljong", 1, "l"], ["Fløte", 2, "dl"], ["Grovt brød", 4, "skiver"]],
    frem: ["Kok potet og gulrot i buljong 12 min.", "Ha i fløte og purre.", "Legg i fiskebiter, trekk 5 min.", "Server med brød."] },
];

export const TYPE_NAVN = {
  fisk: "🐟 Fisk",
  kjott: "🥩 Kjøtt",
  kylling: "🍗 Kylling",
  vegetar: "🥦 Vegetar",
  annet: "🍴 Annet",
};

/** Alle oppskrifter, inkludert familiens egne. */
export function alleOppskrifter() {
  return [...OPPSKRIFTER, ...(hentData().egneOppskrifter || [])];
}

export function finnOppskrift(id) {
  if (!id) return null;
  return alleOppskrifter().find((o) => o.id === id) || null;
}

/** Skalerer en mengde fra basisporsjoner til ønsket antall. */
export function skaler(mengde, base, porsjoner) {
  return Math.round((mengde * porsjoner) / base * 100) / 100;
}
