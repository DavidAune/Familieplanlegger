/* ============================================================
   Ukesrapport – en oppsummering av uka som kan leses høyt rundt
   middagsbordet, skrives ut og henges på kjøleskapet, eller deles
   i en melding.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { visModal } from "../kjerne/modal.js";
import { toast } from "../kjerne/toast.js";
import { hentData } from "../kjerne/lager.js";
import { UKEDAGER, hhmm, ymd } from "../kjerne/dato.js";
import {
  medlemmer,
  erHjemme,
  dagStatus,
  eventsForDag,
  erFotball,
  bursdagerForDag,
  alderPaa,
} from "../kjerne/familie.js";
import {
  aktivUke,
  denneUka,
  forskyvUke,
  ukenummer,
  nokkelensDatoer,
  lesCelle,
  lesTransport,
  lesBeskjed,
} from "../kjerne/uker.js";
import { middagForDag } from "./middag.js";
import { finnOppskrift } from "../data/oppskrifter.js";

/**
 * Setter sammen rapporten for en uke.
 * Returnerer { nokkel, ukenr, spenn, beskjed, dager:[…], bursdager:[…] }
 */
export function lagRapport(nokkel = aktivUke()) {
  const datoer = nokkelensDatoer(nokkel);
  const d = hentData();

  const dager = datoer.map((dato, i) => {
    const innslag = [];

    medlemmer()
      .filter((m) => m.visIUkeplan !== false)
      .forEach((m) => {
        const hjemme = !m.samvaer?.aktiv || erHjemme(m, dato);
        const deler = [];

        if (!hjemme) deler.push("til mor");

        if (hjemme) {
          const st = dagStatus(m, dato);
          if (st?.fri) deler.push(st.tekst.toLowerCase());
        }

        if (d.kalender.medlemId === m.id) {
          eventsForDag(dato).forEach((e) =>
            deler.push(`${hhmm(e.start)} ${erFotball(e.tittel) ? "⚽ " : ""}${e.tittel}`),
          );
        }

        lesCelle(m.id, i, nokkel).forEach((e) => {
          if (e.tekst) deler.push((e.tid ? e.tid + " " : "") + e.tekst);
        });

        if (deler.length) innslag.push({ navn: m.navn, emoji: m.emoji, farge: m.farge, deler });
      });

    const ute = lesCelle("uteaktiviteter", i, nokkel)
      .filter((e) => e.tekst)
      .map((e) => (e.tid ? e.tid + " " : "") + e.tekst);

    const transport = [];
    if (i < 5) {
      const lev = lesTransport("levering", i, nokkel);
      const hen = lesTransport("henting", i, nokkel);
      if (lev.tid || lev.hvem) transport.push(`Lever ${lev.tid || ""} ${lev.hvem || ""}`.trim());
      if (hen.tid || hen.hvem) transport.push(`Henter ${hen.tid || ""} ${hen.hvem || ""}`.trim());
    }

    const rettId = middagForDag(i, nokkel);
    const rett = rettId ? finnOppskrift(rettId) : null;

    return {
      dag: UKEDAGER[i],
      dato,
      erIdag: ymd(dato) === ymd(new Date()),
      middag: rett ? `${rett.em} ${rett.navn}` : rettId || null,
      innslag,
      ute,
      transport,
      bursdager: bursdagerForDag(dato).map((b) => {
        const alder = alderPaa(b, dato);
        return `${b.navn}${alder ? ` fyller ${alder} år` : " har bursdag"}`;
      }),
    };
  });

  return {
    nokkel,
    ukenr: ukenummer(nokkel),
    spenn: `${datoer[0].getDate()}.${datoer[0].getMonth() + 1}. – ${datoer[6].getDate()}.${
      datoer[6].getMonth() + 1
    }.`,
    beskjed: lesBeskjed(nokkel),
    dager,
    manglerMiddag: dager.filter((x) => !x.middag).map((x) => x.dag),
  };
}

