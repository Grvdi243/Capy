// La fin de chaque farce (js/bazar.js) : stop(), hurry(), done.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, Group, PerspectiveCamera, Quaternion, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createBazar } from "../js/bazar.js";

const STEP = .02;
const PLACES = [[1, 2], [-2.2, -1.5], [2.6, -3], [-3, 1.2]];
function fixture() {
  const scene = new Scene(), camera = new PerspectiveCamera();
  camera.aspect = .5;
  const pet = new Group(), shadow = new Group();
  pet.position.set(.6, 0, -.4);
  pet.rotation.y = .5;
  const decor = PLACES.map(([x, z], i) => {
    const obj = new Group(), shade = new Group();
    obj.position.set(x, .013, z);
    obj.rotation.y = i;
    obj.userData.box = new Box3(new Vector3(-.5, 0, -.4), new Vector3(.5, 1, .4));
    return { obj, shade };
  });
  return { scene, camera, pet, shadow, decor, floorY: 0, height: 1.7 };
}
const parsed = new Map();
async function loadProps(path) {
  if (!parsed.has(path)) {
    const data = readFileSync(new URL("../public/models/" + path, import.meta.url));
    parsed.set(path, new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "").then(({ scene }) => {
      scene.traverse(o => { o.userData.shared = true; });
      return scene;
    }));
  }
  return parsed.get(path);
}
const poses = f => [f.pet, ...f.decor.map(d => d.obj)].map(o => ({ p: o.position.clone(), q: o.quaternion.clone() }));

for (const species of ["capybara", "chien", "chat"]) for (const level of [1, 2, 3]) {
  test(`Fin de la farce ${species} ${level} : sans à-coup, tout revient à sa place`, async () => {
    for (const at of [1.4, 3.3, 6.5, 8.6, 14.2, 31.7]) {
      const f = fixture(), start = poses(f);
      const b = createBazar(f.scene, species, level, false, loadProps);
      await b.ready;
      let before = null, clock = 0;
      const frame = label => {
        b.tick(STEP, f);
        const now = poses(f);
        if (before) now.forEach(({ p, q }, i) => {
          assert.ok(p.toArray().every(Number.isFinite), label);
          assert.ok(p.distanceTo(before[i].p) < .42, `${label} : objet ${i} saute de ${p.distanceTo(before[i].p).toFixed(2)}`);
          assert.ok(q.angleTo(before[i].q) < .6, `${label} : objet ${i} tourne de ${q.angleTo(before[i].q).toFixed(2)}`);
        });
        before = now;
      };
      while (clock < at) { frame(`arrêt à ${at}, avant`); b.restore(); clock += STEP; }
      assert.equal(b.done, false);
      b.stop();
      let e = 0;
      while (!b.done) {
        frame(`arrêt à ${at}, fin ${e.toFixed(2)} s`);
        if (!b.done) b.restore();
        e += STEP;
        assert.ok(e < 6.5, "la fin s'achève");
      }
      assert.ok(e > 3.9, `une vraie fin, pas ${e} s`);
      // Dernière image : la pièce est déjà telle qu'on va la retrouver, sans accessoire visible.
      before.forEach(({ p, q }, i) => {
        assert.ok(p.distanceTo(start[i].p) < .03, `objet ${i} à ${p.distanceTo(start[i].p)}`);
        assert.ok(q.angleTo(start[i].q) < .05, `objet ${i} tourné de ${q.angleTo(start[i].q)}`);
      });
      assert.ok(f.pet.visible);
      assert.ok(b.center < .02 && b.focus < .02 && b.lift < .02 && !(b.track?.weight > .02));
      f.scene.traverseVisible(o => {
        if (!o.isMesh && !o.isPoints) return;
        const fade = o.material.transparent && (o.material.opacity < .02 || o.material.uniforms?.strength?.value < .02);
        const size = o.getWorldScale(new Vector3()).x < .02 || (o.isInstancedMesh && o.count === 0);
        const below = o.name === "Dune";
        assert.ok(fade || size || below, `${o.name || o.type} encore visible à la fin`);
      });
      b.restore();
      poses(f).forEach(({ p, q }, i) => {
        assert.deepEqual(p, start[i].p);
        assert.ok(q.angleTo(start[i].q) < 1e-6);
      });
      b.dispose();
      assert.equal(f.scene.children.length, 0);
    }
  });
}

