/* ============================================================
   Datalager – én kilde til sannhet for hele appen.

   Data ligger i localStorage. Alle sider leser fra `data` og
   kaller `lagre()` eller `oppdater()` når noe endres.
   Sider kan abonnere for å tegne seg selv på nytt.
   ============================================================ */

import { LAGER_NOKKEL, standardData, KEY_BILDE, KEY_PDF } from "../data/standard.js";
import { flettInn, migrer } from "../data/migrering.js";

let data = standardData();
const lyttere = new Set();
let stillePeriode = false;

/* Kalles etter hver lagring, slik at sky-synken kan sende endringen
   videre. Settes av tjenester/sky.js. */
let lagringslytter = null;
let hopperOverSynk = false;

export function settLagringslytter(fn) {
  lagringslytter = fn;
}

/** Kjør noe uten at det utløser en ny opplasting til skyen. */
export function utenSynk(fn) {
  hopperOverSynk = true;
  try {
    fn();
  } finally {
    hopperOverSynk = false;
  }
}

/** Leser inn fra localStorage og migrerer til gjeldende datamodell. */
export function lastInn() {
  try {
    const raa = localStorage.getItem(LAGER_NOKKEL);
    if (raa) data = flettInn(standardData(), JSON.parse(raa));
  } catch (e) {
    console.warn("Klarte ikke lese lagrede data – starter med standard.", e);
    data = standardData();
  }
  migrer(data);
  return data;
}

export function hentData() {
  return data;
}

export function lagre() {
  try {
    localStorage.setItem(LAGER_NOKKEL, JSON.stringify(data));
  } catch (e) {
    console.warn("Lagring feilet", e);
    return false;
  }
  if (lagringslytter && !hopperOverSynk) {
    try {
      lagringslytter(data);
    } catch (e) {
      console.warn("Synk-lytter feilet", e);
    }
  }
  return true;
}

/** Abonner på endringer. Returnerer en funksjon som avslutter abonnementet. */
export function abonner(fn) {
  lyttere.add(fn);
  return () => lyttere.delete(fn);
}

export function varsle(grunn = "") {
  if (stillePeriode) return;
  lyttere.forEach((fn) => {
    try {
      fn(data, grunn);
    } catch (e) {
      console.error("Feil i lytter", e);
    }
  });
}

/**
 * Endre data, lagre og varsle i én operasjon.
 * oppdater(d => { d.fokus = "…" })
 */
export function oppdater(endring, grunn = "") {
  if (typeof endring === "function") endring(data);
  lagre();
  varsle(grunn);
}

/** Lagre uten å varsle (for skriving mens brukeren taster i et felt). */
export function lagreStille(endring) {
  if (typeof endring === "function") endring(data);
  lagre();
}

/** Bytter ut hele datasettet (import / nullstilling). */
export function erstattData(nyData) {
  data = flettInn(standardData(), nyData);
  migrer(data);
  lagre();
  varsle("erstattet");
  return data;
}

export function nullstillAlt() {
  data = standardData();
  try {
    localStorage.removeItem(LAGER_NOKKEL);
    localStorage.removeItem(KEY_BILDE);
    localStorage.removeItem(KEY_PDF);
  } catch (e) {
    /* ignorer */
  }
  varsle("nullstilt");
  return data;
}

/** Kjør flere endringer uten å varsle underveis. */
export function batch(fn) {
  stillePeriode = true;
  try {
    fn(data);
  } finally {
    stillePeriode = false;
  }
  lagre();
  varsle("batch");
}

/** Synk mellom faner/vinduer på samme enhet. */
export function startFanesynk() {
  window.addEventListener("storage", (e) => {
    if (e.key !== LAGER_NOKKEL || !e.newValue) return;
    try {
      data = flettInn(standardData(), JSON.parse(e.newValue));
      migrer(data);
      varsle("annen-fane");
    } catch (err) {
      /* ignorer ugyldig innhold */
    }
  });
}

/** Hjelper for filer som lagres separat (bilder, PDF). */
export const filLager = {
  les(nokkel) {
    try {
      return localStorage.getItem(nokkel);
    } catch (e) {
      return null;
    }
  },
  skriv(nokkel, verdi) {
    try {
      localStorage.setItem(nokkel, verdi);
      return true;
    } catch (e) {
      return false;
    }
  },
  fjern(nokkel) {
    try {
      localStorage.removeItem(nokkel);
    } catch (e) {
      /* ignorer */
    }
  },
};
