/* ============================================================
   Fletting og migrering av lagrede data.

   Appen har vært gjennom flere datamodeller (v1–v4 i den gamle
   én-fils-versjonen, v5 ved oppdelingen, v6 da planen ble lagret
   per uke). All oppgradering skjer her, slik at ingen andre
   moduler trenger å kjenne til gamle formater.
   ============================================================ */

import { DATAVERSJON, standardData, standardMedlemmer } from "./standard.js";
import { isoUke, isoUkeAar } from "../kjerne/dato.js";

/** Dyp fletting: standard gir struktur, lagret gir verdier. */
export function flettInn(std, lagret) {
  if (Array.isArray(std)) return Array.isArray(lagret) ? lagret : std;
  if (typeof std === "object" && std !== null) {
    const ut = { ...std };
    for (const k in std) {
      if (lagret && typeof lagret === "object" && k in lagret) ut[k] = flettInn(std[k], lagret[k]);
    }
    for (const k in lagret || {}) if (!(k in ut)) ut[k] = lagret[k];
    return ut;
  }
  return lagret !== undefined ? lagret : std;
}

/* Lokal kopi av ukenøkkelen, så migreringen slipper å importere
   uker.js (som igjen ville importert lagringen – og gitt en sirkel). */
function ukeNokkelFor(dato) {
  return `${isoUkeAar(dato)}-W${String(isoUke(dato)).padStart(2, "0")}`;
}

const GAMLE_MEDLEM_IDER = ["david", "maria", "josefine", "john", "pernille"];

function lagId(navn, brukte) {
  const base =
    String(navn || "medlem")
      .toLowerCase()
      .replace(/[æ]/g, "ae")
      .replace(/[ø]/g, "o")
      .replace(/[å]/g, "a")
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 20) || "medlem";
  let id = base;
  let n = 2;
  while (brukte.has(id)) id = base + n++;
  brukte.add(id);
  return id;
}

/** Gjør medlemslista om til objekter og fyller inn manglende felt. */
function normaliserMedlemmer(data) {
  const standard = standardMedlemmer();
  const gamleForslag = {
    david: data.innst?.davidForslag,
    maria: data.innst?.mariaForslag,
    josefine: data.innst?.fritidForslag,
    john: data.innst?.barnForslag,
    pernille: data.innst?.barnForslag,
  };
  const brukte = new Set();
  const raa = Array.isArray(data.medlemmer) && data.medlemmer.length ? data.medlemmer : standard;

  data.medlemmer = raa.map((m, i) => {
    const erTekst = typeof m === "string";
    const navn = erTekst ? m : m.navn || `Medlem ${i + 1}`;
    // Gamle data hadde faste posisjoner – behold id-ene så uke-data følger med.
    let id = !erTekst && m.id ? m.id : GAMLE_MEDLEM_IDER[i];
    if (!id) id = lagId(navn, brukte);
    brukte.add(id);
    const mal = standard.find((s) => s.id === id) || standard[Math.min(i, standard.length - 1)];
    const kilde = erTekst ? {} : m;
    return {
      id,
      navn,
      emoji: kilde.emoji || mal.emoji || "🙂",
      farge: kilde.farge || mal.farge || "#6C6A63",
      rolle: kilde.rolle || mal.rolle || "voksen",
      visIUkeplan: kilde.visIUkeplan !== undefined ? !!kilde.visIUkeplan : true,
      skoleelev: kilde.skoleelev !== undefined ? !!kilde.skoleelev : !!mal.skoleelev,
      barnehagebarn: kilde.barnehagebarn !== undefined ? !!kilde.barnehagebarn : false,
      // Barn som er for små til egne oppgave- og ryddesider
      harOppgaver:
        kilde.harOppgaver !== undefined
          ? !!kilde.harOppgaver
          : (kilde.rolle || mal.rolle) === "barn",
      samvaer: {
        aktiv: kilde.samvaer?.aktiv !== undefined ? !!kilde.samvaer.aktiv : !!mal.samvaer?.aktiv,
        byttedag: kilde.samvaer?.byttedag ?? mal.samvaer?.byttedag ?? 2,
        // Enkeltdager som avviker fra annenhver-uke-regelen:
        // { "2026-08-17": true }  (true = hjemme hos oss)
        unntak: kilde.samvaer?.unntak && typeof kilde.samvaer.unntak === "object"
          ? kilde.samvaer.unntak
          : {},
      },
      forslag: Array.isArray(kilde.forslag)
        ? kilde.forslag
        : Array.isArray(gamleForslag[id])
          ? [...gamleForslag[id]]
          : [...(mal.forslag || [])],
    };
  });

  // Rydd bort gamle forslagsfelt
  ["davidForslag", "mariaForslag", "fritidForslag", "barnForslag"].forEach((k) => {
    if (data.innst) delete data.innst[k];
  });
}

