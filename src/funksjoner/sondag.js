/* ============================================================
   Søndagsplanlegging – en veiviser som gjør neste uke klar.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { visModal } from "../kjerne/modal.js";
import { toast } from "../kjerne/toast.js";
import { hentData, lagre, varsle } from "../kjerne/lager.js";
import { UKEDAGER, UKEDAG_KORT, ukedagIndeks } from "../kjerne/dato.js";
import {
  denneUka,
  forskyvUke,
  ukenummer,
  nokkelensDatoer,
  lesTransport,
  settTransport,
  lesBeskjed,
  settBeskjed,
} from "../kjerne/uker.js";
import { gaaTil } from "../kjerne/ruter.js";
import { middagForDag } from "./middag.js";
import { settInnFaste } from "./faste.js";
import { byggFraUka } from "./handleliste.js";
import { hentKalender } from "../tjenester/ical.js";
import { visUkesrapport } from "./ukesrapport.js";

export function apneSondagsplanlegging() {
  const d = hentData();

  // Planlegger man i helga, er det neste uke man gjør klar.
  const iHelg = ukedagIndeks(new Date()) >= 5;
  const nokkel = iHelg ? forskyvUke(denneUka(), 1) : denneUka();
  const datoer = nokkelensDatoer(nokkel);
  const spenn = `${datoer[0].getDate()}.${datoer[0].getMonth() + 1}. – ${datoer[6].getDate()}.${datoer[6].getMonth() + 1}.`;

  visModal({
    emoji: "🗓️",
    tittel: "Søndagsplanlegging",
    meta: `Gjør uke ${ukenummer(nokkel)} klar (${spenn})`,
    toppFarge: "linear-gradient(135deg,var(--amber),#E0A85B)",
    innhold: (lukk) => {
      const kropp = el("div");

      /* --- 1. Middager --- */
      const mangler = [];
      for (let i = 0; i < 7; i++) if (!middagForDag(i, nokkel)) mangler.push(UKEDAGER[i]);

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
              const n = settInnFaste(nokkel);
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
          const verdi = lesTransport(type, i, nokkel);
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
            settTransport(type, i, { tid: tid.value }, nokkel);
            varsle("transport");
          });
          hvem.addEventListener("change", () => {
            settTransport(type, i, { hvem: hvem.value }, nokkel);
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
              const n = byggFraUka({ nokkel });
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
      beskjed.value = lesBeskjed(nokkel);
      beskjed.addEventListener("input", () => {
        settBeskjed(beskjed.value, nokkel);
        varsle("beskjed");
      });
      kropp.append(beskjed);

      /* --- 6. Del rapporten --- */
      kropp.append(el("h4", {}, "6. Send ut ukas plan"));
      kropp.append(
        el(
          "button",
          {
            class: "btn sek liten",
            onclick: () => {
              lukk();
              visUkesrapport(nokkel);
            },
          },
          "📋 Se ukesrapporten",
        ),
      );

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
