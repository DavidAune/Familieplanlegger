/* Tester at data fra den gamle én-fils-appen (v1–v4) overlever
   oppgraderingen til den nye datamodellen. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { flettInn, migrer } from "../src/data/migrering.js";
import { standardData } from "../src/data/standard.js";
import { isoUke, isoUkeAar } from "../src/kjerne/dato.js";

/** Nøkkelen for inneværende uke – dit gamle data havner. */
function naaNokkel() {
  const d = new Date();
  return `${isoUkeAar(d)}-W${String(isoUke(d)).padStart(2, "0")}`;
}

/** Ukeinnholdet gamle data ble migrert til. */
function migrertUke(d) {
  return d.uker[naaNokkel()];
}

/** Slik så lagrede data ut i den gamle versjonen. */
function gammelLagring() {
  return {
    medlemmer: ["David", "Maria", "Josefine", "John", "Pernille"],
    fokus: "Hente pakke",
    beskjed: "Husk fotballsko",
    uke: {
      david: [[{ tid: "09:00", tekst: "Hjemmekontor" }], [], [], [], [], [], []],
      maria: ["Sent møte", [], [], [], [], [], []],
      josefine: [[], [], [], [], [], [], []],
      johnPernille: [[{ tid: "", tekst: "Barnehage" }], [], [], [], [], [], []],
      josefineFritid: ["Fotballtrening", "", "", "", "", "", ""],
      uteaktiviteter: [[], [], [], [], [], [], []],
      levering: ["Begge", "", "", "", "", "", ""],
      henting: [{ tid: "16:00", hvem: "Maria" }, {}, {}, {}, {}, {}, {}],
    },
    middager: ["taco", "", "", "", "", "", ""],
    postit: [{ t: "Pante flasker", d: false }],
    hjemme: ["Tøyvask"],
    handle: ["Melk", { t: "Brød", d: true, kilde: "Man · Taco" }],
    oppgaverGjort: { o1: true, o3: false },
    rydde: { steg: Array(11).fill(false), sistBelonnetUke: 33, belonningSum: 25 },
    skole: { fridager: [{ dato: "2026-09-28", aarsak: "Høstferie" }], visSkole: true },
    kalender: { url: "https://spond.example/kal.ics", proxy: "", events: [] },
    innst: {
      bussLinje: "10",
      davidForslag: ["Hjemmekontor", "Reise"],
      mariaForslag: ["Sent møte"],
      fritidForslag: ["Fotballtrening", "Kamp"],
      barnForslag: ["Barnehage", "Hjemme"],
      standardMiddag: ["", "", "", "", "taco", "", "pizza"],
      fasteAktiviteter: [{ rad: "josefine", dag: 1, tid: "17:00", tekst: "Trening" }],
    },
  };
}

function migrertGammel() {
  return migrer(flettInn(standardData(), gammelLagring()));
}

test("medlemmer blir objekter med id, farge og rolle", () => {
  const d = migrertGammel();
  assert.equal(d.medlemmer.length, 5);
  assert.deepEqual(
    d.medlemmer.map((m) => m.id),
    ["david", "maria", "josefine", "john", "pernille"],
  );
  assert.equal(d.medlemmer[0].navn, "David");
  assert.equal(d.medlemmer[2].rolle, "barn");
  assert.ok(d.medlemmer[2].farge.startsWith("#"));
});

test("gamle forslagslister flyttes til riktig medlem", () => {
  const d = migrertGammel();
  const david = d.medlemmer.find((m) => m.id === "david");
  const josefine = d.medlemmer.find((m) => m.id === "josefine");
  const john = d.medlemmer.find((m) => m.id === "john");
  assert.deepEqual(david.forslag, ["Hjemmekontor", "Reise"]);
  assert.deepEqual(josefine.forslag, ["Fotballtrening", "Kamp"]);
  assert.deepEqual(john.forslag, ["Barnehage", "Hjemme"]);
  assert.equal(d.innst.davidForslag, undefined);
});

test("planen flyttes inn under inneværende ukes nøkkel", () => {
  const d = migrertGammel();
  assert.equal(d.uke, undefined, "den gamle flate uka skal være borte");
  assert.equal(d.middager, undefined);
  assert.equal(d.beskjed, undefined);
  const u = migrertUke(d);
  assert.ok(u, "uka skal finnes under sin egen nøkkel");
  assert.equal(u.middager[0], "taco");
  assert.equal(u.beskjed, "Husk fotballsko");
});

test("johnPernille splittes, og josefineFritid slås inn i josefine", () => {
  const u = migrertUke(migrertGammel()).uke;
  assert.equal(u.johnPernille, undefined);
  assert.equal(u.john[0][0].tekst, "Barnehage");
  assert.deepEqual(u.pernille[0], []);
  assert.equal(u.josefineFritid, undefined);
  assert.equal(u.josefine[0][0].tekst, "Fotballtrening");
});

