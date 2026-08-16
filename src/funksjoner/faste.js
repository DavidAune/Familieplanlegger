/* Faste ukentlige aktiviteter som settes inn i ukeplanen. */

import { hentData, lagre } from "../kjerne/lager.js";
import { medlemmer } from "../kjerne/familie.js";
import { aktivUke, celle } from "../kjerne/uker.js";

/** Radene man kan legge faste aktiviteter på. */
export function fasteRader() {
  return [
    ...medlemmer().map((m) => ({ key: m.id, navn: m.navn })),
    { key: "uteaktiviteter", navn: "Uteaktivitet" },
  ];
}

/**
 * Setter inn alle faste aktiviteter i ukeplanen.
 * Hopper over de som allerede ligger der, så det er trygt å kjøre flere ganger.
 * Returnerer antall nye oppføringer.
 */
export function settInnFaste(nokkel = aktivUke()) {
  const d = hentData();
  const gyldige = new Set(fasteRader().map((r) => r.key));
  let antall = 0;

  (d.innst.fasteAktiviteter || []).forEach((f) => {
    if (!f.tekst || !gyldige.has(f.rad)) return;
    const arr = celle(f.rad, f.dag, nokkel);
    const finnes = arr.some((e) => e.tekst === f.tekst && e.tid === (f.tid || ""));
    if (!finnes) {
      arr.push({ tid: f.tid || "", tekst: f.tekst });
      antall++;
    }
  });

  lagre();
  return antall;
}
