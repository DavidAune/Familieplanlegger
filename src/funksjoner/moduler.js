/* ============================================================
   Flyttbare moduler – dra-og-slipp for boksene i sidespalten
   og minirutenettet. Rekkefølgen lagres i innstillingene.
   ============================================================ */

import { hentData, lagre } from "../kjerne/lager.js";

function finnEtter(beholder, y) {
  const elementer = Array.from(beholder.querySelectorAll(".modul:not(.drar)"));
  return elementer.reduce(
    (naermest, element) => {
      const boks = element.getBoundingClientRect();
      const avstand = y - boks.top - boks.height / 2;
      if (avstand < 0 && avstand > naermest.avstand) return { avstand, element };
      return naermest;
    },
    { avstand: -Infinity, element: null },
  ).element;
}

/** Aktiverer dra-og-slipp i en beholder, og lagrer rekkefølgen under `nokkel`. */
export function settOppDrag(beholder, nokkel) {
  if (!beholder || beholder._dragSattOpp) return;
  beholder._dragSattOpp = true;
  let dratt = null;

  beholder.querySelectorAll(".dra").forEach((haandtak) => {
    haandtak.setAttribute("draggable", "true");
    haandtak.addEventListener("dragstart", () => {
      dratt = haandtak.closest(".modul");
      if (dratt) dratt.classList.add("drar");
    });
    haandtak.addEventListener("dragend", () => {
      if (dratt) dratt.classList.remove("drar");
      dratt = null;
      hentData().innst[nokkel] = Array.from(beholder.querySelectorAll(".modul")).map(
        (m) => m.dataset.modul,
      );
      lagre();
    });
  });

  beholder.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    if (!dratt) return;
    const etter = finnEtter(beholder, ev.clientY);
    if (etter == null) beholder.append(dratt);
    else beholder.insertBefore(dratt, etter);
  });
}

/** Setter modulene i lagret rekkefølge. */
export function brukRekkefolge(beholder, nokkel) {
  if (!beholder) return;
  (hentData().innst[nokkel] || []).forEach((id) => {
    const element = beholder.querySelector(`.modul[data-modul="${id}"]`);
    if (element) beholder.append(element);
  });
}
