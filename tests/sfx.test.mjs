// Bruitages : chaque son joué par l'app a son fichier et son texte de génération
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { SOUNDS, sfxUrl } from "../js/sfx.js";
import { PROMPTS } from "../tools/gen_sfx.mjs";

test("chaque bruitage a son fichier dans public/", () => {
  for (const id of Object.keys(SOUNDS)) assert.ok(existsSync(`public/${sfxUrl(id)}`), `public/${sfxUrl(id)} manquant`);
});

test("SOUNDS (app) et PROMPTS (génération) ont les mêmes sons", () => {
  assert.deepEqual(Object.keys(SOUNDS).sort(), Object.keys(PROMPTS).sort());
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
