import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CATALOG, decorPosition } from "../js/catalog.js";
import { overlap } from "../js/collisions.js";
import { PREMIER_PLAN } from "../js/objets.js";
import { COMPAGNONS } from "../js/compagnons.js";

// Formes seules : les textures ne se décodent pas dans Node
async function shape(path) {
  const data = readFileSync(new URL(`../public/models/${path}.glb`, import.meta.url));
  const size = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + size).toString());
  for (const key of ["images", "textures", "samplers", "materials"]) delete json[key];
  for (const m of json.meshes) for (const p of m.primitives) delete p.material;
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const head = Buffer.from(data.subarray(0, 20)), rest = data.subarray(20 + size);
  head.writeUInt32LE(20 + text.length + rest.length, 8);
  head.writeUInt32LE(text.length, 12);
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(Buffer.concat([head, text, rest])).buffer, "");
  scene.updateMatrixWorld(true);
  const points = [];
  scene.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) points.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  return points;
}

// L'emprise de chaque meuble à sa place par défaut : ce qui gêne l'animal, et ce qui passe au-dessus de lui
export async function defaults(species, look) {
  const list = [];
  for (const [id, item] of Object.entries(CATALOG)) {
    if (item.kind !== "decor" || item.species !== species || item.look !== look || item.use === "floor") continue;
    const points = await shape(`${look ? "garde-robe" : "deco"}/${id}`);
    const all = new Box3().setFromPoints(points), dims = all.getSize(new Vector3()), c = all.getCenter(new Vector3());
    const k = item.size.height ? item.size.height / dims.y : item.size.width / Math.max(dims.x, dims.z);
    for (const p of points) p.set((p.x - c.x) * k, (p.y - all.min.y) * k, (p.z - c.z) * k);
    const [wx, wz, rot] = item.spot;
    const back = species === "capybara" ? -5.9 : -6.35; // backLimit de js/rooms.js
    const { x, z } = decorPosition(wx, wz, species, back, new Box3().setFromPoints(points).max, rot);
    const rect = part => {
      if (!part.length) return null;
      const b = new Box3().setFromPoints(part), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      return { x: x + cx * Math.cos(rot) + cz * Math.sin(rot), z: z + cz * Math.cos(rot) - cx * Math.sin(rot),
        hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2, rot };
    };
    list.push({ id, use: item.use, low: rect(points.filter(p => p.y < 2.15)), high: rect(points.filter(p => p.y >= 2.15)) });
  }
  return list;
}

const square = (x, z, r) => ({ x, z, hx: r, hz: r, rot: 0 });
const PLACES = { // le milieu où il vit, puis l'abri et le palmier (js/rooms.js PALM), ou le rideau et son coussin (PERCH)
  capybara: [["milieu", square(0, .45, 1.4)], ["abri", square(1.75, -.85, .8)], ["palmier", square(2.6, -1.5, .36)]],
  chat: [["milieu", square(0, .45, 1.4)], ["rideau", square(1.03, -5.15, .6)], ["coussin", square(-1.6, 1.2, .5)]],
  chien: [["milieu", square(0, .45, 1.4)]],
};

const LIEUX = [...Object.keys(PLACES).map(sp => [sp]), ...Object.values(COMPAGNONS).map(c => [c.species, c.look])];
for (const [species, look] of LIEUX) {
  test(`places par défaut (${look ?? species}) : aucun meuble dans un autre, portes et abri dégagés`, async () => {
    const list = await defaults(species, look), bad = [];
    list.forEach((a, i) => list.slice(i + 1).forEach(b => {
      if (overlap(a.low, b.low, -.06) || (a.high && b.high && overlap(a.high, b.high, -.06))) bad.push(`${a.id} × ${b.id}`);
    }));
    for (const { id, low, use } of list) {
      if (PREMIER_PLAN[species].some(m => overlap(low, m))) bad.push(`${id} × premier plan`);
      for (const [name, zone] of PLACES[species]) if (overlap(low, zone)) bad.push(`${id} × ${name}`);
      if (use !== "house") continue;
      const k = low.hz + 1.3;
      const door = { x: low.x + Math.sin(low.rot) * k, z: low.z + Math.cos(low.rot) * k, hx: .8, hz: 1.3, rot: low.rot };
      for (const o of list) if (o.id !== id && overlap(door, o.low)) bad.push(`porte de ${id} × ${o.id}`);
    }
    assert.deepEqual(bad, []);
  });
}

for (const species of Object.keys(PLACES)) {
  test(`premier plan (${species}) : ses rectangles couvrent les massifs du modèle, sans déborder`, async () => {
    const points = (await shape(`lieux/${species}`)).filter(p => Math.abs(p.x) < 8.3 && p.z > 2 && p.z < 7.5 && p.y > .15 && p.y < 2.2);
    const dans = (m, p) => Math.abs(p.x - m.x) <= m.hx && Math.abs(p.z - m.z) <= m.hz && p.y <= m.top;
    assert.ok(points.length > 500);
    assert.ok(points.filter(p => PREMIER_PLAN[species].some(m => dans(m, p))).length >= points.length * .97);
    for (const m of PREMIER_PLAN[species]) {
      const b = new Box3().setFromPoints(points.filter(p => Math.sign(p.x) === Math.sign(m.x)));
      assert.ok(m.x - m.hx >= b.min.x - .1 && m.x + m.hx <= b.max.x + .1 && m.z - m.hz >= b.min.z - .1 && m.z + m.hz <= b.max.z + .1);
    }
  });
}
