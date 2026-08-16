/* ============================================================
   Innstillinger – kalender, skolerute, buss, visning og data.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { toast } from "../kjerne/toast.js";
import { bekreft } from "../kjerne/modal.js";
import {
  hentData,
  lagre,
  oppdater,
  erstattData,
  nullstillAlt,
  filLager,
  abonner,
} from "../kjerne/lager.js";
import { UKEDAGER, UKEDAG_KORT, ymd, fraYmd, kortDato } from "../kjerne/dato.js";
import { medlemmer } from "../kjerne/familie.js";
import { alleOppskrifter } from "../data/oppskrifter.js";
import { SKOLERUTER } from "../data/skolerute.js";
import { BUTIKKER } from "../data/handlekategorier.js";
import { KEY_BILDE, KEY_PDF } from "../data/standard.js";
import { hentKalender, parseICS, lagreEvents } from "../tjenester/ical.js";
import { sendForslag } from "../tjenester/forslag.js";
import { hentAvganger } from "../tjenester/buss.js";
import { fasteRader } from "../funksjoner/faste.js";
import { INGEN_MIDDAG } from "../funksjoner/middag.js";
import { settTema, settStorskjerm } from "../ui/tema.js";
import { gaaTil } from "../kjerne/ruter.js";
import { skyErKonfigurert } from "../sky-config.js";
import { skyStatus, vedSkyendring, innloggetBruker, loggUt } from "../tjenester/sky.js";
import { harValgtKunLokalt, settKunLokalt } from "../ui/innlogging.js";

function kort(tittel, barn, bred = false) {
  return el("div", { class: "kort innst-kort" + (bred ? " bred" : "") }, [
    el("h3", {}, tittel),
    ...(Array.isArray(barn) ? barn : [barn]),
  ]);
}

function felt(label, input, hjelp) {
  return el("div", { class: "felt" }, [
    el("label", {}, label),
    input,
    hjelp ? el("div", { class: "hjelp" }, hjelp) : null,
  ]);
}

export function tegn(rot) {
  const d = hentData();
  const rutenett = el("div", { class: "innst-grid" });

  /* ========== Visning ========== */
  const temaVelger = el("select", {
    html: ["auto", "lys", "mork"]
      .map(
        (t) =>
          `<option value="${t}" ${d.innst.tema === t ? "selected" : ""}>${
            { auto: "Følg systemet", lys: "Alltid lyst", mork: "Alltid mørkt" }[t]
          }</option>`,
      )
      .join(""),
  });
  temaVelger.addEventListener("change", () => {
    oppdater((data) => (data.innst.tema = temaVelger.value), "tema");
    settTema(temaVelger.value);
  });

  const storskjerm = el("input", { type: "checkbox" });
  storskjerm.checked = !!d.innst.storskjerm;
  storskjerm.addEventListener("change", () => {
    oppdater((data) => (data.innst.storskjerm = storskjerm.checked), "visning");
    settStorskjerm(storskjerm.checked);
  });

  const radValg = el("div");
  [
    ["vaer", "Værmelding"],
    ["levering", "Levering bhg"],
    ["henting", "Henting bhg"],
    ["uteaktiviteter", "Uteaktivitet"],
    ["middag", "Middag"],
  ].forEach(([nokkel, navn]) => {
    const boks = el("input", { type: "checkbox" });
    boks.checked = d.innst.visRader[nokkel] !== false;
    boks.addEventListener("change", () => {
      oppdater((data) => (data.innst.visRader[nokkel] = boks.checked), "visning");
    });
    radValg.append(el("label", { class: "avkrysning" }, [boks, document.createTextNode(" " + navn)]));
  });

  rutenett.append(
    kort("🎨 Visning", [
      felt("Utseende", temaVelger),
      el("label", { class: "avkrysning" }, [
        storskjerm,
        document.createTextNode(" Stor tekst (kjøkkenbrett / vegg)"),
      ]),
      el("div", { class: "felt", style: { marginTop: "10px" } }, [
        el("label", {}, "Rader i ukeplanen"),
        radValg,
      ]),
      el(
        "div",
        { class: "hjelp" },
        "Familiemedlemmene styres under Familie-fanen.",
      ),
    ]),
  );

  /* ========== Kalender ========== */
  const kalUrl = el("input", { placeholder: "https://… .ics", value: d.kalender.url || "" });
  const kalProxy = el("input", {
    placeholder: "f.eks. https://corsproxy.io/?url=",
    value: d.kalender.proxy || "",
  });
  const kalMedlem = el("select");
  kalMedlem.innerHTML = medlemmer()
    .map(
      (m) => `<option value="${esc(m.id)}" ${d.kalender.medlemId === m.id ? "selected" : ""}>${esc(m.navn)}</option>`,
    )
    .join("");
  const kalStatus = el("div", { class: "status-linje" }, "Ingen kalender lastet ennå.");

  function oppdaterKalStatus(feilmelding) {
    const data = hentData();
    if (feilmelding) {
      kalStatus.className = "status-linje status-feil";
      kalStatus.textContent = feilmelding;
      return;
    }
    const n = (data.kalender.events || []).length;
    if (!n) {
      kalStatus.className = "status-linje";
      kalStatus.textContent = "Ingen kalender lastet ennå.";
      return;
    }
    const sist = data.kalender.sisteOppdatering
      ? new Date(data.kalender.sisteOppdatering).toLocaleString("no-NO", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "–";
    kalStatus.className = "status-linje status-ok";
    kalStatus.textContent = `${n} arrangementer lastet · sist oppdatert ${sist}`;
  }

  [kalUrl, kalProxy].forEach((inp) =>
    inp.addEventListener("change", () => {
      oppdater((data) => {
        data.kalender.url = kalUrl.value.trim();
        data.kalender.proxy = kalProxy.value.trim();
      }, "kalender-innst");
    }),
  );
  kalMedlem.addEventListener("change", () =>
    oppdater((data) => (data.kalender.medlemId = kalMedlem.value), "kalender"),
  );

  const kalFil = el("input", { type: "file", accept: ".ics,text/calendar", class: "skjult" });
  kalFil.addEventListener("change", (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    const leser = new FileReader();
    leser.onload = () => {
      try {
        const events = parseICS(leser.result);
        if (!events.length) {
          toast("Fant ingen arrangementer i fila");
          return;
        }
        lagreEvents(events, /spond/i.test(leser.result) ? "spond" : "fil");
        oppdater(() => {}, "kalender");
        oppdaterKalStatus();
        toast(`Importerte ${events.length} arrangementer ✓`);
      } catch (e) {
        toast("Kunne ikke lese .ics-fila");
      }
    };
    leser.readAsText(f);
    ev.target.value = "";
  });

  rutenett.append(
    kort(
      "📅 Kalender (Spond / iCal)",
      [
        felt(
          "Kalender-URL (iCal/ICS-lenke)",
          kalUrl,
          "Fra Spond, Google, Apple eller Outlook – «abonner»/«del kalender»-lenke som ender på .ics.",
        ),
        felt(
          "CORS-proxy (valgfritt, ofte nødvendig)",
          kalProxy,
          "Mange feeds (inkludert Spond) blokkerer direkte henting fra nettleseren. En proxy foran URL-en løser det som regel.",
        ),
        felt("Vis aktivitetene på", kalMedlem, "Hvilken rad i ukeplanen kalenderen tilhører."),
        el("div", { class: "rad" }, [
          el(
            "button",
            {
              class: "btn sek liten",
              onclick: async () => {
                oppdater((data) => {
                  data.kalender.url = kalUrl.value.trim();
                  data.kalender.proxy = kalProxy.value.trim();
                }, "kalender-innst");
                if (!hentData().kalender.url) {
                  oppdaterKalStatus("Legg inn en kalender-URL først.");
                  return;
                }
                kalStatus.className = "status-linje";
                kalStatus.textContent = "Henter …";
                try {
                  await hentKalender();
                  oppdater(() => {}, "kalender");
                  oppdaterKalStatus();
                  toast("Kalender oppdatert ✓");
                } catch (e) {
                  oppdaterKalStatus(
                    `Henting feilet (${e.message})${
                      hentData().kalender.proxy ? "" : " – mange feeds krever en CORS-proxy."
                    }`,
                  );
                }
              },
            },
            "🔄 Hent fra URL nå",
          ),
          el("label", { class: "btn sek liten", style: { cursor: "pointer" } }, [
            document.createTextNode("📁 Last opp .ics-fil"),
            kalFil,
          ]),
          el(
            "button",
            {
              class: "btn sek liten",
              onclick: () => {
                oppdater((data) => {
                  data.kalender.events = [];
                  data.kalender.sisteOppdatering = null;
                }, "kalender");
                oppdaterKalStatus();
                toast("Kalenderaktiviteter fjernet");
              },
            },
            "Fjern kalenderaktiviteter",
          ),
        ]),
        kalStatus,
      ],
      true,
    ),
  );

  /* ========== Skolerute ========== */
  const visSkole = el("input", { type: "checkbox" });
  visSkole.checked = !!d.skole.visSkole;
  visSkole.addEventListener("change", () =>
    oppdater((data) => (data.skole.visSkole = visSkole.checked), "skole"),
  );

  const friListe = el("div");
  const nyFriDato = el("input", { type: "date" });
  const nyFriAarsak = el("input", {
    type: "text",
    class: "fa",
    placeholder: "Årsak (f.eks. Høstferie, Planleggingsdag)",
  });

  function tegnFri() {
    const data = hentData();
    friListe.innerHTML = "";
    const sortert = [...data.skole.fridager].sort((a, b) => a.dato.localeCompare(b.dato));
    if (!sortert.length) {
      friListe.append(el("div", { class: "hjelp" }, "Ingen fridager registrert."));
      return;
    }
    sortert.forEach((f) => {
      const slett = el("button", { class: "x", "aria-label": "Slett" }, "✕");
      slett.addEventListener("click", () => {
        oppdater((data2) => {
          data2.skole.fridager = data2.skole.fridager.filter(
            (x) => !(x.dato === f.dato && x.aarsak === f.aarsak),
          );
        }, "skole");
        tegnFri();
      });
      const dato = fraYmd(f.dato);
      friListe.append(
        el("div", { class: "fri-rad" }, [
          el("span", { class: "fa", style: { fontWeight: "700" } }, dato ? kortDato(dato) : f.dato),
          el("span", { class: "fa" }, f.aarsak || "Fri"),
          slett,
        ]),
      );
    });
  }

  function leggPeriode(fra, til, aarsak) {
    const data = hentData();
    const start = fraYmd(fra);
    const slutt = fraYmd(til);
    if (!start || !slutt) return;
    const dag = new Date(start);
    while (dag <= slutt) {
      const wd = dag.getDay();
      if (wd !== 0 && wd !== 6) {
        const key = ymd(dag);
        if (!data.skole.fridager.some((f) => f.dato === key))
          data.skole.fridager.push({ dato: key, aarsak });
      }
      dag.setDate(dag.getDate() + 1);
    }
  }

  const skoleImport = el("input", {
    type: "file",
    accept: ".csv,.json,text/csv,application/json",
    class: "skjult",
  });
  skoleImport.addEventListener("change", (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    const leser = new FileReader();
    leser.onload = () => {
      try {
        let rader = [];
        const t = String(leser.result).trim();
        if (t[0] === "[" || t[0] === "{") {
          const j = JSON.parse(t);
          rader = Array.isArray(j) ? j : j.fridager || [];
        } else {
          rader = t
            .split(/\r?\n/)
            .filter(Boolean)
            .map((linje) => {
              const p = linje.split(/[,;]/);
              return { dato: (p[0] || "").trim(), aarsak: p.slice(1).join(",").trim() };
            });
        }
        let n = 0;
        oppdater((data) => {
          rader.forEach((x) => {
            if (
              x &&
              /^\d{4}-\d{2}-\d{2}$/.test(x.dato) &&
              !data.skole.fridager.some((f) => f.dato === x.dato)
            ) {
              data.skole.fridager.push({ dato: x.dato, aarsak: x.aarsak || "Fri" });
              n++;
            }
          });
        }, "skole");
        tegnFri();
        toast(`Importerte ${n} fridager ✓`);
      } catch (e) {
        toast("Kunne ikke lese (forventer CSV «dato,årsak» eller JSON)");
      }
    };
    leser.readAsText(f);
    ev.target.value = "";
  });

  const skoleKnapper = el("div", { class: "rad" });
  Object.entries(SKOLERUTER).forEach(([aar, rute]) => {
    skoleKnapper.append(
      el(
        "button",
        {
          class: "btn sek liten",
          onclick: () => {
            oppdater(() => {
              rute.perioder.forEach(([fra, til, aarsak]) => leggPeriode(fra, til, aarsak));
            }, "skole");
            tegnFri();
            toast(`La inn ${rute.navn} – kontrollér mot offisiell rute`);
          },
        },
        `📅 ${rute.navn}`,
      ),
    );
  });
  skoleKnapper.append(
    el("label", { class: "btn sek liten", style: { cursor: "pointer" } }, [
      document.createTextNode("📥 Importer CSV/JSON"),
      skoleImport,
    ]),
    el(
      "button",
      {
        class: "btn sek liten",
        onclick: async () => {
          if (!(await bekreft("Fjerne alle registrerte fridager?", { ok: "Fjern", farlig: true })))
            return;
          oppdater((data) => (data.skole.fridager = []), "skole");
          tegnFri();
          toast("Fridager tømt");
        },
      },
      "Tøm fridager",
    ),
  );

  /* --- Filer: PDF og bildeplan --- */
  const filStatus = el("div", { class: "status-linje" }, "Ingen filer lagret.");

  function oppdaterFilStatus() {
    const data = hentData();
    const pdf = filLager.les(KEY_PDF);
    const bilde = filLager.les(KEY_BILDE);
    const deler = [];
    if (pdf) deler.push("PDF: " + (data.skole.pdfNavn || "lagret"));
    if (bilde) deler.push("Bilde: " + (data.skole.bildeNavn || "lagret"));
    filStatus.className = "status-linje" + (deler.length ? " status-ok" : "");
    filStatus.textContent = deler.length ? deler.join(" · ") : "Ingen filer lagret.";
  }

  const pdfLenke = el("input", {
    placeholder: "https://… skolerute.pdf",
    value: d.skole.pdfLenke || "",
  });
  pdfLenke.addEventListener("change", () =>
    oppdater((data) => (data.skole.pdfLenke = pdfLenke.value.trim()), "skole"),
  );

  const pdfFil = el("input", { type: "file", accept: "application/pdf", class: "skjult" });
  pdfFil.addEventListener("change", (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    if (f.size > 3.5 * 1024 * 1024) {
      toast("PDF for stor til lokal lagring (>3,5 MB). Bruk PDF-lenke i stedet.");
      ev.target.value = "";
      return;
    }
    const leser = new FileReader();
    leser.onload = () => {
      if (!filLager.skriv(KEY_PDF, leser.result)) {
        toast("Klarte ikke lagre PDF (for stor?)");
        return;
      }
      oppdater((data) => (data.skole.pdfNavn = f.name), "skole");
      oppdaterFilStatus();
      toast("PDF lagret ✓");
    };
    leser.readAsDataURL(f);
    ev.target.value = "";
  });

  function aapneDataUrl(durl) {
    try {
      const deler = durl.split(",");
      const mime = (deler[0].match(/:(.*?);/) || [])[1] || "application/octet-stream";
      const bin = atob(deler[1]);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: mime }));
      window.open(url, "_blank", "noopener");
    } catch (e) {
      window.open(durl, "_blank", "noopener");
    }
  }

  const bildeFil = el("input", { type: "file", accept: "image/*", class: "skjult" });
  bildeFil.addEventListener("change", (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    const leser = new FileReader();
    leser.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maks = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maks || h > maks) {
          const s = Math.min(maks / w, maks / h);
          w = Math.round(w * s);
          h = Math.round(h * s);
        }
        const lerret = document.createElement("canvas");
        lerret.width = w;
        lerret.height = h;
        lerret.getContext("2d").drawImage(img, 0, 0, w, h);
        const durl = lerret.toDataURL("image/jpeg", 0.72);
        if (!filLager.skriv(KEY_BILDE, durl)) {
          toast("Bildet ble for stort å lagre");
          return;
        }
        oppdater((data) => {
          data.skole.bildeNavn = f.name;
          data.skole.bildeDato = new Date().toISOString();
        }, "bildeplan");
        oppdaterFilStatus();
        toast("Bildeplan lagret ✓");
      };
      img.src = leser.result;
    };
    leser.readAsDataURL(f);
    ev.target.value = "";
  });

  rutenett.append(
    kort(
      "🏫 Skolerute og fridager",
      [
        el(
          "p",
          { class: "hjelp", style: { marginTop: "0" } },
          "Hverdager uten fridag vises som «Skole» for medlemmer merket som skoleelev. Fridager vises som «Fri – årsak».",
        ),
        el("label", { class: "avkrysning" }, [
          visSkole,
          document.createTextNode(" Vis «Skole»/«Fri» automatisk i ukeplanen"),
        ]),
        skoleKnapper,
        friListe,
        el("div", { class: "fri-rad" }, [
          nyFriDato,
          nyFriAarsak,
          el(
            "button",
            {
              class: "btn liten",
              onclick: () => {
                if (!nyFriDato.value) {
                  toast("Velg en dato");
                  return;
                }
                oppdater((data) => {
                  if (!data.skole.fridager.some((f) => f.dato === nyFriDato.value))
                    data.skole.fridager.push({
                      dato: nyFriDato.value,
                      aarsak: nyFriAarsak.value.trim() || "Fri",
                    });
                }, "skole");
                nyFriDato.value = "";
                nyFriAarsak.value = "";
                tegnFri();
              },
            },
            "＋ Legg til fridag",
          ),
        ]),
        felt("Lenke til skolerute-PDF", pdfLenke),
        el("div", { class: "rad" }, [
          el(
            "button",
            {
              class: "btn sek liten",
              onclick: () => {
                const u = pdfLenke.value.trim();
                if (!u) {
                  toast("Ingen lenke lagt inn");
                  return;
                }
                window.open(u, "_blank", "noopener");
              },
            },
            "Åpne lenke",
          ),
          el("label", { class: "btn sek liten", style: { cursor: "pointer" } }, [
            document.createTextNode("📄 Last opp PDF"),
            pdfFil,
          ]),
          el(
            "button",
            {
              class: "btn sek liten",
              onclick: () => {
                const lagretPdf = filLager.les(KEY_PDF);
                if (!lagretPdf) {
                  toast("Ingen lagret PDF");
                  return;
                }
                aapneDataUrl(lagretPdf);
              },
            },
            "Åpne lagret PDF",
          ),
          el("label", { class: "btn sek liten", style: { cursor: "pointer" } }, [
            document.createTextNode("🖼️ Last opp bildeplan"),
            bildeFil,
          ]),
          el(
            "button",
            {
              class: "btn sek liten",
              onclick: () => {
                filLager.fjern(KEY_BILDE);
                oppdater((data) => {
                  data.skole.bildeNavn = "";
                  data.skole.bildeDato = null;
                }, "bildeplan");
                oppdaterFilStatus();
                toast("Bilde fjernet");
              },
            },
            "Fjern bilde",
          ),
        ]),
        filStatus,
      ],
      true,
    ),
  );

  /* ========== Barnehagens fridager ========== */
  const bhgListe = el("div");
  const bhgDato = el("input", { type: "date" });
  const bhgAarsak = el("input", {
    type: "text",
    class: "fa",
    placeholder: "Årsak (f.eks. Planleggingsdag)",
  });

  function tegnBhg() {
    const data = hentData();
    bhgListe.innerHTML = "";
    const sortert = [...data.skole.barnehageFridager].sort((a, b) => a.dato.localeCompare(b.dato));
    if (!sortert.length) {
      bhgListe.append(el("div", { class: "hjelp" }, "Ingen fridager registrert."));
      return;
    }
    sortert.forEach((f) => {
      const slett = el("button", { class: "x", "aria-label": "Slett" }, "✕");
      slett.addEventListener("click", () => {
        oppdater((data2) => {
          data2.skole.barnehageFridager = data2.skole.barnehageFridager.filter(
            (x) => !(x.dato === f.dato && x.aarsak === f.aarsak),
          );
        }, "skole");
        tegnBhg();
      });
      const dato = fraYmd(f.dato);
      bhgListe.append(
        el("div", { class: "fri-rad" }, [
          el("span", { class: "fa", style: { fontWeight: "700" } }, dato ? kortDato(dato) : f.dato),
          el("span", { class: "fa" }, f.aarsak || "Fri"),
          slett,
        ]),
      );
    });
  }

  rutenett.append(
    kort("🧸 Barnehagens fridager", [
      el(
        "p",
        { class: "hjelp", style: { marginTop: "0" } },
        "Gjelder medlemmer merket som barnehagebarn under Familie. Hverdager uten fridag vises som «Barnehage».",
      ),
      bhgListe,
      el("div", { class: "fri-rad" }, [
        bhgDato,
        bhgAarsak,
        el(
          "button",
          {
            class: "btn liten",
            onclick: () => {
              if (!bhgDato.value) {
                toast("Velg en dato");
                return;
              }
              oppdater((data) => {
                if (!data.skole.barnehageFridager.some((f) => f.dato === bhgDato.value))
                  data.skole.barnehageFridager.push({
                    dato: bhgDato.value,
                    aarsak: bhgAarsak.value.trim() || "Fri",
                  });
              }, "skole");
              bhgDato.value = "";
              bhgAarsak.value = "";
              tegnBhg();
            },
          },
          "＋ Legg til fridag",
        ),
      ]),
    ]),
  );

  /* ========== Faste aktiviteter ========== */
  const fasteListe = el("div");

  function tegnFaste() {
    const data = hentData();
    fasteListe.innerHTML = "";
    if (!data.innst.fasteAktiviteter.length)
      fasteListe.append(el("div", { class: "hjelp" }, "Ingen faste aktiviteter lagt inn."));

    data.innst.fasteAktiviteter.forEach((f, i) => {
      const rad = el("select", { class: "fr-rad" });
      rad.innerHTML = fasteRader()
        .map((r) => `<option value="${esc(r.key)}" ${f.rad === r.key ? "selected" : ""}>${esc(r.navn)}</option>`)
        .join("");
      rad.addEventListener("change", () => {
        f.rad = rad.value;
        lagre();
      });

      const dag = el("select", { class: "fr-dag" });
      dag.innerHTML = UKEDAG_KORT.map(
        (dk, j) => `<option value="${j}" ${f.dag === j ? "selected" : ""}>${dk}</option>`,
      ).join("");
      dag.addEventListener("change", () => {
        f.dag = +dag.value;
        lagre();
      });

      const tid = el("input", { type: "time", class: "fr-tid", value: f.tid || "", style: { width: "110px" } });
      tid.addEventListener("input", () => {
        f.tid = tid.value;
        lagre();
      });

      const tekst = el("input", {
        type: "text",
        class: "ft",
        value: f.tekst || "",
        placeholder: "Aktivitet",
      });
      tekst.addEventListener("input", () => {
        f.tekst = tekst.value;
        lagre();
      });

      const slett = el("button", { class: "x", "aria-label": "Slett" }, "✕");
      slett.addEventListener("click", () => {
        oppdater((data2) => data2.innst.fasteAktiviteter.splice(i, 1), "faste-innst");
        tegnFaste();
      });

      fasteListe.append(el("div", { class: "faste-rad" }, [rad, dag, tid, tekst, slett]));
    });
  }

  rutenett.append(
    kort("🔁 Faste ukentlige aktiviteter", [
      fasteListe,
      el(
        "button",
        {
          class: "btn sek liten",
          style: { marginTop: "6px" },
          onclick: () => {
            const forsteRad = fasteRader()[0]?.key || "uteaktiviteter";
            oppdater(
              (data) => data.innst.fasteAktiviteter.push({ rad: forsteRad, dag: 1, tid: "", tekst: "" }),
              "faste-innst",
            );
            tegnFaste();
          },
        },
        "＋ Legg til fast",
      ),
      el("div", { class: "hjelp" }, "Settes inn med «Sett inn faste aktiviteter» på ukeplanen."),
    ]),
  );

  /* ========== Uteaktiviteter ========== */
  const uteForslag = el("textarea", { rows: "6" });
  uteForslag.value = (d.innst.uteForslag || []).join("\n");
  uteForslag.addEventListener("change", () =>
    oppdater(
      (data) =>
        (data.innst.uteForslag = uteForslag.value
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)),
      "forslag-innst",
    ),
  );

  const hentingValg = el("textarea", { rows: "4" });
  hentingValg.value = (d.innst.hentingValg || []).join("\n");
  hentingValg.addEventListener("change", () =>
    oppdater(
      (data) =>
        (data.innst.hentingValg = hentingValg.value
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)),
      "forslag-innst",
    ),
  );

  rutenett.append(
    kort("🌳 Forslagslister", [
      felt("Uteaktiviteter", uteForslag, "Ett forslag per linje."),
      felt("Hvem kan levere/hente", hentingValg, "Ett navn per linje."),
      el(
        "div",
        { class: "hjelp" },
        "Forslag per familiemedlem redigeres under Familie-fanen.",
      ),
    ]),
  );

  /* ========== Buss ========== */
  const bussLinje = el("input", { value: d.innst.bussLinje });
  const stopId = el("input", { placeholder: "NSR:StopPlace:xxxxx", value: d.innst.stopId });
  const stopSok = el("input", { placeholder: "Utleirmarka", value: d.innst.stopSok });
  const skjulRetning = el("input", {
    placeholder: "Okstad, Kroppanmarka",
    value: d.innst.bussSkjulRetning,
  });
  const bussStatus = el("div", { class: "status-linje" }, "Ikke testet.");

  [bussLinje, stopId, stopSok, skjulRetning].forEach((inp) =>
    inp.addEventListener("change", () =>
      oppdater((data) => {
        data.innst.bussLinje = bussLinje.value.trim() || "10";
        data.innst.stopId = stopId.value.trim();
        data.innst.stopSok = stopSok.value.trim() || "Utleirmarka";
        data.innst.bussSkjulRetning = skjulRetning.value;
      }, "buss"),
    ),
  );

  rutenett.append(
    kort("🚌 Buss (Entur)", [
      felt("Linjenummer", bussLinje),
      felt("Holdeplass-ID (stopPlace)", stopId, "Tom = slår opp søkenavnet automatisk."),
      felt("Søkenavn for holdeplass", stopSok),
      felt("Skjul retninger som inneholder", skjulRetning, "Kommaseparert. Viser kun avganger mot sentrum."),
      el(
        "button",
        {
          class: "btn sek liten",
          onclick: async () => {
            bussStatus.className = "status-linje";
            bussStatus.textContent = "Tester …";
            try {
              const { stoppNavn, avganger } = await hentAvganger(3);
              bussStatus.className = "status-linje status-ok";
              bussStatus.textContent = avganger.length
                ? `${stoppNavn}: ${avganger.length} avganger funnet ✓`
                : `${stoppNavn}: fant holdeplassen, men ingen avganger for linje ${hentData().innst.bussLinje} nå.`;
              stopId.value = hentData().innst.stopId;
            } catch (e) {
              bussStatus.className = "status-linje status-feil";
              bussStatus.textContent = "Feil: " + e.message;
            }
          },
        },
        "Test/oppdater buss",
      ),
      bussStatus,
    ]),
  );

  /* ========== Standardmiddager ========== */
  const standardMiddag = el("div");
  UKEDAGER.forEach((dag, i) => {
    const velger = el("select");
    velger.innerHTML =
      `<option value="">– ingen –</option>` +
      alleOppskrifter()
        .map(
          (o) =>
            `<option value="${esc(o.id)}" ${d.innst.standardMiddag[i] === o.id ? "selected" : ""}>${o.em} ${esc(o.navn)}</option>`,
        )
        .join("");
    velger.addEventListener("change", () =>
      oppdater((data) => {
        data.innst.standardMiddag[i] = velger.value;
        // Har dagen vært bevisst tømt, skal den nye standarden vises igjen.
        if (data.middager[i] === INGEN_MIDDAG) data.middager[i] = "";
      }, "middag"),
    );
    standardMiddag.append(felt(dag, velger));
  });

  rutenett.append(
    kort("🍽️ Standardmiddager per ukedag", [
      standardMiddag,
      el("div", { class: "hjelp" }, "Vises som «valgt» hvis ingen annen middag er satt."),
    ]),
  );

  /* ========== Handling ========== */
  const butikkVelger = el("select");
  butikkVelger.innerHTML = Object.entries(BUTIKKER)
    .map(
      ([id, b]) =>
        `<option value="${id}" ${d.innst.butikk === id ? "selected" : ""}>${esc(b.navn)}</option>`,
    )
    .join("");
  butikkVelger.addEventListener("change", () =>
    oppdater((data) => (data.innst.butikk = butikkVelger.value), "handle"),
  );

  rutenett.append(
    kort("🛒 Handling", [
      felt(
        "Butikk",
        butikkVelger,
        "Bestemmer rekkefølgen varene sorteres i på handlelista.",
      ),
    ]),
  );

  /* ========== Levering og henting ========== */
  const transportFelt = el("div");
  [
    ["levering", "Levering"],
    ["henting", "Henting"],
  ].forEach(([type, navn]) => {
    const tid = el("input", {
      type: "time",
      value: d.innst.standardTransport?.[type]?.tid || "",
    });
    const hvem = el("select");
    hvem.innerHTML =
      `<option value="">– ingen –</option>` +
      (d.innst.hentingValg || [])
        .map(
          (o) =>
            `<option ${o === d.innst.standardTransport?.[type]?.hvem ? "selected" : ""}>${esc(o)}</option>`,
        )
        .join("");
    const lagreTransport = () =>
      oppdater((data) => {
        data.innst.standardTransport[type] = { tid: tid.value, hvem: hvem.value };
      }, "transport-innst");
    tid.addEventListener("change", lagreTransport);
    hvem.addEventListener("change", lagreTransport);
    transportFelt.append(
      el("div", { class: "felt" }, [
        el("label", {}, navn),
        el("div", { class: "rad" }, [tid, hvem]),
      ]),
    );
  });

  rutenett.append(
    kort("🚗 Vanlig levering & henting", [
      transportFelt,
      el(
        "div",
        { class: "hjelp" },
        "Fylles automatisk inn mandag–fredag i nye uker. Endringer i en enkelt uke gjøres i ukeplanen.",
      ),
    ]),
  );

  /* ========== Rydding ========== */
  const ryddeBelonning = el("input", { type: "number", min: "0", value: d.innst.ryddeBelonning ?? 25 });
  ryddeBelonning.addEventListener("change", () =>
    oppdater(
      (data) => (data.innst.ryddeBelonning = Math.max(0, parseInt(ryddeBelonning.value, 10) || 0)),
      "rydding",
    ),
  );

  const fristDag = el("select");
  fristDag.innerHTML = UKEDAGER.map(
    (dag, i) =>
      `<option value="${i}" ${(d.innst.ryddeFrist?.ukedag ?? 1) === i ? "selected" : ""}>${dag}</option>`,
  ).join("");

  const fristUkeType = el("select");
  fristUkeType.innerHTML = [
    ["oddetall", "Oddetallsuker"],
    ["partall", "Partallsuker"],
    ["hver", "Hver uke"],
  ]
    .map(
      ([verdi, tekst]) =>
        `<option value="${verdi}" ${(d.innst.ryddeFrist?.ukeType || "oddetall") === verdi ? "selected" : ""}>${tekst}</option>`,
    )
    .join("");

  const lagreFrist = () =>
    oppdater((data) => {
      data.innst.ryddeFrist = {
        ukedag: +fristDag.value,
        ukeType: fristUkeType.value,
      };
    }, "rydding");
  fristDag.addEventListener("change", lagreFrist);
  fristUkeType.addEventListener("change", lagreFrist);

  rutenett.append(
    kort("🧹 Rydding", [
      felt("Belønning per gang (kr)", ryddeBelonning),
      felt("Frist på", fristDag),
      felt("Gjelder", fristUkeType),
      el(
        "div",
        { class: "hjelp" },
        "Belønning gis én gang per uke, når rommet markeres ryddet senest på fristdagen.",
      ),
    ]),
  );

  /* ========== Forslag til appen ========== */
  const forslagNavn = el("input", { placeholder: "David" });
  const forslagTekst = el("textarea", { placeholder: "Skriv hva du ønsker forbedret …" });
  const web3 = el("input", { placeholder: "lim inn nøkkel for autosend", value: d.innst.web3formKey });
  web3.addEventListener("change", () =>
    oppdater((data) => (data.innst.web3formKey = web3.value.trim()), "forslag"),
  );

  rutenett.append(
    kort("💡 Send forslag til appen", [
      felt("Ditt navn (valgfritt)", forslagNavn),
      felt("Forslag / ønske", forslagTekst),
      el(
        "button",
        {
          class: "btn",
          onclick: async () => {
            try {
              const res = await sendForslag({
                navn: forslagNavn.value.trim(),
                tekst: forslagTekst.value.trim(),
              });
              forslagTekst.value = "";
              toast(res.metode === "auto" ? "Forslag sendt ✓" : "E-postutkast åpnet");
            } catch (e) {
              toast(e.message);
            }
          },
        },
        "📨 Send forslag",
      ),
      felt("Web3Forms access key (for autosending)", web3),
      el(
        "div",
        { class: "hjelp" },
        "Med en gratis nøkkel fra web3forms.com sendes forslaget automatisk. Uten nøkkel åpnes et e-postutkast. Alle forslag lagres også lokalt.",
      ),
    ]),
  );

  /* ========== Data ========== */
  const importFil = el("input", { type: "file", accept: "application/json", class: "skjult" });
  importFil.addEventListener("change", (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    const leser = new FileReader();
    leser.onload = () => {
      try {
        erstattData(JSON.parse(leser.result));
        toast("Data importert ✓");
        gaaTil("idag");
      } catch (e) {
        toast("Kunne ikke lese fila");
      }
    };
    leser.readAsText(f);
    ev.target.value = "";
  });

  rutenett.append(
    kort("💾 Data", [
      el("div", { class: "stabel", style: { gap: "8px" } }, [
        el(
          "button",
          {
            class: "btn sek",
            onclick: () => {
              const blob = new Blob([JSON.stringify(hentData(), null, 2)], {
                type: "application/json",
              });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = "familieplan-" + new Date().toISOString().slice(0, 10) + ".json";
              a.click();
              URL.revokeObjectURL(a.href);
            },
          },
          "⬇️ Eksporter som JSON",
        ),
        el("label", { class: "btn sek", style: { textAlign: "center", cursor: "pointer" } }, [
          document.createTextNode("⬆️ Importer fra JSON"),
          importFil,
        ]),
        el(
          "button",
          {
            class: "btn rod",
            onclick: async () => {
              if (
                !(await bekreft("Slette ALL data og starte på nytt? Dette kan ikke angres.", {
                  ok: "Slett alt",
                  farlig: true,
                }))
              )
                return;
              nullstillAlt();
              toast("All data nullstilt");
              gaaTil("idag");
            },
          },
          "🗑️ Nullstill ALL data",
        ),
      ]),
      el(
        "div",
        { class: "hjelp" },
        "Data lagres bare i denne nettleseren. Ta en eksport innimellom som sikkerhetskopi.",
      ),
    ]),
  );

  /* ========== Deling ========== */
  if (skyErKonfigurert()) {
    const synkStatus = el("div", { class: "status-linje" }, "Sjekker …");
    const brukerLinje = el("div", { class: "hjelp" });
    const knapper = el("div", { class: "rad" });

    async function tegnSynk() {
      const s = skyStatus();
      const bruker = await innloggetBruker().catch(() => null);
      const lokalt = harValgtKunLokalt();

      synkStatus.className =
        "status-linje" +
        (s.tilstand === "paa" ? " status-ok" : s.tilstand === "feil" ? " status-feil" : "");
      synkStatus.textContent = lokalt
        ? "Appen brukes bare på denne enheten. Ingenting deles."
        : s.melding || "Ikke pålogget";

      brukerLinje.textContent = bruker ? "Innlogget som " + bruker.email : "";

      knapper.innerHTML = "";
      if (bruker) {
        knapper.append(
          el(
            "button",
            {
              class: "btn sek liten",
              onclick: async () => {
                await loggUt();
                settKunLokalt(true);
                toast("Logget ut");
                location.reload();
              },
            },
            "Logg ut",
          ),
        );
      } else {
        knapper.append(
          el(
            "button",
            {
              class: "btn liten",
              onclick: () => {
                settKunLokalt(false);
                location.reload();
              },
            },
            "Logg inn og del med familien",
          ),
        );
      }
    }

    rutenett.append(
      kort("☁️ Deling med familien", [
        synkStatus,
        brukerLinje,
        knapper,
        el(
          "div",
          { class: "hjelp" },
          "Når dere er innlogget, ser alle den samme planen. Endringer dukker opp på de andre enhetene med én gang. Redigerer to personer samme rute i samme sekund, er det den siste som blir stående.",
        ),
      ]),
    );

    tegnSynk();
    const avsluttSynk = vedSkyendring(tegnSynk);
    rot.addEventListener("fjernet", avsluttSynk);
  }

  /* ========== Om ========== */
  rutenett.append(
    kort("ℹ️ Om appen", [
      el("p", { style: { margin: "0 0 8px", fontSize: "15px" } }, "Familieplanlegger versjon 5."),
      el(
        "div",
        { class: "hjelp" },
        "Værdata fra MET Norway, bussavganger fra Entur. Begge er åpne tjenester uten innlogging.",
      ),
    ]),
  );

  rot.append(
    el("div", { class: "side-topp" }, [
      el("div", {}, [
        el("h2", {}, "Innstillinger"),
        el("p", { class: "undertekst" }, "Alt som styrer hvordan appen oppfører seg."),
      ]),
    ]),
    rutenett,
  );

  tegnFri();
  tegnBhg();
  tegnFaste();
  oppdaterKalStatus();
  oppdaterFilStatus();

  const avslutt = abonner((_, grunn) => {
    if (["erstattet", "nullstilt"].includes(grunn)) gaaTil("innstillinger");
  });

  return () => avslutt();
}
