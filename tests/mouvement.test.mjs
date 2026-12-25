// Les mouvements des animaux dans la fleur (js/mouvement.js), dosés par Glady : ni secs, ni mous, jamais un saut d'image
import test from "node:test";
import assert from "node:assert/strict";
import { attitude, BOUCLES, FILMS, melange, NERF, passage, PASSAGE, SAUT, VEXE } from "../js/mouvement.js";

const NEUTRES = { e: 1, gros: 1 };
const plat = o => ({ ...Object.fromEntries(Object.entries(o.p).filter(([c]) => c !== "phase")), ...Object.fromEntries(["y", "z", "cap", "fache", "e", "gros"].map(c => [c, o[c] ?? NEUTRES[c] ?? 0])) });
const ecart = (a, b) => { const x = plat(a), y = plat(b); return Object.keys({ ...x, ...y }).map(c => [c, Math.abs((x[c] ?? 0) - (y[c] ?? 0))]).sort((p, q) => q[1] - p[1])[0]; };

test("le réglage validé par Glady", () => { assert.equal(NERF, 1.32); });

for (const nom of [...Object.keys(BOUCLES), ...Object.keys(FILMS)]) test(`${nom} : aucun saut d'une image à l'autre`, () => {
  const { duree, pose } = attitude(nom), n = Math.round(60 * Math.min(duree, 6));
  const corps = o => { const { tail: _, walk: __, ...p } = o.p; return { ...o, p }; }; // la queue bat vite et les pattes courent : voulu
  for (let i = 1; i <= n; i++) { const [c, d] = ecart(corps(pose((i - 1) / 60)), corps(pose(i / 60))); assert.ok(d < .16, `${c} : ${d.toFixed(3)} à ${(i / 60).toFixed(2)} s`); }
  for (const v of Object.values(plat(pose(n / 60)))) assert.ok(Number.isFinite(v));
});

test("une boucle finit où elle commence", () => {
  for (const [nom, [n, fps]] of Object.entries(BOUCLES)) { const { pose } = attitude(nom); assert.ok(ecart(pose(0), pose(n / fps - 1e-6))[1] < .01, nom); }
});

test("vexé puis calmé, il a repris sa taille et rouvert les yeux ; après son saut, il est au sol", () => {
  const v = attitude("vexe").pose(VEXE), s = attitude("saut").pose(SAUT);
  for (const [c, attendu] of [["fache", 0], ["gros", 1], ["e", 1], ["cap", .3]]) assert.ok(Math.abs(v[c] - attendu) < .07, `${c} : ${v[c]}`);
  assert.ok(v.p.cligne < .07 && s.y < .01 && Math.abs(s.e - 1) < .03);
});

test("il grossit vraiment quand il se vexe, et le moqueur entre puis ressort", () => {
  const { pose } = attitude("vexe");
  assert.ok(Math.max(...Array.from({ length: 180 }, (_, i) => pose(i / 60).gros)) > 1.4);
  for (const dos of [false, true]) { const f = passage(dos); assert.equal(f(0).x, 1); assert.ok(Math.abs(f(1 / NERF).x) < .02); assert.ok(f(PASSAGE).x > 1); }
});

test("melange : un fondu entre deux attitudes, les absents valent la pose neutre", () => {
  const a = { p: { sit: 1, phase: 5 }, cap: .3 }, b = { p: { joie: 1, phase: 9 }, y: .2, e: .8 };
  assert.deepEqual(plat(melange(a, b, 0)), plat({ ...a, p: { ...a.p, joie: 0 } }));
  assert.deepEqual(plat(melange(a, b, 1)), plat({ ...b, p: { ...b.p, sit: 0 } }));
  assert.equal(melange(a, b, .5).e, .9);
  assert.equal(melange(a, b, .1).p.phase, 9);
});

test("un nom inconnu : il reste au repos", () => { assert.equal(attitude("rien").duree, Infinity); });