test("tekstceller blir til {tid, tekst}", () => {
  const u = migrertUke(migrertGammel()).uke;
  assert.deepEqual(u.maria[0], [{ tid: "", tekst: "Sent møte" }]);
  assert.deepEqual(u.david[0], [{ tid: "09:00", tekst: "Hjemmekontor" }]);
});

test("levering og henting normaliseres, helg tømmes", () => {
  const u = migrertUke(migrertGammel()).uke;
  assert.deepEqual(u.levering[0], { tid: "", hvem: "Begge" });
  assert.deepEqual(u.henting[0], { tid: "16:00", hvem: "Maria" });
  // Tomme hverdager forblir tomme (den gamle appen fylte dem inn på nytt
  // ved hver innlasting, så en tømt rute kom alltid tilbake).
  assert.deepEqual(u.henting[1], { tid: "", hvem: "" });
  assert.deepEqual(u.levering[5], { tid: "", hvem: "" });
  assert.deepEqual(u.henting[6], { tid: "", hvem: "" });
});

test("oppgaverGjort blir til antall per barn", () => {
  const d = migrertGammel();
  assert.equal(d.oppgaverGjort, undefined);
  assert.equal(d.oppgaverAntall.josefine.o1, 1);
  assert.ok(d.oppgaverAntall.john);
  assert.ok(d.oppgaverAntall.pernille);
});

test("rydding flyttes til første barn og finnes for alle barn", () => {
  const d = migrertGammel();
  assert.equal(d.rydde.josefine.belonningSum, 25);
  assert.equal(d.rydde.josefine.sistBelonnetUke, 33);
  assert.equal(d.rydde.john.belonningSum, 0);
  assert.equal(d.rydde.john.steg.length, 11);
});

test("lister med rene tekster blir objekter", () => {
  const d = migrertGammel();
  assert.deepEqual(d.hjemme[0], { t: "Tøyvask", ansvarlig: "Maria", frist: "", d: false });
  assert.equal(d.handle[0].t, "Melk");
  assert.equal(d.handle[0].d, false);
  assert.equal(d.handle[1].kilde, "Man · Taco");
});

test("nye felter får standardverdier", () => {
  const d = migrertGammel();
  assert.deepEqual(d.bursdager, []);
  assert.deepEqual(d.middagshistorikk, []);
  assert.deepEqual(d.egneOppskrifter, []);
  assert.equal(d.innst.tema, "auto");
  assert.equal(d.innst.ryddeBelonning, 25);
  assert.equal(d.innst.butikk, "rema");
  assert.deepEqual(d.innst.ryddeFrist, { ukedag: 1, ukeType: "oddetall" });
  assert.deepEqual(d.skole.barnehageFridager, []);
  assert.equal(d.medlemmer[2].harOppgaver, true);
  assert.equal(d.medlemmer[2].barnehagebarn, false);
  assert.deepEqual(d.medlemmer[2].samvaer.unntak, {});
  assert.equal(d.kalender.medlemId, "josefine");
  assert.equal(d.innst.visRader.vaer, true);
});

test("egne verdier overlever migreringen", () => {
  const d = migrertGammel();
  assert.equal(d.fokus, "Hente pakke");
  assert.equal(d.kalender.url, "https://spond.example/kal.ics");
  assert.equal(d.skole.fridager[0].aarsak, "Høstferie");
  assert.equal(d.innst.fasteAktiviteter[0].tekst, "Trening");
});

test("migrering er idempotent", () => {
  const en = migrertGammel();
  const to = migrer(flettInn(standardData(), JSON.parse(JSON.stringify(en))));
  assert.deepEqual(to.medlemmer, en.medlemmer);
  assert.deepEqual(to.uker, en.uker);
  assert.deepEqual(to.oppgaverAntall, en.oppgaverAntall);
  assert.deepEqual(to.rydde, en.rydde);
});

test("helt tomt lager gir gyldige standarddata", () => {
  const d = migrer(flettInn(standardData(), {}));
  assert.equal(d.medlemmer.length, 5);
  assert.deepEqual(d.uker, {}, "ingen uker før noe er lagt inn");
  assert.ok(d.rydde.josefine);
});

test("ukerader for fjernede medlemmer ryddes bort", () => {
  const lagret = gammelLagring();
  lagret.medlemmer = ["David", "Maria"];
  const d = migrer(flettInn(standardData(), lagret));
  assert.deepEqual(
    d.medlemmer.map((m) => m.id),
    ["david", "maria"],
  );
  const u = migrertUke(d).uke;
  assert.equal(u.josefine, undefined);
  assert.equal(u.pernille, undefined);
  assert.ok(u.david);
  assert.ok(u.levering);
});
