/* ============================================================
   Oppskriftsdialog – porsjonsjustering, ingredienser og
   knapper for å velge retten eller sende den til handlelista.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { visModal } from "../kjerne/modal.js";
import { toast } from "../kjerne/toast.js";
import { varsle } from "../kjerne/lager.js";
import { UKEDAGER } from "../kjerne/dato.js";
import { finnOppskrift, skaler } from "../data/oppskrifter.js";
import { settMiddag, dagerSidenSist, antallGanger } from "./middag.js";
import { leggOppskrift } from "./handleliste.js";

export function apneOppskrift(rettId, dag = null, nokkel = undefined) {
  const o = finnOppskrift(rettId);
  if (!o) return;

  let porsjoner = o.base;

  const antallTekst = el("span", { class: "ant" }, `${porsjoner} porsjoner`);
  const ingListe = el("ul", { class: "ing-liste" });
  const fremListe = el("ol", { class: "frem" });

  function tegn() {
    antallTekst.textContent = `${porsjoner} porsjoner`;
    ingListe.innerHTML = o.ing
      .map(
        ([n, a, e]) =>
          `<li><span>${esc(n)}</span><span class="m">${skaler(a, o.base, porsjoner)} ${esc(e)}</span></li>`,
      )
      .join("");
    fremListe.innerHTML = o.frem.map((s) => `<li>${esc(s)}</li>`).join("");
  }

  const minus = el("button", { "aria-label": "Færre porsjoner" }, "−");
  const pluss = el("button", { "aria-label": "Flere porsjoner" }, "＋");
  minus.addEventListener("click", () => {
    if (porsjoner > 1) porsjoner--;
    tegn();
  });
  pluss.addEventListener("click", () => {
    if (porsjoner < 12) porsjoner++;
    tegn();
  });

  const dagVelger = el("select", { class: "dagvelg" });
  dagVelger.innerHTML = UKEDAGER.map(
    (d, i) => `<option value="${i}" ${i === dag ? "selected" : ""}>${d}</option>`,
  ).join("");

  const siden = dagerSidenSist(o.id);
  const ganger = antallGanger(o.id);
  const historikk =
    siden === null
      ? "Aldri servert før 🆕"
      : `Sist servert for ${siden} ${siden === 1 ? "dag" : "dager"} siden · ${ganger} ${ganger === 1 ? "gang" : "ganger"} totalt`;

  visModal({
    emoji: o.em,
    tittel: o.navn,
    meta: `⏱️ ${o.tid} min ${o.sunn ? '· <span class="merkelapp sunn">🥗 sunn</span>' : ""}`,
    innhold: (lukk) => {
      const kropp = el("div");
      kropp.append(el("div", { class: "porsjon" }, [minus, antallTekst, pluss]));
      kropp.append(el("div", { class: "historikk-linje" }, historikk));
      kropp.append(el("h4", {}, "Ingredienser"), ingListe);
      kropp.append(el("h4", {}, "Fremgangsmåte"), fremListe);

      if (dag === null) {
        kropp.append(el("h4", {}, "Legg inn på dag"), dagVelger);
      }

      const velg = el("button", { class: "btn" }, "✓ Velg denne");
      velg.addEventListener("click", () => {
        const maalDag = dag !== null ? dag : +dagVelger.value;
        settMiddag(maalDag, o.id, nokkel);
        varsle("middag");
        lukk();
        toast(`${o.navn} satt til ${UKEDAGER[maalDag]} ✓`);
      });

      const handle = el("button", { class: "btn amber" }, "🛒 Til handleliste");
      handle.addEventListener("click", () => {
        leggOppskrift(o, porsjoner);
        varsle("handle");
        toast("Lagt i handleliste 🛒");
      });

      kropp.append(el("div", { class: "modal-knapper" }, [velg, handle]));
      return kropp;
    },
  });

  tegn();
}
