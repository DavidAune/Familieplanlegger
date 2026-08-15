/* ============================================================
   Modulene i sidespalten på ukeplanen: huskeliste, buss,
   vær i norske byer og bildeplan.
   Hver funksjon returnerer et ferdig .modul-element.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { hentData, lagre, filLager } from "../kjerne/lager.js";
import { hhmm } from "../kjerne/dato.js";
import { hentAvganger } from "../tjenester/buss.js";
import { hentNaa } from "../tjenester/vaer.js";
import { BYER, KEY_BILDE } from "../data/standard.js";

/** `flyttbar: false` brukes der modulen ikke kan dras (I dag-siden). */
function modulRamme(id, innhold, flyttbar = true) {
  const ramme = el("div", { class: "modul", dataset: { modul: id } });
  if (flyttbar)
    ramme.append(
      el("button", { class: "dra", draggable: "true", title: "Dra for å flytte" }, "⠿ flytt"),
    );
  ramme.append(innhold);
  return ramme;
}

/** Intervall som stopper av seg selv når elementet er borte fra siden. */
function selvstoppendeIntervall(element, fn, ms) {
  const id = setInterval(() => {
    if (!element.isConnected) {
      clearInterval(id);
      return;
    }
    fn();
  }, ms);
}

/* ---------- Huskeliste (post-it) ---------- */
export function lagHuskeliste({ flyttbar = true } = {}) {
  const liste = el("ul");
  const felt = el("input", { placeholder: "Nytt punkt …" });

  function tegn() {
    const d = hentData();
    liste.innerHTML = "";
    if (!d.postit.length) {
      liste.append(el("li", { class: "tom" }, "Ingenting å huske akkurat nå 🎉"));
    }
    d.postit.forEach((p, i) => {
      const boks = el("input", { type: "checkbox" });
      boks.checked = !!p.d;
      boks.addEventListener("change", () => {
        p.d = boks.checked;
        lagre();
        tegn();
      });
      const slett = el("button", { class: "x", "aria-label": "Slett" }, "✕");
      slett.addEventListener("click", () => {
        d.postit.splice(i, 1);
        lagre();
        tegn();
      });
      liste.append(el("li", {}, [boks, el("span", { class: p.d ? "ferdig" : "" }, p.t), slett]));
    });
  }

  function legg() {
    const v = felt.value.trim();
    if (!v) return;
    hentData().postit.push({ t: v, d: false });
    felt.value = "";
    lagre();
    tegn();
  }

  felt.addEventListener("keydown", (e) => {
    if (e.key === "Enter") legg();
  });

  const postit = el("div", { class: "postit" }, [
    el("h3", {}, "📌 Huskeliste"),
    liste,
    el("div", { class: "legg" }, [felt, el("button", { onclick: legg }, "＋")]),
  ]);

  tegn();
  return modulRamme("huskeliste", postit, flyttbar);
}

/* ---------- Buss ---------- */
export function lagBussboks({ flyttbar = true } = {}) {
  const innhold = el("div", {}, el("div", { class: "oppdatert" }, "Henter avganger …"));
  const oppdatert = el("div", { class: "oppdatert" });
  const linjeNr = el("span", { class: "busslinje" }, hentData().innst.bussLinje);
  const stoppNavn = el("span", {}, hentData().innst.stopSok || "Utleirmarka");

  const boks = el("div", { class: "kort bussboks" }, [
    el("h3", {}, [
      linjeNr,
      el("span", {}, " Buss mot sentrum"),
      el("br"),
      el("span", { class: "under" }, ["fra ", stoppNavn]),
    ]),
    innhold,
    oppdatert,
  ]);

  async function oppdater() {
    linjeNr.textContent = hentData().innst.bussLinje;
    try {
      const { stoppNavn: navn, avganger } = await hentAvganger(5);
      if (navn) stoppNavn.textContent = navn;
      if (!avganger.length) {
        innhold.innerHTML = `<div class="oppdatert">Ingen avganger mot sentrum for linje ${esc(
          hentData().innst.bussLinje,
        )} nå.</div>`;
      } else {
        innhold.innerHTML = avganger
          .map((a) => {
            let rt = "";
            if (a.sanntid)
              rt =
                a.forsinkelse > 0
                  ? `<span class="rt sein">+${a.forsinkelse} min</span>`
                  : `<span class="rt bra">i rute</span>`;
            return `<div class="avgang"><span class="tid">${hhmm(a.tid)}</span><span class="dest">${esc(
              a.mot,
            )}</span>${rt}</div>`;
          })
          .join("");
      }
      oppdatert.textContent = "Oppdatert kl. " + hhmm(new Date());
    } catch (e) {
      innhold.innerHTML = `<div class="oppdatert">Bussavganger ikke tilgjengelig akkurat nå.</div>`;
      oppdatert.textContent = "";
    }
  }

  oppdater();
  selvstoppendeIntervall(boks, oppdater, 60000);
  return modulRamme("buss", boks, flyttbar);
}

/* ---------- Vær i norske byer ---------- */
export function lagByvaer({ flyttbar = true } = {}) {
  const liste = el("div");
  liste.innerHTML = BYER.map(
    (b, i) =>
      `<div class="byrad"><span class="em" data-em="${i}">🌡️</span><span class="navn">${esc(
        b.n,
      )}</span><span class="liten" data-liten="${i}">…</span><span class="temp" data-temp="${i}">–</span></div>`,
  ).join("");

  const boks = el("div", { class: "kort byvaer-boks" }, [
    el("h3", {}, "🌤️ Vær i Norge i dag"),
    liste,
  ]);

  BYER.forEach(async (by, i) => {
    try {
      const v = await hentNaa(by);
      liste.querySelector(`[data-em="${i}"]`).textContent = v.emoji;
      liste.querySelector(`[data-temp="${i}"]`).textContent = v.temp + "°";
      liste.querySelector(`[data-liten="${i}"]`).textContent = v.tekst || v.vind + " m/s";
    } catch (e) {
      const t = liste.querySelector(`[data-liten="${i}"]`);
      if (t) t.textContent = "ikke tilgj.";
    }
  });

  return modulRamme("byvaer", boks, flyttbar);
}

/* ---------- Bildeplan ---------- */
export function lagBildeplan({ flyttbar = true } = {}) {
  const innhold = el("div");

  function tegn() {
    const d = hentData();
    const bilde = filLager.les(KEY_BILDE);
    if (bilde) {
      const dato = d.skole.bildeDato
        ? new Date(d.skole.bildeDato).toLocaleDateString("no-NO", { day: "numeric", month: "long" })
        : "";
      innhold.innerHTML = `<img src="${bilde}" alt="Bilde av ukeplanen fra skolen"/><div class="hjelp">${esc(
        d.skole.bildeNavn || "",
      )}${dato ? " · lastet " + dato : ""}</div>`;
    } else {
      innhold.innerHTML = `<div class="bildeplan-tom">Ingen bildeplan lastet opp ennå. Ta et bilde av ukeplanen søndag og last den opp under ⚙️ Innstillinger → Skolerute.</div>`;
    }
  }

  tegn();
  const boks = el("div", { class: "kort bildeplan-boks" }, [
    el("h3", {}, "📸 Søndagens bildeplan"),
    innhold,
  ]);
  return modulRamme("bildeplan", boks, flyttbar);
}
