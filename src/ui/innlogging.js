/* ============================================================
   Innloggingsskjerm – vises før appen når sky-synk er i bruk.

   Man kan også velge å bruke appen kun på denne enheten. Da
   lagres alt lokalt, akkurat som før, og ingenting deles.
   ============================================================ */

import { el } from "../kjerne/dom.js";
import { loggInn } from "../tjenester/sky.js";

const KUN_LOKALT = "fp_kun_lokalt";

export function harValgtKunLokalt() {
  try {
    return localStorage.getItem(KUN_LOKALT) === "1";
  } catch (e) {
    return false;
  }
}

export function settKunLokalt(paa) {
  try {
    if (paa) localStorage.setItem(KUN_LOKALT, "1");
    else localStorage.removeItem(KUN_LOKALT);
  } catch (e) {
    /* ignorer */
  }
}

/**
 * Viser innloggingsskjermen og løser seg når brukeren enten har
 * logget inn ("paalogget") eller valgt lokal bruk ("lokal").
 */
export function visInnlogging() {
  return new Promise((resolver) => {
    const epost = el("input", {
      type: "email",
      placeholder: "din@epost.no",
      autocomplete: "username",
    });
    const passord = el("input", {
      type: "password",
      placeholder: "Passord",
      autocomplete: "current-password",
    });
    const feilmelding = el("div", { class: "status-linje status-feil skjult" });
    const knapp = el("button", { class: "btn", type: "submit" }, "Logg inn");

    async function forsok(ev) {
      ev?.preventDefault();
      if (!epost.value.trim() || !passord.value) {
        vis("Fyll inn e-post og passord");
        return;
      }
      knapp.disabled = true;
      knapp.textContent = "Logger inn …";
      try {
        await loggInn(epost.value, passord.value);
        settKunLokalt(false);
        skjerm.remove();
        document.body.style.overflow = "";
        resolver("paalogget");
      } catch (e) {
        vis(e.message);
        knapp.disabled = false;
        knapp.textContent = "Logg inn";
      }
    }

    function vis(tekst) {
      feilmelding.textContent = tekst;
      feilmelding.classList.remove("skjult");
    }

    const skjema = el("form", { class: "logginn-skjema", onsubmit: forsok }, [
      el("div", { class: "felt" }, [el("label", {}, "E-post"), epost]),
      el("div", { class: "felt" }, [el("label", {}, "Passord"), passord]),
      feilmelding,
      knapp,
    ]);

    const lokalKnapp = el(
      "button",
      {
        class: "logginn-lokal",
        onclick: () => {
          settKunLokalt(true);
          skjerm.remove();
          document.body.style.overflow = "";
          resolver("lokal");
        },
      },
      "Bruk bare på denne enheten",
    );

    const skjerm = el("div", { class: "logginn" }, [
      el("div", { class: "logginn-boks" }, [
        el("div", { class: "logginn-logo" }, "🏡"),
        el("h1", {}, "Familieplanlegger"),
        el(
          "p",
          { class: "logginn-under" },
          "Logg inn for å se og endre familiens felles plan.",
        ),
        skjema,
        lokalKnapp,
      ]),
    ]);

    document.body.append(skjerm);
    document.body.style.overflow = "hidden";
    setTimeout(() => epost.focus(), 50);
  });
}
