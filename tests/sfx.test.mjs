// Bruitages : chaque son joué par l'app a son fichier et son texte de génération
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { SOUNDS, sfxUrl } from "../js/sfx.js";
import { PROMPTS } from "../tools/gen_sfx.mjs";
import { CUTS } from "../tools/cut_sfx.mjs";

test("chaque bruitage a son fichier dans public/", () => {
  for (const id of Object.keys(SOUNDS)) assert.ok(existsSync(`public/${sfxUrl(id)}`), `public/${sfxUrl(id)} manquant`);
});

test("chaque son de SOUNDS vient d'une génération (PROMPTS) ou d'une découpe (CUTS), jamais des deux", () => {
  assert.deepEqual(Object.keys(SOUNDS).sort(), [...Object.keys(PROMPTS), ...Object.keys(CUTS)].sort());
  for (const id of Object.keys(CUTS)) assert.ok(!PROMPTS[id], id);
});

test("les découpes : source présente dans design/sons/fournis, durée courte", () => {
  for (const [id, c] of Object.entries(CUTS)) {
    assert.ok(existsSync(`design/sons/fournis/${c.src}`), `${id} : source manquante`);
    assert.ok(c.to > c.from && c.to - c.from <= 3, id);
  }
});

test("les sons propres à chaque espèce existent pour les trois animaux", () => {
  for (const sp of ["capybara", "chat", "chien"]) {
    assert.ok(SOUNDS[`hello_${sp}`], `hello_${sp}`);
    assert.ok(SOUNDS[`pet_${sp}`], `pet_${sp}`);
  }
});

test("gains et variations plausibles", () => {
  for (const [id, s] of Object.entries(SOUNDS)) {
    assert.ok(s.gain > 0 && s.gain <= 1, id);
    assert.ok(!s.vary || (s.vary > 0 && s.vary < 0.3), id);
  }
});

test("les sons de la maladie : gémissement de chaque espèce et guérison", () => {
  for (const sp of ["capybara", "chat", "chien"]) assert.ok(SOUNDS[`whimper_${sp}`] && PROMPTS[`whimper_${sp}`], `whimper_${sp}`);
  assert.ok(SOUNDS.heal && PROMPTS.heal, "heal");
});
