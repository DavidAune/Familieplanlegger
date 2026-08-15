/* ============================================================
   Minirutenettet på ukeplanen: hjemmeoppgaver og pakkelister.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { hentData, lagre } from "../kjerne/lager.js";
import { medlemmer } from "../kjerne/familie.js";

function modulRamme(id, innhold) {
  const ramme = el("div", { class: "modul", dataset: { modul: id } });
  ramme.append(el("button", { class: "dra", draggable: "true", title: "Dra for å flytte" }, "⠿ flytt"));
  ramme.append(innhold);
  return ramme;
}

/* ---------- Hvem gjør hva hjemme ---------- */
export function lagHjemmeliste() {
  const liste = el("div");
  const felt = el("input", { placeholder: "Oppgave (f.eks. tøyvask)" });

  function tegn() {
    const d = hentData();
    liste.innerHTML = "";
    if (!d.hjemme.length) {
      liste.append(el("div", { class: "tom-tilstand" }, "Ingen oppgaver lagt inn."));
    }
    d.hjemme.forEach((h, i) => {
      const boks = el("input", { type: "checkbox" });
      boks.checked = !!h.d;
      boks.addEventListener("change", () => {
        h.d = boks.checked;
        lagre();
        tegn();
      });

      const navn = el("span", { class: "t" + (h.d ? " ferdig" : "") }, h.t);

      const ansvarlig = el("select", { class: "ansv" });
      const valg = [...medlemmer().map((m) => m.navn), "Begge", "Alle"];
      ansvarlig.innerHTML = valg
        .map((m) => `<option ${m === h.ansvarlig ? "selected" : ""}>${esc(m)}</option>`)
        .join("");
      ansvarlig.addEventListener("change", () => {
        h.ansvarlig = ansvarlig.value;
        lagre();
      });

      const frist = el("input", { type: "date", class: "frist", value: h.frist || "" });
      frist.addEventListener("input", () => {
        h.frist = frist.value;
        lagre();
      });

      const slett = el("button", { class: "x", "aria-label": "Slett" }, "✕");
      slett.addEventListener("click", () => {
        d.hjemme.splice(i, 1);
        lagre();
        tegn();
      });

      liste.append(el("div", { class: "hjemme-rad" }, [boks, navn, ansvarlig, frist, slett]));
    });
  }

  function legg() {
    const v = felt.value.trim();
    if (!v) return;
    const forsteVoksne = medlemmer().find((m) => m.rolle !== "barn");
    hentData().hjemme.push({
      t: v,
      ansvarlig: forsteVoksne?.navn || "Alle",
      frist: "",
      d: false,
    });
    felt.value = "";
    lagre();
    tegn();
  }

  felt.addEventListener("keydown", (e) => {
    if (e.key === "Enter") legg();
  });

  tegn();

  const kort = el("div", { class: "kort polstret" }, [
    el("p", { class: "seksjon-tittel" }, "🧦 Hvem gjør hva hjemme?"),
    liste,
    el("div", { class: "legg-rad" }, [felt, el("button", { onclick: legg }, "＋ Legg til")]),
  ]);

  return modulRamme("hjemme", kort);
}

/* ---------- Pakkeliste ---------- */
export function lagPakkeliste() {
  let aktiv = "tur";
  const faner = el("div", { class: "pakke-faner" });
  const liste = el("div");
  const felt = el("input", { placeholder: "Legg til ting …" });

  function tegnFaner() {
    faner.innerHTML = "";
    Object.keys(hentData().pakke).forEach((navn) => {
      const knapp = el(
        "button",
        { class: navn === aktiv ? "aktiv" : "" },
        navn.charAt(0).toUpperCase() + navn.slice(1),
      );
      knapp.addEventListener("click", () => {
        aktiv = navn;
        tegnFaner();
        tegn();
      });
      faner.append(knapp);
    });
  }

  function tegn() {
    const d = hentData();
    liste.innerHTML = "";
    (d.pakke[aktiv] || []).forEach((t, i) => {
      const slett = el("button", { class: "x", "aria-label": "Slett" }, "✕");
      slett.addEventListener("click", () => {
        d.pakke[aktiv].splice(i, 1);
        lagre();
        tegn();
      });
      liste.append(el("div", { class: "liste-rad" }, [el("span", { class: "t" }, t), slett]));
    });
    if (!(d.pakke[aktiv] || []).length)
      liste.append(el("div", { class: "tom-tilstand" }, "Tom liste."));
  }

  function legg() {
    const v = felt.value.trim();
    if (!v) return;
    const d = hentData();
    if (!d.pakke[aktiv]) d.pakke[aktiv] = [];
    d.pakke[aktiv].push(v);
    felt.value = "";
    lagre();
    tegn();
  }

  felt.addEventListener("keydown", (e) => {
    if (e.key === "Enter") legg();
  });

  tegnFaner();
  tegn();

  const kort = el("div", { class: "kort polstret" }, [
    el("p", { class: "seksjon-tittel" }, "🎒 Pakkeliste"),
    faner,
    liste,
    el("div", { class: "legg-rad" }, [felt, el("button", { onclick: legg }, "＋")]),
  ]);

  return modulRamme("pakke", kort);
}
