/* ============================================================
   Butikkategorier for handlelista – varer sorteres etter hvor
   de ligger i butikken, så man slipper å gå fram og tilbake.
   ============================================================ */

export const KATEGORIER = [
  { id: "frukt", navn: "Frukt & grønt", em: "🥦", rekkefolge: 1 },
  { id: "bakeri", navn: "Brød & bakeri", em: "🥖", rekkefolge: 2 },
  { id: "kjott", navn: "Kjøtt & fisk", em: "🥩", rekkefolge: 3 },
  { id: "meieri", navn: "Meieri & egg", em: "🧀", rekkefolge: 4 },
  { id: "torrvarer", navn: "Tørrvarer & hermetikk", em: "🥫", rekkefolge: 5 },
  { id: "frys", navn: "Frysedisk", em: "🧊", rekkefolge: 6 },
  { id: "annet", navn: "Annet", em: "🛒", rekkefolge: 9 },
];

export const KATEGORI_MAP = Object.fromEntries(KATEGORIER.map((k) => [k.id, k]));

const NOKKELORD = [
  ["frukt", ["salat", "tomat", "agurk", "paprika", "løk", "hvitløk", "gulrot", "brokkoli", "squash", "potet", "purre", "sitron", "mais", "erter", "sopp", "vårløk", "bær", "eple", "banan", "avokado", "wokgrønn", "grønnsak", "tyttebær"]],
  ["bakeri", ["brød", "bolle", "lefse", "tortilla", "pizzabunn", "hamburgerbrød", "knekkebrød", "vaffel"]],
  ["kjott", ["kjøttdeig", "kjøttboller", "kylling", "pølse", "bacon", "skinke", "burger", "laks", "torsk", "fisk", "reker", "biff", "kotelett"]],
  ["meieri", ["melk", "ost", "rømme", "fløte", "smør", "yoghurt", "egg", "kesam", "creme"]],
  ["torrvarer", ["pasta", "spaghetti", "makaroni", "ris", "mel", "sukker", "krydder", "saus", "buljong", "kokosmelk", "olje", "pesto", "remulade", "dressing", "soya", "hermetikk", "boks", "suppe", "havre", "müsli", "lasagneplater", "tacokrydder"]],
  ["frys", ["fiskepinner", "frossen", "iskrem", "pommes"]],
];

/** Gjetter kategori ut fra varenavnet. */
export function gjettKategori(varenavn) {
  const t = String(varenavn || "").toLowerCase();
  for (const [kat, ord] of NOKKELORD) {
    if (ord.some((o) => t.includes(o))) return kat;
  }
  return "annet";
}

export function kategoriNavn(id) {
  return KATEGORI_MAP[id]?.navn || "Annet";
}

export function kategoriEmoji(id) {
  return KATEGORI_MAP[id]?.em || "🛒";
}

export function kategoriRekkefolge(id) {
  return KATEGORI_MAP[id]?.rekkefolge ?? 9;
}
