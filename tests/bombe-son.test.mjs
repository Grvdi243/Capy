import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { BOMB_SOUNDS, bombSoundUrl, createBombSound, preloadBombSound } from "../js/bombe-son.js";
import { SOUNDS } from "../js/sfx.js";
import { SONS } from "../tools/gen_bombe_sons.mjs";

test("chaque son a son fichier (un vrai MP3), son texte de génération, et rien ne traîne", () => {
  assert.deepEqual([...BOMB_SOUNDS].sort(), Object.keys(SONS).sort());
  assert.deepEqual(readdirSync("public/audio/bombe").sort(), BOMB_SOUNDS.map(i => `${i}.mp3`).sort());
  for (const id of BOMB_SOUNDS) {
    const b = readFileSync(`public/${bombSoundUrl(id)}`);
    assert.ok(b.toString("latin1", 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), id); // Safari ne lit pas l'Opus
    assert.ok(existsSync(`design/sons/bombe/${id}.mp3`), id);
    assert.ok(!SOUNDS[id], `${id} : même nom qu'un bruitage de l'app`);
  }
});

test("sans audio (pas de toucher, bruitages coupés) : tout se tait, rien ne casse", async () => {
  await preloadBombSound();
  const s = createBombSound();
  s.play("tic"); s.play("good"); s.mix({ danger: 1, side: -1, lit: true }); s.hush(true); s.boom(-1, true); s.stop(); s.mix({});
});

test("tous les sons joués par l'écran existent", { skip: !existsSync("src/screens/Bomb.tsx") }, () => {
  const src = readFileSync("src/screens/Bomb.tsx", "utf8");
  for (const [, id] of src.matchAll(/\.play\('([a-z_0-9]+)'/g)) assert.ok(BOMB_SOUNDS.includes(id) || SOUNDS[id], id);
});