test("Pas de scène de fin quand il n'y a rien à finir", async t => {
  const f = fixture();
  const early = createBazar(f.scene, "chien", 2, false, loadProps);
  early.stop();
  assert.ok(early.done, "pas encore chargée");
  early.dispose();
  const soon = createBazar(f.scene, "chien", 2, false, loadProps);
  await soon.ready;
  soon.tick(.2, f); soon.restore();
  soon.stop();
  assert.ok(soon.done, "pas encore visible");
  soon.dispose();
  const calm = createBazar(f.scene, "chat", 2, true, loadProps);
  await calm.ready;
  calm.tick(.05, f); calm.restore();
  calm.stop();
  assert.ok(calm.done, "mouvements réduits : un fondu, pas de scène");
  calm.dispose();
  t.mock.method(console, "warn", () => {});
  const lost = createBazar(f.scene, "chat", 2, false, async () => { throw new Error("Hors ligne"); });
  await lost.ready;
  lost.stop();
  assert.ok(lost.done, "accessoires jamais chargés");
  lost.dispose();
});

test("Toucher la scène accélère la fin, sans la couper", async () => {
  const f = fixture();
  const b = createBazar(f.scene, "chien", 2, false, loadProps);
  await b.ready;
  b.tick(9, f); b.restore();
  b.stop();
  b.stop(); // deux fois : la fin ne repart pas de zéro
  b.tick(.05, f); b.restore();
  assert.equal(b.done, false);
  b.hurry();
  let e = 0;
  while (!b.done) { b.tick(STEP, f); b.restore(); e += STEP; }
  assert.ok(e > .6 && e < 1.7, `${e} s`);
  b.dispose();
});

test("Le chat jaillit du tas, puis la souris s'enfuit devant lui", async () => {
  const f = fixture();
  const pile = createBazar(f.scene, "chat", 2, false, loadProps);
  await pile.ready;
  pile.tick(9, f);
  assert.equal(f.pet.visible, false);
  pile.restore();
  pile.stop();
  let top = 0;
  for (let e = 0; e < 2; e += STEP) {
    pile.tick(STEP, f);
    if (f.pet.visible) top = Math.max(top, f.pet.position.y);
    pile.restore();
  }
  assert.ok(top > 1.2, "un vrai bond");
  assert.equal(pile.covered, false);
  pile.dispose();

  const hunt = createBazar(f.scene, "chat", 3, false, loadProps);
  await hunt.ready;
  hunt.tick(12, f); hunt.restore();
  hunt.stop();
  const mouse = f.scene.getObjectByName("Mouse"), look = new Vector3(), away = new Vector3();
  for (let e = 0; e < 1.3; e += STEP) { hunt.tick(STEP, f); if (e < 1.3 - STEP) hunt.restore(); }
  look.set(0, 0, 1).applyQuaternion(f.pet.getWorldQuaternion(new Quaternion())).setY(0).normalize();
  away.copy(mouse.position).sub(f.pet.position).setY(0);
  assert.ok(look.dot(away.clone().normalize()) > .9, "le chat fait face à la souris");
  const gap = away.length();
  hunt.restore();
  for (let e = 0; e < 1.6; e += STEP) { hunt.tick(STEP, f); if (e < 1.6 - STEP) hunt.restore(); }
  assert.ok(mouse.position.distanceTo(f.pet.position) > gap + .8 || !mouse.visible, "elle prend la fuite");
  hunt.dispose();
});

test("Le poursuivant s'en va sans traverser l'animal", async () => {
  for (const [species, level, name] of [["chat", 1, "Robot"], ["chien", 2, "Bear"], ["chat", 3, "Mouse"]]) {
    for (let at = 5; at < 24; at += .9) {
      const f = fixture(), b = createBazar(f.scene, species, level, false, loadProps);
      await b.ready;
      b.tick(at, f); b.restore();
      b.stop();
      const chaser = f.scene.getObjectByName(name);
      let near = Infinity, when = 0;
      for (let e = 0; e < 4; e += .05) {
        b.tick(.05, f);
        const gap = Math.hypot(chaser.position.x-f.pet.position.x, chaser.position.z-f.pet.position.z);
        if (chaser.visible && gap < near) { near = gap; when = e; }
        b.restore();
      }
      assert.ok(near > 1.15, `${name}, arrêt à ${at.toFixed(1)} : ${near.toFixed(2)} m à ${when.toFixed(1)} s`);
      b.dispose();
    }
  }
});
