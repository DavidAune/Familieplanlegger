/* ============================================================
   Familielogikk – medlemmer, samvær, skole og kalenderoppslag.
   Holder reglene ett sted, slik at sidene bare spør om svar.
   ============================================================ */

import { hentData } from "./lager.js";
import { isoUke, ymd, ukedagIndeks, fraYmd } from "./dato.js";
import { FOTBALL_RE } from "../data/standard.js";

export function medlemmer() {
  return hentData().medlemmer || [];
}

export function medlem(id) {
  return medlemmer().find((m) => m.id === id) || null;
}

export function barn() {
  return medlemmer().filter((m) => m.rolle === "barn");
}

export function voksne() {
  return medlemmer().filter((m) => m.rolle !== "barn");
}

export function medlemNavn(id) {
  return medlem(id)?.navn || id;
}

/**
 * Er medlemmet hjemme hos oss denne dagen?
 * Samværsregel: annenhver uke, med bytte på valgt ukedag.
 * Partallsuke: hjemme fra byttedagen og uka ut.
 * Oddetallsuke: hjemme fram til byttedagen.
 * Enkeltdager kan overstyres i `samvaer.unntak`.
 */
export function erHjemme(m, dato) {
  if (!m?.samvaer?.aktiv) return true;
  const unntak = m.samvaer.unntak?.[ymd(dato)];
  if (unntak !== undefined) return !!unntak;
  return folgerRegel(m, dato);
}

/** Hva samværsregelen sier, uten å ta hensyn til unntak. */
export function folgerRegel(m, dato) {
  const byttedag = Number.isInteger(m?.samvaer?.byttedag) ? m.samvaer.byttedag : 2;
  const partall = isoUke(dato) % 2 === 0;
  const d = ukedagIndeks(dato);
  return partall ? d >= byttedag : d < byttedag;
}

/** Er dagen overstyrt manuelt? */
export function erUnntak(m, dato) {
  return m?.samvaer?.unntak?.[ymd(dato)] !== undefined;
}

/**
 * Slår samværet for én dag av eller på. Settes dagen tilbake til
 * det regelen sier, fjernes unntaket helt.
 */
export function settSamvaerForDag(m, dato, hjemme) {
  if (!m.samvaer) m.samvaer = { aktiv: true, byttedag: 2, unntak: {} };
  if (!m.samvaer.unntak) m.samvaer.unntak = {};
  const key = ymd(dato);
  if (folgerRegel(m, dato) === hjemme) delete m.samvaer.unntak[key];
  else m.samvaer.unntak[key] = hjemme;
}

/** Hjemme/borte for alle sju dagene i uka. */
export function hjemmeUke(m, datoer) {
  return datoer.map((d) => erHjemme(m, d));
}

/** Barn som er hos oss i dag, og som har samvær slått på. */
export function hjemmeIdagBadges() {
  const naa = new Date();
  return medlemmer()
    .filter((m) => m.samvaer?.aktiv && erHjemme(m, naa))
    .map((m) => ({ id: m.id, navn: m.navn, emoji: m.emoji, farge: m.farge }));
}

/**
 * Skolestatus for en dato: null i helg, ellers {fri, tekst}.
 */
export function skoleStatus(dato) {
  const wd = dato.getDay();
  if (wd === 0 || wd === 6) return null;
  const fri = (hentData().skole.fridager || []).find((f) => f.dato === ymd(dato));
  if (fri) return { fri: true, tekst: "Fri" + (fri.aarsak ? " – " + fri.aarsak : "") };
  return { fri: false, tekst: "Skole" };
}

/** Barnehagestatus for en dato: null i helg, ellers {fri, tekst}. */
export function barnehageStatus(dato) {
  const wd = dato.getDay();
  if (wd === 0 || wd === 6) return null;
  const fri = (hentData().skole.barnehageFridager || []).find((f) => f.dato === ymd(dato));
  if (fri) return { fri: true, tekst: "Fri" + (fri.aarsak ? " – " + fri.aarsak : "") };
  return { fri: false, tekst: "Barnehage" };
}

