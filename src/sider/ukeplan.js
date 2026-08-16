/* ============================================================
   Ukeplan – tabellen over uka, sidespalte med moduler og
   minirutenett med hjemmeoppgaver og pakkelister.
   ============================================================ */

import { el, esc, $, autoHoyde } from "../kjerne/dom.js";
import { toast } from "../kjerne/toast.js";
import { hentData, lagreStille, abonner } from "../kjerne/lager.js";
import { UKEDAGER, UKEDAG_KORT, idag, hhmm, erSammeDag } from "../kjerne/dato.js";
import {
  ukeplanRader,
  erHjemme,
  erUnntak,
  dagStatus,
  eventsForDag,
  erFotball,
  bursdagerForDag,
  alderPaa,
} from "../kjerne/familie.js";
import {
  aktivUke,
  denneUka,
  nokkelensDatoer,
  lesCelle,
  lesTransport,
  lesBeskjed,
  settBeskjed,
} from "../kjerne/uker.js";
import { lagUkevelger } from "../ui/ukevelger.js";
import { apneCelle } from "../funksjoner/celleeditor.js";
import { apneEvent } from "../funksjoner/eventmodal.js";
import { apneOppskrift } from "../funksjoner/oppskriftmodal.js";
import { middagForDag } from "../funksjoner/middag.js";
import { settInnFaste } from "../funksjoner/faste.js";
import { visUkesrapport } from "../funksjoner/ukesrapport.js";
import { settOppDrag, brukRekkefolge } from "../funksjoner/moduler.js";
import { hentKalender } from "../tjenester/ical.js";
import { hentDagsvarsel } from "../tjenester/vaer.js";
import { gaaTil } from "../kjerne/ruter.js";
import { finnOppskrift } from "../data/oppskrifter.js";
import { lagHuskeliste, lagBussboks, lagByvaer, lagBildeplan } from "../ui/moduler-ui.js";
import { lagHjemmeliste, lagPakkeliste } from "../ui/lister-ui.js";

