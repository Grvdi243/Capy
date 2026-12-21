import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { COMPAGNONS, FAMILLES, animalDe, lookDe, mangeFruits } from "../js/compagnons.js";
import { SOUNDS } from "../js/sfx.js";
import { messageFor } from "../supabase/functions/notify/messages.js";

test("cinq animaux, chacun en deux versions : une femelle, un mâle", () => {
  assert.deepEqual(Object.keys(FAMILLES), ["chat", "renard", "alpaga", "agneau", "canard"]);
  for (const f of Object.values(FAMILLES)) {
    assert.deepEqual(f.looks.map(l => COMPAGNONS[l].sexe), ["f", "m"]);
    for (const l of f.looks) { assert.ok(COMPAGNONS[l].fr && COMPAGNONS[l].es && COMPAGNONS[l].tall > 0); assert.equal(COMPAGNONS[l].teinte.length, 3, l); }
  }
});

test("la base (028) accepte exactement les mêmes apparences, dans le même lieu", () => {
  for (const file of ["migrations/028_compagnons.sql", "schema.sql"]) {
    const sql = readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8");
    const check = sql.slice(sql.lastIndexOf("add constraint pets_look_check")).split(";")[0];
    const pairs = [...check.matchAll(/\('(\w+)', '([\w-]+)'\)/g)].map(m => `${m[1]}/${m[2]}`).sort();
    assert.deepEqual(pairs, Object.values(COMPAGNONS).map(c => `${c.species}/${c.look}`).sort(), file);
  }
});

test("chaque compagnon a sa voix, et sa notification quand il n'a pas de nom", () => {
  for (const c of Object.values(COMPAGNONS)) {
    for (const k of ["hello", "pet", "stranger"]) assert.ok(SOUNDS[`${k}_${c.famille}`], `${k}_${c.famille}`);
    assert.match(messageFor("hungry", "fr", { species: c.species, look: c.look }).title, new RegExp(`^Ton ${c.famille}$`));
  }
});

test("sans choix, un compagnon habite quand même le lieu : les anciens animaux ont disparu", () => {
  for (const sp of ["chat", "chien", "capybara"]) {
    assert.equal(COMPAGNONS[lookDe(sp, null)].species, sp);
    assert.ok(!existsSync(`public/models/${sp}.glb`), sp);
  }
  assert.equal(animalDe({ species: "chien", look: null }), "renard");
  assert.equal(animalDe({ species: "chien", look: "agneau-rose" }), "agneau");
  assert.equal(mangeFruits("capybara", null), true);
  assert.equal(mangeFruits("chien", "renard-roux"), false);
  assert.equal(mangeFruits("chien", "alpaga-noir"), true);
});

// Les modèles sont hors git (licence, dépôt public) : ce test empêche de mettre en ligne une app sans animaux.
test("modèles et vignettes présents", () => {
  for (const l of Object.keys(COMPAGNONS)) for (const x of ["glb", "webp"]) assert.ok(existsSync(`public/models/compagnons/${l}.${x}`), `${l}.${x}`);
});
