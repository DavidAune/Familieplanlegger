/* Kort tilbakemelding nederst på skjermen. */

let tidsavbrudd = null;

export function toast(tekst, ms = 2400) {
  const e = document.getElementById("toast");
  if (!e) return;
  e.textContent = tekst;
  e.classList.add("vis");
  clearTimeout(tidsavbrudd);
  tidsavbrudd = setTimeout(() => e.classList.remove("vis"), ms);
}
