/* ============================================================
   Rydding – oppskrift på å rydde rommet, med frist og belønning.
   ============================================================ */

import { el } from "../kjerne/dom.js";
import { toast } from "../kjerne/toast.js";
import { bekreft } from "../kjerne/modal.js";
import { hentData, abonner, varsle } from "../kjerne/lager.js";
import { barn } from "../kjerne/familie.js";
import { erOddetallsuke, langDato, dagerMellom } from "../kjerne/dato.js";
import { gaaTil } from "../kjerne/ruter.js";
import {
  RYDDE_STEG,
  ryddeFor,
  settSteg,
  nullstillSteg,
  nesteRyddeFrist,
  fullforRydding,
} from "../funksjoner/oppgaver.js";

export function tegn(rot) {
  const barna = barn();
  if (!barna.length) {
    rot.append(
      el("div", { class: "kort polstret" }, [
        el("h2", {}, "Ingen barn er registrert"),
        el("p", {}, "Legg til et familiemedlem med rollen «barn» under Innstillinger."),
        el("button", { class: "btn", onclick: () => gaaTil("innstillinger") }, "Gå til innstillinger"),
      ]),
    );
    return;
  }

  let aktivtBarn = barna[0].id;

  const barneFaner = el("div", { class: "barne-faner" });
  const topp = el("div", { class: "jos-topp" });
  const infoRad = el("div", { class: "rydde-info" });
  const stegListe = el("ol", { class: "rydde-steg" });
  const statusTekst = el("span", { style: { fontWeight: "800", color: "var(--skog)" } });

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
    const belop = hentData().innst.ryddeBelonning ?? 25;
    topp.innerHTML = "";
    topp.append(
      el("div", { class: "avatar", style: { background: b.farge } }, "🧹"),
      el("div", {}, [
        el("h2", {}, "Oppskrift på rydding av rommet"),
        el(
          "p",
          { class: "jos-hjelp" },
          `Trykk deg gjennom stegene. Klar innen fristen = ${belop} kr 🎉`,
        ),
      ]),
    );
  }

  function tegnInfo() {
    const belop = hentData().innst.ryddeBelonning ?? 25;
    const frist = nesteRyddeFrist();
    const denneUka = erOddetallsuke(new Date());
    const dagerIgjen = frist ? dagerMellom(new Date(), frist) : null;

    infoRad.innerHTML = "";
    infoRad.append(
      el("div", { class: "ib frist" + (denneUka ? " denne" : "") }, [
        el(
          "div",
          { class: "lab" },
          denneUka ? "Frist DENNE uka (oddetallsuke)" : "Neste frist",
        ),
        el("div", { class: "stor" }, frist ? langDato(frist) : "–"),
        dagerIgjen != null
          ? el(
              "div",
              { class: "lab" },
              dagerIgjen === 0 ? "I dag!" : `om ${dagerIgjen} ${dagerIgjen === 1 ? "dag" : "dager"}`,
            )
          : null,
      ]),
      el("div", { class: "ib pengar" }, [
        el("div", { class: "lab" }, "Belønning"),
        el("div", { class: "stor" }, `${belop} kr`),
      ]),
    );
  }

  function tegnSteg() {
    const r = ryddeFor(aktivtBarn);
    stegListe.innerHTML = "";
    RYDDE_STEG.forEach((tekst, i) => {
      const li = el("li", { class: r.steg[i] ? "ok" : "" }, tekst);
      li.addEventListener("click", () => {
        settSteg(aktivtBarn, i, !r.steg[i]);
        tegnSteg();
      });
      stegListe.append(li);
    });

    const gjort = r.steg.filter(Boolean).length;
    statusTekst.textContent = r.steg.every(Boolean)
      ? "Alle steg er gjort! 🎉"
      : `${gjort} av ${RYDDE_STEG.length} steg gjort`;
  }

  const bunn = el("div", { class: "rydde-bunn" }, [
    el(
      "button",
      {
        class: "btn",
        onclick: async () => {
          const r = ryddeFor(aktivtBarn);
          if (!r.steg.every(Boolean)) {
            if (
              !(await bekreft("Ikke alle steg er huket av. Marker som ferdig likevel?", {
                ok: "Ja, ferdig",
              }))
            )
              return;
          }
          const res = fullforRydding(aktivtBarn);
          tegnSteg();
          varsle("rydding");
          if (res.belonnet) toast(`Bra jobba! +${res.belop} kr 🐷`);
          else if (res.alleredeBelonnet) toast("Allerede belønnet denne uka ✓");
          else toast("Rom markert ryddet. (Utenfor frist – ingen belønning.)");
        },
      },
      "✅ Marker rommet som ryddet",
    ),
    el(
      "button",
      {
        class: "btn sek",
        onclick: () => {
          nullstillSteg(aktivtBarn);
          tegnSteg();
        },
      },
      "↺ Start på nytt",
    ),
    statusTekst,
  ]);

  function tegnAlt() {
    tegnBarneFaner();
    tegnTopp();
    tegnInfo();
    tegnSteg();
  }

  rot.append(barneFaner, topp, infoRad, stegListe, bunn);
  tegnAlt();

  const avslutt = abonner((_, grunn) => {
    if (["erstattet", "nullstilt", "annen-fane"].includes(grunn)) tegnAlt();
  });

  return () => avslutt();
}
