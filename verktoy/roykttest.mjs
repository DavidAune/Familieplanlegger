/* ============================================================
   Røyktest: laster hver side i en ekte nettleser og feiler
   hvis konsollen viser feil eller siden ikke får innhold.

   Kjør:  node verktoy/roykttest.mjs
   (krever at «npm run build» er kjørt først)
   ============================================================ */

import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = fileURLToPath(new URL("../dist", import.meta.url));
const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

const tjener = createServer(async (req, res) => {
  try {
    let sti = decodeURIComponent(req.url.split("?")[0]);
    if (sti === "/") sti = "/index.html";
    const fil = join(ROT, normalize(sti).replace(/^(\.\.[/\\])+/, ""));
    const innhold = await readFile(fil);
    res.writeHead(200, { "Content-Type": MIME[extname(fil)] || "application/octet-stream" });
    res.end(innhold);
  } catch (e) {
    res.writeHead(404);
    res.end("ikke funnet");
  }
});

await new Promise((r) => tjener.listen(4321, r));

const SIDER = [
  "idag",
  "ukeplan",
  "middager",
  "handleliste",
  "oppgaver",
  "rydding",
  "familie",
  "innstillinger",
];

const nettleser = await chromium.launch({
  executablePath: process.env.CHROMIUM_STI || "/opt/pw-browsers/chromium",
});
const kontekst = await nettleser.newContext({ locale: "nb-NO" });

// Svar tomt på eksterne API-kall, så testen er rask og uavhengig av nett
await kontekst.route(/api\.met\.no|api\.entur\.io|web3forms/, (rute) =>
  rute.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);

// Kjør testene i lokal modus, så innloggingsskjermen ikke blokkerer
await kontekst.addInitScript(() => localStorage.setItem("fp_kun_lokalt", "1"));

const side = await kontekst.newPage();
const feil = [];

side.on("console", (m) => {
  if (m.type() === "error") feil.push(`[konsoll] ${m.text()}`);
});
side.on("pageerror", (e) => feil.push(`[sidefeil] ${e.message}`));

let ok = 0;
for (const sti of SIDER) {
  const forFeil = feil.length;
  await side.goto(`http://localhost:4321/index.html#/${sti}`, { waitUntil: "networkidle" });
  await side.waitForTimeout(350);
  const innhold = await side.evaluate(() => document.querySelector("#app-main")?.innerText?.trim() || "");
  if (innhold.length < 10) feil.push(`[tomt] Siden «${sti}» har nesten ikke innhold`);
  // Fanger opp node.append(null), som skriver ut teksten "null" på siden
  if (/(^|\s)(null|undefined|NaN|\[object Object\])(\s|$)/.test(innhold))
    feil.push(`[rusk] Siden «${sti}» viser «null», «undefined» eller lignende som tekst`);
  const nyeFeil = feil.length - forFeil;
  console.log(`${nyeFeil ? "✗" : "✓"} ${sti}${nyeFeil ? ` (${nyeFeil} feil)` : ""}`);
  if (!nyeFeil) ok++;
}

// Test at en modal kan åpnes og lukkes
await side.goto("http://localhost:4321/index.html#/ukeplan", { waitUntil: "networkidle" });
await side.waitForTimeout(300);
await side.click(".cellebtn");
await side.waitForSelector(".modal-bg .modal", { timeout: 3000 });
await side.keyboard.press("Escape");
await side.waitForTimeout(200);
const modalBorte = (await side.locator(".modal-bg").count()) === 0;
console.log(`${modalBorte ? "✓" : "✗"} celleredigering åpnes og lukkes`);
if (!modalBorte) feil.push("[modal] Celleredigereren lukket seg ikke");

await nettleser.close();
tjener.close();

console.log(`\n${ok}/${SIDER.length} sider uten feil`);
if (feil.length) {
  console.error("\nFeil funnet:");
  feil.forEach((f) => console.error(" - " + f));
  process.exit(1);
}
console.log("Alt OK ✓");
