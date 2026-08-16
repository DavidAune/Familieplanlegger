/* ============================================================
   Butikkategorier for handlelista – varer sorteres etter hvor
   de ligger i butikken, så man slipper å gå fram og tilbake.

   Rekkefølgen varierer fra kjede til kjede, så den kan velges
   under Innstillinger.
   ============================================================ */

import { hentData } from "../kjerne/lager.js";

export const KATEGORIER = [
  { id: "frukt", navn: "Frukt & grønt", em: "🥦" },
  { id: "bakeri", navn: "Brød & bakeri", em: "🥖" },
  { id: "torrvarer", navn: "Tørrvarer & hermetikk", em: "🥫" },
  { id: "meieri", navn: "Meieri, pålegg & egg", em: "🧀" },
  { id: "kjott", navn: "Kjøtt & fisk", em: "🥩" },
  { id: "frys", navn: "Frysedisk", em: "🧊" },
  { id: "drikke", navn: "Drikke", em: "🧃" },
  { id: "husholdning", navn: "Husholdning", em: "🧻" },
  { id: "annet", navn: "Annet", em: "🛒" },
];

export const KATEGORI_MAP = Object.fromEntries(KATEGORIER.map((k) => [k.id, k]));

/**
 * Rekkefølgen man møter avdelingene i, per butikk.
 * «nett» er sortert etter hvordan varene grupperes i nettbutikk.
 */
export const BUTIKKER = {
  rema: {
    navn: "Rema 1000",
    rekkefolge: ["frukt", "bakeri", "torrvarer", "meieri", "kjott", "frys", "drikke", "husholdning", "annet"],
  },
  obs: {
    navn: "OBS",
    rekkefolge: ["frukt", "bakeri", "kjott", "meieri", "torrvarer", "frys", "drikke", "husholdning", "annet"],
  },
  meny: {
    navn: "Meny",
    rekkefolge: ["frukt", "kjott", "bakeri", "meieri", "torrvarer", "frys", "drikke", "husholdning", "annet"],
  },
  nett: {
    navn: "Nettbutikk (Meny / Foodora)",
    rekkefolge: ["frukt", "kjott", "meieri", "bakeri", "torrvarer", "frys", "drikke", "husholdning", "annet"],
  },
};

export function butikkNavn(id) {
  return BUTIKKER[id]?.navn || BUTIKKER.rema.navn;
}

function aktivRekkefolge() {
  const valgt = hentData().innst?.butikk;
  return (BUTIKKER[valgt] || BUTIKKER.rema).rekkefolge;
}

const NOKKELORD = [
  ["frukt", ["salat", "tomat", "agurk", "paprika", "løk", "hvitløk", "gulrot", "brokkoli", "squash", "potet", "purre", "sitron", "mais", "erter", "sopp", "vårløk", "bær", "eple", "banan", "avokado", "wokgrønn", "grønnsak", "tyttebær"]],
  ["bakeri", ["brød", "bolle", "lefse", "tortilla", "pizzabunn", "hamburgerbrød", "knekkebrød", "vaffel"]],
  ["kjott", ["kjøttdeig", "kjøttboller", "kylling", "pølse", "bacon", "skinke", "burger", "laks", "torsk", "fisk", "reker", "biff", "kotelett"]],
  ["meieri", ["melk", "ost", "rømme", "fløte", "smør", "yoghurt", "egg", "kesam", "creme", "syltetøy", "leverpostei", "makrell"]],
  ["torrvarer", ["pasta", "spaghetti", "makaroni", "ris", "mel", "sukker", "krydder", "saus", "buljong", "kokosmelk", "olje", "pesto", "remulade", "dressing", "soya", "hermetikk", "boks", "suppe", "havre", "müsli", "lasagneplater", "tacokrydder"]],
  ["frys", ["fiskepinner", "frossen", "iskrem", "pommes"]],
  ["drikke", ["juice", "brus", "saft", "kaffe", "te ", "vann", "mineralvann", "øl", "vin"]],
  ["husholdning", ["dopapir", "tørkerull", "såpe", "vaskemiddel", "oppvask", "bleier", "bind", "tannkrem", "shampo", "pose", "folie"]],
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
  const plass = aktivRekkefolge().indexOf(id);
  return plass === -1 ? 99 : plass;
}