export function tegn(rot) {
  const data = hentData();
  let nokkel = aktivUke();
  let datoer = nokkelensDatoer(nokkel);
  const iDag = idag();

  /** Er uka vi ser på inneværende uke? Da markeres «i dag». */
  const viserDenneUka = () => nokkel === denneUka();

  /* ---------- Fokus og beskjed ---------- */
  const fokusFelt = el("textarea", { rows: "1", placeholder: "Hva er det viktigste i dag?" });
  fokusFelt.value = data.fokus || "";
  fokusFelt.addEventListener("input", () => {
    lagreStille((d) => (d.fokus = fokusFelt.value));
    autoHoyde(fokusFelt);
  });

  const beskjedFelt = el("textarea", { rows: "1", placeholder: "Skriv en beskjed alle bør se …" });
  beskjedFelt.value = lesBeskjed(nokkel);
  beskjedFelt.addEventListener("input", () => {
    settBeskjed(beskjedFelt.value, nokkel);
    autoHoyde(beskjedFelt);
  });

  const fokusrad = el("div", { class: "fokusrad" }, [
    el("div", { class: "fokusboks fokus" }, [el("label", {}, "⭐ Dagens fokus"), fokusFelt]),
    el("div", { class: "fokusboks beskjed" }, [
      el("label", {}, "💬 Ukens beskjed til familien"),
      beskjedFelt,
    ]),
  ]);

  /* ---------- Verktøylinje ---------- */
  /* ---------- Ukevelger ---------- */
  const ukevelger = lagUkevelger((nyNokkel) => {
    nokkel = nyNokkel;
    datoer = nokkelensDatoer(nokkel);
    beskjedFelt.value = lesBeskjed(nokkel);
    autoHoyde(beskjedFelt);
    tegnTabell();
  });

  const verktoy = el("div", { class: "uke-verktoy" }, [
    el(
      "button",
      {
        class: "btn sek liten",
        onclick: () => {
          const n = settInnFaste(nokkel);
          tegnTabell();
          toast(n ? `La inn ${n} faste aktiviteter ✓` : "Ingenting nytt å legge inn");
        },
      },
      "➕ Sett inn faste aktiviteter",
    ),
    el(
      "button",
      {
        class: "btn sek liten",
        onclick: async () => {
          if (!(hentData().kalender.url || "").trim()) {
            toast("Legg inn kalender-URL under Innstillinger først");
            gaaTil("innstillinger");
            return;
          }
          toast("Henter kalender …");
          try {
            const ev = await hentKalender();
            tegnTabell();
            toast(`Kalender oppdatert – ${ev.length} arrangementer ✓`);
          } catch (e) {
            toast("Henting feilet: " + e.message);
          }
        },
      },
      "🔄 Oppdater kalender",
    ),
    el(
      "button",
      { class: "btn sek liten", onclick: () => visUkesrapport(nokkel) },
      "📋 Ukesrapport",
    ),
    el(
      "span",
      { class: "hjelp", style: { margin: "0" } },
      "Trykk på en rute for å skrive og velge klokkeslett. Dra ⠿ for å flytte moduler.",
    ),
  ]);

  /* ---------- Tabellen ---------- */
  const tabell = el("table", { class: "uketabell" });
  const tabellRamme = el("div", { class: "tabell-ramme" }, tabell);

  function cellHtml(radKey, dag) {
    const arr = lesCelle(radKey, dag, nokkel);
    if (!arr.length) return `<span class="celle-tom">＋</span>`;
    return arr
      .map(
        (e) =>
          `<span class="oppf">${e.tid ? `<span class="tid">${esc(e.tid)}</span>` : ""}${esc(
            e.tekst,
          )}</span>`,
      )
      .join("");
  }

  function transportHtml(radKey, dag) {
    if (dag >= 5) return `<span class="celle-dod">–</span>`;
    const h = lesTransport(radKey, dag, nokkel);
    if (!h.hvem && !h.tid) return `<span class="celle-tom">＋</span>`;
    return `<span class="oppf">${h.tid ? `<span class="tid">${esc(h.tid)}</span>` : ""}${esc(
      h.hvem || "",
    )}</span>`;
  }

  function naaTag(dato) {
    const d = new Date();
    if (dato.toDateString() === d.toDateString()) return '<span class="naa-tag">I dag</span>';
    d.setDate(d.getDate() + 1);
    if (dato.toDateString() === d.toDateString())
      return '<span class="imorgen-tag">I morgen</span>';
    return "";
  }

  function medlemHtml(m, dag) {
    const d = hentData();
    const dato = datoer[dag];
    let ut = "";

    const hjemme = !m.samvaer?.aktiv || erHjemme(m, dato);
    if (m.samvaer?.aktiv && !hjemme)
      ut += `<span class="merkelapp mor">til mor${erUnntak(m, dato) ? " ✎" : ""}</span>`;
    else if (m.samvaer?.aktiv && erUnntak(m, dato))
      ut += `<span class="merkelapp hjemme">hjemme ✎</span>`;

    if (hjemme) {
      const st = dagStatus(m, dato);
      if (st)
        ut += st.fri
          ? `<span class="merkelapp fri">${esc(st.tekst)}</span>`
          : `<span class="merkelapp skole">${esc(st.tekst)}</span>`;
    }

    if (d.kalender.medlemId === m.id) {
      eventsForDag(dato).forEach((e) => {
        const fot = erFotball(e.tittel) ? "⚽ " : "";
        const tag =
          e.kilde === "spond"
            ? '<span class="spond-tag">SPOND</span>'
            : '<span class="kal-tag">KALENDER</span>';
        ut += `<span class="evt" data-uid="${esc(e.uid)}">${fot}<span class="tid">${hhmm(
          e.start,
        )}</span>${esc(e.tittel)}${e.sted ? " – " + esc(e.sted) : ""}${tag}${naaTag(dato)}</span>`;
      });
    }

    lesCelle(m.id, dag, nokkel).forEach((e) => {
      ut += `<span class="oppf">${e.tid ? `<span class="tid">${esc(e.tid)}</span>` : ""}${esc(
        e.tekst,
      )}</span>`;
    });

    bursdagerForDag(dato).forEach((b) => {
      if (b.medlemId === m.id) {
        const alder = alderPaa(b, dato);
        ut += `<span class="bursdag-merke">🎂 ${alder ? alder + " år" : "Bursdag"}</span>`;
      }
    });

    return ut || `<span class="celle-tom">＋</span>`;
  }

  function tegnTabell() {
    datoer = nokkelensDatoer(nokkel);
    const rader = ukeplanRader();
    const denne = viserDenneUka();

    let html = "<thead><tr><th class='radnavn'></th>";
    UKEDAGER.forEach((_, i) => {
      html += `<th class="${denne && i === iDag ? "idag" : ""}"><span class="ukedag">${
        UKEDAG_KORT[i]
      }</span><span class="dnum">${datoer[i].getDate()}.${datoer[i].getMonth() + 1}</span></th>`;
    });
    html += "</tr></thead><tbody>";

    rader.forEach((rad) => {
      const kant = rad.farge ? ` style="border-left:4px solid ${esc(rad.farge)}"` : "";
      html += `<tr><td class="radnavn"${kant}>${esc(rad.navn)}</td>`;
      for (let i = 0; i < 7; i++) {
        const k = denne && i === iDag ? " idag-col" : "";
        if (rad.type === "vaer") {
          html += `<td class="${k}"><div class="vaer-celle" data-vaer="${i}"><div class="vaer-meta">…</div></div></td>`;
        } else if (rad.type === "middag") {
          html += `<td class="middag-celle${k}" data-middag="${i}"></td>`;
        } else if (rad.type === "transport") {
          html +=
            i >= 5
              ? `<td class="${k}"><div class="celle-dod">–</div></td>`
              : `<td class="${k}"><button class="cellebtn" data-rad="${rad.key}" data-dag="${i}">${transportHtml(
                  rad.key,
                  i,
                )}</button></td>`;
        } else {
          const inn =
            rad.type === "medlem" ? medlemHtml(rad.medlem, i) : cellHtml(rad.key, i);
          html += `<td class="${k}"><button class="cellebtn" data-rad="${rad.key}" data-dag="${i}">${inn}</button></td>`;
        }
      }
      html += "</tr>";
    });

    html += "</tbody>";
    tabell.innerHTML = html;

    for (let i = 0; i < 7; i++) tegnMiddagcelle(i);
    hentOgVisVaer();
  }

  function tegnMiddagcelle(i) {
    const celle = tabell.querySelector(`[data-middag="${i}"]`);
    if (!celle) return;
    const valgt = middagForDag(i, nokkel);
    if (!valgt) {
      celle.innerHTML = `<span class="mangler">mangler</span>`;
      return;
    }
    const o = finnOppskrift(valgt);
    const navn = o ? `${o.em} ${o.navn}` : valgt;
    const knapp = el("button", { class: "lenke" }, navn);
    knapp.addEventListener("click", () => (o ? apneOppskrift(valgt, i, nokkel) : gaaTil("middager")));
    celle.innerHTML = "";
    celle.append(knapp);
  }

  async function hentOgVisVaer() {
    const celler = tabell.querySelectorAll("[data-vaer]");
    if (!celler.length) return;
    // Værvarselet gjelder bare de nærmeste dagene, så det vises
    // kun for inneværende uke.
    if (!viserDenneUka()) {
      celler.forEach((celle) => {
        celle.innerHTML = `<div class="vaer-meta">–</div>`;
      });
      return;
    }
    try {
      const varsel = await hentDagsvarsel(7 - iDag);
      varsel.forEach((v, off) => {
        const kol = iDag + off;
        const celle = tabell.querySelector(`[data-vaer="${kol}"]`);
        if (!celle || !v) return;
        celle.innerHTML = `<div class="vaer-emoji">${v.emoji}</div><div class="vaer-temp">${
          v.temp
        }°</div><div class="vaer-meta">${
          v.nedbor != null ? v.nedbor + " mm · " : ""
        }${v.vind} m/s</div><div class="vaer-tekst">${esc(v.tekst)}</div>`;
      });
    } catch (e) {
      celler.forEach((celle) => {
        celle.innerHTML = `<div class="vaer-emoji">🌡️</div><div class="vaer-meta">Vær ikke<br>tilgjengelig</div>`;
      });
    }
  }

  tabell.addEventListener("click", (ev) => {
    const evt = ev.target.closest(".evt");
    if (evt) {
      apneEvent(evt.dataset.uid);
      return;
    }
    const knapp = ev.target.closest(".cellebtn");
    if (!knapp) return;
    apneCelle(knapp.dataset.rad, +knapp.dataset.dag, {
      dato: datoer[+knapp.dataset.dag],
      nokkel,
      vedEndring: tegnTabell,
    });
  });

  /* ---------- Sidespalte ---------- */
  const sidespalte = el("div", { class: "hoyrekol" });
  sidespalte.append(lagHuskeliste(), lagBussboks(), lagByvaer(), lagBildeplan());

  const ukeplanRamme = el("div", { class: "ukeplan-wrap" }, [tabellRamme, sidespalte]);

  /* ---------- Minirutenett ---------- */
  const mini = el("div", { class: "mini-grid" });
  mini.append(lagHjemmeliste(), lagPakkeliste());

  rot.append(ukevelger.element, fokusrad, verktoy, ukeplanRamme, mini);

  tegnTabell();
  brukRekkefolge(sidespalte, "modulSidebar");
  brukRekkefolge(mini, "modulMini");
  settOppDrag(sidespalte, "modulSidebar");
  settOppDrag(mini, "modulMini");

  setTimeout(() => {
    autoHoyde(fokusFelt);
    autoHoyde(beskjedFelt);
  }, 0);

  const avslutt = abonner((_, grunn) => {
    if (["celle", "faste", "middag", "kalender", "transport", "erstattet", "nullstilt", "annen-fane"].includes(grunn))
      tegnTabell();
    if (grunn === "beskjed") beskjedFelt.value = lesBeskjed(nokkel);
  });

  return () => avslutt();
}
