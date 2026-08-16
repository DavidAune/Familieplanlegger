/* ============================================================
   Appskall – topplinje med dato, klokke og faner.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { SIDER, lenkeTil, naavaerendeSti, vedRuteendring } from "../kjerne/ruter.js";
import { isoUke } from "../kjerne/dato.js";
import { hjemmeIdagBadges } from "../kjerne/familie.js";
import { abonner, hentData, oppdater } from "../kjerne/lager.js";
import { apneSondagsplanlegging } from "../funksjoner/sondag.js";
import { settTema, nesteTema, temaIkon } from "./tema.js";
import { skyStatus, vedSkyendring } from "../tjenester/sky.js";

let datoEl, klokkeEl, badgeEl, navEl, temaKnapp, synkEl;

function tegnDato() {
  const naa = new Date();
  const t = naa.toLocaleDateString("no-NO", { weekday: "long", day: "numeric", month: "long" });
  datoEl.textContent = t.charAt(0).toUpperCase() + t.slice(1) + " · uke " + isoUke(naa);
}

function tegnKlokke() {
  klokkeEl.textContent = new Date().toLocaleTimeString("no-NO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function tegnBadges() {
  badgeEl.innerHTML = hjemmeIdagBadges()
    .map(
      (b) =>
        `<span class="hjemme-badge" style="background:${esc(b.farge)}">${esc(b.emoji)} ${esc(
          b.navn,
        )} er hjemme</span>`,
    )
    .join(" ");
}

function tegnFaner() {
  const aktiv = naavaerendeSti();
  navEl.innerHTML = SIDER.map(
    (s) =>
      `<a href="${lenkeTil(s.sti)}" class="${s.sti === aktiv ? "aktiv" : ""}">${s.ikon} ${esc(
        s.navn,
      )}</a>`,
  ).join("");
}

function tegnSynk() {
  const s = skyStatus();
  if (s.tilstand === "av") {
    synkEl.classList.add("skjult");
    return;
  }
  synkEl.classList.remove("skjult");
  synkEl.className =
    "synk-merke" + (s.tilstand === "feil" ? " feil" : s.tilstand === "kobler" ? " kobler" : "");
  synkEl.innerHTML = "";
  synkEl.append(el("span", { class: "synk-prikk" }));
  synkEl.append(
    el(
      "span",
      {},
      s.tilstand === "paa" ? "Delt med familien" : s.tilstand === "kobler" ? "Kobler til …" : "Synk feilet",
    ),
  );
  synkEl.title = s.melding || "";
}

export function byggSkall(header) {
  datoEl = el("span");
  klokkeEl = el("span", { class: "klokke" });
  badgeEl = el("span", { class: "badges" });
  navEl = el("nav", { class: "faner", "aria-label": "Hovedmeny" });

  const merke = el("div", { class: "merke" }, [
    el("span", { class: "logo" }, "🏡"),
    el("div", {}, [
      el("h1", {}, "Familieplanlegger"),
      el("div", { class: "dato" }, [datoEl, document.createTextNode(" · "), klokkeEl]),
    ]),
    badgeEl,
  ]);

  temaKnapp = el("button", {
    class: "btn sek liten tema-knapp",
    title: "Bytt mellom lyst og mørkt utseende",
    onclick: () => {
      const nytt = nesteTema(hentData().innst.tema);
      oppdater((d) => (d.innst.tema = nytt), "tema");
      settTema(nytt);
      temaKnapp.textContent = temaIkon(nytt);
    },
  });

  synkEl = el("div", { class: "synk-merke skjult", title: "" });

  const knapper = el("div", { class: "topp-knapper" }, [
    synkEl,
    el(
      "button",
      { class: "btn amber pille", onclick: () => apneSondagsplanlegging() },
      "🗓️ Søndagsplanlegging",
    ),
    temaKnapp,
    el("button", { class: "btn sek liten", onclick: () => window.print() }, "🖨️ Skriv ut"),
  ]);

  header.append(el("div", { class: "toprad" }, [merke, knapper]), navEl);

  temaKnapp.textContent = temaIkon(hentData().innst.tema);
  tegnSynk();
  vedSkyendring(tegnSynk);
  tegnDato();
  tegnKlokke();
  tegnBadges();
  tegnFaner();

  setInterval(tegnKlokke, 30000);
  setInterval(() => {
    tegnDato();
    tegnBadges();
  }, 3600000);

  vedRuteendring(tegnFaner);
  abonner(() => {
    tegnBadges();
    temaKnapp.textContent = temaIkon(hentData().innst.tema);
  });
}
