/* Detaljvisning for en kalenderaktivitet (Spond/iCal). */

import { el, esc } from "../kjerne/dom.js";
import { visModal } from "../kjerne/modal.js";
import { hentData } from "../kjerne/lager.js";
import { hhmm, langDato } from "../kjerne/dato.js";
import { erFotball } from "../kjerne/familie.js";

export function apneEvent(uid) {
  const e = (hentData().kalender.events || []).find((x) => x.uid === uid);
  if (!e) return;

  let inn = `<p><span class="lab">Når</span><br>${langDato(e.start)} kl. ${hhmm(e.start)}${
    e.slutt ? " – " + hhmm(e.slutt) : ""
  }</p>`;
  if (e.sted) inn += `<p><span class="lab">Sted</span><br>${esc(e.sted)}</p>`;
  if (e.beskrivelse) inn += `<p><span class="lab">Info</span><br>${esc(e.beskrivelse)}</p>`;

  visModal({
    emoji: erFotball(e.tittel) ? "⚽" : "📅",
    tittel: e.tittel || "(uten tittel)",
    meta: e.kilde === "spond" ? "Fra Spond" : "Fra kalender",
    bredde: "440px",
    toppFarge: "linear-gradient(135deg,var(--lilla),#9D7BC8)",
    innhold: () => el("div", { class: "evt-info", html: inn }),
  });
}
