// tests/notifs.test.mjs : quand l'accueil propose les notifications (js/notifs.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import { proposeNotifs, REPOSE } from "../js/notifs.js";

const T = 1_800_000_000_000;
const p = o => proposeNotifs({ possible: true, permission: "default", choix: null, plusTard: 0, lecon: true, maintenant: T, ...o });

test("app réinstallée ou nouvel appareil : rien de choisi, on propose", () => {
  assert.equal(p({}), true);
  assert.equal(p({ permission: "granted" }), true); // Android : la permission reste, l'abonnement non
});

test("déjà allumées, coupées exprès, refusées ou impossibles : on ne propose pas", () => {
  assert.equal(p({ choix: "1", permission: "granted" }), false);
  assert.equal(p({ choix: "0" }), false);
  assert.equal(p({ choix: "0", permission: "granted" }), false);
  assert.equal(p({ permission: "denied" }), false);
  assert.equal(p({ possible: false }), false);
});

test("allumées ici mais permission perdue : on repropose", () => {
  assert.equal(p({ choix: "1" }), true);
});

test("« Plus tard » : on attend trois jours, horloge reculée comprise", () => {
  assert.equal(p({ plusTard: T - REPOSE + 1 }), false);
  assert.equal(p({ plusTard: T - REPOSE }), true);
  assert.equal(p({ plusTard: T + REPOSE }), true);
});

test("jamais avant sa première leçon", () => {
  assert.equal(p({ lecon: false }), false);
  assert.equal(p({ lecon: false, permission: "granted" }), false);
});
