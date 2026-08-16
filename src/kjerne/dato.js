/* ============================================================
   Dato- og ukehjelpere (norsk uke: mandag = 0)
   ============================================================ */

export const UKEDAGER = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];
export const UKEDAG_KORT = ["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"];

/** Ukedagsindeks der mandag = 0 og søndag = 6. */
export function ukedagIndeks(d = new Date()) {
  const dag = d.getDay();
  return dag === 0 ? 6 : dag - 1;
}

/** Indeks for dagen i dag (mandag = 0). */
export function idag() {
  return ukedagIndeks(new Date());
}

/** ISO-ukenummer. */
export function isoUke(d) {
  const dt = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dag = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dag);
  const start = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  return Math.ceil(((dt - start) / 86400000 + 1) / 7);
}

/**
 * ISO-ukeår. Kan avvike fra kalenderåret rundt nyttår:
 * 1. januar 2027 hører til uke 53 i 2026.
 */
export function isoUkeAar(d) {
  const dt = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dag = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dag);
  return dt.getUTCFullYear();
}

export function erOddetallsuke(d) {
  return isoUke(d) % 2 === 1;
}

/** Mandagen i uka som inneholder `d`. */
export function mandagen(d = new Date()) {
  const man = new Date(d);
  man.setDate(d.getDate() - ukedagIndeks(d));
  man.setHours(0, 0, 0, 0);
  return man;
}

/** De sju datoene i uka som inneholder `d` (mandag → søndag). */
export function ukensDatoer(d = new Date()) {
  const man = mandagen(d);
  return UKEDAGER.map((_, i) => {
    const dag = new Date(man);
    dag.setDate(man.getDate() + i);
    return dag;
  });
}

/** "2026-08-15" */
export function ymd(d) {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

/** Tolker "2026-08-15" som lokal dato (ikke UTC). */
export function fraYmd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").trim());
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

export function hhmm(d) {
  return new Date(d).toLocaleTimeString("no-NO", { hour: "2-digit", minute: "2-digit" });
}

export function langDato(d) {
  const t = new Date(d).toLocaleDateString("no-NO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function kortDato(d) {
  return new Date(d).toLocaleDateString("no-NO", { day: "numeric", month: "short" });
}

/** Antall hele døgn mellom to datoer (b − a). */
export function dagerMellom(a, b) {
  const d1 = new Date(a);
  const d2 = new Date(b);
  d1.setHours(12, 0, 0, 0);
  d2.setHours(12, 0, 0, 0);
  return Math.round((d2 - d1) / 86400000);
}

export function erSammeDag(a, b) {
  return ymd(new Date(a)) === ymd(new Date(b));
}

/** Legger n dager til en dato og returnerer en ny dato. */
export function plussDager(d, n) {
  const ny = new Date(d);
  ny.setDate(ny.getDate() + n);
  return ny;
}
