/* ============================================================
   I dag – samleside som viser det familien trenger akkurat nå:
   vær, dagens plan per person, middag, henting, beskjeder og
   det som skjer i morgen.
   ============================================================ */

import { el, autoHoyde, tilfoy } from "../kjerne/dom.js";
import { hentData, lagreStille, abonner } from "../kjerne/lager.js";
import {
  UKEDAGER,
  idag,
  hhmm,
  langDato,
  isoUke,
  dagerMellom,
} from "../kjerne/dato.js";
import {
  medlemmer,
  erHjemme,
  dagStatus,
  eventsForDag,
  erFotball,
  kommendeBursdager,
  bursdagerForDag,
  alderPaa,
} from "../kjerne/familie.js";
import { denneUka, nokkelensDatoer, lesCelle, lesTransport, lesBeskjed, settBeskjed } from "../kjerne/uker.js";
import { gaaTil } from "../kjerne/ruter.js";
import { hentDagsvarsel } from "../tjenester/vaer.js";
import { middagForDag } from "../funksjoner/middag.js";
import { finnOppskrift } from "../data/oppskrifter.js";
import { apneOppskrift } from "../funksjoner/oppskriftmodal.js";
import { apneCelle } from "../funksjoner/celleeditor.js";
import { apneEvent } from "../funksjoner/eventmodal.js";
import { nesteRyddeFrist } from "../funksjoner/oppgaver.js";
import { lagHuskeliste, lagBussboks } from "../ui/moduler-ui.js";

