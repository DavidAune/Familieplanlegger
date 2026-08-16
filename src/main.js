/* ============================================================
   Familieplanlegger – oppstart.

   Rekkefølgen her betyr noe:
   1) stilark, 2) lokale data, 3) innlogging hvis appen deles,
   4) topplinje og ruter, 5) sky-synk i bakgrunnen.
   All videre logikk ligger i sider/, funksjoner/ og kjerne/.
   ============================================================ */

import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/komponenter.css";
import "./styles/idag.css";
import "./styles/ukeplan.css";
import "./styles/middager.css";
import "./styles/oppgaver.css";
import "./styles/moduler.css";
import "./styles/innstillinger.css";
import "./styles/print.css";

import { $, el } from "./kjerne/dom.js";
import { lastInn, hentData, lagre, startFanesynk } from "./kjerne/lager.js";
import { startRuter } from "./kjerne/ruter.js";
import { byggSkall } from "./ui/skall.js";
import { settTema, settStorskjerm } from "./ui/tema.js";
import { visModal } from "./kjerne/modal.js";
import { hentKalender } from "./tjenester/ical.js";
import { tilbakestillAktivUke, ryddGamleUker } from "./kjerne/uker.js";
import { skyErKonfigurert } from "./sky-config.js";
import { innloggetBruker, startSynk, synkNaa } from "./tjenester/sky.js";
import { visInnlogging, harValgtKunLokalt } from "./ui/innlogging.js";

async function start() {
  const data = lastInn();

  settTema(data.innst.tema);
  settStorskjerm(data.innst.storskjerm);
  startFanesynk();

  // Start alltid på inneværende uke, og rydd bort gamle tomme uker
  tilbakestillAktivUke();
  if (ryddGamleUker()) lagre();

  const skalSynke = await avklarInnlogging();

  byggSkall($("#app-header"));
  startRuter($("#app-main"));

  if (skalSynke) {
    startSynk({ velgKilde: velgKilde }).catch((e) =>
      console.warn("Sky-synk startet ikke", e),
    );
    // Sørg for at siste endring rekker fram før appen legges bort
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") synkNaa();
    });
  }

  oppdaterKalenderJevnlig();
  registrerServiceWorker();
}

/**
 * Avgjør om appen skal kjøre delt eller bare lokalt.
 * Returnerer true hvis sky-synk skal startes.
 */
async function avklarInnlogging() {
  if (!skyErKonfigurert()) return false;
  if (harValgtKunLokalt()) return false;

  const bruker = await innloggetBruker().catch(() => null);
  if (bruker) return true;

  const valg = await visInnlogging();
  return valg === "paalogget";
}

/**
 * Både skyen og enheten har en plan fra før. Brukeren må velge
 * hvilken som skal gjelde – vi tør ikke gjette.
 */
function velgKilde() {
  return new Promise((resolver) => {
    let svart = false;
    const svar = (verdi) => {
      if (svart) return;
      svart = true;
      resolver(verdi);
    };

    visModal({
      emoji: "🔀",
      tittel: "To planer",
      meta: "Både skyen og denne enheten har innhold",
      vedLukk: () => svar("sky"),
      innhold: (lukk) => {
        const kropp = el("div");
        kropp.append(
          el(
            "p",
            { style: { margin: "0 0 8px", fontSize: "15px" } },
            "Hvilken av dem skal familien bruke videre? Den andre blir overskrevet.",
          ),
        );
        kropp.append(
          el("div", { class: "modal-knapper" }, [
            el(
              "button",
              {
                class: "btn",
                onclick: () => {
                  svar("sky");
                  lukk();
                },
              },
              "☁️ Bruk planen fra skyen",
            ),
            el(
              "button",
              {
                class: "btn sek",
                onclick: () => {
                  svar("lokal");
                  lukk();
                },
              },
              "📱 Last opp planen herfra",
            ),
          ]),
        );
        return kropp;
      },
    });
  });
}

function oppdaterKalenderJevnlig() {
  const hent = () => {
    if (!(hentData().kalender.url || "").trim()) return;
    hentKalender().catch(() => {
      /* stille – status vises under Innstillinger */
    });
  };
  hent();
  setInterval(hent, 3600000);
}

function registrerServiceWorker() {
  // Bare i bygget versjon – ellers ville hurtiglageret servert gamle filer
  // mens man utvikler.
  if (!import.meta.env.PROD) return;
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost") return;
  window.addEventListener("load", () => {
    const sti = new URL("sw.js", document.baseURI);
    navigator.serviceWorker.register(sti).catch(() => {
      /* offline-støtte er en bonus, ikke et krav */
    });
  });
}

start();
