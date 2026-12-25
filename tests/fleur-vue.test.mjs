// La fleur à l'écran : ce qui se calcule sans navigateur (js/fleur-vue.js)
import test from "node:test";
import assert from "node:assert/strict";
import { mele, petalesDe, trajet } from "../js/fleur-vue.js";

test("chaque part a ses pétales, aucun n'est à deux parts", () => {
  for (const n of [1, 4, 6, 11, 15, 18, 24]) {
    const vus = new Set();
    for (let i = 0; i < n; i++) { const p = petalesDe(n, i); assert.ok(p.rangs.length > 0, `${n} questions, part ${i}`); for (const r of p.rangs) { assert.ok(!vus.has(`${p.c}-${r}`)); vus.add(`${p.c}-${r}`); } }
  }
  assert.equal(petalesDe(15, 15), null); assert.equal(petalesDe(15, -1), null);
  assert.equal(petalesDe(15, 0).rangs.length, 4);
});

test("la réponse part du bouton et arrive sur son pétale, sans à-coup, par le bord et sans tour complet", () => {
  const de = { x: 16, y: 500, l: 358, h: 52 }, bords = { gauche: 0, droite: 390 };
  for (const cote of [1, -1]) for (const a of [-2.8, -1.2, .4, 2.3, 3.1]) {
    const fin = { x: 195 + cote * 60, y: 190, a, l: 30, h: 46 }, f = t => trajet(t, de, fin, cote, bords);
    assert.deepEqual([f(0).x, f(0).y, Math.round(f(0).h), Math.round(f(0).l)], [195, 526, 358, 52], "au départ, le bouton");
    assert.ok(Math.hypot(f(1).x - fin.x, f(1).y - fin.y) < .01); assert.ok(Math.abs(Math.sin(f(1).a - a)) < 1e-9 && Math.cos(f(1).a - a) > .99);
    assert.ok(Math.abs(f(1).l - fin.l) < 1.5 && Math.abs(f(1).h - fin.h) < 2.5, "à l'arrivée, le pétale");
    assert.ok(Math.abs(f(1).a - f(0).a) <= Math.PI + 1e-9);
    let avant = f(0); assert.ok(Math.hypot(f(1 / 34).x - avant.x, f(1 / 34).y - avant.y) < 3, "départ doux");
    for (let i = 1; i <= 34; i++) { const z = f(i / 34); assert.ok(Math.hypot(z.x - avant.x, z.y - avant.y) < 45, `saut à l'image ${i}`); avant = z; }
    const milieu = f(.62); assert.ok(cote > 0 ? milieu.x > 290 : milieu.x < 100, `passe par le bord : ${milieu.x}`);
  }
});

test("mélange de couleurs", () => { assert.equal(mele("#000000", "#ffffff", .5), "#808080"); assert.equal(mele("#123456", "#ffffff", 0), "#123456"); });
