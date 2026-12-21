import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Group, Scene, PerspectiveCamera, Box3, Vector3, Matrix4 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createBazar } from "../js/bazar.js";

function fixture() {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const pet = new Group(), shadow = new Group(), obj = new Group(), shade = new Group();
  obj.position.set(1, .013, 2);
  obj.rotation.y = 2.73;
  obj.userData.box = new Box3(new Vector3(-.5, 0, -.5), new Vector3(.5, 1, .5));
  const decor = [{ obj, shade, tipped: true }];
  return { scene, camera, pet, shadow, decor, floorY: 0, height: 1.7 };
}

async function loadProps(path) {
  const data = readFileSync(new URL("../public/models/" + path, import.meta.url));
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
  scene.traverse(o => { o.userData.shared = true; });
  return scene;
}

for (const species of ["capybara", "chien", "chat"]) {
  for (const level of [1, 2, 3]) {
    test(`Bazar ${species} ${level} : pose, dégâts, arrêt et restauration`, async () => {
      const f = fixture();
      const effect = createBazar(f.scene, species, level, false, loadProps);
      effect.tick(2, f);
      assert.equal(effect.time, 0);
      assert.equal(f.scene.children[0].visible, false);
      await effect.ready;
      let loaded = 0;
      f.scene.traverse(o => {
        if (o.isGroup && o.name && o.name !== "Bazar") {
          assert.ok(o.children.some(c => c.isMesh && c.name === o.name), o.name);
          loaded++;
        }
      });
      assert.ok(loaded > 0);
      const obj = f.decor[0].obj;
      const initial = obj.position.clone(), rotation = obj.quaternion.clone();
      for (let i = 0; i < 160; i++) {
        effect.tick(.05, f);
        f.scene.updateMatrixWorld(true);
        f.scene.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
        if (i < 4) {
          assert.equal(f.scene.children[0].visible, false);
          assert.deepEqual(f.pet.position, new Vector3());
        }
        if (i < 20) {
          assert.deepEqual(obj.position, initial);
          assert.deepEqual(obj.quaternion.toArray(), rotation.toArray());
        }
        if (i === 159 || (i === 119 && !(species === "capybara" && level === 3))) {
          assert.ok(!f.pet.position.equals(new Vector3()));
          assert.ok(!obj.position.equals(initial) || !obj.quaternion.equals(rotation));
        }
        effect.restore();
        assert.deepEqual(obj.position, initial);
        assert.deepEqual(obj.quaternion.toArray(), rotation.toArray());
        assert.equal(obj.rotation.y, 2.73);
        assert.ok(f.camera.position.equals(new Vector3()));
        assert.equal(f.camera.rotation.z, 0);
        assert.ok(f.pet.position.equals(new Vector3()));
        assert.ok(f.shadow.visible && f.decor[0].shade.visible);
      }
      effect.hide();
      assert.ok(f.scene.children.every(o => !o.visible));
      effect.dispose();
      assert.equal(f.scene.children.length, 0);
    });
  }
}
test("Le mouvement réduit présente les dégâts sans secousse ni progression", async () => {
  const f = fixture();
  const b = createBazar(f.scene, "chien", 3, true, async () => new Group());
  await b.ready;
  b.tick(.01, f);
  const position = f.pet.position.clone();
  assert.ok(!f.decor[0].shade.visible);
  assert.deepEqual(f.camera.position, new Vector3());
  b.restore();
  b.tick(8, f);
  assert.deepEqual(f.pet.position, position);
  b.dispose();
});

test("Les feuilles annoncent la tornade, les meubles décollent avant le capybara", async () => {
  const f = fixture();
  const b = createBazar(f.scene, "capybara", 3, false, async () => new Group());
  await b.ready;
  b.tick(.6, f);
  assert.ok(f.scene.getObjectByName("Leaf").visible);
  assert.equal(f.scene.getObjectByName("Funnel").visible, false);
  b.restore();
  const funnel = f.scene.getObjectByName("Funnel");
  b.tick(1.4, f);
  assert.ok(funnel.visible && funnel.position.z < -15);
  const angle = funnel.rotation.y;
  b.restore();
  b.tick(3, f);
  assert.ok(funnel.position.z > -15 && funnel.position.z < -6);
  assert.ok(funnel.rotation.y > angle+4);
  assert.equal(f.decor[0].obj.position.y, .013);
  b.restore();
  b.tick(2.45, f);
  assert.ok(funnel.position.z > -3);
  assert.ok(Math.abs(funnel.position.y) < .1);
  assert.ok(f.decor[0].obj.position.y > .2);
  assert.ok(f.pet.position.y < .1);
  b.restore();
  b.tick(2.1, f);
  assert.ok(f.pet.position.y > 1);
  assert.equal(b.lift, 1);
  b.dispose();
});