/**
 * Statusmerket et medlem skal ha en gitt dag – skole, barnehage
 * eller ingenting.
 */
export function dagStatus(m, dato) {
  if (!hentData().skole.visSkole) return null;
  if (m.skoleelev) return skoleStatus(dato);
  if (m.barnehagebarn) return barnehageStatus(dato);
  return null;
}

/** Kalenderaktiviteter for en gitt dato, sortert på starttidspunkt. */
export function eventsForDag(dato) {
  const key = ymd(dato);
  return (hentData().kalender.events || [])
    .filter((e) => e.start && ymd(new Date(e.start)) === key)
    .sort((a, b) => new Date(a.start) - new Date(b.start));
}

export function erFotball(tittel) {
  return FOTBALL_RE.test(tittel || "");
}

/** Bursdager på en gitt dato. */
export function bursdagerForDag(dato) {
  const m = dato.getMonth() + 1;
  const d = dato.getDate();
  return (hentData().bursdager || []).filter((b) => {
    const f = fraYmd(b.dato);
    return f && f.getMonth() + 1 === m && f.getDate() === d;
  });
}

/** Antall år personen fyller på gitt dato (null om fødselsår mangler). */
export function alderPaa(bursdag, dato) {
  const f = fraYmd(bursdag.dato);
  if (!f) return null;
  const aar = dato.getFullYear() - f.getFullYear();
  return aar > 0 && aar < 130 ? aar : null;
}

/** Kommende bursdager sortert etter hvor nær de er. */
export function kommendeBursdager(antallDager = 45) {
  const naa = new Date();
  naa.setHours(0, 0, 0, 0);
  const ut = [];
  (hentData().bursdager || []).forEach((b) => {
    const f = fraYmd(b.dato);
    if (!f) return;
    let neste = new Date(naa.getFullYear(), f.getMonth(), f.getDate());
    if (neste < naa) neste = new Date(naa.getFullYear() + 1, f.getMonth(), f.getDate());
    const dager = Math.round((neste - naa) / 86400000);
    if (dager <= antallDager) ut.push({ ...b, neste, dager, alder: alderPaa(b, neste) });
  });
  return ut.sort((a, b) => a.dager - b.dager);
}

/** Radene i ukeplanen, basert på medlemmer og innstillinger. */
export function ukeplanRader() {
  const d = hentData();
  const vis = d.innst.visRader || {};
  const rader = [];
  if (vis.vaer !== false) rader.push({ key: "vaer", navn: "Værmelding", type: "vaer" });
  d.medlemmer
    .filter((m) => m.visIUkeplan !== false)
    .forEach((m) =>
      rader.push({
        key: m.id,
        navn: m.navn,
        type: "medlem",
        farge: m.farge,
        medlem: m,
      }),
    );
  if (vis.levering !== false)
    rader.push({ key: "levering", navn: "Levering bhg", type: "transport" });
  if (vis.henting !== false) rader.push({ key: "henting", navn: "Henting bhg", type: "transport" });
  if (vis.uteaktiviteter !== false)
    rader.push({ key: "uteaktiviteter", navn: "Uteaktivitet", type: "oppf" });
  if (vis.middag !== false) rader.push({ key: "middag", navn: "Middag", type: "middag" });
  return rader;
}

/** Forslagslista som vises i celleredigereren for en rad. */
export function forslagForRad(radKey) {
  const d = hentData();
  if (radKey === "uteaktiviteter") return d.innst.uteForslag || [];
  return medlem(radKey)?.forslag || [];
}

/** Barn som er store nok til å ha egne oppgave- og ryddesider. */
export function barnMedOppgaver() {
  return barn().filter((m) => m.harOppgaver !== false);
}
