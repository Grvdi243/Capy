import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { COMPAGNONS, COULEURS, FAMILLES, animalDe, lookDe, mangeFruits } from "../js/compagnons.js";
import { allure, pas } from "../js/squelette.js";
import { SOUNDS } from "../js/sfx.js";
import { messageFor } from "../supabase/functions/notify/messages.js";

test("cinq animaux, chacun en deux versions : une femelle, un mâle", () => {
  assert.deepEqual(Object.keys(FAMILLES), ["chat", "renard", "alpaga", "lemur", "canard"]);
  for (const f of Object.values(FAMILLES)) {
    assert.deepEqual(f.looks.map(l => COMPAGNONS[l].sexe), ["f", "m"]);
    for (const l of f.looks) { assert.ok(COMPAGNONS[l].fr && COMPAGNONS[l].es && COMPAGNONS[l].tall > 0); assert.equal(COMPAGNONS[l].teinte.length, 3, l); }
  }
});

test("chaque animal a son pagne : quatre couleurs", () => {
  assert.deepEqual(Object.keys(COULEURS), Object.keys(FAMILLES));
  for (const c of Object.values(COULEURS)) for (const k of ["fond", "clair", "sombre", "trait"]) assert.match(c[k], /^#[0-9a-f]{6}$/);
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
    assert.match(messageFor("hungry", "fr", { species: c.species, look: c.look }).title, new RegExp(`^Ton ${FAMILLES[c.famille].fr.toLowerCase()}$`));
  }
});

test("sans choix, un compagnon habite quand même le lieu : les anciens animaux ont disparu", () => {
  for (const sp of ["chat", "chien", "capybara"]) {
    assert.equal(COMPAGNONS[lookDe(sp, null)].species, sp);
    assert.ok(!existsSync(`public/models/${sp}.glb`), sp);
  }
  assert.equal(animalDe({ species: "chien", look: null }), "renard");
  assert.equal(animalDe({ species: "chien", look: "lemur-cendre" }), "lemur");
  assert.equal(mangeFruits("capybara", null), true);
  assert.equal(mangeFruits("chien", "renard-roux"), false);
  assert.equal(mangeFruits("chien", "alpaga-noir"), true);
});

// Les modèles sont hors git (licence, dépôt public) ; en ligne : tests/coffre.test.mjs. Les portraits partent avec l'app.
test("un portrait par compagnon", () => {
  for (const l of Object.keys(COMPAGNONS)) assert.ok(existsSync(`public/compagnons/${l}.webp`), l);
});

// La démarche : patte posée = immobile sur le sol ; ni saut de place ni saut de vitesse d'un bout à l'autre du cycle.
test("les pattes tiennent au sol et le pas est continu", () => {
  for (const oiseau of [false, true]) for (const v of [.3, .6, 1.2, 2.6]) {
    const { cadence, appui } = allure(v, oiseau), foulee = appui * v / cadence, N = 2000, dt = 1 / cadence / N;
    for (let i = 0; i < N; i++) {
      const [a, haut] = pas(i / N, appui), [b] = pas((i + 1) / N, appui), u = i / N;
      if (u + 1 / N < appui) { assert.equal(haut, 0); assert.ok(Math.abs((b - a) / 2 * foulee / dt + v) < 1e-6 * v, "le pied posé recule à la vitesse du corps"); }
      assert.ok(Math.abs(b - a) < .02, `saut à ${u}`);
    }
    for (const u of [0, appui]) { // vitesses égales de part et d'autre du poser et du lever
      const h = 1e-5, [x] = pas(u - h, appui), [m] = pas(u, appui), [y] = pas(u + h, appui);
      assert.ok(Math.abs((y - m) - (m - x)) / h < .05, `à-coup à ${u}`);
    }
  }
  assert.ok(allure(2.6).cadence <= 2.5, "en course il allonge le pas au lieu de mouliner");
});

test("deux yeux, deux images : le regard de l'alpaga ne se coupe plus en deux", { skip: !existsSync("public/models/compagnons") }, () => {
  for (const l of Object.keys(COMPAGNONS)) {
    const b = readFileSync(`public/models/compagnons/${l}.glb`), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
    const yeux = g.materials.filter(m => /^Yeux/.test(m.name)).map(m => m.pbrMetallicRoughness.baseColorTexture.index);
    assert.equal(new Set(yeux).size, 2, l);
  }
});
