// Musique d'ambiance : la composition (pure) reste juste, douce et variée
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { composeBar, PROGRESSION, SCALE, TRACK } from "../js/music.js";

const BARS = PROGRESSION.length * 6; // 6 tours de grille

test("chaque mesure tient dans ses 4 temps", () => {
  for (let b = 0; b < BARS; b++) {
    for (const n of composeBar(b)) {
      assert.ok(n.at >= 0 && n.at < 4, `mesure ${b} : note à ${n.at}`);
      assert.ok(n.dur > 0, `mesure ${b} : durée ${n.dur}`);
    }
  }
});

test("la mélodie ne joue que des notes de la gamme, et tombe sur l'accord aux temps forts", () => {
  for (let b = 0; b < BARS; b++) {
    const pcs = new Set(PROGRESSION[b % PROGRESSION.length].pad.map(m => m % 12));
    for (const n of composeBar(b).filter(n => n.voice === "lead" || n.voice === "bell")) {
      assert.ok(SCALE.includes(n.midi), `mesure ${b} : ${n.midi} hors gamme`);
      if (n.at % 2 === 0) assert.ok(pcs.has(n.midi % 12), `mesure ${b}, temps ${n.at} : ${n.midi} hors accord`);
    }
  }
});

test("même mesure → mêmes notes (pas de hasard à la lecture)", () => {
  assert.deepEqual(composeBar(13), composeBar(13));
});

test("la mélodie change d'un tour à l'autre, et un tour sur trois est calme", () => {
  const lead = b => JSON.stringify(composeBar(b).filter(n => n.voice === "lead").map(n => [n.at, n.midi]));
  assert.notEqual(lead(0) + lead(1), lead(8) + lead(9));
  const calm = composeBar(2 * PROGRESSION.length);
  assert.equal(calm.filter(n => n.voice === "lead").length, 0);
  assert.ok(calm.some(n => n.voice === "bell"));
});

test("le morceau est bien là où l'app le cherche, et sa boucle est plausible", () => {
  assert.ok(existsSync(`public/${TRACK.url}`), `public/${TRACK.url} manquant`);
  assert.ok(TRACK.loop > 5 && TRACK.loop < 600);
});