/** Gjør en ukerad om til [{tid, tekst}]. */
function normaliserRad(verdi) {
  if (typeof verdi === "string") return verdi.trim() ? [{ tid: "", tekst: verdi }] : [];
  if (!Array.isArray(verdi)) return [];
  return verdi.map((e) =>
    typeof e === "string" ? { tid: "", tekst: e } : { tid: e?.tid || "", tekst: e?.tekst || "" },
  );
}

function tomDagliste() {
  return Array.from({ length: 7 }, () => []);
}

/**
 * Normaliserer innholdet i én uke: rader for alle medlemmer,
 * riktig form på oppføringer, og transport uten helgeverdier.
 */
function normaliserUke(u, medlemmer) {
  if (!u || typeof u !== "object") u = {};

  // v2: john + pernille ble skilt fra johnPernille
  if (u.johnPernille) {
    const johnTom = !Array.isArray(u.john) || u.john.every((d) => !Array.isArray(d) || !d.length);
    if (johnTom) u.john = u.johnPernille;
    if (!Array.isArray(u.pernille)) u.pernille = tomDagliste();
    delete u.johnPernille;
  }

  const radNokler = [...medlemmer.map((m) => m.id), "uteaktiviteter"];
  radNokler.forEach((r) => {
    if (!Array.isArray(u[r])) u[r] = tomDagliste();
    for (let i = 0; i < 7; i++) u[r][i] = normaliserRad(u[r][i]);
    u[r].length = 7;
  });

  // v3: josefineFritid ble slått sammen med josefine
  if (u.josefineFritid) {
    for (let i = 0; i < 7; i++) {
      const v = u.josefineFritid[i];
      const t = typeof v === "string" ? v : v?.tekst || "";
      if (t && t.trim() && u.josefine) u.josefine[i].push({ tid: "", tekst: t });
    }
    delete u.josefineFritid;
  }

  ["levering", "henting"].forEach((r) => {
    if (!Array.isArray(u[r])) u[r] = Array.from({ length: 7 }, () => ({ tid: "", hvem: "" }));
    for (let i = 0; i < 7; i++) {
      const h = u[r][i];
      if (typeof h === "string") u[r][i] = { tid: "", hvem: h };
      else if (!h || typeof h !== "object") u[r][i] = { tid: "", hvem: "" };
      else u[r][i] = { tid: h.tid || "", hvem: h.hvem || "" };
    }
    u[r][5] = { tid: "", hvem: "" };
    u[r][6] = { tid: "", hvem: "" };
  });

  // Rader for medlemmer som ikke finnes lenger
  const gyldige = new Set([...radNokler, "levering", "henting"]);
  Object.keys(u).forEach((k) => {
    if (!gyldige.has(k)) delete u[k];
  });

  return u;
}

function normaliserMiddager(m) {
  return Array.isArray(m) && m.length === 7 ? m.map((x) => x || "") : ["", "", "", "", "", "", ""];
}

