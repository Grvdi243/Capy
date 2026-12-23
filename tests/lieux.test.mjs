import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, DoubleSide, PerspectiveCamera, Raycaster, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createRain } from "../js/urgences.js";
import { petInFrame } from "../js/rig.js";

test("rappel hors champ seulement quand tout le corps a quitté le cadre", () => {
  const camera = new PerspectiveCamera(90, 1, .1, 100);
  const pet = new Scene();
  pet.userData.box = new Box3(new Vector3(-1, 0, -.5), new Vector3(1, 2, .5));
  const visible = (x, y, z) => {
    pet.position.set(x, y, z);
    pet.updateMatrixWorld();
    camera.updateMatrixWorld();
    return petInFrame(pet, camera);
  };
  assert.ok(visible(0, 0, -20), "visible même loin");
  assert.ok(visible(5.6, 0, -5), "centre hors champ, flanc encore visible");
  assert.ok(visible(0, -6, -5), "seule la tête dépasse");
  assert.ok(!visible(7, 0, -5));
  assert.ok(!visible(0, -8, -5));
  camera.position.x = 7;
  assert.ok(visible(7, 0, -5), "retour dans le champ après panoramique");
  camera.zoom = 2;
  camera.updateProjectionMatrix();
  assert.ok(!visible(3, 0, -5), "zoom");
});

test("l’averse assombrit la scène même avec le plan proche avancé", () => {
  const camera = new PerspectiveCamera(32, 354 / 560, .9, 220);
  const rain = createRain(new Scene(), camera);
  rain.set(true);
  rain.tick(1.5, 0, 0);
  const veil = camera.children.find(o => o.visible && o.material.opacity > 0);
  assert.ok(veil && -veil.position.z > camera.near && -veil.position.z < camera.far);
  rain.set(false);
  rain.tick(2, 0, 0);
  assert.equal(veil.visible, false);
});

for (const species of ["capybara", "chat", "chien"]) {
  test(`décor ${species} — maillage léger, couleurs intégrées, zone de jeu libre`, async () => {
    const data = readFileSync(new URL(`../public/models/lieux/${species}.glb`, import.meta.url));
    assert.ok(data.length < 900_000);
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
    const meshes = [];
    scene.traverse(o => { if (o.isMesh) meshes.push(o); });
    assert.equal(meshes.length, 1);
    const { geometry, material } = meshes[0];
    const { position, color } = geometry.attributes;
    assert.equal(color.count, position.count);
    assert.ok(material.vertexColors && !material.map);
    assert.ok(geometry.index.count / 3 <= 20000);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      assert.ok(Math.abs(x) > 8 || z <= -6.15 || z >= 4.5 || y <= .015,
        `volume dans la zone de jeu en ${x},${y},${z}`);
    }
  });
}

async function model(path) {
  const data = readFileSync(new URL(`../public/models/${path}.glb`, import.meta.url));
  assert.ok(data.length < 950_000, path);
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
  const meshes = [];
  scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  assert.equal(meshes.length, 1, path);
  const mesh = meshes[0];
  const { color, position } = mesh.geometry.attributes;
  assert.equal(color.count, position.count);
  assert.ok(mesh.geometry.index.count / 3 <= 25000);
  assert.ok(mesh.material.vertexColors && !mesh.material.map);
  mesh.material.side = DoubleSide;
  scene.updateMatrixWorld(true);
  return mesh;
}

test("les lames et les rides sont en creux, les pousses dépassent du sol", async () => {
  for (const species of ["capybara", "chat", "chien"]) {
    const mesh = await model("sols/"+species);
    const { min, max } = new Box3().setFromObject(mesh);
    const w = species === "chat" ? 6.2 : 8;
    const d = species === "chat" ? 6.65 : 8;
    assert.ok(min.x <= -w/2+.001 && max.x >= w/2-.001);
    assert.ok(min.z <= .001 && max.z >= d-.001);
    assert.ok(min.y < -.02 && max.y - min.y > .035);
    assert.ok(species === "chien" ? max.y > .15 : max.y < .05);
  }
});

test("les baies ouvrent sur le paysage et les retours du salon ferment les côtés", async () => {
  const room = await model("paysages/chat");
  const frame = await model("paysages/charpente");
  const leaf = await model("paysages/battant"); // charnière à x = 0, fermé jusqu’au milieu de la baie
  const hits = (mesh, x,y,z,dx,dy,dz) => new Raycaster(
    new Vector3(x,y,z), new Vector3(dx,dy,dz)
  ).intersectObject(mesh).length;
  assert.ok(hits(leaf,1.13,2.5,3,0,0,-1) && hits(leaf,.6,2.08,3,0,0,-1));
  assert.equal(hits(leaf,.6,2.5,3,0,0,-1), 0);
  for (const sign of [-1, 1]) {
    for (const x of [2.12,6.31]) {
      assert.equal(hits(room,sign*(x+.48),2.5,0,0,0,-1), 0);
      assert.equal(hits(room,sign*x,2.5,0,0,0,-1) > 0, x !== 2.12, "les deux fenêtres du milieu s’ouvrent : leur barre est sur les battants");
    }
    for (const z of [-6,0,6.5]) assert.ok(hits(room,0,2,z,sign,0,0));
    assert.ok(hits(frame,0,2,9,sign,0,0));
  }
  assert.ok(hits(frame,1,1,-2,0,1,0));
});

test("le relief extérieur s’étend derrière la zone de jeu", async () => {
  for (const species of ["chien","capybara"]) {
    const mesh = await model("paysages/"+species);
    const box = new Box3().setFromObject(mesh);
    assert.ok(box.max.z < -8 && box.min.z < -35 && box.max.y > 2);
    assert.ok(box.max.x > 20 && box.min.x < -20);
  }
});

test("les deux paysages distinguent les bouquets animés du relief fixe", async () => {
  for (const species of ["chien", "capybara"]) {
    const { geometry } = await model("paysages/" + species);
    const { uv, position } = geometry.attributes;
    assert.ok(uv && uv.count === position.count, species);
    let fixed = 0, roots = 0, tips = 0;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      if (u === 0) { fixed++; continue; }
      assert.ok(u > 0 && u < 1 && v > 0 && v < 1);
      // L'atlas a deux rangées, avec une marge de chaque côté de la vignette.
      if (v % .5 > .45) roots++;
      if (v % .5 < .05) tips++;
    }
    assert.ok(fixed && roots && tips, species);
  }
});
