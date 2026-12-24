// La croissance des compagnons (js/croissance.js) : âge selon l'xp, animaux d'avant, étapes, harmonie des formes
import test from "node:test";
import assert from "node:assert/strict";
import { AGES, ADULTE_XP, ageDe, etapeDe, formeA, tailleA } from "../js/croissance.js";
import { FAMILLES } from "../js/compagnons.js";

const AVANT = xp => .8 + Math.min(.45, xp / 500);   // la taille d'avant la croissance

test("un nouvel animal : bébé à 0 xp, petit à 50, ado à 170, adulte à 400, puis plus rien ne bouge", () => {
  for (const [xp, etape] of [[0, 0], [49, 0], [50, 1], [169, 1], [170, 2], [399, 2], [400, 3], [5000, 3]]) assert.equal(etapeDe(ageDe(xp, null)), etape, `${xp} xp`);
  assert.equal(ageDe(0, null), 0); assert.equal(ageDe(5000, null), 1);
});
test("il grandit à chaque session, jamais en arrière", () => {
  for (const avant of [null, 0, 19, 141, 177, 404]) for (let xp = avant ?? 0; xp < ADULTE_XP + 20; xp++) {
    const a = ageDe(xp, avant), b = ageDe(xp + 1, avant);
    assert.ok(b >= a, `${avant} : ${xp}`); if (a < 1) assert.ok(b > a, `${avant} : figé à ${xp}`);
  }
});
test("aucun animal d'avant ne rapetisse, et il finit adulte", () => {
  for (let avant = 0; avant <= 600; avant++) {
    assert.ok(tailleA(ageDe(avant, avant)) >= AVANT(avant) - 1e-9, `à ${avant} xp`);
    assert.equal(ageDe(Math.max(avant, ADULTE_XP), avant), 1);
  }
});
test("la base d'avant la migration ne dit rien (undefined) : la taille actuelle est gardée", () => {
  for (const xp of [0, 75, 177, 404]) assert.ok(tailleA(ageDe(xp, undefined)) >= AVANT(xp) - 1e-9);
});
test("chaque famille a ses formes ; l'ado est exactement le modèle d'origine", () => {
  for (const f of Object.keys(FAMILLES)) for (const v of Object.values(formeA(f, AGES[2][1])).flat()) assert.ok(Math.abs(v - 1) < 1e-9, f);
});
test("harmonie (Glady) : pattes 20 % plus longues au maximum, à peine plus fines", () => {
  for (const f of Object.keys(FAMILLES)) { const [ep, lg] = formeA(f, 1).patte; assert.ok(lg <= 1.2 && ep >= .9, f); }
});
