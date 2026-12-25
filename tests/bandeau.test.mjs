import test from "node:test";
import assert from "node:assert/strict";
import { bandeauDe } from "../js/bandeau.js";

test("un seul bandeau, le plus pressé", () => {
  const tout = { urgence: true, malade: true, trousses: 1, farce: true, defi: true, grandi: true, parle: true, triste: true };
  const ordre = [];
  for (const cle of ["urgence", "malade", "farce", "defi", "grandi", "parle", "triste"]) { ordre.push(bandeauDe(tout)); tout[cle] = false; }
  assert.deepEqual(ordre, ["urgence", "fievre", "farce", "defi", "grandi", "parle", "caresse"]);
  assert.equal(bandeauDe(tout), null);
  assert.equal(bandeauDe(), null, "tout va bien : rien");
});
test("malade sans trousse : la farce reste arrêtable, et sans farce on propose d'en acheter une", () => {
  assert.equal(bandeauDe({ malade: true, trousses: 0, farce: true }), "farce");
  assert.equal(bandeauDe({ malade: true, trousses: 0 }), "fievre");
});
