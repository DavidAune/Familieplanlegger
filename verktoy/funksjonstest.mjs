/* ============================================================
   Funksjonstest – klikker seg gjennom de viktigste flytene og
   sjekker at data lagres og vises riktig.

   Kjør:  npm run build && node verktoy/funksjonstest.mjs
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
  } catch {
    res.writeHead(404);
    res.end("ikke funnet");
  }
});
await new Promise((r) => tjener.listen(4322, r));

const BASE = "http://localhost:4322/index.html#/";
const feil = [];
let bestatt = 0;

function sjekk(navn, ok, detalj = "") {
  if (ok) {
    bestatt++;
    console.log("✓ " + navn);
  } else {
    feil.push(navn + (detalj ? " – " + detalj : ""));
    console.log("✗ " + navn + (detalj ? " – " + detalj : ""));
  }
}

const nettleser = await chromium.launch({
  executablePath: process.env.CHROMIUM_STI || "/opt/pw-browsers/chromium",
});
const kontekst = await nettleser.newContext({ locale: "nb-NO" });
await kontekst.route(/api\.met\.no|api\.entur\.io|web3forms/, (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);

// Kjør testene i lokal modus, så innloggingsskjermen ikke blokkerer
await kontekst.addInitScript(() => localStorage.setItem("fp_kun_lokalt", "1"));
const side = await kontekst.newPage();
side.on("pageerror", (e) => feil.push("[sidefeil] " + e.message));

async function gaa(sti) {
  await side.goto(BASE + sti, { waitUntil: "networkidle" });
  await side.waitForTimeout(250);
}

/* ---------- 1. Ukeplan: legg inn aktivitet via forslag ---------- */
await gaa("ukeplan");
await side.click('.cellebtn[data-rad="david"][data-dag="0"]');
await side.waitForSelector(".modal .chip");
await side.click(".modal .chip:has-text('Hjemmekontor')");
await side.click(".modal-knapper .btn");
await side.waitForTimeout(200);
let tekst = await side.innerText('.cellebtn[data-rad="david"][data-dag="0"]');
sjekk("Ukeplan: forslag legges i cellen", tekst.includes("Hjemmekontor"), tekst);

/* ---------- 2. Data overlever omlasting ---------- */
await side.reload({ waitUntil: "networkidle" });
await side.waitForTimeout(400);
tekst = await side.innerText('.cellebtn[data-rad="david"][data-dag="0"]');
sjekk("Ukeplan: aktiviteten lagres i nettleseren", tekst.includes("Hjemmekontor"), tekst);

/* ---------- 3. I dag viser samme aktivitet (hvis mandag) ---------- */
await gaa("idag");
const planTekst = await side.innerText(".idag-grid");
sjekk("I dag: siden viser dagens plan", planTekst.length > 20);

/* ---------- 4. Middager: velg rett for mandag ---------- */
await gaa("middager");
// Fjern eventuell valgt middag på mandag først
const harBytt = await side.locator(".middag-grid .dagkort").first().locator(".bytt").count();
if (harBytt) {
  const bytteknapp = side.locator(".middag-grid .dagkort").first().locator(".bytt").first();
  if ((await bytteknapp.innerText()) === "Bytt middag") await bytteknapp.click();
  await side.waitForTimeout(200);
}
await side.locator(".middag-grid .dagkort").first().locator(".forslag .f").first().click();
await side.waitForSelector(".modal");
const rettNavn = await side.innerText(".modal-topp h2");
await side.click(".modal-knapper .btn:has-text('Velg denne')");
await side.waitForTimeout(300);
const mandagKort = await side.locator(".middag-grid .dagkort").first().innerText();
sjekk("Middager: valgt rett vises på dagen", mandagKort.includes(rettNavn), mandagKort);

/* ---------- 4b. «Bytt middag» virker også på dager med standardmiddag ---------- */
// Fredag (indeks 4) har «taco» som standard i grunnoppsettet.
const fredag = side.locator(".middag-grid .dagkort").nth(4);
const harValgt = await fredag.locator(".valgt").count();
if (harValgt) {
  await fredag.locator(".bytt").click();
  await side.waitForTimeout(250);
  const forslagEtter = await fredag.locator(".forslag .f").count();
  sjekk("Middager: standardmiddag kan byttes bort", forslagEtter > 0, `${forslagEtter} forslag`);
} else {
  sjekk("Middager: standardmiddag kan byttes bort", true, "ingen standardmiddag satt");
}

