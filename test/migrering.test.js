/* Tester at data fra den gamle én-fils-appen (v1–v4) overlever
   oppgraderingen til den nye datamodellen. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { flettInn, migrer } from "../src/data/migrering.js";
import { standardData } from "../src/data/standard.js";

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

test("johnPernille splittes, og josefineFritid slås inn i josefine", () => {
  const d = migrertGammel();
  assert.equal(d.uke.johnPernille, undefined);
  assert.equal(d.uke.john[0][0].tekst, "Barnehage");
  assert.deepEqual(d.uke.pernille[0], []);
  assert.equal(d.uke.josefineFritid, undefined);
  assert.equal(d.uke.josefine[0][0].tekst, "Fotballtrening");
});

test("tekstceller blir til {tid, tekst}", () => {
  const d = migrertGammel();
  assert.deepEqual(d.uke.maria[0], [{ tid: "", tekst: "Sent møte" }]);
  assert.deepEqual(d.uke.david[0], [{ tid: "09:00", tekst: "Hjemmekontor" }]);
});

test("levering og henting normaliseres, helg tømmes", () => {
  const d = migrertGammel();
  assert.deepEqual(d.uke.levering[0], { tid: "", hvem: "Begge" });
  assert.deepEqual(d.uke.henting[0], { tid: "16:00", hvem: "Maria" });
  // Tomme hverdager forblir tomme (den gamle appen fylte dem inn på nytt
  // ved hver innlasting, så en tømt rute kom alltid tilbake).
  assert.deepEqual(d.uke.henting[1], { tid: "", hvem: "" });
  assert.deepEqual(d.uke.levering[5], { tid: "", hvem: "" });
  assert.deepEqual(d.uke.henting[6], { tid: "", hvem: "" });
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
  assert.equal(d.kalender.medlemId, "josefine");
  assert.equal(d.innst.visRader.vaer, true);
});

test("egne verdier overlever migreringen", () => {
  const d = migrertGammel();
  assert.equal(d.fokus, "Hente pakke");
  assert.equal(d.beskjed, "Husk fotballsko");
  assert.equal(d.middager[0], "taco");
  assert.equal(d.kalender.url, "https://spond.example/kal.ics");
  assert.equal(d.skole.fridager[0].aarsak, "Høstferie");
  assert.equal(d.innst.fasteAktiviteter[0].tekst, "Trening");
});

test("migrering er idempotent", () => {
  const en = migrertGammel();
  const to = migrer(flettInn(standardData(), JSON.parse(JSON.stringify(en))));
  assert.deepEqual(to.medlemmer, en.medlemmer);
  assert.deepEqual(to.uke, en.uke);
  assert.deepEqual(to.oppgaverAntall, en.oppgaverAntall);
  assert.deepEqual(to.rydde, en.rydde);
});

test("helt tomt lager gir gyldige standarddata", () => {
  const d = migrer(flettInn(standardData(), {}));
  assert.equal(d.medlemmer.length, 5);
  assert.equal(d.uke.david.length, 7);
  assert.equal(d.uke.levering.length, 7);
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
  assert.equal(d.uke.josefine, undefined);
  assert.equal(d.uke.pernille, undefined);
  assert.ok(d.uke.david);
  assert.ok(d.uke.levering);
});
