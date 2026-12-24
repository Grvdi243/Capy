import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOG } from "../js/catalog.js";
import { distanceTo } from "../js/collisions.js";
import { autour, coteDe } from "../js/objets.js";
import { actionWeights } from "../js/behavior.js";

const bols = Object.entries(CATALOG).filter(([, c]) => c.use === "bowl");

test("les gamelles doubles ont de l'eau, les mangeoires et le panier de fruits non", () => {
  assert.deepEqual(bols.filter(([, c]) => c.eau).map(([id]) => id).sort(), ["chat-gamelles-pagne", "chat-gamelles-plateau", "chien-gamelles", "chien-gamelles-bois"]);
});

test("il mange à gauche et boit à droite (vus de face), toujours dans la gamelle, tournée ou non", () => {
  for (const [id, c] of bols) for (const rot of [0, 0.9, Math.PI]) {
    const solide = { x: 2, z: -1, hx: c.size.width / 2, hz: 0.35, rot };
    const m = coteDe(c, solide, "manger"), b = coteDe(c, solide, "boire");
    assert.equal(distanceTo(solide, m.x, m.z), 0, id);
    if (!c.eau) { assert.equal(b, null); assert.deepEqual([m.x, m.z], [2, -1]); continue; }
    assert.ok(Math.abs(Math.hypot(m.x - b.x, m.z - b.z) - c.size.width * 0.48) < 1e-9);
    if (rot === 0) assert.ok(m.x < 2 && b.x > 2);
  }
});

test("autour de la gamelle : d'abord derrière, face à nous, puis sur les côtés, dos à nous en dernier", () => {
  const vers = 0.5, l = autour(vers); // vers : cap de la gamelle vers la caméra
  const ecart = a => Math.abs(Math.atan2(Math.sin(a - vers), Math.cos(a - vers)));
  assert.ok(Math.abs(ecart(l[0]) - Math.PI) < 1e-9);
  for (let i = 1; i < l.length; i++) assert.ok(ecart(l[i]) <= ecart(l[i - 1]) + 1e-9);
  assert.ok(l.length >= 12);
  assert.ok(autour(vers, true).slice(0, 2).every(a => Math.abs(ecart(a) - Math.PI / 2) < 1e-9), "mangeoire haute, qui cacherait sa tête : de profil d'abord");
});

test("boire : seulement avec de l'eau, jamais malade ni en mouvements réduits", () => {
  const bien = { hunger: 80, love: 80 };
  assert.ok(actionWeights(bien, { water: true }).drink > 0);
  assert.equal(actionWeights(bien, {}).drink, 0);
  assert.equal(actionWeights({ ...bien, sick: true }, { water: true }).drink, 0);
  assert.equal(actionWeights(bien, { water: true, calm: true }).drink, 0);
});