export function migrer(data) {
  // --- Medlemmer (må skje først – ukeradene er nøklet på medlems-id) ---
  normaliserMedlemmer(data);

  // --- v6: planen flyttes fra én uke til uker[nøkkel] ---
  if (!data.uker || typeof data.uker !== "object") data.uker = {};
  if (data.uke && typeof data.uke === "object") {
    const nokkel = ukeNokkelFor(new Date());
    const eksisterende = data.uker[nokkel];
    data.uker[nokkel] = {
      uke: normaliserUke(data.uke, data.medlemmer),
      middager: normaliserMiddager(data.middager ?? eksisterende?.middager),
      beskjed: data.beskjed ?? eksisterende?.beskjed ?? "",
    };
  }
  delete data.uke;
  delete data.middager;
  delete data.beskjed;

  Object.keys(data.uker).forEach((nokkel) => {
    const u = data.uker[nokkel];
    if (!u || typeof u !== "object") {
      delete data.uker[nokkel];
      return;
    }
    u.uke = normaliserUke(u.uke, data.medlemmer);
    u.middager = normaliserMiddager(u.middager);
    u.beskjed = typeof u.beskjed === "string" ? u.beskjed : "";
  });

  // --- Oppgaver: flat struktur → per barn ---
  const forsteBarn = (data.medlemmer.find((m) => m.rolle === "barn") || data.medlemmer[0]).id;
  if (data.oppgaverGjort) {
    data.oppgaverAntall = data.oppgaverAntall || {};
    for (const id in data.oppgaverGjort) {
      if (data.oppgaverGjort[id]) data.oppgaverAntall[id] = data.oppgaverAntall[id] || 1;
    }
    delete data.oppgaverGjort;
  }
  if (!data.oppgaverAntall || typeof data.oppgaverAntall !== "object") data.oppgaverAntall = {};
  const antallErFlatt = Object.values(data.oppgaverAntall).some((v) => typeof v === "number");
  if (antallErFlatt) {
    const flatt = data.oppgaverAntall;
    data.oppgaverAntall = { [forsteBarn]: flatt };
  }
  data.medlemmer.forEach((m) => {
    if (m.rolle === "barn" && !data.oppgaverAntall[m.id]) data.oppgaverAntall[m.id] = {};
  });

  // --- Rydding: flat struktur → per barn ---
  const antallSteg = 11;
  const tomRydde = () => ({
    steg: Array(antallSteg).fill(false),
    sistBelonnetUke: null,
    belonningSum: 0,
  });
  if (!data.rydde || typeof data.rydde !== "object") data.rydde = {};
  if (Array.isArray(data.rydde.steg)) {
    data.rydde = {
      [forsteBarn]: {
        steg: data.rydde.steg,
        sistBelonnetUke: data.rydde.sistBelonnetUke ?? null,
        belonningSum: data.rydde.belonningSum || 0,
      },
    };
  }
  data.medlemmer.forEach((m) => {
    if (m.rolle !== "barn") return;
    const r = data.rydde[m.id];
    if (!r || !Array.isArray(r.steg)) data.rydde[m.id] = tomRydde();
    else {
      r.steg = Array.from({ length: antallSteg }, (_, i) => !!r.steg[i]);
      r.belonningSum = r.belonningSum || 0;
      r.sistBelonnetUke = r.sistBelonnetUke ?? null;
    }
  });

  // --- Lister ---
  data.hjemme = (data.hjemme || []).map((h) =>
    typeof h === "string"
      ? { t: h, ansvarlig: "Maria", frist: "", d: false }
      : { t: h.t || "", ansvarlig: h.ansvarlig || "Maria", frist: h.frist || "", d: !!h.d },
  );
  data.handle = (data.handle || []).map((h) =>
    typeof h === "string"
      ? { t: h, d: false, kilde: "", kategori: "" }
      : { t: h.t || "", d: !!h.d, kilde: h.kilde || "", kategori: h.kategori || "" },
  );
  if (!Array.isArray(data.forslag)) data.forslag = [];
  if (!Array.isArray(data.bursdager)) data.bursdager = [];
  if (!Array.isArray(data.middagshistorikk)) data.middagshistorikk = [];
  if (!Array.isArray(data.egneOppskrifter)) data.egneOppskrifter = [];

  // --- Kalender og skole ---
  if (!data.kalender) data.kalender = { url: "", proxy: "", sisteOppdatering: null, events: [] };
  if (!Array.isArray(data.kalender.events)) data.kalender.events = [];
  if (!data.kalender.medlemId || !data.medlemmer.some((m) => m.id === data.kalender.medlemId)) {
    const barn = data.medlemmer.find((m) => m.rolle === "barn") || data.medlemmer[0];
    data.kalender.medlemId = barn?.id || "";
  }
  if (!data.skole) data.skole = {};
  if (!Array.isArray(data.skole.fridager)) data.skole.fridager = [];
  if (!Array.isArray(data.skole.barnehageFridager)) data.skole.barnehageFridager = [];
  if (data.skole.visSkole === undefined) data.skole.visSkole = true;

  // --- Innstillinger ---
  const std = standardData().innst;
  data.innst = data.innst || {};
  for (const [k, v] of Object.entries(std)) {
    if (data.innst[k] === undefined) data.innst[k] = Array.isArray(v) ? [...v] : v;
  }
  if (!data.innst.modulSidebar.includes("bildeplan")) data.innst.modulSidebar.push("bildeplan");
  data.innst.visRader = { ...std.visRader, ...(data.innst.visRader || {}) };
  data.innst.standardTransport = {
    ...std.standardTransport,
    ...(data.innst.standardTransport || {}),
  };
  data.innst.ryddeFrist = { ...std.ryddeFrist, ...(data.innst.ryddeFrist || {}) };

  data.dataversjon = DATAVERSJON;
  return data;
}
