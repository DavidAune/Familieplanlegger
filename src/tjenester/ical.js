/* ============================================================
   iCal/ICS – parsing og henting av kalenderfeeder (Spond m.fl.)

   Merk: mange feeds (blant annet Spond) sender ikke CORS-headere,
   og må derfor hentes gjennom en proxy. Proxy-adressen settes i
   innstillingene.
   ============================================================ */

import { hentData, lagre } from "../kjerne/lager.js";

export function icsUnescape(s) {
  return String(s || "")
    .replace(/\\n/gi, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

/** Tolker en ICS-dato: 20260815, 20260815T173000, eller …Z (UTC). */
export function icsDato(s) {
  if (!s) return null;
  const m = String(s).trim().match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
  if (!m) return null;
  const Y = +m[1];
  const Mo = +m[2] - 1;
  const D = +m[3];
  if (m[4] === undefined) return new Date(Y, Mo, D);
  const h = +m[4];
  const mi = +m[5];
  const se = +(m[6] || 0);
  if (m[7]) return new Date(Date.UTC(Y, Mo, D, h, mi, se));
  return new Date(Y, Mo, D, h, mi, se);
}

/** Parser en ICS-tekst til [{uid, tittel, sted, beskrivelse, start, slutt}] */
export function parseICS(txt) {
  const tekst = String(txt || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n[ \t]/g, ""); // brettede linjer

  const blokker = tekst.split("BEGIN:VEVENT").slice(1);
  const ut = [];

  blokker.forEach((b) => {
    const seg = b.split("END:VEVENT")[0];
    const linje = (k) => {
      const m = seg.match(new RegExp("(?:^|\\n)" + k + "[^:\\n]*:([^\\n]*)"));
      return m ? m[1] : "";
    };
    const dt = (seg.match(/(?:^|\n)DTSTART[^:\n]*:([^\n]*)/) || [])[1];
    const dte = (seg.match(/(?:^|\n)DTEND[^:\n]*:([^\n]*)/) || [])[1];
    const start = icsDato(dt);
    if (!start) return;
    const slutt = icsDato(dte);
    ut.push({
      uid: icsUnescape(linje("UID")) || "e" + Math.random().toString(36).slice(2),
      tittel: icsUnescape(linje("SUMMARY")) || "(uten tittel)",
      sted: icsUnescape(linje("LOCATION")),
      beskrivelse: icsUnescape(linje("DESCRIPTION")),
      start: start.toISOString(),
      slutt: slutt ? slutt.toISOString() : null,
    });
  });

  return ut;
}

export function lagreEvents(events, kilde) {
  const data = hentData();
  events.forEach((e) => (e.kilde = kilde));
  data.kalender.events = events;
  data.kalender.sisteOppdatering = new Date().toISOString();
  lagre();
}

/**
 * Henter kalenderen fra konfigurert URL.
 * Kaster feil med lesbar tekst hvis noe går galt.
 */
export async function hentKalender() {
  const data = hentData();
  const url = (data.kalender.url || "").trim();
  if (!url) throw new Error("Ingen kalender-URL er satt");

  const proxy = (data.kalender.proxy || "").trim();
  const full = proxy ? proxy + encodeURIComponent(url) : url;

  const r = await fetch(full, { headers: { Accept: "text/calendar" } });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const txt = await r.text();
  const events = parseICS(txt);
  if (!events.length) throw new Error("fant ingen arrangementer i feeden");
  lagreEvents(events, /spond/i.test(url) ? "spond" : "ics");
  return events;
}
