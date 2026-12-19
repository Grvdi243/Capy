import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

test("village : les sept modèles Blender gardent leurs couleurs et leurs seuils libres", async () => {
  const file = await readFile(new URL("../design/village.glb", import.meta.url));
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, "");
  for (const name of ["Home", "Porch", "Market", "Shop", "Cafe", "School", "Fountain"]) {
    const model = scene.getObjectByName(name);
    assert.ok(model?.isMesh, name);
    const { attributes, boundingBox } = model.geometry;
    assert.equal(attributes.color?.count, attributes.position.count, name);
    // Dans le repère du modèle, +Z pointe vers le joueur. Les rayons sont ceux de buildWorld.
    assert.ok(boundingBox.max.z < (name === "Fountain" ? 2.26 : 4.15), name);
    assert.ok(Math.abs(boundingBox.min.y) < .1, name);
  }
});
