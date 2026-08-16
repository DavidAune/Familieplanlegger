/* ============================================================
   Middager – ukesmenyer, dag for dag, oppskriftsbibliotek og
   egne oppskrifter.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { toast } from "../kjerne/toast.js";
import { visModal, bekreft } from "../kjerne/modal.js";
import { hentData, oppdater, abonner } from "../kjerne/lager.js";
import { UKEDAGER, UKEDAG_KORT, idag } from "../kjerne/dato.js";
import { gaaTil } from "../kjerne/ruter.js";
import { aktivUke, denneUka } from "../kjerne/uker.js";
import { lagUkevelger } from "../ui/ukevelger.js";
import { alleOppskrifter, TYPE_NAVN } from "../data/oppskrifter.js";
import { MENYER } from "../data/menyer.js";
import {
  middagForDag,
  fjernMiddag,
  forslagForDag,
  brukMeny,
  dagerSidenSist,
} from "../funksjoner/middag.js";
import { apneOppskrift } from "../funksjoner/oppskriftmodal.js";
import { byggFraUka } from "../funksjoner/handleliste.js";
import { finnOppskrift } from "../data/oppskrifter.js";

export function tegn(rot) {
  let kunSunne = false;
  let typeFilter = "alle";
  let nokkel = aktivUke();

  const ukevelger = lagUkevelger((nyNokkel) => {
    nokkel = nyNokkel;
    tegnDager();
    tegnGalleri();
  });

  /* ---------- Topplinje ---------- */
  const sunnBoks = el("input", { type: "checkbox" });
  sunnBoks.addEventListener("change", () => {
    kunSunne = sunnBoks.checked;
    tegnGalleri();
    tegnDager();
  });

  const topp = el("div", { class: "side-topp" }, [
    el("div", {}, [
      el("h2", {}, "Middagsplan"),
      el(
        "p",
        { class: "undertekst" },
        "Velg middag per dag, eller bruk en ferdig ukesmeny. Trykk på en rett for oppskrift.",
      ),
    ]),
    el("div", { class: "rad" }, [
      el("label", { class: "avkrysning" }, [sunnBoks, document.createTextNode(" 🥗 Vis kun sunne")]),
      el(
        "button",
        {
          class: "btn amber",
          onclick: () => {
            const n = byggFraUka({ nokkel });
            toast(n ? `La til ${n} varer fra ukas middager 🛒` : "Ingen middager valgt ennå");
            if (n) gaaTil("handleliste");
          },
        },
        "🛒 Lag handleliste fra uka",
      ),
    ]),
  ]);

  /* ---------- Ferdige ukesmenyer ---------- */
  const menyGalleri = el("div", { class: "meny-galleri" });
  MENYER.forEach((m) => {
    const dager = m.dager
      .map((id, i) => {
        const o = finnOppskrift(id);
        return `<li>${UKEDAG_KORT[i]}: ${esc(o ? o.navn : id)}${
          i === m.utedag ? '<span class="ute">🔥 ute</span>' : ""
        }</li>`;
      })
      .join("");

    const knapp = el("button", { class: "btn sek liten" }, "Bruk denne uka");
    knapp.addEventListener("click", () => {
      brukMeny(m, nokkel);
      tegnDager();
      toast(`Ukesmeny «${m.navn}» lagt inn ✓ (utemiddag ${UKEDAG_KORT[m.utedag]})`);
    });

    menyGalleri.append(
      el("div", { class: "menykort" }, [
        el("h4", {}, m.navn),
        el("div", { class: "note" }, m.note),
        el("ol", { html: dager }),
        el("div", { class: "frokost" }, m.frokost),
        knapp,
      ]),
    );
  });

  const menySeksjon = el("div", { class: "kort polstret", style: { marginBottom: "18px" } }, [
    el("p", { class: "seksjon-tittel" }, "🧑‍🍳 Ferdige ukesmenyer (delte råvarer, mindre svinn)"),
    menyGalleri,
  ]);

  /* ---------- Dag for dag ---------- */
  const dagGrid = el("div", { class: "middag-grid" });

  function tegnDager() {
    dagGrid.innerHTML = "";
    // «i dag» markeres bare når vi ser på inneværende uke
    const iDag = nokkel === denneUka() ? idag() : -1;
    for (let i = 0; i < 7; i++) {
      const valgt = middagForDag(i, nokkel);
      const o = valgt ? finnOppskrift(valgt) : null;
      const kort = el("div", { class: "kort dagkort" + (i === iDag ? " idag" : "") });

      kort.append(
        el("h3", {}, [
          document.createTextNode(UKEDAGER[i]),
          i === iDag
            ? el("span", { style: { fontSize: "12px", color: "var(--skog)" } }, "i dag")
            : null,
        ]),
      );

      if (valgt) {
        const siden = dagerSidenSist(valgt);
        const valgtBoks = el("div", { class: "valgt" }, [
          el("div", { class: "em" }, o ? o.em : "🍴"),
          el("div", { class: "nv" }, o ? o.navn : valgt),
        ]);
        valgtBoks.addEventListener("click", () => o && apneOppskrift(valgt, i, nokkel));
        valgtBoks.style.cursor = o ? "pointer" : "default";
        kort.append(valgtBoks);
        if (siden !== null && siden > 0)
          kort.append(el("div", { class: "sist-spist" }, `Sist spist for ${siden} dager siden`));
        const bytt = el("button", { class: "bytt" }, "Bytt middag");
        bytt.addEventListener("click", () => {
          fjernMiddag(i, nokkel);
          tegnDager();
        });
        kort.append(bytt);
      } else {
        kort.append(
          el("div", { style: { fontSize: "13px", color: "var(--ink2)", fontWeight: "700" } }, "Forslag:"),
        );
        const forslag = el("div", { class: "forslag" });
        forslagForDag(i, 3, { kunSunne, nokkel }).forEach((f) => {
          const knapp = el("button", { class: "f" }, [
            el("span", { class: "em" }, f.em),
            document.createTextNode(f.navn),
          ]);
          knapp.addEventListener("click", () => apneOppskrift(f.id, i, nokkel));
          forslag.append(knapp);
        });
        kort.append(forslag);
        const flere = el("button", { class: "bytt" }, "🎲 Andre forslag");
        flere.addEventListener("click", () => tegnDager());
        kort.append(flere);
      }

      dagGrid.append(kort);
    }
  }

  /* ---------- Oppskriftsbibliotek ---------- */
  const typeFaner = el("div", { class: "type-faner" });
  const galleri = el("div", { class: "opp-galleri" });

  function tegnTypeFaner() {
    typeFaner.innerHTML = "";
    const valg = [["alle", "Alle"], ...Object.entries(TYPE_NAVN)];
    valg.forEach(([id, navn]) => {
      const knapp = el("button", { class: "chip" + (typeFilter === id ? " valgt" : "") }, navn);
      knapp.addEventListener("click", () => {
        typeFilter = id;
        tegnTypeFaner();
        tegnGalleri();
      });
      typeFaner.append(knapp);
    });
  }

  function tegnGalleri() {
    galleri.innerHTML = "";
    alleOppskrifter()
      .filter((o) => !kunSunne || o.sunn)
      .filter((o) => typeFilter === "alle" || (o.type || "annet") === typeFilter)
      .forEach((o) => {
        const siden = dagerSidenSist(o.id);
        const kort = el("div", { class: "opp-kort" }, [
          o.sunn ? el("span", { class: "merkelapp sunn" }, "🥗") : null,
          el("div", { class: "em" }, o.em),
          el("div", { class: "nv" }, o.navn),
          el("div", { class: "ti" }, `⏱️ ${o.tid} min`),
          siden === null
            ? el("div", { class: "ti ny" }, "aldri prøvd")
            : el("div", { class: "ti" }, `sist: ${siden} d`),
        ]);
        kort.addEventListener("click", () => apneOppskrift(o.id, null, nokkel));
        galleri.append(kort);
      });

    if (!galleri.children.length)
      galleri.append(el("div", { class: "tom-tilstand" }, "Ingen oppskrifter passer filteret."));
  }

  const biblioteksTopp = el("div", { class: "rad", style: { justifyContent: "space-between" } }, [
    el("p", { class: "seksjon-tittel", style: { margin: "0" } }, "📚 Alle oppskrifter"),
    el("button", { class: "btn sek liten", onclick: apneNyOppskrift }, "＋ Egen oppskrift"),
  ]);

  const bibliotek = el("div", { class: "kort polstret", style: { marginTop: "18px" } }, [
    biblioteksTopp,
    typeFaner,
    galleri,
  ]);

  /* ---------- Egen oppskrift ---------- */
  function apneNyOppskrift() {
    const navn = el("input", { placeholder: "F.eks. Mormors fiskegrateng" });
    const emoji = el("input", { placeholder: "🍽️", maxlength: "4", value: "🍽️" });
    const tid = el("input", { type: "number", min: "5", max: "240", value: "30" });
    const porsjoner = el("input", { type: "number", min: "1", max: "12", value: "4" });
    const sunn = el("input", { type: "checkbox" });
    const type = el("select");
    type.innerHTML = Object.entries(TYPE_NAVN)
      .map(([id, n]) => `<option value="${id}">${esc(n)}</option>`)
      .join("");
    const ing = el("textarea", {
      placeholder: "En ingrediens per linje:\nKjøttdeig; 400; g\nPoteter; 8; stk",
      style: { minHeight: "120px" },
    });
    const frem = el("textarea", {
      placeholder: "Ett steg per linje:\nKok potetene\nBrun kjøttdeigen",
      style: { minHeight: "100px" },
    });

    visModal({
      emoji: "📝",
      tittel: "Egen oppskrift",
      meta: "Legges i familiens eget bibliotek",
      innhold: (lukk) => {
        const kropp = el("div");
        const felt = (label, input, hjelp) =>
          el("div", { class: "felt" }, [
            el("label", {}, label),
            input,
            hjelp ? el("div", { class: "hjelp" }, hjelp) : null,
          ]);
        kropp.append(felt("Navn", navn));
        kropp.append(
          el("div", { class: "rad" }, [
            el("div", { style: { flex: "0 0 90px" } }, felt("Emoji", emoji)),
            el("div", { style: { flex: "1" } }, felt("Minutter", tid)),
            el("div", { style: { flex: "1" } }, felt("Porsjoner", porsjoner)),
          ]),
        );
        kropp.append(felt("Type", type));
        kropp.append(el("label", { class: "avkrysning" }, [sunn, document.createTextNode(" 🥗 Regnes som sunn")]));
        kropp.append(felt("Ingredienser", ing, "Format: navn; mengde; enhet"));
        kropp.append(felt("Fremgangsmåte", frem, "Ett steg per linje"));

        const lagreKnapp = el("button", { class: "btn" }, "💾 Lagre oppskrift");
        lagreKnapp.addEventListener("click", () => {
          const n = navn.value.trim();
          if (!n) {
            toast("Gi oppskriften et navn");
            return;
          }
          const ingredienser = ing.value
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((l) => {
              const [i1, i2, i3] = l.split(";").map((s) => (s || "").trim());
              return [i1 || l, parseFloat(i2) || 1, i3 || "stk"];
            });
          const steg = frem.value
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean);

          oppdater((d) => {
            d.egneOppskrifter.push({
              id: "egen" + Date.now(),
              navn: n,
              em: emoji.value.trim() || "🍽️",
              tid: parseInt(tid.value, 10) || 30,
              base: parseInt(porsjoner.value, 10) || 4,
              sunn: sunn.checked,
              type: type.value,
              egen: true,
              ing: ingredienser,
              frem: steg.length ? steg : ["(ingen fremgangsmåte lagt inn)"],
            });
          }, "oppskrift");

          lukk();
          tegnGalleri();
          toast(`«${n}» lagt til i biblioteket ✓`);
        });

        kropp.append(el("div", { class: "modal-knapper" }, [lagreKnapp]));
        return kropp;
      },
    });
  }

  /* ---------- Egne oppskrifter: slettemulighet ---------- */
  const egneSeksjon = el("div", { class: "kort polstret", style: { marginTop: "18px" } });

  function tegnEgne() {
    const egne = hentData().egneOppskrifter || [];
    egneSeksjon.innerHTML = "";
    if (!egne.length) {
      egneSeksjon.classList.add("skjult");
      return;
    }
    egneSeksjon.classList.remove("skjult");
    egneSeksjon.append(el("p", { class: "seksjon-tittel" }, "📝 Familiens egne oppskrifter"));
    egne.forEach((o) => {
      const slett = el("button", { class: "rad-slett", "aria-label": "Slett" }, "🗑️");
      slett.addEventListener("click", async () => {
        if (!(await bekreft(`Slette «${o.navn}»?`, { ok: "Slett", farlig: true }))) return;
        oppdater((d) => {
          d.egneOppskrifter = d.egneOppskrifter.filter((x) => x.id !== o.id);
          d.middager = d.middager.map((m) => (m === o.id ? "" : m));
        }, "oppskrift");
        tegnEgne();
        tegnGalleri();
        tegnDager();
      });
      const rad = el("div", { class: "liste-rad" }, [
        el("span", { class: "t" }, `${o.em} ${o.navn}`),
        el("span", { class: "kilde-tag" }, `${o.tid} min`),
        slett,
      ]);
      egneSeksjon.append(rad);
    });
  }

  rot.append(topp, ukevelger.element, menySeksjon, dagGrid, bibliotek, egneSeksjon);

  tegnDager();
  tegnTypeFaner();
  tegnGalleri();
  tegnEgne();

  const avslutt = abonner((_, grunn) => {
    if (["middag", "erstattet", "nullstilt", "annen-fane"].includes(grunn)) {
      tegnDager();
      tegnGalleri();
      tegnEgne();
    }
  });

  return () => avslutt();
}
