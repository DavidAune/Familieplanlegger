/* ============================================================
   Fletting og migrering av lagrede data.

   Appen har vært gjennom flere datamodeller (v1–v4 i den gamle
   én-fils-versjonen). All oppgradering skjer her, slik at ingen
   andre moduler trenger å kjenne til gamle formater.
   ============================================================ */

import {
  DATAVERSJON,
  standardData,
  standardMedlemmer,
  tomUke,
  transportStandard,
} from "./standard.js";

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
      samvaer: {
        aktiv: kilde.samvaer?.aktiv !== undefined ? !!kilde.samvaer.aktiv : !!mal.samvaer?.aktiv,
        byttedag: kilde.samvaer?.byttedag ?? mal.samvaer?.byttedag ?? 2,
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

export function migrer(data) {
  const u = (data.uke = data.uke || {});

  // --- Medlemmer (må skje før uke-radene, som er nøklet på medlems-id) ---
  normaliserMedlemmer(data);

  // --- v2: john + pernille ble skilt fra johnPernille ---
  if (u.johnPernille) {
    const johnTom = !Array.isArray(u.john) || u.john.every((d) => !Array.isArray(d) || !d.length);
    if (johnTom) u.john = u.johnPernille;
    if (!Array.isArray(u.pernille)) u.pernille = tomUke();
    delete u.johnPernille;
  }

  // --- Ukerader for alle medlemmer + uteaktiviteter ---
  const radNokler = [...data.medlemmer.map((m) => m.id), "uteaktiviteter"];
  radNokler.forEach((r) => {
    if (!Array.isArray(u[r])) u[r] = tomUke();
    for (let i = 0; i < 7; i++) u[r][i] = normaliserRad(u[r][i]);
    u[r].length = 7;
  });

  // --- v3: josefineFritid ble slått sammen med josefine ---
  if (u.josefineFritid) {
    for (let i = 0; i < 7; i++) {
      const v = u.josefineFritid[i];
      const t = typeof v === "string" ? v : v?.tekst || "";
      if (t && t.trim() && u.josefine) u.josefine[i].push({ tid: "", tekst: t });
    }
    delete u.josefineFritid;
  }

  // --- Levering og henting ---
  ["levering", "henting"].forEach((r) => {
    const stdTid = r === "levering" ? "07:00" : "16:00";
    const stdHvem = r === "levering" ? "Begge" : "Maria";
    if (!Array.isArray(u[r])) u[r] = transportStandard(stdTid, stdHvem);
    for (let i = 0; i < 7; i++) {
      const h = u[r][i];
      if (typeof h === "string") u[r][i] = { tid: "", hvem: h };
      else if (!h || typeof h !== "object") u[r][i] = { tid: "", hvem: "" };
      else u[r][i] = { tid: h.tid || "", hvem: h.hvem || "" };
    }
    u[r][5] = { tid: "", hvem: "" };
    u[r][6] = { tid: "", hvem: "" };
  });

  // --- Rydd bort ukerader for medlemmer som ikke finnes lenger ---
  const gyldige = new Set([...radNokler, "levering", "henting"]);
  Object.keys(u).forEach((k) => {
    if (!gyldige.has(k)) delete u[k];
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
  const tomRydde = () => ({ steg: Array(antallSteg).fill(false), sistBelonnetUke: null, belonningSum: 0 });
  if (!data.rydde || typeof data.rydde !== "object") data.rydde = {};
  if (Array.isArray(data.rydde.steg)) {
    const gammel = {
      steg: data.rydde.steg,
      sistBelonnetUke: data.rydde.sistBelonnetUke ?? null,
      belonningSum: data.rydde.belonningSum || 0,
    };
    data.rydde = { [forsteBarn]: gammel };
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
  if (!Array.isArray(data.middager) || data.middager.length !== 7)
    data.middager = ["", "", "", "", "", "", ""];

  // --- Kalender og skole ---
  if (!data.kalender) data.kalender = { url: "", proxy: "", sisteOppdatering: null, events: [] };
  if (!Array.isArray(data.kalender.events)) data.kalender.events = [];
  if (!data.kalender.medlemId || !data.medlemmer.some((m) => m.id === data.kalender.medlemId)) {
    const barn = data.medlemmer.find((m) => m.rolle === "barn") || data.medlemmer[0];
    data.kalender.medlemId = barn?.id || "";
  }
  if (!data.skole) data.skole = {};
  if (!Array.isArray(data.skole.fridager)) data.skole.fridager = [];
  if (data.skole.visSkole === undefined) data.skole.visSkole = true;

  // --- Innstillinger ---
  const std = standardData().innst;
  data.innst = data.innst || {};
  for (const [k, v] of Object.entries(std)) {
    if (data.innst[k] === undefined) data.innst[k] = Array.isArray(v) ? [...v] : v;
  }
  if (!data.innst.modulSidebar.includes("bildeplan")) data.innst.modulSidebar.push("bildeplan");
  data.innst.visRader = { ...std.visRader, ...(data.innst.visRader || {}) };

  data.dataversjon = DATAVERSJON;
  return data;
}
