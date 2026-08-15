/* ============================================================
   Forslagsboks – sender ønsker til appen på e-post.
   Med en gratis Web3Forms-nøkkel sendes det automatisk, ellers
   åpnes et e-postutkast.
   ============================================================ */

import { FORSLAG_EPOST } from "../data/standard.js";
import { hentData, lagre } from "../kjerne/lager.js";

export async function sendForslag({ navn, tekst }) {
  if (!tekst || !tekst.trim()) throw new Error("Skriv et forslag først");

  const data = hentData();
  data.forslag.push({ navn: navn || "", tekst, dato: new Date().toISOString() });
  lagre();

  const key = (data.innst.web3formKey || "").trim();
  if (key) {
    try {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: key,
          subject: "Forslag til Familieplanlegger",
          from_name: navn || "Familieplanlegger",
          message: tekst,
        }),
      });
      const j = await r.json();
      if (j.success) return { metode: "auto" };
    } catch (e) {
      /* faller tilbake til e-postutkast */
    }
  }

  aapneEpostutkast(navn, tekst);
  return { metode: "epost" };
}

export function aapneEpostutkast(navn, tekst) {
  const body = (navn ? "Fra: " + navn + "\n\n" : "") + tekst;
  window.location.href =
    "mailto:" +
    FORSLAG_EPOST +
    "?subject=" +
    encodeURIComponent("Forslag til Familieplanlegger") +
    "&body=" +
    encodeURIComponent(body);
}
