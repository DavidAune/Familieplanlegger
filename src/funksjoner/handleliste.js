/* ============================================================
   Handleliste – legge til varer, slå sammen like varer og
   bygge lista automatisk fra ukas middager.
   ============================================================ */

import { hentData, lagre } from "../kjerne/lager.js";
import { gjettKategori, kategoriRekkefolge, kategoriNavn } from "../data/handlekategorier.js";
import { skaler } from "../data/oppskrifter.js";
import { UKEDAG_KORT } from "../kjerne/dato.js";
import { ukasMiddager } from "./middag.js";

export function leggVare(tekst, kilde = "", kategori = "") {
  const d = hentData();
  d.handle.push({
    t: tekst,
    d: false,
    kilde,
    kategori: kategori || gjettKategori(tekst),
  });
}

export function fjernVare(indeks) {
  hentData().handle.splice(indeks, 1);
  lagre();
}

export function tommAvkryssede() {
  const d = hentData();
  d.handle = d.handle.filter((h) => !h.d);
  lagre();
}

export function tommAlt() {
  hentData().handle = [];
  lagre();
}

/** Varer gruppert på butikkategori, i den rekkefølgen man går i butikken. */
export function grupperteVarer() {
  const grupper = new Map();
  hentData().handle.forEach((h, indeks) => {
    const kat = h.kategori || gjettKategori(h.t);
    if (!grupper.has(kat)) grupper.set(kat, []);
    grupper.get(kat).push({ vare: h, indeks });
  });
  return [...grupper.entries()]
    .map(([kategori, varer]) => ({ kategori, varer }))
    .sort((a, b) => kategoriRekkefolge(a.kategori) - kategoriRekkefolge(b.kategori));
}

function pentTall(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Bygger handlelista fra ukas middager. Like ingredienser slås
 * sammen på tvers av dager, så «Kjøttdeig» blir én linje.
 * Manuelt lagte varer (uten kilde) beholdes.
 */
export function byggFraUka({ porsjoner = null, nokkel = undefined } = {}) {
  const d = hentData();
  d.handle = d.handle.filter((h) => !h.kilde);

  const samlet = new Map(); // navn|enhet -> {navn, mengde, enhet, dager:Set}

  ukasMiddager(nokkel).forEach(({ dag, oppskrift }) => {
    if (!oppskrift) return;
    const porsj = porsjoner || oppskrift.base;
    oppskrift.ing.forEach(([navn, mengde, enhet]) => {
      const varenokkel = navn.toLowerCase() + "|" + enhet;
      const skalert = skaler(mengde, oppskrift.base, porsj);
      if (!samlet.has(varenokkel)) {
        samlet.set(varenokkel, { navn, mengde: skalert, enhet, dager: new Set() });
      } else {
        samlet.get(varenokkel).mengde += skalert;
      }
      samlet.get(varenokkel).dager.add(UKEDAG_KORT[dag]);
    });
  });

  let antall = 0;
  samlet.forEach((v) => {
    leggVare(`${pentTall(v.mengde)} ${v.enhet} ${v.navn}`, [...v.dager].join(", "));
    antall++;
  });

  lagre();
  return antall;
}

/** Legger alle ingrediensene fra én oppskrift i lista. */
export function leggOppskrift(oppskrift, porsjoner) {
  oppskrift.ing.forEach(([navn, mengde, enhet]) => {
    leggVare(
      `${skaler(mengde, oppskrift.base, porsjoner)} ${enhet} ${navn}`,
      oppskrift.navn,
    );
  });
  lagre();
}

/** Handlelista som ren tekst – til deling i meldinger. */
export function somTekst() {
  const linjer = ["🛒 Handleliste"];
  grupperteVarer().forEach(({ kategori, varer }) => {
    const aktive = varer.filter(({ vare }) => !vare.d);
    if (!aktive.length) return;
    linjer.push("", kategoriNavn(kategori).toUpperCase());
    aktive.forEach(({ vare }) => linjer.push("• " + vare.t));
  });
  return linjer.join("\n");
}
