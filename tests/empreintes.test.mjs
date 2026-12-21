import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Group, Vector3 } from "three";
import { createFootprints } from "../js/empreintes.js";

function fixture() {
  const world = new Group(), pet = new Group();
  const box = new Box3(new Vector3(-.6, 0, -1.08), new Vector3(.6, 1.7, 1.08));
  const marks = createFootprints(world, 0, box, -5.9);
  const [mesh] = world.children;
  const { position, born } = mesh.geometry.attributes;
  const center = i => new Vector3().fromBufferAttribute(position, i*4)
    .lerp(new Vector3().fromBufferAttribute(position, i*4+2), .5);
  return { world, pet, marks, mesh, position, born, center };
}

test("Sur le sable, chaque demi-pas marque une seule patte arrière, même en tournant", () => {
  const { marks, mesh, pet, center, born, position } = fixture();
  marks.tick(0, pet, 0, false, [], false);
  assert.ok(!mesh.visible);
  pet.position.z = .29;
  marks.tick(.4, pet, Math.PI+.04, true, [], false);
  assert.ok(mesh.visible && center(0).x > 0 && center(0).z < pet.position.z);
  marks.tick(.5, pet, Math.PI+.13, true, [], false);
  assert.ok(born.getX(4) < 0);
  pet.rotation.y = Math.PI/2;
  pet.position.x = .29;
  marks.tick(.8, pet, 2*Math.PI+.02, true, [], false);
  assert.ok(center(1).z > pet.position.z && center(1).x < pet.position.x);
  assert.ok(position.getX(5) > position.getX(4), "les doigts pointent dans le sens de marche");
});

test("Pas de marque dans l'eau, au-dessus du sol, sur un meuble, en pause ou en vol", () => {
  const { marks, mesh, pet } = fixture();
  pet.position.z = -5.56;
  marks.tick(1, pet, Math.PI, true, [], false);
  pet.position.set(0, .35, 0);
  marks.tick(2, pet, Math.PI*2, true, [], false);
  pet.position.y = 0;
  const box = new Box3(new Vector3(-1, 0, -1), new Vector3(1, .2, 1));
  marks.tick(3, pet, Math.PI*3, true, [{ box, use: "floor" }], false);
  marks.tick(4, pet, Math.PI*4, false, [], false);
  marks.tick(5, pet, Math.PI*4, true, [], false);
  assert.ok(!mesh.visible);
});

test("Les traces s'effacent à l'arrêt et le nombre de sommets reste borné", () => {
  const { world, pet, marks, mesh, position, born } = fixture();
  const count = position.count;
  for (let i=1; i<=200; i++) {
    pet.position.z = (i%10)*.29;
    marks.tick(i/8, pet, i*Math.PI+.05, true, [], false);
  }
  assert.equal(world.children.length, 1);
  assert.equal(position.count, count);
  assert.ok(Math.min(...born.array) > 0);
  assert.equal(mesh.material.depthWrite, false);
  marks.tick(26, pet, 200*Math.PI+.05, false, [], true);
  assert.ok(mesh.visible);
  marks.tick(30, pet, 200*Math.PI+.05, false, [], true);
  assert.ok(!mesh.visible);
  marks.tick(31, pet, 201*Math.PI+.05, true, [], true);
  marks.clear();
  assert.ok(!mesh.visible && born.array.every(t => t < 0));
});
