// La touche Retour d'Android (js/retour.js) : toujours ce qui est au-dessus, une chose à la fois
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRetour, VUE, ECRAN, FICHE } from "../js/retour.js";

// Faux CloseWatcher : touche() = la touche Retour ; false = personne n'écoute, Android quitte l'app
function faux() {
  const vivants = new Set();
  class Watcher { constructor() { vivants.add(this); } destroy() { vivants.delete(this); } }
  const touche = () => {
    const w = [...vivants].at(-1);
    if (!w) return false;
    vivants.delete(w); w.onclose(); return true;
  };
  return { Watcher, touche, vivants };
}

test("rien d'ouvert : Android quitte l'app", () => {
  const f = faux(); createRetour(f.Watcher);
  assert.equal(f.touche(), false);
});

test("la fiche d'abord, puis l'écran, puis on quitte ; un seul guetteur à la fois", () => {
  const f = faux(), r = createRetour(f.Watcher), vu = [];
  const libereVue = r.ajoute(() => { vu.push("vue"); libereVue(); }, VUE);
  const libereFiche = r.ajoute(() => { vu.push("fiche"); libereFiche(); }, FICHE);
  assert.equal(f.vivants.size, 1);
  assert.ok(f.touche()); assert.deepEqual(vu, ["fiche"]); assert.equal(f.vivants.size, 1);
  assert.ok(f.touche()); assert.deepEqual(vu, ["fiche", "vue"]);
  assert.equal(f.touche(), false);
});

test("le rang compte plus que l'ordre d'arrivée ; à rang égal, le dernier ouvert", () => {
  const f = faux(), r = createRetour(f.Watcher), vu = [];
  r.ajoute(() => vu.push("fiche 1"), FICHE);
  const libere = r.ajoute(() => vu.push("fiche 2"), FICHE);
  r.ajoute(() => vu.push("écran"), ECRAN); r.ajoute(() => vu.push("vue"), VUE);
  f.touche(); libere(); f.touche();
  assert.deepEqual(vu, ["fiche 2", "fiche 1"]);
});

test("touché deux fois avant que l'écran ait changé : la même chose, jamais celle du dessous", () => {
  const f = faux(), r = createRetour(f.Watcher), vu = [];
  r.ajoute(() => vu.push("vue"), VUE); r.ajoute(() => vu.push("fiche"), FICHE);
  f.touche(); f.touche();
  assert.deepEqual(vu, ["fiche", "fiche"]);
});

test("refermé autrement (bouton) : plus rien n'écoute", () => {
  const f = faux(), r = createRetour(f.Watcher);
  const libere = r.ajoute(() => {}, FICHE); libere(); libere();
  assert.equal(f.vivants.size, 0);
});

test("navigateur sans CloseWatcher : pas d'erreur, et revenir() sert à Échap", () => {
  const r = createRetour(undefined); let n = 0;
  assert.equal(r.revenir(), false);
  r.ajoute(() => n++, FICHE);
  assert.equal(r.revenir(), true); assert.equal(n, 1);
});
