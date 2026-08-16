/* Tar skjermbilder av sidene – nyttig for å se over utseendet.
   Kjør: npm run build && node verktoy/skjermbilder.mjs [mappe] */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = fileURLToPath(new URL("../dist", import.meta.url));
const UT = process.argv[2] || "skjermbilder";
const MIME={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json"};
const t=createServer(async(req,res)=>{try{let s=decodeURIComponent(req.url.split("?")[0]);if(s==="/")s="/index.html";const f=join(ROT,normalize(s));const c=await readFile(f);res.writeHead(200,{"Content-Type":MIME[extname(f)]||"application/octet-stream"});res.end(c);}catch{res.writeHead(404);res.end("x");}});
await new Promise(r=>t.listen(4323,r));
await mkdir(UT,{recursive:true});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_STI || "/opt/pw-browsers/chromium" });

async function knips(navn, sti, opts) {
  const ctx = await b.newContext({ locale: "nb-NO", ...opts });
  await ctx.route(/api\.met\.no|api\.entur\.io/, r => r.fulfill({status:200,contentType:"application/json",body:"{}"}));
  await ctx.route(/supabase\.co/, r => r.abort());
  if (!opts?.innlogging) await ctx.addInitScript(() => localStorage.setItem("fp_kun_lokalt", "1"));
  const p = await ctx.newPage();
  await p.goto(`http://localhost:4323/index.html#/${sti}`, { waitUntil: "networkidle" });
  if (opts?.morkt) await p.evaluate(() => document.documentElement.setAttribute("data-tema","mork"));
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${UT}/${navn}.png`, fullPage: true });
  await ctx.close();
  console.log("→ " + UT + "/" + navn + ".png");
}

const desktop = { viewport: { width: 1440, height: 1000 } };
const mobil = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

for (const s of ["idag","ukeplan","middager","handleliste","oppgaver","rydding","familie","innstillinger"]) {
  await knips(s, s, desktop);
}
await knips("idag-morkt", "idag", { ...desktop, morkt: true });
await knips("ukeplan-morkt", "ukeplan", { ...desktop, morkt: true });
await knips("innlogging", "idag", { ...desktop, innlogging: true });
await knips("idag-mobil", "idag", mobil);
await knips("ukeplan-mobil", "ukeplan", mobil);

await b.close(); t.close();
