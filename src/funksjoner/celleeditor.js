/* ============================================================
   Celleredigering – dialogen som åpnes når man trykker på en
   rute i ukeplanen. Brukes både fra ukeplanen og fra I dag-siden.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { visModal } from "../kjerne/modal.js";
import { hentData, lagre, varsle } from "../kjerne/lager.js";
import { UKEDAGER } from "../kjerne/dato.js";
import {
  forslagForRad,
  medlem,
  erHjemme,
  erUnntak,
  folgerRegel,
  settSamvaerForDag,
} from "../kjerne/familie.js";
import { aktivUke, celle, lesTransport, settTransport } from "../kjerne/uker.js";

function erTransport(rad) {
  return rad === "levering" || rad === "henting";
}

function radNavn(rad) {
  if (rad === "levering") return "Levering bhg";
  if (rad === "henting") return "Henting bhg";
  if (rad === "uteaktiviteter") return "Uteaktivitet";
  return medlem(rad)?.navn || rad;
}

/**
 * Åpner celleredigereren.
 * `vedEndring` kalles hver gang noe lagres, så kalleren kan tegne om.
 */
export function apneCelle(rad, dag, { dato = null, vedEndring = null, nokkel = aktivUke() } = {}) {
  const d = hentData();
  const m = medlem(rad);
  let tittel = radNavn(rad) + " – " + UKEDAGER[dag];
  if (m?.samvaer?.aktiv && dato && !erHjemme(m, dato)) tittel += " (til mor)";

  const lagreOgVarsle = () => {
    lagre();
    if (typeof vedEndring === "function") vedEndring();
    varsle("celle");
  };

  const innhold = el("div");
  const chips = el("div", { class: "chips" });
  const linjer = el("div");
  const leggLinjeKnapp = el(
    "button",
    { class: "btn sek liten", style: { marginTop: "4px" } },
    "＋ Legg til linje",
  );

  function tegnLinjer() {
    linjer.innerHTML = "";

    if (erTransport(rad)) {
      const h = lesTransport(rad, dag, nokkel);
      const tid = el("input", { type: "time", class: "tid-inp", value: h.tid || "" });
      const hvem = el("select", { class: "hvem-sel" });
      hvem.innerHTML =
        `<option value="">– hvem –</option>` +
        (d.innst.hentingValg || [])
          .map((o) => `<option ${o === h.hvem ? "selected" : ""}>${esc(o)}</option>`)
          .join("");
      tid.addEventListener("input", () => {
        settTransport(rad, dag, { tid: tid.value }, nokkel);
        lagreOgVarsle();
      });
      hvem.addEventListener("change", () => {
        settTransport(rad, dag, { hvem: hvem.value }, nokkel);
        lagreOgVarsle();
      });
      linjer.append(el("div", { class: "entry-rad" }, [tid, hvem]));
      leggLinjeKnapp.classList.add("skjult");
      return;
    }

    leggLinjeKnapp.classList.remove("skjult");
    const arr = celle(rad, dag, nokkel);
    if (!arr.length) {
      linjer.append(
        el(
          "div",
          { class: "tom-tilstand" },
          "Ingen oppføringer ennå. Velg et forslag over, eller legg til en linje.",
        ),
      );
      return;
    }

    arr.forEach((oppf, i) => {
      const tid = el("input", { type: "time", class: "tid-inp", value: oppf.tid || "" });
      const tekst = el("input", {
        type: "text",
        class: "tekst-inp",
        value: oppf.tekst || "",
        placeholder: "Skriv aktivitet …",
      });
      const slett = el("button", { class: "x", "aria-label": "Slett linje" }, "✕");
      tid.addEventListener("input", () => {
        oppf.tid = tid.value;
        lagreOgVarsle();
      });
      tekst.addEventListener("input", () => {
        oppf.tekst = tekst.value;
        lagreOgVarsle();
      });
      slett.addEventListener("click", () => {
        arr.splice(i, 1);
        tegnLinjer();
        lagreOgVarsle();
      });
      linjer.append(el("div", { class: "entry-rad" }, [tid, tekst, slett]));
    });
  }

  function fokuserSiste() {
    const felt = linjer.querySelectorAll(".tekst-inp");
    if (felt.length) felt[felt.length - 1].focus();
  }

  /* Samvær kan overstyres for enkeltdager, f.eks. ved bytte av helg. */
  if (m?.samvaer?.aktiv && dato) {
    const bryter = el("div", { class: "samvaer-bryter" });

    const tegnBryter = () => {
      bryter.innerHTML = "";
      const hjemme = erHjemme(m, dato);
      bryter.append(el("span", { class: "samvaer-tekst" }, "Denne dagen:"));
      [
        [true, "🏡 Hjemme hos oss"],
        [false, "👤 Til mor"],
      ].forEach(([verdi, tekst]) => {
        const knapp = el(
          "button",
          { class: "chip" + (hjemme === verdi ? " valgt" : "") },
          tekst,
        );
        knapp.addEventListener("click", () => {
          settSamvaerForDag(m, dato, verdi);
          tegnBryter();
          lagreOgVarsle();
        });
        bryter.append(knapp);
      });
      if (erUnntak(m, dato)) {
        const tilbake = el("button", { class: "samvaer-tilbake" }, "↺ følg vanlig turnus");
        tilbake.addEventListener("click", () => {
          settSamvaerForDag(m, dato, folgerRegel(m, dato));
          tegnBryter();
          lagreOgVarsle();
        });
        bryter.append(tilbake);
      }
    };

    tegnBryter();
    innhold.append(bryter);
  }

  if (!erTransport(rad)) {
    forslagForRad(rad).forEach((f) => {
      const knapp = el(
        "button",
        { class: "chip" + (rad === "david" && f === "Reise" ? " reise" : "") },
        f,
      );
      knapp.addEventListener("click", () => {
        const arr = celle(rad, dag, nokkel);
        if (rad === "david" && f === "Reise")
          arr.push({ tid: "", tekst: "✈️ Reise til … (hjem kl. …)" });
        else arr.push({ tid: "", tekst: f });
        tegnLinjer();
        lagreOgVarsle();
        fokuserSiste();
      });
      chips.append(knapp);
    });
    innhold.append(chips);
  }

  leggLinjeKnapp.addEventListener("click", () => {
    celle(rad, dag, nokkel).push({ tid: "", tekst: "" });
    tegnLinjer();
    lagreOgVarsle();
    fokuserSiste();
  });

  tegnLinjer();
  innhold.append(linjer, leggLinjeKnapp);

  visModal({
    tittel,
    meta: "Velg forslag, skriv selv, og sett klokkeslett",
    bredde: "480px",
    toppFarge: m?.farge
      ? `linear-gradient(135deg, ${m.farge}, ${m.farge}cc)`
      : undefined,
    innhold: (lukk) => {
      innhold.append(
        el("div", { class: "modal-knapper" }, [
          el("button", { class: "btn", onclick: lukk }, "Ferdig"),
        ]),
      );
      return innhold;
    },
  });
}
