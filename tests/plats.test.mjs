// Les plats : 5 par animal, chacun avec son modèle, son image et sa recette Blender.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { FAMILLES } from "../js/compagnons.js";
import { PLATS, gainDe, platImage, platPath, platsDe } from "../js/plats.js";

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

test("prix et effets : les mêmes dans la base, 3 plats simples et 2 plats de fête par animal", () => {
  const sql = readFileSync("supabase/migrations/035_plats.sql", "utf8");
  const rows = Object.fromEntries([...sql.matchAll(/^\s+\('([a-z-]+)',\s+'([a-z]+)',\s+'food',\s+(\d+),\s+0,\s+(\d+),/gm)].map(m => [m[1], { species: m[2], price: +m[3], max: +m[4] }]));
  const fetes = [...sql.match(/set gain = 50 where id in \((.+)\)/)[1].matchAll(/'([a-z-]+)'/g)].map(m => m[1]);
  assert.deepEqual(Object.keys(rows).sort(), Object.keys(PLATS).sort());
  for (const [id, p] of Object.entries(PLATS)) {
    assert.deepEqual(rows[id], { species: p.species, price: p.fete ? 20 : 10, max: p.fete ? 5 : 10 }, id);
    assert.equal(fetes.includes(id), p.fete, id);
    assert.equal(gainDe(id), p.fete ? 50 : 25);
  }
  for (const animal of Object.keys(FAMILLES)) assert.equal(platsDe(animal).filter(id => PLATS[id].fete).length, 2, animal);
  assert.equal(gainDe("croquettes"), 25);
});
