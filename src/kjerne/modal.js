/* ============================================================
   Modal – felles dialogboks for oppskrifter, celleredigering,
   arrangementer og søndagsplanlegging.
   ============================================================ */

import { el, $ } from "./dom.js";

let apen = null;

/**
 * visModal({ emoji, tittel, meta, toppFarge, bredde, innhold })
 * `innhold` er et DOM-element eller en funksjon (lukk) => Node.
 * Returnerer et objekt med { lukk, kropp }.
 */
export function visModal({ emoji, tittel, meta, toppFarge, bredde, innhold, vedLukk } = {}) {
  lukkModal();

  const lukk = () => {
    if (!apen) return;
    document.removeEventListener("keydown", vedTast);
    apen.bakgrunn.remove();
    apen = null;
    document.body.style.overflow = "";
    if (typeof vedLukk === "function") vedLukk();
  };

  const vedTast = (ev) => {
    if (ev.key === "Escape") lukk();
  };

  const lukkeknapp = el("button", { class: "lukk", "aria-label": "Lukk", onclick: lukk }, "✕");
  const topp = el("div", {
    class: "modal-topp",
    style: toppFarge ? { background: toppFarge } : null,
  });
  topp.append(lukkeknapp);
  if (emoji) topp.append(el("div", { class: "em" }, emoji));
  if (tittel) topp.append(el("h2", {}, tittel));
  if (meta) topp.append(el("div", { class: "meta", html: meta }));

  const kropp = el("div", { class: "modal-inn" });
  const node = typeof innhold === "function" ? innhold(lukk) : innhold;
  if (node) kropp.append(node);

  const boks = el("div", {
    class: "modal",
    role: "dialog",
    "aria-modal": "true",
    style: bredde ? { maxWidth: bredde } : null,
  });
  boks.append(topp, kropp);

  const bakgrunn = el("div", {
    class: "modal-bg",
    onclick: (ev) => {
      if (ev.target === bakgrunn) lukk();
    },
  });
  bakgrunn.append(boks);

  $("#modal-lag").append(bakgrunn);
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", vedTast);
  apen = { bakgrunn, kropp, lukk };

  const forsteFelt = boks.querySelector("input, select, textarea, button:not(.lukk)");
  if (forsteFelt) setTimeout(() => forsteFelt.focus(), 30);

  return apen;
}

export function lukkModal() {
  if (apen) apen.lukk();
}

export function erModalApen() {
  return !!apen;
}

/** Enkel ja/nei-dialog. Returnerer et løfte som gir true/false. */
export function bekreft(sporsmaal, { ok = "Ja", avbryt = "Avbryt", farlig = false } = {}) {
  return new Promise((resolver) => {
    let svart = false;
    const svar = (verdi) => {
      if (svart) return;
      svart = true;
      resolver(verdi);
    };
    visModal({
      emoji: farlig ? "⚠️" : "❓",
      tittel: "Er du sikker?",
      bredde: "420px",
      toppFarge: farlig ? "linear-gradient(135deg,var(--rod),#D9785F)" : undefined,
      vedLukk: () => svar(false),
      innhold: (lukk) => {
        const boks = el("div");
        boks.append(el("p", { style: { margin: "0 0 4px", fontSize: "16px" } }, sporsmaal));
        boks.append(
          el("div", { class: "modal-knapper" }, [
            el(
              "button",
              {
                class: farlig ? "btn rod" : "btn",
                onclick: () => {
                  svar(true);
                  lukk();
                },
              },
              ok,
            ),
            el("button", { class: "btn sek", onclick: () => lukk() }, avbryt),
          ]),
        );
        return boks;
      },
    });
  });
}
