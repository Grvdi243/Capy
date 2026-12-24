import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { auDessus, decalage, MARGES, margesDe } from "../js/marges.js";
import { petInFrame } from "../js/rig.js";

test("sans marges, les places d'avant : flacon à 72 px, canards à 66, pattes à 88", () => {
  const c = new THREE.PerspectiveCamera();
  assert.equal(margesDe(c), MARGES);
  for (const [px, avant] of [[14, 72], [8, 66], [30, 88]]) assert.ok(Math.abs(auDessus(MARGES, px, 800) - (-1 + 2 * avant / 800)) < 1e-9);
});
test("l'animal est posé dans la partie libre : plus la carte monte, plus l'image monte", () => {
  assert.ok(Math.abs(decalage(844, { haut: 165, bas: 190 }) + .066) < .01, "grand iPhone : comme la maquette");
  assert.ok(decalage(667, { haut: 100, bas: 187 }) > decalage(844, { haut: 165, bas: 190 }));
  assert.ok(decalage(667, { haut: 100, bas: 260 }) > decalage(667, { haut: 100, bas: 187 }));
  for (const h of [200, 390, 667, 1200]) for (const bas of [0, 190, 900]) assert.ok(Number.isFinite(decalage(h, { haut: 100, bas })));
});
test("caché derrière la carte, il ne compte plus comme visible", () => {
  const camera = new THREE.PerspectiveCamera(32, 390 / 844, .9, 220);
  camera.position.set(0, 0, 10); camera.updateMatrixWorld();
  const animal = new THREE.Object3D(); animal.userData.box = new THREE.Box3(new THREE.Vector3(-.3, -.3, -.3), new THREE.Vector3(.3, .3, .3));
  animal.position.y = -2.3; animal.updateMatrixWorld();
  assert.equal(petInFrame(animal, camera), true, "tout le cadre : visible");
  assert.equal(petInFrame(animal, camera, { haut: 0, bas: 260 }, 844), false, "sous la carte");
  animal.position.y = 0; animal.updateMatrixWorld();
  assert.equal(petInFrame(animal, camera, { haut: 160, bas: 260 }, 844), true, "au milieu");
});
