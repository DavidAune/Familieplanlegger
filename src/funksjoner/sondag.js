/* ============================================================
   Søndagsplanlegging – en veiviser som gjør neste uke klar.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { visModal } from "../kjerne/modal.js";
import { toast } from "../kjerne/toast.js";
import { hentData, lagre, varsle } from "../kjerne/lager.js";
import { UKEDAGER, UKEDAG_KORT } from "../kjerne/dato.js";
import { gaaTil } from "../kjerne/ruter.js";
import { middagForDag } from "./middag.js";
import { settInnFaste } from "./faste.js";
import { byggFraUka } from "./handleliste.js";
import { hentKalender } from "../tjenester/ical.js";

export function apneSondagsplanlegging() {
  const d = hentData();

  visModal({
    emoji: "🗓️",
    tittel: "Søndagsplanlegging",
    meta: "Gjør neste uke klar – steg for steg",
    toppFarge: "linear-gradient(135deg,var(--amber),#E0A85B)",
    innhold: (lukk) => {
      const kropp = el("div");

      /* --- 1. Middager --- */
      const mangler = [];
      for (let i = 0; i < 7; i++) if (!middagForDag(i)) mangler.push(UKEDAGER[i]);

      kropp.append(el("h4", {}, "1. Middager"));
      if (mangler.length) {
        kropp.append(
          el("p", { style: { margin: "0 0 8px" }, html: `Mangler middag: <b>${esc(mangler.join(", "))}</b>` }),
        );
        kropp.append(
          el(
            "button",
            {
              class: "btn sek liten",
              onclick: () => {
                lukk();
                gaaTil("middager");
              },
            },
            "Gå til middagsplan",
          ),
        );
      } else {
        kropp.append(
          el(
            "p",
            { style: { margin: "0", color: "var(--skog)", fontWeight: "800" } },
            "Alle dager har middag ✓",
          ),
        );
      }

      /* --- 2. Faste aktiviteter og kalender --- */
      kropp.append(el("h4", {}, "2. Faste aktiviteter & kalender"));
      const knapper = el("div", { class: "rad" });
      knapper.append(
        el(
          "button",
          {
            class: "btn sek liten",
            onclick: () => {
              const n = settInnFaste();
              varsle("faste");
              toast(n ? `La inn ${n} faste aktiviteter ✓` : "Ingenting nytt å legge inn");
            },
          },
          "➕ Sett inn faste",
        ),
      );
      knapper.append(
        el(
          "button",
          {
            class: "btn sek liten",
            onclick: async () => {
              if (!(d.kalender.url || "").trim()) {
                toast("Legg inn kalender-URL under Innstillinger");
                return;
              }
              try {
                const ev = await hentKalender();
                varsle("kalender");
                toast(`Kalender oppdatert – ${ev.length} arrangementer ✓`);
              } catch (e) {
                toast("Henting feilet: " + e.message);
              }
            },
          },
          "🔄 Oppdater kalender",
        ),
      );
      kropp.append(knapper);

      /* --- 3. Levering og henting --- */
      kropp.append(el("h4", {}, "3. Levering & henting (man–fre)"));
      const transport = el("div", { class: "sondag-henting" });
      for (let i = 0; i < 5; i++) {
        ["levering", "henting"].forEach((type, j) => {
          const verdi = d.uke[type][i] || { tid: "", hvem: "" };
          const rad = el("div", { class: "sh-rad" });
          rad.append(el("span", { class: "sh-dag" }, j === 0 ? UKEDAG_KORT[i] : ""));
          rad.append(
            el("span", { style: { fontSize: "12px", color: "var(--ink2)", width: "54px" } },
              j === 0 ? "Lev:" : "Hent:"),
          );
          const tid = el("input", { type: "time", class: "sh-tid", value: verdi.tid || "" });
          const hvem = el("select", { class: "sh-hvem" });
          hvem.innerHTML =
            `<option value="">–</option>` +
            (d.innst.hentingValg || [])
              .map((o) => `<option ${o === verdi.hvem ? "selected" : ""}>${esc(o)}</option>`)
              .join("");
          tid.addEventListener("input", () => {
            d.uke[type][i].tid = tid.value;
            lagre();
            varsle("transport");
          });
          hvem.addEventListener("change", () => {
            d.uke[type][i].hvem = hvem.value;
            lagre();
            varsle("transport");
          });
          rad.append(tid, hvem);
          transport.append(rad);
        });
      }
      kropp.append(transport);

      /* --- 4. Handleliste --- */
      kropp.append(el("h4", {}, "4. Handleliste"));
      kropp.append(
        el(
          "button",
          {
            class: "btn sek liten",
            onclick: () => {
              const n = byggFraUka();
              varsle("handle");
              toast(n ? `La til ${n} varer fra ukas middager 🛒` : "Ingen middager valgt ennå");
            },
          },
          "🛒 Lag handleliste fra uka",
        ),
      );

      /* --- 5. Ukens beskjed --- */
      kropp.append(el("h4", {}, "5. Ukens beskjed"));
      const beskjed = el("textarea", {
        style: {
          width: "100%",
          border: "1px solid var(--linje)",
          borderRadius: "10px",
          padding: "10px",
          minHeight: "60px",
        },
        placeholder: "Skriv ukens beskjed …",
      });
      beskjed.value = d.beskjed || "";
      beskjed.addEventListener("input", () => {
        d.beskjed = beskjed.value;
        lagre();
        varsle("beskjed");
      });
      kropp.append(beskjed);

      kropp.append(
        el("div", { class: "modal-knapper" }, [
          el(
            "button",
            {
              class: "btn",
              onclick: () => {
                lukk();
                toast("Neste uke er klar 🎉");
              },
            },
            "Ferdig 🎉",
          ),
        ]),
      );

      return kropp;
    },
  });
}
