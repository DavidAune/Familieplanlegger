/* ============================================================
   Vær fra MET (api.met.no) – gratis og uten nøkkel.
   Svarene mellomlagres i 15 minutter for å være snille med API-et.
   ============================================================ */

import { TRONDHEIM } from "../data/standard.js";

const VAER_EMOJI = {
  clearsky: "☀️", fair: "🌤️", partlycloudy: "⛅", cloudy: "☁️", fog: "🌫️",
  lightrainshowers: "🌦️", rainshowers: "🌦️", heavyrainshowers: "🌧️",
  lightrain: "🌦️", rain: "🌧️", heavyrain: "🌧️",
  lightsleet: "🌨️", sleet: "🌨️", heavysleet: "🌨️",
  lightsnow: "🌨️", snow: "❄️", heavysnow: "❄️",
  lightsnowshowers: "🌨️", snowshowers: "🌨️", rainandthunder: "⛈️",
};

const VAER_TEKST = {
  clearsky: "Sol", fair: "Lettskyet", partlycloudy: "Delvis skyet", cloudy: "Skyet",
  fog: "Tåke", lightrain: "Lett regn", rain: "Regn", heavyrain: "Kraftig regn",
  lightrainshowers: "Regnbyger", rainshowers: "Regnbyger", snow: "Snø",
  lightsnow: "Lett snø", sleet: "Sludd", lightsleet: "Lett sludd",
};

const MELLOMLAGER = new Map();
const LEVETID_MS = 15 * 60 * 1000;

export function vaerKode(s) {
  return String(s || "").replace(/_(day|night|polartwilight)$/, "");
}

export function vaerEmoji(s) {
  return VAER_EMOJI[vaerKode(s)] || "🌡️";
}

export function vaerTekst(s) {
  const k = vaerKode(s);
  return VAER_TEKST[k] || k || "";
}

async function hentSerie(lat, lon) {
  const nokkel = `${lat},${lon}`;
  const lagret = MELLOMLAGER.get(nokkel);
  if (lagret && Date.now() - lagret.tid < LEVETID_MS) return lagret.serie;

  const r = await fetch(
    `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`,
    { headers: { Accept: "application/json" } },
  );
  if (!r.ok) throw new Error("HTTP " + r.status);
  const j = await r.json();
  const serie = j?.properties?.timeseries || [];
  MELLOMLAGER.set(nokkel, { tid: Date.now(), serie });
  return serie;
}

/**
 * Dagsvarsel for de neste `antall` dagene fra i dag.
 * Returnerer [{dato, emoji, tekst, temp, vind, nedbor}]
 */
export async function hentDagsvarsel(antall = 7, sted = TRONDHEIM) {
  const serie = await hentSerie(sted.lat, sted.lon);
  const ut = [];
  for (let off = 0; off < antall; off++) {
    const maal = new Date();
    maal.setDate(maal.getDate() + off);
    const treff = serie.filter((s) => {
      const d = new Date(s.time);
      return d.getDate() === maal.getDate() && d.getMonth() === maal.getMonth();
    });
    if (!treff.length) {
      ut.push(null);
      continue;
    }
    const valgt = treff.find((s) => new Date(s.time).getHours() === 12) || treff[0];
    const det = valgt.data.instant.details;
    const neste = valgt.data.next_6_hours || valgt.data.next_1_hours || {};
    const sym = neste.summary?.symbol_code || "";
    ut.push({
      dato: maal,
      symbol: sym,
      emoji: vaerEmoji(sym),
      tekst: vaerTekst(sym),
      temp: Math.round(det.air_temperature),
      vind: Math.round(det.wind_speed),
      nedbor: neste.details?.precipitation_amount ?? null,
    });
  }
  return ut;
}

/** Været akkurat nå på et sted. */
export async function hentNaa(sted) {
  const serie = await hentSerie(sted.lat, sted.lon);
  if (!serie.length) throw new Error("tomt varsel");
  const naa = Date.now();
  let valgt = serie[0];
  let best = Infinity;
  serie.forEach((s) => {
    const diff = Math.abs(new Date(s.time) - naa);
    if (diff < best) {
      best = diff;
      valgt = s;
    }
  });
  const det = valgt.data.instant.details;
  const neste = valgt.data.next_1_hours || valgt.data.next_6_hours || {};
  const sym = neste.summary?.symbol_code || "";
  return {
    symbol: sym,
    emoji: vaerEmoji(sym),
    tekst: vaerTekst(sym),
    temp: Math.round(det.air_temperature),
    vind: Math.round(det.wind_speed),
  };
}
