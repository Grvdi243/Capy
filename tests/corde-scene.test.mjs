import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const lire = p => readFileSync(p, "utf8");

test("la caméra de la kermesse est la même dans Blender et dans l'app (sinon le décor se déforme)", () => {
  const py = lire("tools/kermesse/atelier.py"), js = lire("js/kermesse.js");
  const [, cx, cy, cz, vx, vy, vz, demi, l, h] = py.match(/CAM, VISE, DEMI, FORMAT = \(([-\d.]+), ([-\d.]+), ([-\d.]+)\), \(([-\d.]+), ([-\d.]+), ([-\d.]+)\), ([-\d.]+), \((\d+), (\d+)\)/).map(Number);
  // Blender (x, y au fond, z en haut) → Three.js (x, y en haut, -z au fond)
  assert.ok(js.includes(`CAM = new THREE.Vector3(${cx}, ${cz}, ${-cy})`) && js.includes(`VISE = new THREE.Vector3(${vx}, ${vz}, ${Math.abs(vy)})`), "place ou visée");
  assert.ok(js.includes(`DEMI = ${String(demi).replace(/^0/, "")}`) && js.includes(`FORMAT = ${l} / ${h}`), "champ ou format");
});

test("toutes les images des duels existent", () => {
  for (const f of ["fond", "barriere", "guirlandes", "public"]) assert.ok(existsSync(`public/duel/kermesse-${f}.webp`), f);
  for (const f of ["boue", "bombe", "corde", "affiche-bomb", "affiche-tug"]) assert.ok(existsSync(`public/duel/${f}.webp`), f);
  // Les affiches portent le nom du jeu dans la base ('bomb', 'tug')
  assert.match(lire("src/screens/Duel.tsx"), /affiche-\$\{game\}\.webp/);
});

test("les bêtes du public suivent l'ordre de la planche, jamais deux pareilles côte à côte", () => {
  const rangs = JSON.parse(lire("js/kermesse.js").match(/RANGS = (\[\[.*?\]\]);/)[1]), n = lire("tools/kermesse/planche.py").match(/ORDRE = \[(.*?)\]/)[1].split(",").length;
  for (const r of rangs) r.forEach((b, i) => assert.ok(b < n && b !== r[i + 1]));
});