/* ---------- 4c. Ukevelger: neste uke er tom, og man kommer tilbake ---------- */
await gaa("ukeplan");
const uke0 = await side.innerText(".ukevelger-tittel");
await side.click('.ukevelger-pil[aria-label="Neste uke"]');
await side.waitForTimeout(250);
const uke1 = await side.innerText(".ukevelger-tittel");
sjekk("Ukeplan: pilen blar til neste uke", uke0 !== uke1, `${uke0} → ${uke1}`);

const nesteUkeCelle = await side.innerText('.cellebtn[data-rad="david"][data-dag="0"]');
sjekk(
  "Ukeplan: neste uke starter tom",
  !nesteUkeCelle.includes("Hjemmekontor"),
  nesteUkeCelle,
);

// Legg inn noe i neste uke, og sjekk at det holder seg der
await side.click('.cellebtn[data-rad="maria"][data-dag="2"]');
await side.waitForSelector(".modal .chip");
await side.click(".modal .chip:has-text('Trening')");
await side.click(".modal-knapper .btn");
await side.waitForTimeout(200);

await side.click(".ukevelger .btn:has-text('Denne uka')");
await side.waitForTimeout(250);
const tilbake = await side.innerText(".ukevelger-tittel");
sjekk("Ukeplan: «Denne uka» går tilbake", tilbake === uke0, `${uke1} → ${tilbake}`);

const denneUkaCelle = await side.innerText('.cellebtn[data-rad="maria"][data-dag="2"]');
sjekk(
  "Ukeplan: uker holdes fra hverandre",
  !denneUkaCelle.includes("Trening"),
  denneUkaCelle,
);

await side.click('.ukevelger-pil[aria-label="Neste uke"]');
await side.waitForTimeout(250);
const nesteIgjen = await side.innerText('.cellebtn[data-rad="maria"][data-dag="2"]');
sjekk("Ukeplan: neste uke husker det som ble lagt inn", nesteIgjen.includes("Trening"), nesteIgjen);
await side.click(".ukevelger .btn:has-text('Denne uka')");
await side.waitForTimeout(200);

/* ---------- 4d. Ukesrapport ---------- */
await gaa("ukeplan");
await side.click(".uke-verktoy .btn:has-text('Ukesrapport')");
await side.waitForSelector(".ukesrapport", { timeout: 4000 });
const rapport = await side.innerText(".modal");
sjekk(
  "Ukesrapport: viser uka med innhold",
  rapport.includes("Ukesrapport") && rapport.includes("Hjemmekontor"),
  rapport.slice(0, 80).replace(/\n/g, " "),
);
await side.keyboard.press("Escape");
await side.waitForTimeout(200);

/* ---------- 5. Handleliste bygges fra ukas middager ---------- */
await gaa("handleliste");
await side.click(".btn:has-text('Hent fra ukas middager')");
await side.waitForTimeout(300);
const antallVarer = await side.locator(".handle-gruppe .liste-rad").count();
sjekk("Handleliste: varer hentes fra middagene", antallVarer > 0, `fant ${antallVarer}`);
const grupper = await side.locator(".handle-gruppe").count();
sjekk("Handleliste: varene grupperes per butikkategori", grupper > 1, `fant ${grupper} grupper`);

/* ---------- 6. Kryss av en vare ---------- */
await side.locator(".handle-gruppe .liste-rad input[type=checkbox]").first().check();
await side.waitForTimeout(200);
const avkrysset = await side.locator(".handle-gruppe .liste-rad .t.ferdig").count();
sjekk("Handleliste: avkryssing lagres", avkrysset > 0);

/* ---------- 7. Oppgaver teller opp kroner ---------- */
await gaa("oppgaver");
const forSum = await side.innerText(".sparegris .bel");
await side.locator(".oppgave").first().click();
await side.waitForTimeout(200);
const etterSum = await side.innerText(".sparegris .bel");
sjekk(
  "Oppgaver: kroner telles opp",
  parseInt(etterSum, 10) > parseInt(forSum, 10),
  `${forSum} → ${etterSum}`,
);

