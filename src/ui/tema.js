/* Lys/mørk modus og storskjermvisning. */

const REKKEFOLGE = ["auto", "lys", "mork"];

export function settTema(tema) {
  document.documentElement.setAttribute("data-tema", REKKEFOLGE.includes(tema) ? tema : "auto");
}

export function nesteTema(naavaerende) {
  const i = REKKEFOLGE.indexOf(naavaerende);
  return REKKEFOLGE[(i + 1) % REKKEFOLGE.length];
}

export function temaIkon(tema) {
  if (tema === "lys") return "☀️ Lyst";
  if (tema === "mork") return "🌙 Mørkt";
  return "🌗 Auto";
}

export function settStorskjerm(paa) {
  document.documentElement.setAttribute("data-storskjerm", paa ? "1" : "0");
}
