/* ============================================================
   Handleliste – gruppert etter hvor varene ligger i butikken.
   ============================================================ */

import { el, esc } from "../kjerne/dom.js";
import { toast } from "../kjerne/toast.js";
import { bekreft } from "../kjerne/modal.js";
import { hentData, lagre, abonner } from "../kjerne/lager.js";
import { KATEGORIER, kategoriNavn, kategoriEmoji } from "../data/handlekategorier.js";
import {
  leggVare,
  fjernVare,
  tommAvkryssede,
  tommAlt,
  grupperteVarer,
  byggFraUka,
  somTekst,
} from "../funksjoner/handleliste.js";

export function tegn(rot) {
  const innhold = el("div");
  const fremdrift = el("div", { class: "handle-fremdrift" }, el("div"));

  /* ---------- Legg til vare ---------- */
  const felt = el("input", { placeholder: "Legg til vare …" });
  const kategoriVelger = el("select");
  kategoriVelger.innerHTML =
    `<option value="">Automatisk kategori</option>` +
    KATEGORIER.map((k) => `<option value="${k.id}">${k.em} ${esc(k.navn)}</option>`).join("");

  function legg() {
    const v = felt.value.trim();
    if (!v) return;
    leggVare(v, "", kategoriVelger.value);
    lagre();
    felt.value = "";
    tegnListe();
    felt.focus();
  }

  felt.addEventListener("keydown", (e) => {
    if (e.key === "Enter") legg();
  });

  /* ---------- Topplinje ---------- */
  const topp = el("div", { class: "side-topp" }, [
    el("div", {}, [
      el("h2", {}, "Handleliste"),
      el(
        "p",
        { class: "undertekst" },
        "Varene er sortert etter hvor de ligger i butikken. Like varer fra flere middager slås sammen.",
      ),
    ]),
    el("div", { class: "rad" }, [
      el(
        "button",
        {
          class: "btn amber",
          onclick: () => {
            const n = byggFraUka();
            tegnListe();
            toast(n ? `La til ${n} varer fra ukas middager 🛒` : "Ingen middager valgt ennå");
          },
        },
        "🍽️ Hent fra ukas middager",
      ),
      el(
        "button",
        {
          class: "btn sek",
          onclick: async () => {
            const tekst = somTekst();
            if (navigator.share) {
              try {
                await navigator.share({ title: "Handleliste", text: tekst });
                return;
              } catch (e) {
                /* brukeren avbrøt – prøv utklippstavle */
              }
            }
            try {
              await navigator.clipboard.writeText(tekst);
              toast("Handlelista er kopiert 📋");
            } catch (e) {
              toast("Klarte ikke kopiere lista");
            }
          },
        },
        "📤 Del lista",
      ),
    ]),
  ]);

  /* ---------- Tegning ---------- */
  function tegnListe() {
    const varer = hentData().handle;
    innhold.innerHTML = "";

    const ferdige = varer.filter((v) => v.d).length;
    const prosent = varer.length ? Math.round((ferdige / varer.length) * 100) : 0;
    fremdrift.firstChild.style.width = prosent + "%";
    fremdrift.classList.toggle("skjult", !varer.length);

    if (!varer.length) {
      innhold.append(
        el(
          "div",
          { class: "tom-tilstand" },
          "Handlelista er tom. Legg til varer under, eller hent ingrediensene fra ukas middager.",
        ),
      );
      return;
    }

    grupperteVarer().forEach(({ kategori, varer: iGruppe }) => {
      const gruppe = el("div", { class: "handle-gruppe" });
      const gjenstaar = iGruppe.filter(({ vare }) => !vare.d).length;
      gruppe.append(
        el("h3", {}, [
          document.createTextNode(`${kategoriEmoji(kategori)} ${kategoriNavn(kategori)}`),
          el("span", { class: "antall" }, `${gjenstaar} igjen`),
        ]),
      );

      iGruppe.forEach(({ vare, indeks }) => {
        const boks = el("input", { type: "checkbox" });
        boks.checked = !!vare.d;
        boks.addEventListener("change", () => {
          vare.d = boks.checked;
          lagre();
          tegnListe();
        });

        const slett = el("button", { class: "x", "aria-label": "Fjern" }, "✕");
        slett.addEventListener("click", () => {
          fjernVare(indeks);
          tegnListe();
        });

        gruppe.append(
          el("div", { class: "liste-rad" }, [
            boks,
            el("span", { class: "t" + (vare.d ? " ferdig" : "") }, vare.t),
            vare.kilde ? el("span", { class: "kilde-tag" }, vare.kilde) : null,
            slett,
          ]),
        );
      });

      innhold.append(gruppe);
    });
  }

  /* ---------- Bunnknapper ---------- */
  const bunn = el("div", { class: "rad", style: { marginTop: "16px" } }, [
    el(
      "button",
      {
        class: "btn sek liten",
        onclick: () => {
          tommAvkryssede();
          tegnListe();
          toast("Avkryssede varer fjernet");
        },
      },
      "Tøm avkryssede",
    ),
    el(
      "button",
      {
        class: "btn sek liten",
        onclick: async () => {
          if (!hentData().handle.length) return;
          if (!(await bekreft("Tømme hele handlelista?", { ok: "Tøm", farlig: true }))) return;
          tommAlt();
          tegnListe();
          toast("Handlelista er tømt");
        },
      },
      "Tøm hele lista",
    ),
  ]);

  const kort = el("div", { class: "kort polstret" }, [
    fremdrift,
    innhold,
    el("div", { class: "legg-rad" }, [felt, kategoriVelger, el("button", { onclick: legg }, "＋ Legg til")]),
    bunn,
  ]);

  rot.append(topp, kort);
  tegnListe();

  const avslutt = abonner((_, grunn) => {
    if (["handle", "erstattet", "nullstilt", "annen-fane"].includes(grunn)) tegnListe();
  });

  return () => avslutt();
}
