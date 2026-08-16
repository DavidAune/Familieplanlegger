/* ============================================================
   Familieplanlegger – oppstart.

   Denne fila gjør fire ting:
   1) laster stilark, 2) leser inn lagrede data,
   3) bygger topplinjen, 4) starter ruteren.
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

import { $ } from "./kjerne/dom.js";
import { lastInn, hentData, lagre, startFanesynk } from "./kjerne/lager.js";
import { startRuter } from "./kjerne/ruter.js";
import { byggSkall } from "./ui/skall.js";
import { settTema, settStorskjerm } from "./ui/tema.js";
import { hentKalender } from "./tjenester/ical.js";
import { tilbakestillAktivUke, ryddGamleUker } from "./kjerne/uker.js";

function start() {
  const data = lastInn();

  settTema(data.innst.tema);
  settStorskjerm(data.innst.storskjerm);
  startFanesynk();

  // Start alltid på inneværende uke, og rydd bort gamle tomme uker
  tilbakestillAktivUke();
  if (ryddGamleUker()) lagre();

  byggSkall($("#app-header"));
  startRuter($("#app-main"));

  // Oppdater kalenderen i bakgrunnen ved oppstart og hver time.
  const oppdaterKalender = () => {
    if (!(hentData().kalender.url || "").trim()) return;
    hentKalender().catch(() => {
      /* stille – status vises under Innstillinger */
    });
  };
  oppdaterKalender();
  setInterval(oppdaterKalender, 3600000);

  registrerServiceWorker();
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
