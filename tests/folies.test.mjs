// Les coups de folie de l'animal (js/folies.js) : tirage, rythme et place dans la pièce
import { test } from "node:test";
import assert from "node:assert/strict";
import { DUREE, FOLIES, couloir, prochaine, tireFolie } from "../js/folies.js";
import { SOUNDS } from "../js/sfx.js";

const tirages = (opts, n = 400) => { let last = null; return Array.from({ length: n }, () => (last = tireFolie({ ...opts, last }))); };

test("jamais deux fois le même coup de folie de suite", () => {
  for (const ou of ["chez", "espion"]) {
    const l = tirages({ ou });
    for (let i = 1; i < l.length; i++) assert.notEqual(l[i], l[i - 1]);
    assert.deepEqual(new Set(l), new Set(Object.keys(FOLIES[ou]).filter(k => FOLIES[ou][k] > 0)), "tous finissent par arriver");
  }
});

test("chacun son lieu : l'éternuement et le drame chez soi, la cachette et la caméra coupée chez l'autre", () => {
  for (const k of ["eternue", "drame"]) assert.ok(FOLIES.chez[k] && !FOLIES.espion[k], k);
  for (const k of ["cache", "coupe"]) assert.ok(FOLIES.espion[k] && !FOLIES.chez[k], k);
});

test("la tête contre la vitre a été retirée (demande de Glady) : elle n'arrive plus nulle part", () => {
  for (const ou of ["chez", "espion"]) assert.ok(!("vitre" in FOLIES[ou]), ou);
  assert.ok(!("vitre" in DUREE));
});

test("mouvements réduits : seulement celui qui ne le déplace pas, même deux fois de suite", () => {
  assert.equal(tireFolie({ ou: "chez", calm: true }), "coin");
  assert.equal(tireFolie({ ou: "espion", calm: true, last: "coin" }), "coin");
});

test("un coup de folie impossible ici est écarté ; plus aucun : rien", () => {
  for (let i = 0; i < 50; i++) assert.notEqual(tireFolie({ ou: "chez", sauf: ["carotte", "lune"] }), "carotte");
  assert.equal(tireFolie({ ou: "chez", sauf: Object.keys(FOLIES.chez) }), null);
});

test("rare : 9 à 30 s après l'ouverture (ou pas cette fois), puis 4 à 8 min ; Espionner plus vite", () => {
  const cas = { chez: { d: [9, 30], s: [240, 480], chance: .75 }, espion: { d: [6, 16], s: [90, 180], chance: .8 } };
  for (const [ou, { d, s, chance }] of Object.entries(cas)) {
    for (const r of [0, .3, .999]) {
      const suite = prochaine({ ou, premiere: false }, () => r);
      assert.ok(suite >= s[0] && suite <= s[1]);
    }
    let vite = 0;
    for (let i = 0; i < 4000; i++) {
      const x = prochaine({ ou, premiere: true });
      if (x <= d[1]) { vite++; assert.ok(x >= d[0]); } else assert.ok(x >= s[0]);
    }
    assert.ok(Math.abs(vite / 4000 - chance) < .04, ou);
  }
});

test("la carotte ne traverse aucun meuble : la rangée la plus au fond qui est libre, sinon rien", () => {
  const meuble = (x, z) => ({ x, z, hx: .6, hz: .6, rot: 0 });
  const options = { zMin: -5, zMax: -1.5, demi: 4, r: .5 };
  assert.ok(Math.abs(couloir([], options) + 5) < 1e-9);
  const z = couloir([meuble(1, -4.8)], options);
  assert.ok(z >= -4.8 + .6 + .5 && z <= -1.5);
  assert.equal(couloir([meuble(0, -4.4), meuble(2, -3), meuble(-2, -1.8)], options), null);
  assert.ok(Math.abs(couloir([meuble(9, -5)], options) + 5) < 1e-9, "un meuble hors du passage ne gêne pas");
});

test("chaque coup de folie a sa durée, courte", () => {
  for (const k of new Set([...Object.keys(FOLIES.chez), ...Object.keys(FOLIES.espion)])) assert.ok(DUREE[k] > 2 && DUREE[k] <= 14, k);
  for (const s of ["sneeze", "stab", "static"]) assert.ok(SOUNDS[s], s);
});
