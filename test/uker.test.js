/* Tester ukenøkler og navigasjon mellom uker. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { ukeNokkel, nokkelTilMandag, forskyvUke, ukenummer, nokkelensDatoer } from "../src/kjerne/uker.js";
import { isoUke } from "../src/kjerne/dato.js";

test("ukenøkkelen bruker ISO-uke og ISO-ukeår", () => {
  // 15. august 2026 er en lørdag i uke 33
  assert.equal(ukeNokkel(new Date(2026, 7, 15)), "2026-W33");
  // 1. januar 2027 er en fredag som hører til uke 53 i 2026
  assert.equal(ukeNokkel(new Date(2027, 0, 1)), "2026-W53");
  // 4. januar 2027 er mandag i uke 1
  assert.equal(ukeNokkel(new Date(2027, 0, 4)), "2027-W01");
});

test("nøkkelen peker på riktig mandag", () => {
  const mandag = nokkelTilMandag("2026-W33");
  assert.equal(mandag.getDay(), 1, "skal være en mandag");
  assert.equal(mandag.getDate(), 10);
  assert.equal(mandag.getMonth(), 7);
  assert.equal(mandag.getFullYear(), 2026);
});

test("nøkkel og dato er hverandres motsatte", () => {
  for (const nokkel of ["2026-W01", "2026-W33", "2026-W52", "2027-W01"]) {
    assert.equal(ukeNokkel(nokkelTilMandag(nokkel)), nokkel);
  }
});

test("forskyvUke går riktig vei og over årsskiftet", () => {
  assert.equal(forskyvUke("2026-W33", 1), "2026-W34");
  assert.equal(forskyvUke("2026-W33", -1), "2026-W32");
  assert.equal(forskyvUke("2026-W53", 1), "2027-W01");
  assert.equal(forskyvUke("2027-W01", -1), "2026-W53");
  assert.equal(forskyvUke("2026-W33", 0), "2026-W33");
});

test("ukenummer leses ut av nøkkelen", () => {
  assert.equal(ukenummer("2026-W33"), 33);
  assert.equal(ukenummer("2027-W01"), 1);
});

test("en uke har sju dager, mandag til søndag", () => {
  const datoer = nokkelensDatoer("2026-W33");
  assert.equal(datoer.length, 7);
  assert.equal(datoer[0].getDay(), 1, "mandag først");
  assert.equal(datoer[6].getDay(), 0, "søndag sist");
  assert.equal(isoUke(datoer[3]), 33);
});
