/* ============================================================
   Ruter – hver side er sin egen modul som lastes ved behov.

   Vi bruker hash-ruting (#/ukeplan) slik at appen fungerer uten
   serveroppsett, også når den ligger på GitHub Pages eller åpnes
   fra en undermappe.
   ============================================================ */

export const SIDER = [
  { sti: "idag", navn: "I dag", ikon: "☀️", last: () => import("../sider/idag.js") },
  { sti: "ukeplan", navn: "Ukeplan", ikon: "📅", last: () => import("../sider/ukeplan.js") },
  { sti: "middager", navn: "Middager", ikon: "🍽️", last: () => import("../sider/middager.js") },
  { sti: "handleliste", navn: "Handleliste", ikon: "🛒", last: () => import("../sider/handleliste.js") },
  { sti: "oppgaver", navn: "Oppgaver", ikon: "💰", last: () => import("../sider/oppgaver.js") },
  { sti: "rydding", navn: "Rydding", ikon: "🧹", last: () => import("../sider/rydding.js") },
  { sti: "familie", navn: "Familie", ikon: "👨‍👩‍👧‍👦", last: () => import("../sider/familie.js") },
  { sti: "innstillinger", navn: "Innstillinger", ikon: "⚙️", last: () => import("../sider/innstillinger.js") },
];

const STANDARD_STI = "idag";

let beholder = null;
let ryddOpp = null;
let naavaerende = null;
const rutelyttere = new Set();

export function naavaerendeSti() {
  const h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
  return SIDER.some((s) => s.sti === h) ? h : STANDARD_STI;
}

export function lenkeTil(sti) {
  return "#/" + sti;
}

export function gaaTil(sti) {
  if (naavaerendeSti() === sti) {
    tegnRute();
    return;
  }
  location.hash = lenkeTil(sti);
}

/** Varsles hver gang en ny side er tegnet. */
export function vedRuteendring(fn) {
  rutelyttere.add(fn);
  return () => rutelyttere.delete(fn);
}

async function tegnRute() {
  const sti = naavaerendeSti();
  const side = SIDER.find((s) => s.sti === sti);
  if (!side || !beholder) return;

  if (typeof ryddOpp === "function") {
    try {
      ryddOpp();
    } catch (e) {
      console.error("Feil ved opprydding av side", e);
    }
  }
  ryddOpp = null;
  naavaerende = sti;

  beholder.innerHTML = "";
  const seksjon = document.createElement("section");
  seksjon.className = "side";
  seksjon.id = "side-" + sti;
  beholder.append(seksjon);

  try {
    const modul = await side.last();
    // Ruten kan ha endret seg mens modulen lastet
    if (naavaerende !== sti) return;
    const resultat = modul.tegn(seksjon);
    if (typeof resultat === "function") ryddOpp = resultat;
  } catch (e) {
    console.error("Klarte ikke laste siden", sti, e);
    seksjon.innerHTML =
      '<div class="kort polstret"><h2>Beklager</h2><p>Klarte ikke å laste denne siden. Prøv å laste appen på nytt.</p></div>';
  }

  document.title = `${side.navn} · Familieplanlegger`;
  window.scrollTo(0, 0);
  rutelyttere.forEach((fn) => fn(sti));
}

export function startRuter(beholderElement) {
  beholder = beholderElement;
  window.addEventListener("hashchange", tegnRute);
  if (!location.hash) location.replace(lenkeTil(STANDARD_STI));
  tegnRute();
}

/** Tegn gjeldende side på nytt (f.eks. etter dataimport). */
export function tegnPaaNytt() {
  tegnRute();
}
