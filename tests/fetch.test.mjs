// Lancer un jouet : vitesse du geste, vol, rebonds, arrêt
import { test } from "node:test";
import assert from "node:assert/strict";
import { throwVelocity, stepThrown } from "../js/fetch.js";

const fly = (b, opts, max = 20) => {
  let t = 0;
  while (t < max) { t += 1 / 60; if (stepThrown(b, 1 / 60, opts)) return t; }
  return Infinity;
};

test("la vitesse suit le geste du doigt, plafonnée", () => {
  const v = throwVelocity([{ x: 0, z: 0, t: 0 }, { x: 1, z: 0, t: 0.25 }]);
  assert.ok(Math.abs(v.vx - 4) < 1e-9);
  assert.equal(v.vz, 0);
  assert.ok(v.vy > 0, "le jouet monte avant de retomber");
  const fast = throwVelocity([{ x: 0, z: 0, t: 0 }, { x: 10, z: 0, t: 0.05 }]);
  assert.ok(Math.hypot(fast.vx, fast.vz) <= 8 + 1e-9);
  assert.equal(throwVelocity([{ x: 0, z: 0, t: 0 }]).vx, 0, "sans geste, il tombe sur place");
});

test("lancé vers la droite : il retombe, roule et s'arrête plus loin", () => {
  const b = { x: 0, y: 0.6, z: 0, vx: 4, vy: 3, vz: 0, spin: 0 };
  const t = fly(b, { floor: 0, minZ: -2.2 });
  assert.ok(Number.isFinite(t), "il finit par s'arrêter");
  assert.ok(b.x > 2, `parti loin (x = ${b.x})`);
  assert.equal(b.y, 0);
});

test("il ne passe pas derrière le mur du fond (ni dans la rivière)", () => {
  const b = { x: 0, y: 0.6, z: 0, vx: 0, vy: 2, vz: -6, spin: 0 };
  fly(b, { floor: 0, minZ: -1.8 });
  assert.ok(b.z >= -1.8);
});

test("un lancer appuyé s'arrête au fond et laisse le trajet retour à l'animal", () => {
  for (const minZ of [-5.9, -6.35, -8.3]) {
    for (const z of [-.5, minZ]) {
      const speed = throwVelocity([{ x: 0, z: 1.3, t: 0 }, { x: 0, z, t: .1 }]);
      const ball = { x: 0, y: .6, z, spin: 0, ...speed };
      assert.ok(Number.isFinite(fly(ball, { minZ })));
      assert.ok(ball.z >= minZ && ball.z < minZ + 1, `fond ${minZ}, arrêt ${ball.z}`);
    }
  }
});

test("il reste dans la pièce sur les côtés", () => {
  const b = { x: 0, y: 0.6, z: 0, vx: 7, vy: 2, vz: 0, spin: 0 };
  fly(b, { floor: 0, maxX: 3 });
  assert.ok(Math.abs(b.x) <= 3);
});

test("le paysage ne renvoie jamais le jouet : il ralentit et s'arrête au bord", () => {
  for (const [vx, vz] of [[0, -8], [8, 0], [-8, 0], [0, 8], [6, -6]]) {
    const b = { x: 0, y: 0.6, z: 0, vx, vy: 4.4, vz, spin: 0 };
    let done = false, far = 0;
    for (let i = 0; i < 60 * 12 && !done; i++) {
      done = stepThrown(b, 1 / 60, { floor: 0, minZ: -3, maxX: 3, maxZ: 3 });
      const out = (b.x * vx + b.z * vz) / Math.hypot(vx, vz);
      assert.ok(out >= far - 1e-9, `il revient en arrière (${vx}, ${vz})`);
      far = out;
      assert.ok(b.x <= 3 && b.x >= -3 && b.z <= 3 && b.z >= -3);
    }
    assert.ok(done, "il s'arrête");
    assert.ok(far > 2.5, "il va bien jusqu'au bord");
  }
});
