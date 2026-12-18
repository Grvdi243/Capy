import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { rigAnimal } from "../js/rig.js";

for (const species of ["chat", "chien", "capybara"]) {
  test(`${species} : le museau suit la tête et revient au repos`, () => {
    const model = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 2));
    mesh.position.y = .5;
    model.add(mesh);
    const rig = rigAnimal(model, species);
    const rest = new THREE.Vector3(0, .8, 1);
    const mouth = rig.head.worldToLocal(rest.clone());
    const tip = () => rig.head.localToWorld(mouth.clone());
    rig.pose({ headYaw: .3, headRoll: .1, walk: 1, phase: 1, breath: .02 });
    assert.ok(tip().x > .05);
    rig.pose({});
    assert.ok(tip().distanceTo(rest) < 1e-6);
    model.position.set(1, 2, 3);
    model.scale.setScalar(.6);
    assert.ok(tip().distanceTo(model.localToWorld(rest.clone())) < 1e-6);
  });
}
