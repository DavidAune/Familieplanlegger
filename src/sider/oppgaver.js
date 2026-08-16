/* ============================================================
   Oppgaver og lommepenger – ett kort per oppgave, én fane per barn.
   ============================================================ */

import { el } from "../kjerne/dom.js";
import { toast } from "../kjerne/toast.js";
import { bekreft } from "../kjerne/modal.js";
import { hentData, abonner } from "../kjerne/lager.js";
import { barnMedOppgaver } from "../kjerne/familie.js";
import { gaaTil } from "../kjerne/ruter.js";
import {
  antallFor,
  registrer,
  sumFor,
  nullstillFor,
  leggOppgave,
  slettOppgave,
} from "../funksjoner/oppgaver.js";

export function tegn(rot) {
  const barna = barnMedOppgaver();
  if (!barna.length) {
    rot.append(
      el("div", { class: "kort polstret" }, [
        el("h2", {}, "Ingen barn med oppgaver"),
        el(
          "p",
          {},
          "Ingen av barna er satt opp med egne oppgaver. Huk av «Har egne oppgaver og rydding» under Familie.",
        ),
        el("button", { class: "btn", onclick: () => gaaTil("familie") }, "Gå til Familie"),
      ]),
    );
    return;
  }

  let aktivtBarn = barna[0].id;

  const barneFaner = el("div", { class: "barne-faner" });
  const topp = el("div", { class: "jos-topp" });
  const grid = el("div", { class: "oppgave-grid" });

  function tegnBarneFaner() {
    barneFaner.innerHTML = "";
    if (barna.length < 2) return;
    barna.forEach((b) => {
      const knapp = el(
        "button",
        {
          class: "barne-fane" + (b.id === aktivtBarn ? " aktiv" : ""),
          style: b.id === aktivtBarn ? { borderColor: b.farge, color: b.farge } : null,
        },
        `${b.emoji} ${b.navn}`,
      );
      knapp.addEventListener("click", () => {
        aktivtBarn = b.id;
        tegnAlt();
      });
      barneFaner.append(knapp);
    });
  }

  function tegnTopp() {
    const b = barna.find((x) => x.id === aktivtBarn);
    topp.innerHTML = "";
    topp.append(
      el("div", { class: "avatar", style: { background: b.farge } }, b.emoji),
      el("div", {}, [
        el("h2", {}, `${b.navn}s oppgaver`),
        el(
          "p",
          { class: "jos-hjelp" },
          "Trykk på en oppgave hver gang den er gjort 👍 (kan gjøres flere ganger)",
        ),
      ]),
      el("div", { class: "sparegris" }, [
        el("div", { class: "em" }, "🐷"),
        el("div", { class: "bel" }, `${sumFor(b.id)} kr`),
        el("div", { class: "lab" }, "Opptjent"),
      ]),
    );
  }

  function tegnOppgaver() {
    const d = hentData();
    grid.innerHTML = "";
    if (!d.oppgaver.length) {
      grid.append(el("div", { class: "tom-tilstand" }, "Ingen oppgaver ennå – legg til en under."));
      return;
    }
    d.oppgaver.forEach((o) => {
      const n = antallFor(aktivtBarn, o.id);
      const kort = el("div", { class: "oppgave" + (n > 0 ? " gjort" : "") });

      const minus = el("button", { class: "minus", title: "Trekk fra" }, "−");
      minus.addEventListener("click", (ev) => {
        ev.stopPropagation();
        registrer(aktivtBarn, o.id, -1);
        tegnOppgaver();
        tegnTopp();
      });

      const slett = el("button", { class: "slett", title: "Slett oppgave" }, "🗑️");
      slett.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        if (!(await bekreft(`Slette oppgaven «${o.navn}»?`, { ok: "Slett", farlig: true }))) return;
        slettOppgave(o.id);
        tegnOppgaver();
        tegnTopp();
      });

      kort.append(
        el("div", { class: "boks" }, n > 0 ? "×" + n : ""),
        el("div", { class: "navn" }, [
          document.createTextNode(o.navn),
          el("div", { class: "liten" }, `${o.kr} kr per gang`),
        ]),
        el("div", { class: "hoyre" }, [
          el("div", { class: "kr" }, `${n * o.kr} kr`),
          minus,
          slett,
        ]),
      );

      kort.addEventListener("click", () => {
        registrer(aktivtBarn, o.id, 1);
        tegnOppgaver();
        tegnTopp();
      });

      grid.append(kort);
    });
  }

  /* ---------- Legg til / nullstill ---------- */
  const nyNavn = el("input", { placeholder: "Ny oppgave (f.eks. Vanne blomster)" });
  const nyKr = el("input", { type: "number", min: "0", placeholder: "kr", style: { maxWidth: "90px", flex: "0 0 90px" } });

  const bunn = el("div", { class: "side-topp", style: { marginTop: "18px" } }, [
    el("div", { class: "legg-rad", style: { margin: "0", flex: "1", maxWidth: "520px" } }, [
      nyNavn,
      nyKr,
      el(
        "button",
        {
          onclick: () => {
            const navn = nyNavn.value.trim();
            const kr = parseInt(nyKr.value, 10);
            if (!navn || Number.isNaN(kr)) {
              toast("Skriv navn og beløp");
              return;
            }
            leggOppgave(navn, kr);
            nyNavn.value = "";
            nyKr.value = "";
            tegnOppgaver();
          },
        },
        "Legg til",
      ),
    ]),
    el(
      "button",
      {
        class: "btn rod",
        onclick: async () => {
          const b = barna.find((x) => x.id === aktivtBarn);
          const sum = sumFor(aktivtBarn);
          if (
            !(await bekreft(
              `Nullstille opptjeningen til ${b.navn}? ${sum} kr regnes som utbetalt, og alle antall settes til 0.`,
              { ok: "Nullstill", farlig: true },
            ))
          )
            return;
          nullstillFor(aktivtBarn);
          tegnAlt();
          toast(`${sum} kr utbetalt – teller nullstilt ↺`);
        },
      },
      "💸 Utbetalt / nullstill",
    ),
  ]);

  /* ---------- Oversikt over alle barn ---------- */
  const oversikt = el("div", { class: "kort polstret", style: { marginTop: "18px" } });

  function tegnOversikt() {
    oversikt.innerHTML = "";
    if (barna.length < 2) {
      oversikt.classList.add("skjult");
      return;
    }
    oversikt.classList.remove("skjult");
    oversikt.append(el("p", { class: "seksjon-tittel" }, "🐷 Opptjent akkurat nå"));
    barna.forEach((b) => {
      oversikt.append(
        el("div", { class: "liste-rad" }, [
          el("span", { class: "t" }, `${b.emoji} ${b.navn}`),
          el("span", { style: { fontWeight: "800", color: "var(--skog)" } }, `${sumFor(b.id)} kr`),
        ]),
      );
    });
  }

  function tegnAlt() {
    tegnBarneFaner();
    tegnTopp();
    tegnOppgaver();
    tegnOversikt();
  }

  rot.append(barneFaner, topp, grid, bunn, oversikt);
  tegnAlt();

  const avslutt = abonner((_, grunn) => {
    if (["erstattet", "nullstilt", "annen-fane", "rydding"].includes(grunn)) tegnAlt();
  });

  return () => avslutt();
}