/** Rapporten som ren tekst – til melding eller e-post. */
export function rapportSomTekst(nokkel = aktivUke()) {
  const r = lagRapport(nokkel);
  const linjer = [`📅 Uke ${r.ukenr} (${r.spenn})`];

  if (r.beskjed?.trim()) linjer.push("", "💬 " + r.beskjed.trim());

  r.dager.forEach((dag) => {
    const har = dag.innslag.length || dag.ute.length || dag.middag || dag.bursdager.length;
    if (!har) return;

    linjer.push("", `${dag.dag.toUpperCase()} ${dag.dato.getDate()}.${dag.dato.getMonth() + 1}.`);
    dag.bursdager.forEach((b) => linjer.push(`  🎂 ${b}`));
    dag.innslag.forEach((i) => linjer.push(`  ${i.emoji} ${i.navn}: ${i.deler.join(", ")}`));
    if (dag.transport.length) linjer.push(`  🚗 ${dag.transport.join(" · ")}`);
    if (dag.ute.length) linjer.push(`  🌳 ${dag.ute.join(", ")}`);
    if (dag.middag) linjer.push(`  🍽️ ${dag.middag}`);
  });

  if (r.manglerMiddag.length) {
    linjer.push("", `⚠️ Mangler middag: ${r.manglerMiddag.join(", ")}`);
  }

  return linjer.join("\n");
}

/** Viser rapporten i en dialog, med mulighet for å dele eller skrive ut. */
export function visUkesrapport(nokkel = aktivUke()) {
  const r = lagRapport(nokkel);

  visModal({
    emoji: "📋",
    tittel: `Ukesrapport – uke ${r.ukenr}`,
    meta: r.spenn,
    bredde: "620px",
    innhold: () => {
      const kropp = el("div", { class: "ukesrapport" });

      if (r.beskjed?.trim()) {
        kropp.append(el("div", { class: "rapport-beskjed" }, "💬 " + r.beskjed.trim()));
      }

      let noeSomHelst = false;

      r.dager.forEach((dag) => {
        const har = dag.innslag.length || dag.ute.length || dag.middag || dag.bursdager.length;
        if (!har) return;
        noeSomHelst = true;

        const boks = el("div", { class: "rapport-dag" + (dag.erIdag ? " idag" : "") });
        boks.append(
          el("div", { class: "rapport-dagnavn" }, [
            el("span", {}, dag.dag),
            el("span", { class: "rapport-dato" }, `${dag.dato.getDate()}.${dag.dato.getMonth() + 1}.`),
          ]),
        );

        const inn = el("div", { class: "rapport-innhold" });

        dag.bursdager.forEach((b) =>
          inn.append(el("div", { class: "rapport-linje bursdag" }, "🎂 " + b)),
        );

        dag.innslag.forEach((i) => {
          inn.append(
            el("div", { class: "rapport-linje" }, [
              el("span", { class: "rapport-navn", style: { color: i.farge } }, `${i.emoji} ${i.navn}`),
              el("span", {}, i.deler.join(", ")),
            ]),
          );
        });

        if (dag.transport.length)
          inn.append(el("div", { class: "rapport-linje svak" }, "🚗 " + dag.transport.join(" · ")));
        if (dag.ute.length)
          inn.append(el("div", { class: "rapport-linje svak" }, "🌳 " + dag.ute.join(", ")));
        if (dag.middag)
          inn.append(el("div", { class: "rapport-linje middag" }, "🍽️ " + dag.middag));

        boks.append(inn);
        kropp.append(boks);
      });

      if (!noeSomHelst) {
        kropp.append(
          el("div", { class: "tom-tilstand" }, "Det er ingenting lagt inn i denne uka ennå."),
        );
      }

      if (r.manglerMiddag.length) {
        kropp.append(
          el(
            "div",
            { class: "rapport-mangler" },
            `⚠️ Mangler middag: ${r.manglerMiddag.join(", ")}`,
          ),
        );
      }

      const del = el("button", { class: "btn" }, "📤 Del rapporten");
      del.addEventListener("click", async () => {
        const tekst = rapportSomTekst(nokkel);
        if (navigator.share) {
          try {
            await navigator.share({ title: `Uke ${r.ukenr}`, text: tekst });
            return;
          } catch (e) {
            /* brukeren avbrøt – prøv utklippstavla */
          }
        }
        try {
          await navigator.clipboard.writeText(tekst);
          toast("Rapporten er kopiert 📋");
        } catch (e) {
          toast("Klarte ikke kopiere rapporten");
        }
      });

      const skrivUt = el("button", { class: "btn sek" }, "🖨️ Skriv ut");
      skrivUt.addEventListener("click", () => window.print());

      kropp.append(el("div", { class: "modal-knapper" }, [del, skrivUt]));
      return kropp;
    },
  });
}

/** Rapporten for uka som kommer – brukes fra søndagsplanleggingen. */
export function visNesteUkesrapport() {
  visUkesrapport(forskyvUke(denneUka(), 1));
}
