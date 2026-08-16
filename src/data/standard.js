/* ============================================================
   Standarddata – utgangspunktet for en ny installasjon.
   Alt som lagres lokalt skal ha en standardverdi her, slik at
   fletting/migrering alltid har noe å falle tilbake på.
   ============================================================ */

export const LAGER_NOKKEL = "familieplanlegger_v1";
export const KEY_BILDE = "fp_bildeplan";
export const KEY_PDF = "fp_skolepdf";
export const DATAVERSJON = 6;

export const FORSLAG_EPOST = "david.e.aune@gmail.com";
export const ET_CLIENT = "david-familieplanlegger";
export const TRONDHEIM = { lat: 63.4305, lon: 10.3951 };

export const BYER = [
  { n: "Trondheim", lat: 63.4305, lon: 10.3951 },
  { n: "Oslo", lat: 59.9139, lon: 10.7522 },
  { n: "Stavanger", lat: 58.97, lon: 5.7331 },
  { n: "Bergen", lat: 60.3913, lon: 5.3221 },
  { n: "Tromsø", lat: 69.6492, lon: 18.9553 },
  { n: "Bodø", lat: 67.2804, lon: 14.4049 },
];

export const FOTBALL_RE = /kamp|trening|fotball|cup|turnering/i;

export function tomUke() {
  return Array.from({ length: 7 }, () => []);
}

export function transportStandard(tid, hvem) {
  return Array.from({ length: 7 }, (_, i) => (i < 5 ? { tid, hvem } : { tid: "", hvem: "" }));
}

/** Standard familiemedlemmer. `id` brukes som nøkkel i uke-planen. */
export function standardMedlemmer() {
  return [
    {
      id: "david",
      navn: "David",
      emoji: "🧑",
      farge: "#3B6EA5",
      rolle: "voksen",
      visIUkeplan: true,
      skoleelev: false,
      samvaer: { aktiv: false, byttedag: 2 },
      forslag: ["Hjemmekontor", "Reise", "Sent møte", "Trening", "Tidlig vakt", "Fri"],
    },
    {
      id: "maria",
      navn: "Maria",
      emoji: "🧑",
      farge: "#B5527A",
      rolle: "voksen",
      visIUkeplan: true,
      skoleelev: false,
      samvaer: { aktiv: false, byttedag: 2 },
      forslag: ["Hjemmekontor", "Sent møte", "Trening", "Fri"],
    },
    {
      id: "josefine",
      navn: "Josefine",
      emoji: "👧",
      farge: "#7E5BB5",
      rolle: "barn",
      visIUkeplan: true,
      skoleelev: true,
      samvaer: { aktiv: true, byttedag: 2 },
      forslag: [
        "Fotballtrening",
        "Kamp",
        "Dans",
        "Tegning",
        "Besøk hos venninne",
        "Lekser",
        "Bursdag",
        "Familieaktivitet",
        "Fri",
      ],
    },
    {
      id: "john",
      navn: "John",
      emoji: "👦",
      farge: "#2FA39A",
      rolle: "barn",
      visIUkeplan: true,
      skoleelev: false,
      samvaer: { aktiv: false, byttedag: 2 },
      forslag: ["Barnehage", "Hjemme", "Syk", "Besøk hos besteforeldre"],
    },
    {
      id: "pernille",
      navn: "Pernille",
      emoji: "👶",
      farge: "#E08A5B",
      rolle: "barn",
      visIUkeplan: true,
      skoleelev: false,
      samvaer: { aktiv: false, byttedag: 2 },
      forslag: ["Barnehage", "Hjemme", "Syk", "Besøk hos besteforeldre"],
    },
  ];
}

export function standardData() {
  return {
    dataversjon: DATAVERSJON,
    medlemmer: standardMedlemmer(),
    fokus: "",
    // Planen ligger per uke: { "2026-W33": { uke, middager, beskjed } }
    uker: {},
    middagshistorikk: [], // [{dato:"2026-08-15", rett:"taco"}]
    egneOppskrifter: [],
    postit: [
      { t: "Vaske gymtøy", d: false },
      { t: "Pante flasker", d: false },
    ],
    hjemme: [
      { t: "Tøyvask", ansvarlig: "Maria", frist: "", d: false },
      { t: "Tømme oppvaskmaskin", ansvarlig: "Maria", frist: "", d: false },
    ],
    pakke: {
      tur: ["Telt", "Sovepose", "Liggeunderlag", "Kos/bamse", "Skiftetøy", "Drikke", "Mat/snacks", "Hodelykt"],
      trening: ["Fotballsko", "Leggbeskyttere", "Drikkeflaske", "Skiftetøy"],
      barnehage: ["Skiftetøy", "Regntøy", "Innesko", "Bleier", "Kosedyr"],
    },
    handle: [],
    forslag: [],
    bursdager: [],
    // medlemId = hvem kalenderaktivitetene vises på i ukeplanen
    kalender: { url: "", proxy: "", medlemId: "josefine", sisteOppdatering: null, events: [] },
    skole: {
      fridager: [],
      pdfLenke: "",
      pdfNavn: "",
      bildeNavn: "",
      bildeDato: null,
      visSkole: true,
    },
    oppgaver: [
      { id: "o1", navn: "Søppel", kr: 5 },
      { id: "o2", navn: "Post", kr: 3 },
      { id: "o3", navn: "Støvsug rom", kr: 10 },
      { id: "o4", navn: "Lage middag", kr: 20 },
      { id: "o5", navn: "Dekk av bord + oppvaskmaskin", kr: 10 },
      { id: "o6", navn: "Gå på butikk for familien", kr: 15 },
    ],
    // { barnId: { oppgaveId: antall } }
    oppgaverAntall: {},
    // { barnId: { steg:[], sistBelonnetUke:null, belonningSum:0 } }
    rydde: {},
    innst: {
      tema: "auto", // auto | lys | mork
      storskjerm: false,
      startside: "idag",
      bussLinje: "10",
      stopId: "",
      stopSok: "Utleirmarka",
      bussSkjulRetning: "Okstad, Kroppanmarka",
      web3formKey: "",
      uteForslag: [
        "Lekeplass",
        "Sykkeltur",
        "Gåtur",
        "Fotball",
        "Skogstur",
        "Bål/utemiddag",
        "Bibliotek + tur",
        "Akebakke / ski vinter",
        "Fri lek ute",
      ],
      hentingValg: ["David", "Maria", "Begge", "Annen"],
      standardMiddag: ["", "", "", "", "taco", "", "pizza"],
      // Fylles inn man–fre i nye uker
      standardTransport: {
        levering: { tid: "07:00", hvem: "Begge" },
        henting: { tid: "16:00", hvem: "Maria" },
      },
      fasteAktiviteter: [],
      butikk: "rema",
      ryddeBelonning: 25,
      // Frist for rydding: ukedag 0=man … 6=søn, og hvilke uker den gjelder
      ryddeFrist: { ukedag: 1, ukeType: "oddetall" },
      modulSidebar: ["huskeliste", "buss", "byvaer", "bildeplan"],
      modulMini: ["hjemme", "pakke"],
      visRader: { vaer: true, levering: true, henting: true, uteaktiviteter: true, middag: true },
    },
  };
}
