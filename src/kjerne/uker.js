/* ============================================================
   Uker – planen lagres per uke, ikke bare for «denne uka».

   Hver uke har sin egen nøkkel på formen "2026-W33", og
   inneholder aktiviteter, middager og ukens beskjed. Ukeplanen
   kan dermed bla fram og tilbake, mens I dag-siden alltid ser
   på inneværende uke.
   ============================================================ */

import { hentData, lagre } from "./lager.js";
import { isoUke, isoUkeAar, mandagen, ukensDatoer, plussDager } from "./dato.js";

/** "2026-W33" for datoen. */
export function ukeNokkel(dato = new Date()) {
  return `${isoUkeAar(dato)}-W${String(isoUke(dato)).padStart(2, "0")}`;
}

/** Mandagen i uka som nøkkelen peker på. */
export function nokkelTilMandag(nokkel) {
  const m = /^(\d{4})-W(\d{1,2})$/.exec(String(nokkel || ""));
  if (!m) return mandagen(new Date());
  const aar = +m[1];
  const uke = +m[2];
  // 4. januar ligger alltid i uke 1.
  const fjerde = new Date(aar, 0, 4);
  return plussDager(mandagen(fjerde), (uke - 1) * 7);
}

export function nokkelensDatoer(nokkel) {
  return ukensDatoer(nokkelTilMandag(nokkel));
}

/** Nøkkelen n uker fram (eller bak, med negativt tall). */
export function forskyvUke(nokkel, antall) {
  return ukeNokkel(plussDager(nokkelTilMandag(nokkel), antall * 7));
}

export function ukenummer(nokkel) {
  const m = /^(\d{4})-W(\d{1,2})$/.exec(String(nokkel || ""));
  return m ? +m[2] : isoUke(new Date());
}

export function denneUka() {
  return ukeNokkel(new Date());
}

/* ---------- Hvilken uke ukeplanen viser ---------- */

let aktiv = denneUka();

export function aktivUke() {
  return aktiv;
}

export function settAktivUke(nokkel) {
  aktiv = nokkel;
  return aktiv;
}

export function tilbakestillAktivUke() {
  aktiv = denneUka();
  return aktiv;
}

/* ---------- Innhold ---------- */

function tomDagliste() {
  return Array.from({ length: 7 }, () => []);
}

/**
 * Nye uker fylles med familiens vanlige rutine mandag–fredag,
 * slik at man bare trenger å endre det som avviker.
 */
function tomTransport(type) {
  const std = hentData().innst?.standardTransport?.[type] || { tid: "", hvem: "" };
  return Array.from({ length: 7 }, (_, i) =>
    i < 5 ? { tid: std.tid || "", hvem: std.hvem || "" } : { tid: "", hvem: "" },
  );
}

/** Tom ukestruktur med rader for alle nåværende medlemmer. */
export function tomUkeinnhold() {
  const uke = { uteaktiviteter: tomDagliste() };
  (hentData().medlemmer || []).forEach((m) => (uke[m.id] = tomDagliste()));
  uke.levering = tomTransport("levering");
  uke.henting = tomTransport("henting");
  return { uke, middager: ["", "", "", "", "", "", ""], beskjed: "" };
}

/**
 * Innholdet for en uke. Lager ikke noe nytt i lagringen – bruk
 * `sikreUke` når noe skal skrives.
 */
export function hentUke(nokkel = aktiv) {
  return hentData().uker?.[nokkel] || tomUkeinnhold();
}

/** Som hentUke, men oppretter uka i lagringen hvis den mangler. */
export function sikreUke(nokkel = aktiv) {
  const d = hentData();
  if (!d.uker) d.uker = {};
  if (!d.uker[nokkel]) d.uker[nokkel] = tomUkeinnhold();
  const u = d.uker[nokkel];
  // Nye medlemmer kan ha kommet til etter at uka ble laget
  (d.medlemmer || []).forEach((m) => {
    if (!Array.isArray(u.uke[m.id])) u.uke[m.id] = tomDagliste();
  });
  if (!Array.isArray(u.uke.uteaktiviteter)) u.uke.uteaktiviteter = tomDagliste();
  if (!Array.isArray(u.uke.levering)) u.uke.levering = tomTransport("levering");
  if (!Array.isArray(u.uke.henting)) u.uke.henting = tomTransport("henting");
  if (!Array.isArray(u.middager) || u.middager.length !== 7)
    u.middager = ["", "", "", "", "", "", ""];
  return u;
}

/** Aktivitetene for en rad og dag – klar til å skrives i. */
export function celle(radKey, dag, nokkel = aktiv) {
  const u = sikreUke(nokkel);
  if (!Array.isArray(u.uke[radKey])) u.uke[radKey] = tomDagliste();
  if (!Array.isArray(u.uke[radKey][dag])) u.uke[radKey][dag] = [];
  return u.uke[radKey][dag];
}

/** Leser aktivitetene uten å opprette noe. */
export function lesCelle(radKey, dag, nokkel = aktiv) {
  const u = hentData().uker?.[nokkel];
  const verdi = u?.uke?.[radKey]?.[dag];
  return Array.isArray(verdi) ? verdi : [];
}

/** Leser levering/henting for en dag. */
export function lesTransport(radKey, dag, nokkel = aktiv) {
  const u = hentData().uker?.[nokkel];
  return u?.uke?.[radKey]?.[dag] || { tid: "", hvem: "" };
}

export function settTransport(radKey, dag, verdier, nokkel = aktiv) {
  const u = sikreUke(nokkel);
  u.uke[radKey][dag] = { ...(u.uke[radKey][dag] || { tid: "", hvem: "" }), ...verdier };
  lagre();
}

export function lesBeskjed(nokkel = aktiv) {
  return hentData().uker?.[nokkel]?.beskjed || "";
}

export function settBeskjed(tekst, nokkel = aktiv) {
  sikreUke(nokkel).beskjed = tekst;
  lagre();
}

/** Fjerner et medlem fra alle uker. */
export function fjernMedlemFraUker(medlemId) {
  const d = hentData();
  Object.values(d.uker || {}).forEach((u) => {
    if (u?.uke) delete u.uke[medlemId];
  });
}

/**
 * Rydder bort gamle uker som ikke inneholder noe. Uker med
 * innhold beholdes som historikk.
 */
export function ryddGamleUker(behold = 80) {
  const d = hentData();
  if (!d.uker) return 0;
  const grense = ukeNokkel(plussDager(new Date(), -behold * 7));
  let fjernet = 0;
  Object.keys(d.uker).forEach((nokkel) => {
    if (nokkel >= grense) return;
    if (harInnhold(d.uker[nokkel])) return;
    delete d.uker[nokkel];
    fjernet++;
  });
  return fjernet;
}

export function harInnhold(u) {
  if (!u) return false;
  if (u.beskjed && u.beskjed.trim()) return true;
  if ((u.middager || []).some((m) => m && m !== "-")) return true;
  return Object.entries(u.uke || {}).some(([rad, dager]) => {
    if (!Array.isArray(dager)) return false;
    if (rad === "levering" || rad === "henting")
      return dager.some((h) => h && (h.tid || h.hvem));
    return dager.some((liste) => Array.isArray(liste) && liste.some((e) => e?.tekst));
  });
}
