import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRopeSound, doses, preloadRopeSound, ROPE_SOUNDS, ropeSoundUrl } from "../js/corde-son.js";
import { SOUNDS } from "../js/sfx.js";
import { SONS } from "../tools/gen_corde_sons.mjs";

test("chaque son a son fichier (un vrai MP3), son texte de génération, et rien ne traîne", () => {
  assert.deepEqual([...ROPE_SOUNDS].sort(), Object.keys(SONS).sort());
  assert.deepEqual(readdirSync("public/audio/corde").sort(), ROPE_SOUNDS.map(i => `${i}.mp3`).sort());
  for (const id of ROPE_SOUNDS) {
    const b = readFileSync(`public/${ropeSoundUrl(id)}`);
    assert.ok(b.toString("latin1", 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), id); // Safari ne lit pas l'Opus
    assert.ok(existsSync(`design/sons/corde/${id}.mp3`), id);
    assert.ok(!SOUNDS[id], `${id} : même nom qu'un bruitage de l'app`);
  }
});

test("tous les sons joués existent", () => {
  const src = readFileSync("js/corde-son.js", "utf8");
  for (const [, id] of src.matchAll(/"([a-z]+_?[a-z0-9]*)"/g)) if (/^(hisse|effort|hourra|duel|go$|streak)/.test(id)) assert.ok(ROPE_SOUNDS.includes(id) || SOUNDS[id], id);
});

test("la tension monte sans saut : l'orgue s'emballe puis laisse la place aux tambours", () => {
  const a = doses({ left: 40 }), b = doses({ left: 8 }), c = doses({ left: 1 });
  assert.equal(a.tambours, 0); assert.equal(a.presse, 0); assert.equal(a.vite, 1);
  assert.ok(b.tambours > 0 && c.tambours > b.tambours && c.orgue < b.orgue && b.orgue < a.orgue && c.vite > 1.1);
  for (let s = 60; s > 0; s -= .1) for (const v of Object.values(doses({ left: s, joie: 1, effort: 1, lead: 1 }))) assert.ok(v >= 0 && v <= 1.2);
  const avant = doses({}), fin = doses({ left: 0, fini: true });
  assert.ok(!avant.tambours && !avant.clameur && avant.orgue && !fin.tambours && !fin.tension && fin.orgue);
});

test("sans audio (pas de toucher, bruitages coupés) : tout se tait, rien ne casse", async () => {
  await preloadRopeSound();
  const s = createRopeSound();
  s.start(); s.mix({ left: 5 }); s.pull("me", { mine: "chat", other: "renard" }); s.pull("them"); s.finish("win"); s.stop(); s.mix({});
});
