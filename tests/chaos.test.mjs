import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Group, Scene, PerspectiveCamera, Box3, Vector3 } from "three";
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

for (const species of ["capybara", "chien", "chat"]) {
  for (const level of [1, 2, 3]) {
    test(`Bazar ${species} ${level} : pose, dégâts, arrêt et restauration`, async () => {
      const f = fixture();
      const effect = createBazar(f.scene, species, level, false, async path => {
        const data = readFileSync(new URL("../public/models/" + path, import.meta.url));
        const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
        scene.traverse(o => { o.userData.shared = true; });
        return scene;
      });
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
      for (let i = 0; i < 80; i++) {
        effect.tick(.05, f);
        f.scene.updateMatrixWorld(true);
        f.scene.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
        if (i === 79) {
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
test("Mouvement réduit, pièce vide et chargement après rangement", async () => {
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
