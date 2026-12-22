import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyCircles, bounceOff, distanceTo, freeSpot, overlap, pushBody, pushCircle } from "../js/collisions.js";
import { buildWalkMap, clearPath, findRoute } from "../js/behavior.js";

const rect = (x, z, hx, hz, rot = 0) => ({ x, z, hx, hz, rot });
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test("distance à un meuble tourné : même sens de rotation que Three.js", () => {
  near(distanceTo(rect(0, 0, 2, .5), 3, 0), 1);
  near(distanceTo(rect(0, 0, 2, .5, Math.PI / 2), 0, 3), 1);
  assert.equal(distanceTo(rect(0, 0, 2, .5), 1, .2), 0);
  // rotation.y = π/4 : le côté long (x) pointe vers (1, −1)
  assert.equal(distanceTo(rect(0, 0, 2, .2, Math.PI / 4), 1, -1), 0);
  assert.ok(distanceTo(rect(0, 0, 2, .2, Math.PI / 4), 1, 1) > 1);
});

test("un cercle ressort par le côté le plus proche, même s'il est au milieu", () => {
  const p = pushCircle(rect(0, 0, 2, .5), .1, .3, .4);
  near(p.x, 0); near(p.z, .6);
  assert.equal(pushCircle(rect(0, 0, 2, .5), 0, 1, .4), null);
});

test("deux meubles tournés : les coins comptent, pas la boîte autour", () => {
  assert.ok(overlap(rect(0, 0, 1, 1), rect(1.5, 0, 1, 1)));
  assert.ok(!overlap(rect(0, 0, 1, 1), rect(2.1, 0, 1, 1)));
  // Longs et fins, en diagonale, côte à côte : leurs boîtes se touchent, pas eux
  const a = rect(0, 0, 2, .2, Math.PI / 4), b = rect(1, 1, 2, .2, Math.PI / 4);
  assert.ok(!overlap(a, b));
  assert.ok(overlap(a, { ...b, rot: -Math.PI / 4 }));
});

test("le corps couvre du museau à l'arrière, et sort des meubles quel que soit son cap", () => {
  const body = { front: 1.36, back: 1.3, r: .72 };
  const c = bodyCircles(body, 0, 0, Math.PI / 2);
  near(Math.max(...c.map(p => p.x)) + body.r, 1.36);
  near(Math.min(...c.map(p => p.x)) - body.r, -1.3);
  const solids = [rect(0, -2, 1, .5), rect(2.2, 0, .5, .5, .6)];
  for (let k = 0; k < 24; k++) {
    const heading = k * Math.PI / 12, p = pushBody(solids, body, .4, -.4, heading);
    for (const q of bodyCircles(body, p.x, p.z, heading)) for (const s of solids) {
      assert.ok(distanceTo(s, q.x, q.z) > body.r - .03, `cap ${k}`);
    }
  }
});

test("un jouet lancé contre un meuble rebondit, tombé dessus il roule en dehors", () => {
  const solid = { ...rect(0, 0, 1, 1), top: 1 };
  const b = { x: 0, y: .3, z: 1.2, vx: 0, vy: 0, vz: -4 };
  assert.ok(bounceOff(b, solid, .28));
  assert.ok(b.vz > 0 && b.z >= 1.28 - 1e-9);
  const over = { x: .4, y: 1.5, z: 0, vx: 0, vy: -1, vz: 0 };
  assert.ok(!bounceOff(over, solid, .28), "au-dessus : il vole");
  over.y = .97;
  assert.ok(bounceOff(over, solid, .28));
  assert.ok(over.y >= 1 && over.vx > 0 && Math.abs(over.x) < .5, "posé sur le dessus, sans saut de côté");
});

test("place libre : la sienne si elle l'est, sinon la plus proche, toujours la même", () => {
  const others = [rect(0, 0, 1, 1)];
  const free = p => !others.some(o => overlap(o, rect(p.x, p.z, .5, .5)));
  assert.deepEqual(freeSpot({ x: 3, z: 0 }, free), { x: 3, z: 0 });
  const p = freeSpot({ x: .9, z: 0 }, free);
  assert.ok(free(p) && Math.hypot(p.x - .9, p.z) < 1);
  assert.deepEqual(p, freeSpot({ x: .9, z: 0 }, free));
  assert.deepEqual(freeSpot({ x: 0, z: 0 }, () => false), { x: 0, z: 0 }, "pièce pleine : on ne bouge rien");
});

test("itinéraire : il contourne un meuble, part d'une place serrée et vise au plus près", () => {
  const wall = rect(0, 0, 2, .3);
  const map = buildWalkMap(() => 0, { floor: 0, radius: 5, blocked: (x, z) => distanceTo(wall, x, z) < .7 });
  const route = findRoute(map, { x: 0, z: 2 }, { x: 0, z: -2 });
  assert.ok(route.length >= 2);
  let at = { x: 0, z: 2 };
  for (const p of route) { assert.ok(clearPath(map, at, p)); at = p; }
  assert.ok(Math.hypot(at.x, at.z + 2) < .2);
  assert.ok(findRoute(map, { x: 0, z: .5 }, { x: 0, z: 2 }).length, "départ collé au meuble");
  const last = findRoute(map, { x: 0, z: 3 }, { x: 0, z: 0 }).at(-1);
  assert.ok(map.walkable(last.x, last.z) && Math.abs(last.z) < 1.3);
});

test("pris au milieu d'un grand meuble, il en sort d'un seul côté, sans trembler", () => {
  const body = { front: 1.36, back: 1.3, r: .72 }, hut = rect(0, 0, 2.2, 1.9, -.35);
  for (let k = 0; k < 24; k++) for (const [sx, sz] of [[0, 0], [.4, .2], [-.3, -.5]]) {
    const heading = k * Math.PI / 12;
    let x = sx, z = sz, path = 0;
    for (let i = 0; i < 80; i++) { // par petits pas, comme à l'écran
      const p = pushBody([hut], body, x, z, heading), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d < .001) break;
      const step = Math.min(d, .17);
      x += dx / d * step; z += dz / d * step; path += step;
    }
    assert.ok(bodyCircles(body, x, z, heading).every(c => distanceTo(hut, c.x, c.z) > body.r - .03), `encore dedans, cap ${k}`);
    assert.ok(path < Math.hypot(x - sx, z - sz) + .3, `détours, cap ${k}`);
  }
});
