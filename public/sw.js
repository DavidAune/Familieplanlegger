/* ============================================================
   Service worker – gjør appen installerbar og brukbar offline.

   Strategi:
   - App-skallet (HTML/JS/CSS) hentes fra nettet når det går, og
     serveres fra hurtiglageret når nettet er borte.
   - API-kall (vær, buss, kalender) går alltid rett på nettet.
   ============================================================ */

const LAGER = "familieplanlegger-v5";
const SKALL = ["./", "./index.html", "./manifest.webmanifest", "./ikon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(LAGER)
      .then((c) => c.addAll(SKALL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nokler) => Promise.all(nokler.filter((k) => k !== LAGER).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);

  if (e.request.method !== "GET") return;

  // Eksterne tjenester skal aldri mellomlagres
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(e.request)
      .then((svar) => {
        const kopi = svar.clone();
        caches.open(LAGER).then((c) => c.put(e.request, kopi)).catch(() => {});
        return svar;
      })
      .catch(() =>
        caches.match(e.request).then((treff) => treff || caches.match("./index.html")),
      ),
  );
});
