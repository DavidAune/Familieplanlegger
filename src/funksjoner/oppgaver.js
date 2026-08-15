/* ============================================================
   Oppgaver og lommepenger – per barn.
   ============================================================ */

import { hentData, lagre } from "../kjerne/lager.js";
import { isoUke, erOddetallsuke, ukedagIndeks } from "../kjerne/dato.js";

export const RYDDE_STEG = [
  "Sett på musikk eller en timer på 20 minutter",
  "Legg skitne klær i skittentøyskurven",
  "Legg rene klær i skap/skuffer",
  "Kast søppel",
  "Ta kopper, fat og flasker ut på kjøkkenet",
  "Legg leker på plass",
  "Rydd skrivebord/pult",
  "Rydd gulvet",
  "Støvsug rommet",
  "Re opp sengen",
  "Sjekk en siste gang: Ser rommet klart ut?",
];

function sikreBarn(barnId) {
  const d = hentData();
  if (!d.oppgaverAntall[barnId]) d.oppgaverAntall[barnId] = {};
  if (!d.rydde[barnId])
    d.rydde[barnId] = {
      steg: Array(RYDDE_STEG.length).fill(false),
      sistBelonnetUke: null,
      belonningSum: 0,
    };
  return d;
}

export function antallFor(barnId, oppgaveId) {
  return hentData().oppgaverAntall?.[barnId]?.[oppgaveId] || 0;
}

/** Registrerer at en oppgave er gjort (delta = +1) eller angrer (−1). */
export function registrer(barnId, oppgaveId, delta = 1) {
  const d = sikreBarn(barnId);
  const naa = d.oppgaverAntall[barnId][oppgaveId] || 0;
  d.oppgaverAntall[barnId][oppgaveId] = Math.max(0, naa + delta);
  lagre();
}

/** Sum opptjent denne perioden, inkludert ryddebelønning. */
export function sumFor(barnId) {
  const d = hentData();
  let sum = d.rydde?.[barnId]?.belonningSum || 0;
  (d.oppgaver || []).forEach((o) => {
    sum += antallFor(barnId, o.id) * (Number(o.kr) || 0);
  });
  return sum;
}

export function totalSumAlle() {
  return (hentData().medlemmer || [])
    .filter((m) => m.rolle === "barn")
    .reduce((s, m) => s + sumFor(m.id), 0);
}

export function nullstillFor(barnId) {
  const d = sikreBarn(barnId);
  d.oppgaverAntall[barnId] = {};
  d.rydde[barnId].belonningSum = 0;
  lagre();
}

export function leggOppgave(navn, kr) {
  const d = hentData();
  d.oppgaver.push({ id: "o" + Date.now(), navn, kr: Number(kr) || 0 });
  lagre();
}

export function slettOppgave(oppgaveId) {
  const d = hentData();
  d.oppgaver = d.oppgaver.filter((o) => o.id !== oppgaveId);
  Object.values(d.oppgaverAntall).forEach((per) => delete per[oppgaveId]);
  lagre();
}

/* ---------- Rydding ---------- */

export function ryddeFor(barnId) {
  return sikreBarn(barnId).rydde[barnId];
}

export function settSteg(barnId, indeks, verdi) {
  const r = ryddeFor(barnId);
  r.steg[indeks] = verdi;
  lagre();
}

export function nullstillSteg(barnId) {
  const r = ryddeFor(barnId);
  r.steg = Array(RYDDE_STEG.length).fill(false);
  lagre();
}

/** Neste ryddefrist: tirsdag i oddetallsuke. */
export function nesteRyddeFrist(fra = new Date()) {
  const d = new Date(fra);
  d.setHours(0, 0, 0, 0);
  for (let i = 0; i < 60; i++) {
    if (d.getDay() === 2 && erOddetallsuke(d)) return new Date(d);
    d.setDate(d.getDate() + 1);
  }
  return null;
}

/**
 * Markerer rommet som ryddet. Gir belønning hvis det skjer innen
 * fristen (tirsdag i oddetallsuke) og barnet ikke alt er belønnet.
 * Returnerer {belonnet, alleredeBelonnet, belop}.
 */
export function fullforRydding(barnId) {
  const d = hentData();
  const r = ryddeFor(barnId);
  const naa = new Date();
  const uke = isoUke(naa);
  const denneUka = erOddetallsuke(naa);
  const innenFrist = denneUka && ukedagIndeks(naa) <= 1; // mandag eller tirsdag
  const belop = d.innst.ryddeBelonning ?? 25;

  let resultat = { belonnet: false, alleredeBelonnet: false, belop };

  if (r.sistBelonnetUke === uke) {
    resultat.alleredeBelonnet = true;
  } else if (innenFrist) {
    r.belonningSum = (r.belonningSum || 0) + belop;
    r.sistBelonnetUke = uke;
    resultat.belonnet = true;
  }

  r.steg = Array(RYDDE_STEG.length).fill(true);
  lagre();
  return resultat;
}
