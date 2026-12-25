// Aucune ligne entre deux sols (demande de Glady, 25/12/2026) : js/lisieres.js, js/rooms.js, tools/paysages_blender.py
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { brins, hauteurPre, profondeur, RACCORD, rive, RIVE, RIVE_GLSL, sentier } from "../js/lisieres.js";

async function points(path) {
  const data = readFileSync(new URL(`../public/models/${path}.glb`, import.meta.url));
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
  let geo;
  scene.traverse(o => { if (o.isMesh) geo = o.geometry; });
  const { position: p, color: c } = geo.attributes;
  return Array.from({ length: p.count }, (_, i) => ({ x: p.getX(i), y: p.getY(i), d: -p.getZ(i), c: [c.getX(i), c.getY(i), c.getZ(i)] }));
}
const moyenne = l => [0, 1, 2].map(k => l.reduce((s, p) => s + p.c[k], 0) / l.length);

test("prairie : le pré du fond commence sous la pelouse, de la même couleur qu'elle", async () => {
  const pre = await points("paysages/pre"), dalle = await points("sols/chien");
  assert.ok(Math.min(...pre.map(p => p.d)) < RACCORD, "il passe sous les dalles : aucun jour");
  const bord = moyenne(pre.filter(p => p.d < RACCORD + .8));
  const sol = moyenne(dalle.filter(p => p.y > -.0305 && p.y < -.0055).slice(0, 29 * 29)); // la grille du sol est écrite avant les brins
  bord.forEach((v, k) => assert.ok(Math.abs(v - sol[k]) < .04, `teinte ${k} : ${v} au bord du pré, ${sol[k]} sur la pelouse`));
});

test("prairie : la couleur change peu à peu, jamais d'une rangée à l'autre", async () => {
  const pre = (await points("paysages/pre")).filter(p => Math.abs(p.x) < 14 && Math.abs(p.x - sentier(p.d)) > 1);
  const rangees = [...Map.groupBy(pre, p => p.d.toFixed(2))].sort((a, b) => a[0] - b[0]).filter(([d]) => d < 16).map(([, l]) => moyenne(l));
  for (let i = 1; i < rangees.length; i++)
    rangees[i].forEach((v, k) => assert.ok(Math.abs(v - rangees[i-1][k]) < .06, `rangée ${i}, teinte ${k}`));
});

test("prairie : les brins sont posés sur le relief du modèle", async () => {
  for (const p of await points("paysages/pre"))
    if (p.d > RACCORD) assert.ok(Math.abs(p.y - hauteurPre(p.x, p.d)) < .035, `${p.x}, ${p.d}`);
});

test("prairie : tous les brins au raccord, aucun au loin ni sur le sentier", () => {
  for (let x = -20; x <= 20; x += .5) {
    assert.ok(brins(x, RACCORD) > .85, `raccord en ${x}`);
    assert.equal(brins(x, 24), 0);
  }
  assert.equal(brins(sentier(11), 11), 0);
});

test("lagune : la rive serpente sans jamais avancer sur la plage", () => {
  const l = Array.from({ length: 400 }, (_, i) => rive(-20 + i * .1));
  assert.ok(Math.max(...l) <= RIVE, "les meubles et l'animal restent au sec");
  assert.ok(Math.max(...l) - Math.min(...l) > .8, "elle se voit serpenter");
  const glsl = new Function("x", "const sin = Math.sin;" + RIVE_GLSL.slice(RIVE_GLSL.indexOf("{") + 1, RIVE_GLSL.lastIndexOf("}")));
  for (let x = -20; x < 20; x += .7) assert.ok(Math.abs(glsl(x) - rive(x)) < 1e-6, "même courbe dans l'app et sur la carte graphique");
});

test("lagune : le sable descend toujours, et part du niveau de la plage", () => {
  assert.equal(profondeur(-.3), 0);
  for (let m = -.3; m < 6; m += .1) assert.ok(profondeur(m + .1) >= profondeur(m));
});
