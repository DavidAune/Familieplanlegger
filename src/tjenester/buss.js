/* ============================================================
   Bussavganger fra Entur (åpne data, ingen nøkkel – kun et
   identifiserende klientnavn i headeren).
   ============================================================ */

import { ET_CLIENT } from "../data/standard.js";
import { hentData, lagre } from "../kjerne/lager.js";

/** Slår opp holdeplass-ID hvis den ikke er satt i innstillingene. */
export async function finnStopId() {
  const innst = hentData().innst;
  if (innst.stopId) return innst.stopId;
  const sok = encodeURIComponent(innst.stopSok || "Utleirmarka");
  try {
    const r = await fetch(
      `https://api.entur.io/geocoder/v1/autocomplete?text=${sok}&size=5&lang=no`,
      { headers: { "ET-Client-Name": ET_CLIENT } },
    );
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const feat = (j.features || []).find((f) => (f.properties.id || "").includes("StopPlace"));
    if (feat) {
      innst.stopId = feat.properties.id;
      lagre();
      return feat.properties.id;
    }
  } catch (e) {
    /* faller igjennom */
  }
  return null;
}

/**
 * Henter avganger for konfigurert linje og holdeplass.
 * Returnerer { stoppNavn, avganger:[{tid, forsinkelse, sanntid, mot}] }
 */
export async function hentAvganger(antall = 5) {
  const innst = hentData().innst;
  const stop = await finnStopId();
  if (!stop) throw new Error("Fant ikke holdeplassen");

  const q = `{stopPlace(id:"${stop}"){name estimatedCalls(numberOfDepartures:20){realtime aimedDepartureTime expectedDepartureTime destinationDisplay{frontText} serviceJourney{line{publicCode}}}}}`;

  const r = await fetch("https://api.entur.io/journey-planner/v3/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", "ET-Client-Name": ET_CLIENT },
    body: JSON.stringify({ query: q }),
  });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const j = await r.json();
  const sp = j?.data?.stopPlace;
  if (!sp) throw new Error("Ingen data for holdeplassen");

  const skjul = (innst.bussSkjulRetning || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const avganger = (sp.estimatedCalls || [])
    .filter((c) => String(c.serviceJourney?.line?.publicCode) === String(innst.bussLinje))
    .filter((c) => {
      const ft = (c.destinationDisplay?.frontText || "").toLowerCase();
      return !skjul.some((s) => ft.includes(s));
    })
    .slice(0, antall)
    .map((c) => {
      const planlagt = new Date(c.aimedDepartureTime);
      const ventet = new Date(c.expectedDepartureTime);
      return {
        tid: ventet,
        forsinkelse: Math.round((ventet - planlagt) / 60000),
        sanntid: !!c.realtime,
        mot: c.destinationDisplay?.frontText || "",
      };
    });

  return { stoppNavn: sp.name || innst.stopSok, avganger };
}