/* ---------- 8. Rydding: huk av steg ---------- */
await gaa("rydding");
await side.locator(".rydde-steg li").first().click();
await side.waitForTimeout(150);
const stegOk = await side.locator(".rydde-steg li.ok").count();
sjekk("Rydding: steg kan hukes av", stegOk === 1, `${stegOk} avhuket`);

/* ---------- 9. Familie: nytt medlem dukker opp i ukeplanen ---------- */
await gaa("familie");
await side.click(".side-topp .btn:has-text('Nytt familiemedlem')");
await side.waitForSelector(".modal");
await side.fill(".modal .felt input", "Testperson");
await side.click(".modal-knapper .btn:has-text('Legg til')");
await side.waitForTimeout(300);
await gaa("ukeplan");
// Radnavnene vises med store bokstaver via CSS, så vi sammenligner uavhengig av små/store.
const radNavn = (await side.innerText(".uketabell")).toLowerCase();
sjekk("Familie: nytt medlem får egen rad i ukeplanen", radNavn.includes("testperson"));

/* ---------- 10. Fjern medlemmet igjen ---------- */
await gaa("familie");
const kortAntallFor = await side.locator(".medlem-kort").count();
await side.locator(".medlem-kort").last().locator("button:has-text('Fjern medlem')").click();
await side.waitForSelector(".modal");
await side.click(".modal-knapper .btn:has-text('Fjern')");
await side.waitForTimeout(300);
const kortAntallEtter = await side.locator(".medlem-kort").count();
sjekk(
  "Familie: medlem kan fjernes igjen",
  kortAntallEtter === kortAntallFor - 1,
  `${kortAntallFor} → ${kortAntallEtter}`,
);

/* ---------- 11. Mørk modus ---------- */
await gaa("idag");
const temaFor = await side.getAttribute("html", "data-tema");
await side.click(".tema-knapp");
await side.waitForTimeout(200);
const temaEtter = await side.getAttribute("html", "data-tema");
sjekk(
  "Tema: knappen bytter utseende",
  temaFor !== temaEtter && ["lys", "mork", "auto"].includes(temaEtter),
  `${temaFor} → ${temaEtter}`,
);

// Valget skal overleve omlasting
await side.reload({ waitUntil: "networkidle" });
await side.waitForTimeout(300);
const temaEtterLasting = await side.getAttribute("html", "data-tema");
sjekk("Tema: valget huskes", temaEtterLasting === temaEtter, `${temaEtter} → ${temaEtterLasting}`);

/* ---------- 12. Bursdag legges inn og vises ---------- */
await gaa("familie");
const bFelt = side.locator(".kort:has-text('Bursdager') .legg-rad input").first();
await bFelt.fill("Bestemor");
await side.locator('.kort:has-text("Bursdager") .legg-rad input[type=date]').fill("1955-03-12");
await side.click('.kort:has-text("Bursdager") .legg-rad button');
await side.waitForTimeout(250);
const bursdagTekst = await side.innerText('.kort:has-text("Bursdager")');
sjekk("Familie: bursdag lagres", bursdagTekst.includes("Bestemor"));

/* ---------- 13. Eksport gir gyldig JSON ---------- */
await gaa("innstillinger");
const eksport = await side.evaluate(() => {
  const raa = localStorage.getItem("familieplanlegger_v1");
  try {
    const d = JSON.parse(raa);
    return {
      ok: true,
      medlemmer: d.medlemmer.length,
      harUker: !!d.uker && Object.keys(d.uker).length > 0,
    };
  } catch {
    return { ok: false };
  }
});
sjekk(
  "Data: lagret JSON er gyldig",
  eksport.ok && eksport.harUker && eksport.medlemmer >= 5,
  JSON.stringify(eksport),
);

await nettleser.close();
tjener.close();

console.log(`\n${bestatt} tester bestått, ${feil.length} feil`);
if (feil.length) {
  console.error("\nFeil:");
  feil.forEach((f) => console.error(" - " + f));
  process.exit(1);
}
console.log("Alt OK ✓");
