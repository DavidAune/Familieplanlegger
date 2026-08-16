/* ============================================================
   Ukevelger – pilene som blar mellom uker.
   Brukes av ukeplanen og middagssiden, som deler «aktiv uke».
   ============================================================ */

import { el } from "../kjerne/dom.js";
import {
  aktivUke,
  settAktivUke,
  denneUka,
  forskyvUke,
  ukenummer,
  nokkelensDatoer,
} from "../kjerne/uker.js";

/**
 * lagUkevelger(vedBytte) → { element, oppdater }
 * `vedBytte(nokkel)` kalles etter at uka er byttet.
 */
export function lagUkevelger(vedBytte) {
  const tittel = el("div", { class: "ukevelger-tittel" });
  const undertekst = el("div", { class: "ukevelger-under" });
  const tilbake = el("button", { class: "ukevelger-pil", "aria-label": "Forrige uke" }, "‹");
  const fram = el("button", { class: "ukevelger-pil", "aria-label": "Neste uke" }, "›");
  const naa = el("button", { class: "btn sek liten" }, "Denne uka");

  function oppdater() {
    const nokkel = aktivUke();
    const datoer = nokkelensDatoer(nokkel);
    const fra = datoer[0];
    const til = datoer[6];

    tittel.textContent = `Uke ${ukenummer(nokkel)}`;
    const spenn = `${fra.getDate()}.${fra.getMonth() + 1}. – ${til.getDate()}.${
      til.getMonth() + 1
    }. ${til.getFullYear()}`;

    const avstand = Math.round(
      (new Date(fra).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 604800000,
    );
    let merke = "";
    if (avstand === 0) merke = " · denne uka";
    else if (avstand === 1) merke = " · neste uke";
    else if (avstand === -1) merke = " · forrige uke";

    undertekst.textContent = spenn + merke;
    const erDenne = nokkel === denneUka();
    naa.classList.toggle("skjult", erDenne);
    tittel.classList.toggle("annen-uke", !erDenne);
  }

  function bytt(nokkel) {
    settAktivUke(nokkel);
    oppdater();
    if (typeof vedBytte === "function") vedBytte(nokkel);
  }

  tilbake.addEventListener("click", () => bytt(forskyvUke(aktivUke(), -1)));
  fram.addEventListener("click", () => bytt(forskyvUke(aktivUke(), 1)));
  naa.addEventListener("click", () => bytt(denneUka()));

  const element = el("div", { class: "ukevelger" }, [
    tilbake,
    el("div", { class: "ukevelger-midt" }, [tittel, undertekst]),
    fram,
    naa,
  ]);

  oppdater();
  return { element, oppdater };
}
