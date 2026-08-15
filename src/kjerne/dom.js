/* ============================================================
   Små DOM-hjelpere som brukes overalt i appen
   ============================================================ */

export function $(velger, rot = document) {
  return rot.querySelector(velger);
}

export function $$(velger, rot = document) {
  return Array.from(rot.querySelectorAll(velger));
}

/** Escaper tekst som skal inn i innerHTML. */
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

/**
 * Lager et element.
 * el("div", {class:"kort", onclick: fn}, "tekst" | [barn])
 */
export function el(tag, attr = {}, barn = null) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k === "tekst") n.textContent = v;
    else if (k === "dataset") Object.assign(n.dataset, v);
    else if (k === "style" && typeof v === "object") Object.assign(n.style, v);
    else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  if (barn != null) {
    const liste = Array.isArray(barn) ? barn : [barn];
    for (const b of liste) {
      if (b == null || b === false) continue;
      n.append(b instanceof Node ? b : document.createTextNode(String(b)));
    }
  }
  return n;
}

/**
 * Legger til barn og hopper over null/false/undefined.
 * (node.append(null) ville skrevet ut teksten "null".)
 */
export function tilfoy(node, ...barn) {
  barn.flat().forEach((b) => {
    if (b === null || b === undefined || b === false) return;
    node.append(b instanceof Node ? b : document.createTextNode(String(b)));
  });
  return node;
}

/** Tømmer et element for innhold. */
export function tom(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

/** Setter innerHTML og returnerer noden (for kjeding). */
export function html(node, markup) {
  node.innerHTML = markup;
  return node;
}

/** Delegert klikk-lytter: klikkPaa(rot, ".chip", (el, ev) => …) */
export function klikkPaa(rot, velger, handler) {
  rot.addEventListener("click", (ev) => {
    const treff = ev.target.closest(velger);
    if (treff && rot.contains(treff)) handler(treff, ev);
  });
}

/** Justerer høyden på en textarea etter innholdet. */
export function autoHoyde(ta, min = 30) {
  if (!ta) return;
  ta.style.height = "auto";
  ta.style.height = Math.max(min, ta.scrollHeight) + "px";
}
