// Les plats : 5 par animal, chacun avec son modèle, son image et sa recette Blender.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { FAMILLES } from "../js/compagnons.js";
import { PLATS, platImage, platPath, platsDe } from "../js/plats.js";

test("5 plats par animal, nommés dans les deux langues", () => {
  assert.equal(Object.keys(PLATS).length, 25);
  for (const animal of Object.keys(FAMILLES)) assert.equal(platsDe(animal).length, 5, animal);
  for (const [id, p] of Object.entries(PLATS)) assert.ok(p.fr && p.es && p.width >= 0.7 && p.width <= 1.2, id);
});

test("chaque plat a son modèle léger et son image, sans fichier en trop", () => {
  for (const id of Object.keys(PLATS)) {
    const glb = `public/models/${platPath(id)}`;
    assert.ok(existsSync(glb) && existsSync(`public/${platImage(id)}`), id);
    assert.ok(statSync(glb).size < 800 * 1024, `${id} trop lourd`);
  }
  assert.deepEqual(readdirSync("public/models/plats").map(f => f.replace(".glb", "")).sort(), Object.keys(PLATS).sort());
});

test("les recettes Blender portent les mêmes noms", () => {
  const ids = [...readFileSync("tools/garderobe/plats.py", "utf8").matchAll(/^@plat\("([a-z-]+)", "([a-z-]+)"/gm)].map(m => `${m[1]}-${m[2]}`);
  assert.deepEqual(ids.sort(), Object.keys(PLATS).sort());
});
