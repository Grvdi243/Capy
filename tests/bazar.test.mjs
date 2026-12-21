import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, Matrix4, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// Les positions et les rotations des animations supposent ces dimensions en unités du lieu.
const sizes = {
  capybara: { Fish: { x: .65 }, Dune: { x: 3, y: .8 }, Funnel: { x: 3, y: 4.6 }, Leaf: { x: .35 } },
  chien: {
    Bee: { x: .28 }, Honey: { y: .45 }, Pot: { y: .75 },
    Bear: { x: 1.35 }, BearArmL: { x: .53 }, BearArmR: { x: .53 },
    BearLegL: { x: .48 }, BearLegR: { x: .48 }, Tree: { y: 3.8 }, Crack: { x: 4, z: 3 },
  },
  chat: {
    Robot: { z: 1.15 }, Roll: { y: .4 }, Cushion: { x: 1.2, y: .35 },
    Mouse: { x: 1.9, z: 1.5 }, MouseTail: { z: 1.16 },
    MouseArmL: { x: .43 }, MouseArmR: { x: .43 },
    MouseLegL: { x: .42 }, MouseLegR: { x: .42 }, Flower: { y: .75 },
  },
};

const joints = {
  BearArmL: [-.53, 1.1, 0], BearArmR: [.53, 1.1, 0],
  BearLegL: [-.319, .51, 0], BearLegR: [.319, .51, 0],
  MouseArmL: [-.44, 1.08, 0], MouseArmR: [.44, 1.08, 0],
  MouseLegL: [-.29, .48, 0], MouseLegR: [.29, .48, 0],
  MouseTail: [0, .58, -.4],
};

for (const [species, expected] of Object.entries(sizes)) {
  test(`Bazar ${species} — maillages indépendants, échelle et pivots d’animation`, async () => {
    const data = readFileSync(new URL(`../public/models/bazar/${species}.glb`, import.meta.url));
    assert.ok(data.length < 500_000);
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
    assert.deepEqual(scene.children.map(o => o.name).sort(), Object.keys(expected).sort());
    const bear = new Box3();
    const mouse = new Box3();
    let triangles = 0;
    for (const mesh of scene.children) {
      const { name, geometry, material } = mesh;
      assert.ok(mesh.isMesh && !mesh.children.length, name);
      assert.ok(material.vertexColors && !material.map, name);
      if (joints[name]) {
        assert.ok(mesh.position.distanceTo(new Vector3(...joints[name])) < .001, name);
      } else {
        assert.ok(mesh.matrix.equals(new Matrix4()), name);
      }
      assert.equal(geometry.attributes.position.count, geometry.attributes.color.count);
      if (name === "Tree") {
        const { position, uv } = geometry.attributes;
        assert.equal(uv?.count, position.count);
        const tiles = new Set();
        let trunk = 0;
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i), v = uv.getY(i);
          if (u === 0) { trunk++; continue; }
          assert.ok(u > 0 && u < 1 && v > 0 && v < .5);
          tiles.add(Math.floor(u * 2));
        }
        assert.ok(trunk && tiles.size === 2, "tronc fixe et deux motifs de rameaux de la prairie");
      }
      if (name === "Funnel") {
        const { color, position } = geometry.attributes;
        const tones = new Set();
        for (let i = 0; i < color.count; i++) tones.add(color.getY(i));
        assert.ok(tones.size > 64, "préserver les nuances de la colonne orageuse");
        // La vrille se resserre au-dessus de son empreinte, puis s'élargit vers le ciel.
        let contact = 0, neck = 0, column = 0;
        for (let i = 0; i < position.count; i++) {
          const y = position.getY(i), r = Math.hypot(position.getX(i), position.getZ(i));
          if (y < .005) contact = Math.max(contact, r);
          if (y > .15 && y < .25) neck = Math.max(neck, r);
          if (y > .45 && y < .55) column = Math.max(column, r);
        }
        assert.ok(neck > 0 && contact > 1.5*neck && column > 1.25*neck, "pied évasé de la tornade");
      }
      triangles += geometry.index.count / 3;
      if (name === "Cushion") {
        assert.ok(geometry.index.count / 3 < 1100, "coussin répété dans le salon");
        const { color } = geometry.attributes;
        let ivory = 0;
        for (let i=0; i<color.count; i++) {
          if (color.getZ(i) > .42 && Math.abs(color.getX(i)-color.getZ(i)) < .24) ivory++;
        }
        assert.ok(ivory > .45*color.count, "tissu neutre à teinter en jeu");
      }
      const bounds = new Box3().setFromObject(mesh);
      const size = bounds.getSize(new Vector3());
      for (const [axis, value] of Object.entries(expected[name])) {
        assert.ok(Math.abs(size[axis] - value) < value * .1, `${name} ${axis} = ${size[axis]}`);
      }
      if (name.startsWith("Bear")) {
        bear.union(bounds);
      } else if (name.startsWith("Mouse")) {
        mouse.union(bounds);
        if (name.startsWith("MouseLeg")) assert.ok(Math.abs(bounds.min.y) < .005, name);
        if (name === "MouseTail") assert.ok(bounds.max.z < -.25 && bounds.min.y > 0);
      } else if (["Bee", "Fish", "Cushion"].includes(name)) {
        assert.ok(Math.abs(bounds.min.y + bounds.max.y) < .05, name);
      } else {
        assert.ok(Math.abs(bounds.min.y) < .005, name);
      }
    }
    if (species === "chien") {
      assert.ok(Math.abs(bear.min.y) < .005 && Math.abs(bear.max.y - 2.2) < .02);
      assert.ok(Math.abs(bear.getSize(new Vector3()).x - 1.76) < .02);
    }
    if (species === "chat") {
      assert.ok(Math.abs(mouse.min.y) < .005 && Math.abs(mouse.max.y-2.45) < .1);
      assert.ok(mouse.max.z > .8, "museau vers +Z");
    }
    assert.ok(triangles < 10_000, `${triangles} triangles`);
  });
}
