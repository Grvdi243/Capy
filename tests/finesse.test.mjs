import { test } from "node:test";
import assert from "node:assert/strict";
import { creerFinesse } from "../js/finesse.js";

const joue = (f, ms, n) => { let vu = null; for (let i = 0; i < n; i++) vu = f.image(ms / 1000) ?? vu; return vu; };

test("un appareil à l'aise garde toute la finesse de son écran", () => {
  const f = creerFinesse(3);
  assert.equal(f.valeur, 3);
  assert.equal(joue(f, 16.7, 1200), null);
});
test("un appareil qui peine baisse par petits pas, jamais sous 2 points par pixel : toujours net", () => {
  const f = creerFinesse(3);
  assert.equal(joue(f, 30, 60), 2.75);
  joue(f, 30, 5000);
  assert.equal(f.valeur, 2);
  assert.equal(creerFinesse(1).valeur, 1, "un écran simple reste à 1");
});
test("quand ça va mieux la finesse remonte, mais pas au niveau qui faisait saccader", () => {
  const f = creerFinesse(3);
  joue(f, 30, 60); joue(f, 30, 200); // 3 et 2,75 ne tiennent pas
  const bas = f.valeur;
  joue(f, 16.7, 4000);
  assert.ok(f.valeur <= bas + .25 && f.valeur < 2.75, `${f.valeur}`);
});
test("un arrêt (app en arrière-plan, chargement) ne compte pas", () => {
  const f = creerFinesse(3);
  assert.equal(joue(f, 900, 200), null);
});
test("départ prudent : un bon appareil atteint vite la pleine finesse", () => {
  const f = creerFinesse(3, 2.25);
  joue(f, 16.7, 45 * 4 * 3 + 5); // ~9 s
  assert.equal(f.valeur, 3);
});
test("la finesse trouvée sert au démarrage suivant", () => assert.equal(creerFinesse(3, 2.25).valeur, 2.25));