export function tegn(rot) {
  // I dag-siden ser alltid på inneværende uke, uansett hvilken uke
  // ukeplanen står på.
  const uke = denneUka();
  const iDag = idag();
  const datoer = nokkelensDatoer(uke);
  const dagensDato = datoer[iDag];
  const imorgenIndeks = iDag < 6 ? iDag + 1 : null;

  /* ---------- Hero: dato, vær og fokus ---------- */
  const vaerBoks = el("div", { class: "hero-vaer" }, [
    el("div", { class: "hero-emoji" }, "🌡️"),
    el("div", { class: "hero-temp" }, "–"),
    el("div", { class: "hero-vaertekst" }, "henter vær …"),
  ]);

  const fokusFelt = el("textarea", { rows: "1", placeholder: "Hva er det viktigste i dag?" });
  fokusFelt.value = hentData().fokus || "";
  fokusFelt.addEventListener("input", () => {
    lagreStille((d) => (d.fokus = fokusFelt.value));
    autoHoyde(fokusFelt);
  });

  const hero = el("div", { class: "hero" }, [
    el("div", { class: "hero-venstre" }, [
      el("div", { class: "hero-dag" }, UKEDAGER[iDag]),
      el("div", { class: "hero-dato" }, `${langDato(dagensDato)} · uke ${isoUke(dagensDato)}`),
      el("div", { class: "hero-fokus" }, [el("label", {}, "⭐ Dagens fokus"), fokusFelt]),
    ]),
    vaerBoks,
  ]);

  hentDagsvarsel(2)
    .then(([idagVarsel, imorgenVarsel]) => {
      if (idagVarsel) {
        vaerBoks.innerHTML = "";
        tilfoy(
          vaerBoks,
          el("div", { class: "hero-emoji" }, idagVarsel.emoji),
          el("div", { class: "hero-temp" }, `${idagVarsel.temp}°`),
          el("div", { class: "hero-vaertekst" }, idagVarsel.tekst || ""),
          el(
            "div",
            { class: "hero-vaermeta" },
            `${idagVarsel.vind} m/s${idagVarsel.nedbor ? " · " + idagVarsel.nedbor + " mm" : ""}`,
          ),
          imorgenVarsel
            ? el(
                "div",
                { class: "hero-imorgen" },
                `I morgen: ${imorgenVarsel.emoji} ${imorgenVarsel.temp}°`,
              )
            : null,
        );
      }
    })
    .catch(() => {
      vaerBoks.innerHTML = '<div class="hero-vaertekst">Vær ikke tilgjengelig</div>';
    });

  /* ---------- Dagens plan per person ---------- */
  function personKort(dagIndeks) {
    const d = hentData();
    const dato = datoer[dagIndeks];
    const liste = el("div", { class: "plan-liste" });
    let noeSomHelst = false;

    medlemmer()
      .filter((m) => m.visIUkeplan !== false)
      .forEach((m) => {
        const hjemme = !m.samvaer?.aktiv || erHjemme(m, dato);
        const innslag = [];

        if (!hjemme) innslag.push({ type: "mor", tekst: "til mor" });

        if (hjemme) {
          const st = dagStatus(m, dato);
          if (st) innslag.push({ type: st.fri ? "fri" : "skole", tekst: st.tekst });
        }

        if (d.kalender.medlemId === m.id) {
          eventsForDag(dato).forEach((e) =>
            innslag.push({
              type: "event",
              tid: hhmm(e.start),
              tekst: (erFotball(e.tittel) ? "⚽ " : "") + e.tittel + (e.sted ? " – " + e.sted : ""),
              uid: e.uid,
            }),
          );
        }

        lesCelle(m.id, dagIndeks, uke).forEach((e) => {
          if (e.tekst) innslag.push({ type: "oppf", tid: e.tid, tekst: e.tekst });
        });

        bursdagerForDag(dato)
          .filter((b) => b.medlemId === m.id)
          .forEach((b) => {
            const alder = alderPaa(b, dato);
            innslag.push({ type: "bursdag", tekst: `🎂 Bursdag${alder ? ` – ${alder} år` : ""}` });
          });

        if (!innslag.length) return;
        noeSomHelst = true;

        const rad = el("div", { class: "plan-person" });
        rad.append(
          el("div", { class: "plan-navn", style: { borderColor: m.farge } }, [
            el("span", { class: "plan-emoji" }, m.emoji),
            document.createTextNode(m.navn),
          ]),
        );

        const innslagBoks = el("div", { class: "plan-innslag" });
        innslag.forEach((i) => {
          if (i.type === "event") {
            const e = el("button", { class: "plan-event" }, [
              el("span", { class: "tid" }, i.tid),
              document.createTextNode(i.tekst),
            ]);
            e.addEventListener("click", () => apneEvent(i.uid));
            innslagBoks.append(e);
          } else if (i.type === "mor" || i.type === "skole" || i.type === "fri") {
            innslagBoks.append(el("span", { class: "merkelapp " + i.type }, i.tekst));
          } else if (i.type === "bursdag") {
            innslagBoks.append(el("span", { class: "bursdag-merke" }, i.tekst));
          } else {
            innslagBoks.append(
              el("span", { class: "plan-oppf" }, [
                i.tid ? el("span", { class: "tid" }, i.tid) : null,
                document.createTextNode(i.tekst),
              ]),
            );
          }
        });

        rad.append(innslagBoks);

        const rediger = el("button", { class: "plan-rediger", title: "Rediger" }, "✏️");
        rediger.addEventListener("click", () =>
          apneCelle(m.id, dagIndeks, { dato, nokkel: uke, vedEndring: tegnPlan }),
        );
        rad.append(rediger);

        liste.append(rad);
      });

    if (!noeSomHelst)
      liste.append(el("div", { class: "tom-tilstand" }, "Ingen avtaler registrert. Nyt dagen 🌿"));

    return liste;
  }

  const planInnhold = el("div");
  function tegnPlan() {
    planInnhold.innerHTML = "";
    planInnhold.append(personKort(iDag));
  }
  tegnPlan();

  const planKort = el("div", { class: "kort polstret" }, [
    el("div", { class: "kort-topp" }, [
      el("p", { class: "seksjon-tittel", style: { margin: "0" } }, "👨‍👩‍👧‍👦 Dagens plan"),
      el("button", { class: "btn sek liten", onclick: () => gaaTil("ukeplan") }, "Hele uka →"),
    ]),
    planInnhold,
  ]);

  /* ---------- Middag ---------- */
  const middagKort = el("div", { class: "kort polstret" });

  function tegnMiddag() {
    middagKort.innerHTML = "";
    middagKort.append(
      el("div", { class: "kort-topp" }, [
        el("p", { class: "seksjon-tittel", style: { margin: "0" } }, "🍽️ Middag i dag"),
        el("button", { class: "btn sek liten", onclick: () => gaaTil("middager") }, "Planlegg →"),
      ]),
    );

    const id = middagForDag(iDag, uke);
    const o = id ? finnOppskrift(id) : null;

    if (o) {
      const boks = el("button", { class: "middag-stor" }, [
        el("span", { class: "em" }, o.em),
        el("span", { class: "nv" }, o.navn),
        el("span", { class: "ti" }, `⏱️ ${o.tid} min`),
      ]);
      boks.addEventListener("click", () => apneOppskrift(o.id, iDag, uke));
      middagKort.append(boks);
    } else if (id) {
      middagKort.append(el("div", { class: "middag-stor" }, el("span", { class: "nv" }, id)));
    } else {
      middagKort.append(
        el("div", { class: "tom-tilstand" }, "Ingen middag valgt for i dag ennå."),
        el(
          "button",
          { class: "btn liten", onclick: () => gaaTil("middager") },
          "Velg middag",
        ),
      );
    }

    if (imorgenIndeks !== null) {
      const imorgenId = middagForDag(imorgenIndeks, uke);
      const im = imorgenId ? finnOppskrift(imorgenId) : null;
      middagKort.append(
        el(
          "div",
          { class: "middag-imorgen" },
          im ? `I morgen: ${im.em} ${im.navn}` : "I morgen: ikke planlagt",
        ),
      );
    }
  }
  tegnMiddag();

  /* ---------- Levering og henting ---------- */
  const transportKort = el("div", { class: "kort polstret" });

  function tegnTransport() {
    const d = hentData();
    transportKort.innerHTML = "";
    transportKort.append(el("p", { class: "seksjon-tittel" }, "🚗 Levering & henting i dag"));

    if (iDag >= 5) {
      transportKort.append(el("div", { class: "tom-tilstand" }, "Helg – ingen barnehage 🎈"));
      return;
    }

    [
      ["levering", "Levering"],
      ["henting", "Henting"],
    ].forEach(([nokkel, navn]) => {
      const v = lesTransport(nokkel, iDag, uke);
      const rad = el("div", { class: "transport-rad" }, [
        el("span", { class: "transport-navn" }, navn),
        el(
          "span",
          { class: "transport-verdi" },
          v.tid || v.hvem ? `${v.tid ? v.tid + " · " : ""}${v.hvem || "–"}` : "ikke satt",
        ),
      ]);
      rad.addEventListener("click", () =>
        apneCelle(nokkel, iDag, { dato: dagensDato, nokkel: uke, vedEndring: tegnTransport }),
      );
      transportKort.append(rad);
    });
  }
  tegnTransport();

  /* ---------- Beskjed ---------- */
  const beskjedFelt = el("textarea", { rows: "2", placeholder: "Skriv en beskjed alle bør se …" });
  beskjedFelt.value = lesBeskjed(uke);
  beskjedFelt.addEventListener("input", () => {
    settBeskjed(beskjedFelt.value, uke);
    autoHoyde(beskjedFelt, 44);
  });

  const beskjedKort = el("div", { class: "kort polstret beskjed-kort" }, [
    el("p", { class: "seksjon-tittel" }, "💬 Ukens beskjed"),
    beskjedFelt,
  ]);

  /* ---------- Snarveier og statuser ---------- */
  const statusKort = el("div", { class: "kort polstret" });

  function tegnStatus() {
    const d = hentData();
    statusKort.innerHTML = "";
    statusKort.append(el("p", { class: "seksjon-tittel" }, "📋 Kort status"));

    const igjen = d.handle.filter((h) => !h.d).length;
    const handleRad = el("button", { class: "status-rad" }, [
      el("span", {}, "🛒 Handleliste"),
      el("span", { class: "status-verdi" }, igjen ? `${igjen} varer igjen` : "tom"),
    ]);
    handleRad.addEventListener("click", () => gaaTil("handleliste"));

    const huskeIgjen = d.postit.filter((p) => !p.d).length;
    const husk = el("div", { class: "status-rad" }, [
      el("span", {}, "📌 Huskeliste"),
      el("span", { class: "status-verdi" }, huskeIgjen ? `${huskeIgjen} igjen` : "alt gjort ✓"),
    ]);

    const hjemmeIgjen = d.hjemme.filter((h) => !h.d).length;
    const hjemme = el("div", { class: "status-rad" }, [
      el("span", {}, "🧦 Hjemmeoppgaver"),
      el("span", { class: "status-verdi" }, hjemmeIgjen ? `${hjemmeIgjen} igjen` : "alt gjort ✓"),
    ]);

    const frist = nesteRyddeFrist();
    const dagerTil = frist ? dagerMellom(new Date(), frist) : null;
    const rydde = el("button", { class: "status-rad" }, [
      el("span", {}, "🧹 Neste ryddefrist"),
      el(
        "span",
        { class: "status-verdi" + (dagerTil !== null && dagerTil <= 1 ? " haster" : "") },
        dagerTil === null
          ? "–"
          : dagerTil === 0
            ? "i dag!"
            : `om ${dagerTil} ${dagerTil === 1 ? "dag" : "dager"}`,
      ),
    ]);
    rydde.addEventListener("click", () => gaaTil("rydding"));

    statusKort.append(handleRad, husk, hjemme, rydde);
  }
  tegnStatus();

  /* ---------- Bursdager ---------- */
  const bursdagKort = el("div", { class: "kort polstret" });

  function tegnBursdager() {
    const kommende = kommendeBursdager(60);
    bursdagKort.innerHTML = "";
    bursdagKort.append(
      el("div", { class: "kort-topp" }, [
        el("p", { class: "seksjon-tittel", style: { margin: "0" } }, "🎂 Bursdager framover"),
        el("button", { class: "btn sek liten", onclick: () => gaaTil("familie") }, "Rediger →"),
      ]),
    );
    if (!kommende.length) {
      bursdagKort.append(
        el("div", { class: "tom-tilstand" }, "Ingen bursdager de neste to månedene."),
      );
      return;
    }
    kommende.slice(0, 5).forEach((b) => {
      bursdagKort.append(
        el("div", { class: "liste-rad" }, [
          el("span", { class: "t" }, `${b.navn}${b.alder ? ` (${b.alder} år)` : ""}`),
          el(
            "span",
            { class: "kilde-tag" },
            b.dager === 0 ? "i dag! 🎉" : b.dager === 1 ? "i morgen" : `om ${b.dager} dager`,
          ),
        ]),
      );
    });
  }
  tegnBursdager();

  /* ---------- I morgen ---------- */
  const imorgenKort = el("div", { class: "kort polstret" });
  if (imorgenIndeks !== null) {
    imorgenKort.append(
      el("div", { class: "kort-topp" }, [
        el(
          "p",
          { class: "seksjon-tittel", style: { margin: "0" } },
          `🔜 I morgen (${UKEDAGER[imorgenIndeks].toLowerCase()})`,
        ),
      ]),
      personKort(imorgenIndeks),
    );
  } else {
    imorgenKort.append(
      el("p", { class: "seksjon-tittel" }, "🔜 Neste uke"),
      el(
        "div",
        { class: "tom-tilstand" },
        "Ny uke starter i morgen – bruk søndagsplanlegging for å gjøre den klar.",
      ),
    );
  }

  /* ---------- Sammensetting ---------- */
  const rutenett = el("div", { class: "idag-grid" }, [
    el("div", { class: "idag-kolonne" }, [planKort, imorgenKort]),
    el("div", { class: "idag-kolonne" }, [middagKort, transportKort, bursdagKort]),
    el("div", { class: "idag-kolonne" }, [
      statusKort,
      beskjedKort,
      lagHuskeliste({ flyttbar: false }),
      lagBussboks({ flyttbar: false }),
    ]),
  ]);

  rot.append(hero, rutenett);

  setTimeout(() => {
    autoHoyde(fokusFelt);
    autoHoyde(beskjedFelt, 44);
  }, 0);

  const avslutt = abonner((_, grunn) => {
    if (["celle", "middag", "kalender", "transport", "handle", "erstattet", "nullstilt", "annen-fane"].includes(grunn)) {
      tegnPlan();
      tegnMiddag();
      tegnTransport();
      tegnStatus();
      tegnBursdager();
    }
    if (grunn === "beskjed") beskjedFelt.value = lesBeskjed(uke);
  });

  return () => avslutt();
}
