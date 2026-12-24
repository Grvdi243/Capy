import { test } from "node:test";
import assert from "node:assert/strict";
import { depthOf, directionOf, precedente } from "../js/nav.js";

const v = (kind, more) => (kind ? { kind, ...more } : null);
test("le sens du glissement : 1 on avance, -1 on revient", () => {
  for (const [de, vers, sens] of [
    [null, "lesson", 1], ["lesson", "quiz", 1], ["quiz", "end", 1], ["pet", "shop", 1], [null, "shop", 1], ["games", "duel", 1],
    ["lesson", null, -1], ["quiz", null, -1], ["end", null, -1], ["shop", "pet", -1], ["shop", "games", -1], ["duel", "games", -1], ["pet", null, -1],
    ["end", "lesson", 1], ["end", "quiz", 1], ["end", "pet", 1], // après une leçon, on continue
    [null, null, 1],
  ]) assert.equal(directionOf(v(de), v(vers)), sens, `${de} → ${vers}`);
});

test("Retour : l'écran d'avant", () => {
  assert.deepEqual(precedente(v("shop", { from: "pet" })), { kind: "pet" });
  for (const kind of ["shop", "lesson", "quiz", "end", "games", "spy", "pet", "invite"]) assert.equal(precedente(v(kind)), null, kind);
});

test("le carnet : à un pas de l'accueil, une leçon du carnet revient au carnet", () => {
  assert.equal(depthOf({ kind: "savoir" }), 1);
  assert.deepEqual(precedente({ kind: "savoir", lesson: "es-estar" }), { kind: "savoir" });
  assert.equal(precedente({ kind: "savoir" }), null);
  // Du carnet à une de ses leçons, on avance ; au retour, l'écran glisse dans l'autre sens
  assert.equal(directionOf({ kind: "savoir" }, { kind: "savoir", lesson: "es-estar" }), 1);
  assert.equal(directionOf({ kind: "savoir", lesson: "es-estar" }, { kind: "savoir" }), -1);
  assert.equal(directionOf({ kind: "savoir", lesson: "es-estar" }, { kind: "quiz" }), 1);
  // La boutique ouverte depuis le carnet y revient
  assert.deepEqual(precedente({ kind: "shop", from: "savoir" }), { kind: "savoir" });
});
