import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

for (const species of ["capybara", "chat", "chien"]) {
  test(`décor ${species} — maillage léger, couleurs intégrées, zone de jeu libre`, async () => {
    const data = readFileSync(new URL(`../public/models/lieux/${species}.glb`, import.meta.url));
    assert.ok(data.length < 500_000);
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
    const meshes = [];
    scene.traverse(o => { if (o.isMesh) meshes.push(o); });
    assert.equal(meshes.length, 1);
    const { geometry, material } = meshes[0];
    const { position, color } = geometry.attributes;
    assert.equal(color.count, position.count);
    assert.ok(material.vertexColors && !material.map);
    assert.ok(geometry.index.count / 3 < 10000);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      assert.ok(Math.abs(x) > 5.6 || z <= -4.85 || z >= 2.85 || y <= .015,
        `volume dans la zone de jeu en ${x},${y},${z}`);
    }
  });
}
