/* Ferdige ukesmenyer som deler råvarer for mindre svinn. */

export const MENYER = [
  {
    id: "a",
    navn: "Klassisk & enkel",
    note: "Deler kjøttdeig (man+tir) og kylling+ris (ons+tor) – kjøp én stor pakke av hver.",
    dager: ["fullkornpasta", "taco", "kyllingwok", "kyllinggryte", "pizza", "polser", "ovnslaks"],
    utedag: 5,
    frokost: "Helgefrokost: eggerøre med grovt brød (lør) · havregrøt med bær (søn).",
  },
  {
    id: "b",
    navn: "Fisk & grønt",
    note: "Deler hvit fisk + gulrot (man/tir/søn) og kylling (ons+tor).",
    dager: ["torskpotet", "fiskegrateng", "kyllingpasta", "quesadilla", "tomatsuppe", "fiskeburger", "fiskesuppe"],
    utedag: 5,
    frokost: "Helgefrokost: yoghurt med müsli og bær (lør) · vafler (søn).",
  },
  {
    id: "c",
    navn: "Variert familie",
    note: "Deler kjøttdeig + tomatsaus (man+tir) og kylling + grønnsaker (ons+tor).",
    dager: ["bolognese", "lasagne", "kyllingwok", "wraps", "hamburger", "polser", "ovnslaks"],
    utedag: 5,
    frokost: "Helgefrokost: pannekaker (lør) · egg & bacon (søn).",
  },
  {
    id: "d",
    navn: "Rask uke (maks 25 min)",
    note: "Alle retter er ferdige på 25 minutter eller mindre – for uker med mye trening og møter.",
    dager: ["quesadilla", "tomatsuppe", "fiskeburger", "kyllingpasta", "eggerore", "polser", "fiskesuppe"],
    utedag: 5,
    frokost: "Helgefrokost: smoothie og grovt brød (lør) · vafler (søn).",
  },
];
