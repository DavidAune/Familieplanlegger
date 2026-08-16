/* ============================================================
   Middagslogikk – valg, historikk og forslag.
   ============================================================ */

import { hentData, lagre } from "../kjerne/lager.js";
import { finnOppskrift, alleOppskrifter } from "../data/oppskrifter.js";
import { ymd, dagerMellom, fraYmd } from "../kjerne/dato.js";
import { aktivUke, hentUke, sikreUke, nokkelensDatoer, celle } from "../kjerne/uker.js";

/**
 * Markerer at dagen bevisst er tømt. Uten dette ville
 * standardmiddagen for ukedagen dukket opp igjen med én gang.
 */
export const INGEN_MIDDAG = "-";

/** Rett-id for en ukedag (valgt middag, ellers standard for ukedagen). */
export function middagForDag(dag, nokkel = aktivUke()) {
  const valgt = hentUke(nokkel).middager[dag];
  if (valgt === INGEN_MIDDAG) return "";
  return valgt || hentData().innst.standardMiddag[dag] || "";
}

/** Setter middag for en ukedag og fører den inn i historikken. */
export function settMiddag(dag, rettId, nokkel = aktivUke()) {
  const d = hentData();
  sikreUke(nokkel).middager[dag] = rettId;
  if (rettId) {
    const dato = ymd(nokkelensDatoer(nokkel)[dag]);
    d.middagshistorikk = (d.middagshistorikk || []).filter((h) => h.dato !== dato);
    d.middagshistorikk.push({ dato, rett: rettId });
    // Behold to års historikk – nok til statistikk, lite nok til localStorage.
    if (d.middagshistorikk.length > 800) d.middagshistorikk = d.middagshistorikk.slice(-800);
  }
  lagre();
}

export function fjernMiddag(dag, nokkel = aktivUke()) {
  const d = hentData();
  const dato = ymd(nokkelensDatoer(nokkel)[dag]);
  sikreUke(nokkel).middager[dag] = INGEN_MIDDAG;
  d.middagshistorikk = (d.middagshistorikk || []).filter((h) => h.dato !== dato);
  lagre();
}

/** Antall dager siden retten sist ble servert, eller null. */
export function dagerSidenSist(rettId) {
  const hist = (hentData().middagshistorikk || []).filter((h) => h.rett === rettId);
  if (!hist.length) return null;
  const naa = new Date();
  let minst = null;
  hist.forEach((h) => {
    const d = fraYmd(h.dato);
    if (!d || d > naa) return;
    const diff = dagerMellom(d, naa);
    if (minst === null || diff < minst) minst = diff;
  });
  return minst;
}

/** Hvor mange ganger retten er servert (til statistikk). */
export function antallGanger(rettId) {
  return (hentData().middagshistorikk || []).filter((h) => h.rett === rettId).length;
}

/**
 * Forslag til en dag. Prioriterer retter som ikke er brukt denne uka
 * og som det er lenge siden sist – med litt tilfeldighet, så det
 * ikke blir helt forutsigbart.
 */
export function forslagForDag(dag, antall = 3, { kunSunne = false, nokkel = aktivUke() } = {}) {
  const brukteIUka = new Set(hentUke(nokkel).middager.filter(Boolean));
  const kandidater = alleOppskrifter()
    .filter((o) => !kunSunne || o.sunn)
    .filter((o) => !brukteIUka.has(o.id));

  const liste = kandidater.length ? kandidater : alleOppskrifter().filter((o) => !kunSunne || o.sunn);

  const scoret = liste.map((o) => {
    const siden = dagerSidenSist(o.id);
    // Aldri servert = høy score. Ellers flere dager siden = høyere score.
    const grunn = siden === null ? 400 : Math.min(siden, 400);
    return { o, score: grunn + Math.random() * 60 };
  });

  scoret.sort((a, b) => b.score - a.score);
  return scoret.slice(0, antall).map((s) => s.o);
}

/** Tar i bruk en ferdig ukesmeny. */
export function brukMeny(meny, nokkel = aktivUke()) {
  const d = hentData();
  const uke = sikreUke(nokkel);
  uke.middager = [...meny.dager];
  const datoer = nokkelensDatoer(nokkel);
  d.middagshistorikk = (d.middagshistorikk || []).filter(
    (h) => !datoer.some((dt) => ymd(dt) === h.dato),
  );
  meny.dager.forEach((rett, i) => {
    if (rett) d.middagshistorikk.push({ dato: ymd(datoer[i]), rett });
  });
  if (Number.isInteger(meny.utedag)) {
    const arr = celle("uteaktiviteter", meny.utedag, nokkel);
    if (!arr.some((e) => (e.tekst || "").toLowerCase().includes("utemiddag")))
      arr.push({ tid: "", tekst: "🔥 Utemiddag ute" });
  }
  lagre();
}

/** Ukas middager som liste med oppskriftsobjekt (eller null). */
export function ukasMiddager(nokkel = aktivUke()) {
  return Array.from({ length: 7 }, (_, i) => {
    const id = middagForDag(i, nokkel);
    return { dag: i, id, oppskrift: finnOppskrift(id) };
  });
}

/** Mest spiste retter – morsom statistikk på familiesiden. */
export function toppRetter(antall = 5) {
  const teller = new Map();
  (hentData().middagshistorikk || []).forEach((h) => {
    teller.set(h.rett, (teller.get(h.rett) || 0) + 1);
  });
  return [...teller.entries()]
    .map(([id, n]) => ({ oppskrift: finnOppskrift(id), antall: n }))
    .filter((x) => x.oppskrift)
    .sort((a, b) => b.antall - a.antall)
    .slice(0, antall);
}
