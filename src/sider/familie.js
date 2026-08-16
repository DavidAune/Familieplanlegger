/* ============================================================
   Familie – medlemmer, bursdager og litt morsom statistikk.
   ============================================================ */

import { el, esc, tilfoy } from "../kjerne/dom.js";
import { toast } from "../kjerne/toast.js";
import { bekreft, visModal } from "../kjerne/modal.js";
import { hentData, lagre, oppdater, abonner } from "../kjerne/lager.js";
import { medlemmer, kommendeBursdager } from "../kjerne/familie.js";
import { fjernMedlemFraUker } from "../kjerne/uker.js";
import { fraYmd, kortDato } from "../kjerne/dato.js";
import { toppRetter } from "../funksjoner/middag.js";
import { sumFor } from "../funksjoner/oppgaver.js";

/** Hvor mange enkeltdager som avviker fra samværsturnusen. */
function antallUnntak(m) {
  return Object.keys(m?.samvaer?.unntak || {}).length;
}

const FARGER = [
  "#3B6EA5", "#B5527A", "#7E5BB5", "#2FA39A", "#E08A5B",
  "#C0563E", "#3E6B52", "#C98A3B", "#5B7FB5", "#8B6BAF",
];

export function tegn(rot) {
  const medlemListe = el("div", { class: "medlem-grid" });
  const bursdagListe = el("div");
  const statistikk = el("div", { class: "kort polstret", style: { marginTop: "18px" } });

  /* ---------- Medlemmer ---------- */
  function tegnMedlemmer() {
    medlemListe.innerHTML = "";
    medlemmer().forEach((m) => {
      const kort = el("div", { class: "medlem-kort", style: { borderTopColor: m.farge } });

      const emoji = el("input", { class: "medlem-emoji", value: m.emoji, maxlength: "4" });
      emoji.addEventListener("input", () => {
        m.emoji = emoji.value;
        lagre();
      });

      const navn = el("input", { class: "medlem-navn", value: m.navn });
      navn.addEventListener("input", () => {
        m.navn = navn.value;
        lagre();
      });
      navn.addEventListener("change", () => oppdater(() => {}, "medlemmer"));

      const rolle = el("select");
      rolle.innerHTML = `<option value="voksen" ${m.rolle !== "barn" ? "selected" : ""}>Voksen</option><option value="barn" ${m.rolle === "barn" ? "selected" : ""}>Barn</option>`;
      rolle.addEventListener("change", () => {
        m.rolle = rolle.value;
        oppdater(() => {}, "medlemmer");
        tegnAlt();
      });

      const farger = el("div", { class: "farge-velger" });
      FARGER.forEach((f) => {
        const prikk = el("button", {
          class: "farge-prikk" + (f.toLowerCase() === (m.farge || "").toLowerCase() ? " valgt" : ""),
          style: { background: f },
          "aria-label": "Velg farge",
        });
        prikk.addEventListener("click", () => {
          m.farge = f;
          oppdater(() => {}, "medlemmer");
          tegnMedlemmer();
        });
        farger.append(prikk);
      });

      const visIPlan = el("input", { type: "checkbox" });
      visIPlan.checked = m.visIUkeplan !== false;
      visIPlan.addEventListener("change", () => {
        m.visIUkeplan = visIPlan.checked;
        oppdater(() => {}, "medlemmer");
      });

      const skoleelev = el("input", { type: "checkbox" });
      skoleelev.checked = !!m.skoleelev;
      skoleelev.addEventListener("change", () => {
        m.skoleelev = skoleelev.checked;
        if (m.skoleelev) m.barnehagebarn = false;
        oppdater(() => {}, "medlemmer");
        tegnMedlemmer();
      });

      const barnehagebarn = el("input", { type: "checkbox" });
      barnehagebarn.checked = !!m.barnehagebarn;
      barnehagebarn.addEventListener("change", () => {
        m.barnehagebarn = barnehagebarn.checked;
        if (m.barnehagebarn) m.skoleelev = false;
        oppdater(() => {}, "medlemmer");
        tegnMedlemmer();
      });

      const harOppgaver = el("input", { type: "checkbox" });
      harOppgaver.checked = m.harOppgaver !== false;
      harOppgaver.addEventListener("change", () => {
        m.harOppgaver = harOppgaver.checked;
        oppdater(() => {}, "medlemmer");
      });

      const samvaer = el("input", { type: "checkbox" });
      samvaer.checked = !!m.samvaer?.aktiv;
      samvaer.addEventListener("change", () => {
        m.samvaer = m.samvaer || { byttedag: 2 };
        m.samvaer.aktiv = samvaer.checked;
        oppdater(() => {}, "medlemmer");
        tegnMedlemmer();
      });

      const byttedag = el("select");
      byttedag.innerHTML = ["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"]
        .map((d, i) => `<option value="${i}" ${(m.samvaer?.byttedag ?? 2) === i ? "selected" : ""}>${d}</option>`)
        .join("");
      byttedag.addEventListener("change", () => {
        m.samvaer = m.samvaer || { aktiv: true };
        m.samvaer.byttedag = +byttedag.value;
        oppdater(() => {}, "medlemmer");
      });

      const forslag = el("textarea", { rows: "4" });
      forslag.value = (m.forslag || []).join("\n");
      forslag.addEventListener("change", () => {
        m.forslag = forslag.value
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        oppdater(() => {}, "medlemmer");
      });

      const slett = el("button", { class: "btn sek liten rod-tekst" }, "Fjern medlem");
      slett.addEventListener("click", async () => {
        if (medlemmer().length <= 1) {
          toast("Familien må ha minst ett medlem");
          return;
        }
        if (
          !(await bekreft(
            `Fjerne ${m.navn} fra familien? Aktivitetene i ukeplanen for dette medlemmet blir borte.`,
            { ok: "Fjern", farlig: true },
          ))
        )
          return;
        oppdater((d) => {
          d.medlemmer = d.medlemmer.filter((x) => x.id !== m.id);
          fjernMedlemFraUker(m.id);
          delete d.oppgaverAntall[m.id];
          delete d.rydde[m.id];
        }, "medlemmer");
        tegnAlt();
        toast(`${m.navn} fjernet`);
      });

      tilfoy(
        kort,
        el("div", { class: "medlem-topp" }, [emoji, navn]),
        farger,
        el("div", { class: "felt" }, [el("label", {}, "Rolle"), rolle]),
        el("label", { class: "avkrysning" }, [visIPlan, document.createTextNode(" Vis i ukeplanen")]),
        el("label", { class: "avkrysning" }, [
          skoleelev,
          document.createTextNode(" Skoleelev (viser Skole/Fri)"),
        ]),
        el("label", { class: "avkrysning" }, [
          barnehagebarn,
          document.createTextNode(" Barnehagebarn (viser Barnehage/Fri)"),
        ]),
        m.rolle === "barn"
          ? el("label", { class: "avkrysning" }, [
              harOppgaver,
              document.createTextNode(" Har egne oppgaver og rydding"),
            ])
          : null,
        el("label", { class: "avkrysning" }, [
          samvaer,
          document.createTextNode(" Delt bosted (annenhver uke)"),
        ]),
        m.samvaer?.aktiv
          ? el("div", { class: "felt" }, [
              el("label", {}, "Bytter hjem på"),
              byttedag,
              el(
                "div",
                { class: "hjelp" },
                "Partallsuke: hjemme fra denne dagen. Oddetallsuke: hjemme fram til denne dagen. Enkeltdager endres ved å trykke på ruta i ukeplanen.",
              ),
            ])
          : null,
        m.samvaer?.aktiv && antallUnntak(m)
          ? el("div", { class: "unntak-linje" }, [
              el(
                "span",
                {},
                `${antallUnntak(m)} ${antallUnntak(m) === 1 ? "dag avviker" : "dager avviker"} fra turnusen`,
              ),
              el(
                "button",
                {
                  class: "samvaer-tilbake",
                  onclick: () => {
                    oppdater(() => {
                      m.samvaer.unntak = {};
                    }, "medlemmer");
                    tegnMedlemmer();
                    toast("Avvikene er fjernet");
                  },
                },
                "nullstill",
              ),
            ])
          : null,
        el("div", { class: "felt" }, [
          el("label", {}, "Forslag i ukeplanen"),
          forslag,
          el("div", { class: "hjelp" }, "Ett forslag per linje."),
        ]),
        slett,
      );

      medlemListe.append(kort);
    });
  }

  const nyttMedlem = el(
    "button",
    {
      class: "btn",
      onclick: () => {
        visModal({
          emoji: "👤",
          tittel: "Nytt familiemedlem",
          bredde: "420px",
          innhold: (lukk) => {
            const navn = el("input", { placeholder: "Navn" });
            const emoji = el("input", { placeholder: "🙂", value: "🙂", maxlength: "4" });
            const rolle = el("select", {
              html: `<option value="voksen">Voksen</option><option value="barn">Barn</option>`,
            });
            const kropp = el("div");
            kropp.append(
              el("div", { class: "felt" }, [el("label", {}, "Navn"), navn]),
              el("div", { class: "felt" }, [el("label", {}, "Emoji"), emoji]),
              el("div", { class: "felt" }, [el("label", {}, "Rolle"), rolle]),
            );
            const lagreKnapp = el("button", { class: "btn" }, "Legg til");
            lagreKnapp.addEventListener("click", () => {
              const n = navn.value.trim();
              if (!n) {
                toast("Skriv et navn");
                return;
              }
              const id =
                n
                  .toLowerCase()
                  .replace(/æ/g, "ae")
                  .replace(/ø/g, "o")
                  .replace(/å/g, "a")
                  .replace(/[^a-z0-9]+/g, "")
                  .slice(0, 20) || "medlem";
              const unik = hentData().medlemmer.some((m) => m.id === id) ? id + Date.now() : id;
              oppdater((d) => {
                d.medlemmer.push({
                  id: unik,
                  navn: n,
                  emoji: emoji.value.trim() || "🙂",
                  farge: FARGER[d.medlemmer.length % FARGER.length],
                  rolle: rolle.value,
                  visIUkeplan: true,
                  skoleelev: false,
                  barnehagebarn: false,
                  harOppgaver: rolle.value === "barn",
                  samvaer: { aktiv: false, byttedag: 2, unntak: {} },
                  forslag: [],
                });
                if (rolle.value === "barn") {
                  d.oppgaverAntall[unik] = {};
                  d.rydde[unik] = { steg: Array(11).fill(false), sistBelonnetUke: null, belonningSum: 0 };
                }
              }, "medlemmer");
              lukk();
              tegnAlt();
              toast(`${n} lagt til ✓`);
            });
            kropp.append(el("div", { class: "modal-knapper" }, [lagreKnapp]));
            return kropp;
          },
        });
      },
    },
    "＋ Nytt familiemedlem",
  );

  /* ---------- Bursdager ---------- */
  const bNavn = el("input", { placeholder: "Navn" });
  const bDato = el("input", { type: "date" });
  const bMedlem = el("select");

  function tegnMedlemValg() {
    bMedlem.innerHTML =
      `<option value="">– ikke i familien –</option>` +
      medlemmer().map((m) => `<option value="${esc(m.id)}">${esc(m.navn)}</option>`).join("");
  }

  function tegnBursdager() {
    const d = hentData();
    bursdagListe.innerHTML = "";
    if (!d.bursdager.length) {
      bursdagListe.append(
        el("div", { class: "tom-tilstand" }, "Ingen bursdager lagt inn ennå."),
      );
    }

    const sortert = [...d.bursdager].sort((a, b) => {
      const da = fraYmd(a.dato);
      const db = fraYmd(b.dato);
      if (!da || !db) return 0;
      return da.getMonth() - db.getMonth() || da.getDate() - db.getDate();
    });

    sortert.forEach((b) => {
      const slett = el("button", { class: "x", "aria-label": "Slett" }, "✕");
      slett.addEventListener("click", () => {
        oppdater((data) => {
          data.bursdager = data.bursdager.filter((x) => !(x.navn === b.navn && x.dato === b.dato));
        }, "bursdager");
        tegnBursdager();
      });
      const dato = fraYmd(b.dato);
      bursdagListe.append(
        el("div", { class: "liste-rad" }, [
          el("span", { class: "t" }, b.navn),
          el("span", { class: "kilde-tag" }, dato ? kortDato(dato) : b.dato),
          slett,
        ]),
      );
    });
  }

  function leggBursdag() {
    const navn = bNavn.value.trim();
    const dato = bDato.value;
    if (!navn || !dato) {
      toast("Skriv navn og dato");
      return;
    }
    oppdater((d) => {
      d.bursdager.push({ navn, dato, medlemId: bMedlem.value || null });
    }, "bursdager");
    bNavn.value = "";
    bDato.value = "";
    tegnBursdager();
    toast("Bursdag lagt til 🎂");
  }

  const bursdagKort = el("div", { class: "kort polstret", style: { marginTop: "18px" } }, [
    el("p", { class: "seksjon-tittel" }, "🎂 Bursdager"),
    bursdagListe,
    el("div", { class: "legg-rad" }, [
      bNavn,
      bDato,
      bMedlem,
      el("button", { onclick: leggBursdag }, "＋ Legg til"),
    ]),
    el(
      "div",
      { class: "hjelp" },
      "Bursdager vises på I dag-siden og i ukeplanen. Knytt dem til et familiemedlem for å se dem i riktig rad.",
    ),
  ]);

  /* ---------- Statistikk ---------- */
  function tegnStatistikk() {
    const d = hentData();
    statistikk.innerHTML = "";
    statistikk.append(el("p", { class: "seksjon-tittel" }, "📊 Litt statistikk"));

    const topp = toppRetter(5);
    if (topp.length) {
      statistikk.append(el("h4", { style: { margin: "8px 0 4px" } }, "Mest spiste middager"));
      topp.forEach((t) => {
        statistikk.append(
          el("div", { class: "liste-rad" }, [
            el("span", { class: "t" }, `${t.oppskrift.em} ${t.oppskrift.navn}`),
            el("span", { class: "kilde-tag" }, `${t.antall} ${t.antall === 1 ? "gang" : "ganger"}`),
          ]),
        );
      });
    } else {
      statistikk.append(
        el(
          "div",
          { class: "tom-tilstand" },
          "Statistikken fylles ut etter hvert som dere velger middager.",
        ),
      );
    }

    const barna = d.medlemmer.filter((m) => m.rolle === "barn");
    if (barna.length) {
      statistikk.append(el("h4", { style: { margin: "14px 0 4px" } }, "Opptjent akkurat nå"));
      barna.forEach((b) => {
        statistikk.append(
          el("div", { class: "liste-rad" }, [
            el("span", { class: "t" }, `${b.emoji} ${b.navn}`),
            el("span", { class: "kilde-tag" }, `${sumFor(b.id)} kr`),
          ]),
        );
      });
    }

    const kommende = kommendeBursdager(365);
    if (kommende.length) {
      statistikk.append(el("h4", { style: { margin: "14px 0 4px" } }, "Neste bursdag"));
      const n = kommende[0];
      statistikk.append(
        el(
          "div",
          { class: "liste-rad" },
          el(
            "span",
            { class: "t" },
            `${n.navn}${n.alder ? ` fyller ${n.alder} år` : ""} om ${n.dager} dager`,
          ),
        ),
      );
    }
  }

  function tegnAlt() {
    tegnMedlemmer();
    tegnMedlemValg();
    tegnBursdager();
    tegnStatistikk();
  }

  rot.append(
    el("div", { class: "side-topp" }, [
      el("div", {}, [
        el("h2", {}, "Familien"),
        el(
          "p",
          { class: "undertekst" },
          "Navn, farger og roller styrer hvordan ukeplanen og oppgavesidene ser ut.",
        ),
      ]),
      nyttMedlem,
    ]),
    medlemListe,
    bursdagKort,
    statistikk,
  );

  tegnAlt();

  const avslutt = abonner((_, grunn) => {
    if (["erstattet", "nullstilt", "annen-fane"].includes(grunn)) tegnAlt();
  });

  return () => avslutt();
}
