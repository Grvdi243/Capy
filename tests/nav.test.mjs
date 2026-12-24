import { test } from "node:test";
import assert from "node:assert/strict";
import { depthOf, directionOf, precedente } from "../js/nav.js";

const v = (kind, more) => (kind ? { kind, ...more } : null);
test("le sens du glissement : 1 on avance, -1 on revient", () => {
  for (const [de, vers, sens] of [
    [null, "lesson", 1], ["lesson", "quiz", 1], ["quiz", "end", 1], ["spy", "shop", 1], [null, "shop", 1], ["games", "duel", 1],
    ["lesson", null, -1], ["quiz", null, -1], ["end", null, -1], ["shop", "spy", -1], ["shop", "games", -1], ["shop", "amenager", -1], ["amenager", null, -1], ["duel", "games", -1], ["shop", null, -1],
    ["end", "lesson", 1], ["end", "quiz", 1], ["end", "savoir", 1], // après une leçon, on continue
    [null, null, 1],
  ]) assert.equal(directionOf(v(de), v(vers)), sens, `${de} → ${vers}`);
});

test("Retour : l'écran d'avant", () => {
  assert.deepEqual(precedente(v("shop", { from: { kind: "spy" } })), { kind: "spy" });
  for (const kind of ["shop", "lesson", "quiz", "end", "games", "spy", "amenager", "invite"]) assert.equal(precedente(v(kind)), null, kind);
});

test("le carnet : à un pas de l'accueil, une leçon du carnet revient au carnet", () => {
  assert.equal(depthOf({ kind: "savoir" }), 1);
  assert.equal(precedente({ kind: "savoir" }), null);
  // Du carnet à une de ses leçons, on avance ; au retour, l'écran glisse dans l'autre sens
  assert.equal(directionOf({ kind: "savoir" }, { kind: "savoir", lesson: "es-estar" }), 1);
  assert.equal(directionOf({ kind: "savoir", lesson: "es-estar" }, { kind: "savoir" }), -1);
  assert.equal(directionOf({ kind: "savoir", lesson: "es-estar" }, { kind: "quiz" }), 1);
});

test("on revient toujours d'où l'on vient, de proche en proche", () => {
  // Carnet → une leçon → ses erreurs → la fin, puis Retour jusqu'à l'accueil
  const carnet = { kind: "savoir", chapitre: 2, top: 140 }, lecon = { kind: "savoir", lesson: "es-estar", from: carnet };
  const quiz = { kind: "quiz", review: true, from: lecon }, fin = { kind: "end", from: lecon };
  assert.equal(precedente(quiz), lecon); assert.equal(precedente(fin), lecon); assert.equal(precedente(lecon), carnet); assert.equal(precedente(carnet), null);
  for (const [de, vers] of [[quiz, lecon], [fin, lecon], [lecon, carnet], [carnet, null]]) assert.equal(directionOf(de, vers), -1, `${de.kind} → ${vers?.kind}`);
  assert.equal(directionOf(fin, { kind: "quiz", from: lecon }), 1); // refaire ses erreurs : on continue
  // Duels → lettre → boutique, et retour
  const duels = { kind: "games" }, camera = { kind: "spy", from: duels }, boutique = { kind: "shop", from: camera };
  assert.equal(directionOf(duels, camera), 1); assert.equal(directionOf(camera, duels), -1);
  assert.equal(precedente(boutique), camera); assert.equal(precedente(camera), duels);
});