for (const [species, level, pursuer, lag] of [["chat", 1, "Robot", 13], ["chien", 2, "Bear", 15], ["chat", 3, "Mouse", 15]]) {
  test(`${pursuer} suit la trace de l'animal du fond jusqu'au devant du lieu`, async () => {
    const f = fixture();
    const b = createBazar(f.scene, species, level, false, async () => new Group());
    await b.ready;
    const chaser = f.scene.getObjectByName(pursuer);
    assert.ok(chaser);
    const route = [], extent = new Box3();
    for (let i=0; i<360; i++) {
      b.tick(.05, f);
      assert.equal(b.lift, 0);
      route.push(f.pet.position.clone());
      extent.expandByPoint(f.pet.position);
      if (i > 65) {
        const before = route[i-lag], { x, z } = chaser.position;
        assert.ok(Math.hypot(x-before.x, z-before.z) < .05);
        assert.ok(Math.hypot(x-f.pet.position.x,z-f.pet.position.z) > 1.65);
      }
      b.restore();
    }
    assert.ok(extent.min.x < -5 && extent.max.x > 5);
    assert.ok(extent.min.z < -4 && extent.max.z > 2.4);
    b.dispose();
  });
}

test("Pièce vide et chargement après rangement", async () => {
  const f = fixture();
  f.decor = [];
  let resolve;
  const b = createBazar(f.scene, "capybara", 3, true, () => new Promise(r => { resolve = r; }));
  b.tick(.05, f);
  const position = f.pet.position.clone();
  b.restore();
  b.tick(2, f);
  assert.deepEqual(f.pet.position, position);
  b.restore();
  b.dispose();
  resolve(new Group());
  await b.ready;
  assert.equal(f.scene.children.length, 0);
});

test("Une farce sans GLB laisse le chat visible dans sa pièce", async t => {
  const f = fixture();
  t.mock.method(console, "warn", () => {});
  const b = createBazar(f.scene, "chat", 2, false, async () => { throw new Error("Hors ligne"); });
  await b.ready;
  b.tick(8, f);
  assert.equal(b.time, 0);
  assert.equal(b.focus, 0);
  assert.deepEqual(f.pet.position, new Vector3());
  assert.equal(f.scene.children[0].visible, false);
  b.dispose();
});

test("Les coussins couvrent le salon progressivement et cachent le chat jusqu’au rangement", async () => {
  const f = fixture();
  const b = createBazar(f.scene, "chat", 2, false, loadProps);
  await b.ready;
  const batch = f.scene.getObjectByProperty("isInstancedMesh", true);
  assert.ok(batch);
  let disposed = false, geometryDisposed = false;
  batch.addEventListener("dispose", () => { disposed = true; });
  batch.geometry.addEventListener("dispose", () => { geometryDisposed = true; });
  b.tick(2.5, f);
  assert.ok(f.pet.visible && batch.count > 0);
  const early = batch.count;
  b.restore();
  b.tick(8, f);
  assert.ok(batch.count > early);
  assert.ok(!f.pet.visible && !f.shadow.visible);
  const bounds = new Box3(), matrix = new Matrix4();
  for (let i=0; i<batch.count; i++) {
    batch.getMatrixAt(i, matrix);
    bounds.expandByPoint(new Vector3().setFromMatrixPosition(matrix));
  }
  assert.ok(bounds.min.x < -6 && bounds.max.x > 6);
  assert.ok(bounds.min.z < -4 && bounds.max.z > 3 && bounds.max.y > f.height);
  b.restore();
  assert.ok(f.pet.visible && f.shadow.visible);
  assert.equal(b.covered, true, "Le chat reste inaccessible sous la pile entre deux rendus");
  b.hide();
  assert.equal(b.covered, false);
  b.tick(40, f);
  assert.ok(!f.pet.visible);
  b.dispose();
  assert.ok(f.pet.visible && f.shadow.visible && disposed && !geometryDisposed);
  assert.equal(f.scene.children.length, 0);
});

test("En mouvement réduit, le salon est déjà plein et le tas reste fixe", async () => {
  const f = fixture();
  const b = createBazar(f.scene, "chat", 2, true, loadProps);
  await b.ready;
  b.tick(.05, f);
  assert.equal(f.pet.visible, false);
  const batch = f.scene.getObjectByProperty("isInstancedMesh", true);
  const pose = batch.instanceMatrix.array.slice();
  b.restore();
  b.tick(5, f);
  assert.deepEqual(batch.instanceMatrix.array, pose);
  b.dispose();
  assert.ok(f.pet.visible);
});

test("Au premier sursaut, l'animal ne refait pas les tours de sa promenade", async () => {
  const f = fixture();
  f.pet.rotation.y = Math.PI*8;
  const b = createBazar(f.scene, "capybara", 1, false, async () => new Group());
  await b.ready;
  for (let i=0; i<35; i++) {
    b.tick(.05, f);
    assert.ok(Math.cos(f.pet.rotation.y) > .94);
    b.restore();
    assert.equal(f.pet.rotation.y, Math.PI*8);
  }
  b.dispose();
});
