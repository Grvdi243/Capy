import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWalkMap } from "../js/behavior.js";
import { planZoom, huntBouts, greetKind, createPrey, PREY_SPEED, PEP_SECONDS, OFFER_WAIT, GREET_AGAIN } from "../js/envies.js";

// Même diorama que tests/behavior.test.mjs, en plus grand : sol plat, un rocher en (1, 0)
const rock = (x, z) => Math.hypot(x - 1, z) < 0.4;
const map = buildWalkMap((x, z) => (rock(x, z) ? 1.2 : 0.3), { floor: 0.3, radius: 3 });
const B = { minX: -3, maxX: 3, minZ: -3, maxZ: 1 };

test("les durées de la conception", () => {
  assert.deepEqual([PEP_SECONDS, OFFER_WAIT, GREET_AGAIN], [180, 8, 300]);
});

test("planZoom : 3 à 5 longues traversées praticables", () => {
  let found = 0;
  for (let i = 0; i < 20; i++) {
    const route = planZoom(map, { x: -1, z: 0 });
    assert.ok(route.length === 0 || (route.length >= 2 && route.length <= 5));
    if (route.length) found++;
    let at = { x: -1, z: 0 };
    for (const p of route) { assert.ok(map.walkable(p.x, p.z)); assert.ok(Math.hypot(p.x - at.x, p.z - at.z) >= 2.2 - 1e-9); at = p; }
  }
  assert.ok(found >= 18, "dans un lieu dégagé, il trouve presque toujours");
});

test("planZoom : il reste là où on lui permet de courir", () => {
  for (let i = 0; i < 10; i++) for (const p of planZoom(map, { x: -1, z: 0 }, Math.random, q => q.z >= -1)) assert.ok(p.z >= -1);
});

test("planZoom : lieu trop petit → il renonce", () => {
  const petit = buildWalkMap(() => 0.3, { floor: 0.3, radius: 0.8 });
  assert.deepEqual(planZoom(petit, { x: 0, z: 0 }), []);
});

test("huntBouts : 2 à 4 bonds", () => {
  assert.equal(huntBouts(() => 0), 2);
  assert.equal(huntBouts(() => 0.999), 4);
});

test("greetKind : pas deux bonjours de suite, pas endormi, pas malade", () => {
  const ok = { gap: Infinity, asleep: false, sick: false, calm: false, urgent: false, hunger: 90, love: 90 };
  assert.equal(greetKind(ok), "run");
  assert.equal(greetKind({ ...ok, love: 20 }), "walk");
  assert.equal(greetKind({ ...ok, hunger: 20 }), "walk");
  for (const k of [{ gap: 299 }, { asleep: true }, { sick: true }, { calm: true }, { urgent: true }]) assert.equal(greetKind({ ...ok, ...k }), null);
});

test("la proie : seule, elle suit son vol ; jamais de téléportation", () => {
  const prey = createPrey({ bounds: B, floor: 0 });
  const home = t => ({ x: 2 * Math.cos(t), y: 1 + 0.2 * Math.sin(3 * t), z: -2 + Math.sin(2 * t) });
  prey.tick(0.05, home(0));
  let last = { ...prey.pos };
  for (let t = 0.05; t < 60; t += 0.05) {
    if (Math.abs(t - 10) < 0.02) prey.lure({ x: 0.5, z: 0.5 });
    if (Math.abs(t - 20) < 0.02) prey.dodge({ x: 0.5, z: 0.2 });
    if (Math.abs(t - 40) < 0.02) prey.release();
    prey.tick(0.05, home(t));
    assert.ok(Math.hypot(prey.pos.x - last.x, prey.pos.y - last.y, prey.pos.z - last.z) <= PREY_SPEED * 0.05 + 1e-9, `saut à ${t}`);
    if (prey.mode !== "libre") assert.ok(prey.pos.x >= B.minX && prey.pos.x <= B.maxX && prey.pos.z >= B.minZ && prey.pos.z <= B.maxZ);
    if (t > 5 && t < 9.9) assert.ok(Math.hypot(prey.pos.x - home(t).x, prey.pos.z - home(t).z) < 0.3, "libre : sur son vol");
    last = { ...prey.pos };
  }
  assert.equal(prey.mode, "libre");
  assert.ok(Math.hypot(prey.pos.x - home(60).x, prey.pos.z - home(60).z) < 0.3, "relâchée, elle a repris son vol");
});

test("la proie : appâtée elle vole bas, esquivée elle s'écarte du chasseur", () => {
  const prey = createPrey({ bounds: B, floor: 0 });
  prey.lure({ x: 0, z: 0 });
  for (let i = 0; i < 100; i++) prey.tick(0.05, { x: 3, y: 2, z: -3 });
  assert.ok(prey.pos.y < 0.7 && Math.hypot(prey.pos.x, prey.pos.z) < 0.5);
  assert.deepEqual(Object.keys(prey.ground()), ["x", "z"]);
  const to = prey.dodge({ x: 0, z: -0.3 });
  assert.equal(prey.mode, "fuite");
  assert.ok(Math.hypot(to.x, to.z + 0.3) >= 1.4 - 1e-9);
  for (let i = 0; i < 40; i++) prey.tick(0.05, { x: 3, y: 2, z: -3 });
  assert.equal(prey.mode, "taquine");
  assert.ok(Math.hypot(prey.pos.x, prey.pos.z + 0.3) > 1);
});

test("la proie : acculée dans un coin, elle s'échappe quand même loin du chasseur", () => {
  const prey = createPrey({ bounds: B, floor: 0 });
  prey.lure({ x: 2.9, z: 0.9 });
  for (let i = 0; i < 200; i++) prey.tick(0.05, { x: 0, y: 1, z: 0 });
  for (let i = 0; i < 30; i++) {
    const to = prey.dodge({ x: 2.6, z: 0.6 });
    assert.ok(to.x >= B.minX && to.x <= B.maxX && to.z >= B.minZ && to.z <= B.maxZ);
    assert.ok(Math.hypot(to.x - 2.6, to.z - 0.6) >= 1.4 - 1e-9);
  }
});
