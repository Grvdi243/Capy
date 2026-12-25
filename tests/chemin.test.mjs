import { test } from "node:test";
import assert from "node:assert/strict";
import { aTravailler, centre, changements, chapitresDe, dispose, entre, estFerme, lisVu, vise } from "../js/chemin.js";
import { COURSES } from "../js/lessons.js";
import { chapterOf, visibleLessons } from "../js/course.js";

const lecons = visibleLessons(COURSES.espagnol).map(l => ({ id: l.id, chapitre: chapterOf(l) })), C = chapitresDe(lecons);
const rangs = C.flatMap(c => c.rangs);

test("chaque leçon a sa place, dans l'ordre", () => {
  assert.deepEqual(rangs, lecons.map((_, i) => i));
  const d = dispose(C, 14, 2), y = C[1].rangs.map(i => centre(d, i).y);
  assert.deepEqual(y, [...y].sort((a, b) => a - b));
});
test("aucune fleur ne touche la suivante, ni le bord, ni les noms", () => {
  for (const u of [1, 1.3]) for (let ici = 0; ici < lecons.length; ici++) for (const { c, rangs: r } of C) {
    const d = dispose(C, ici, c, u), p = r.map(i => centre(d, i));
    p.forEach((q, k) => { assert.ok(q.x - q.r >= 6 && q.x + q.r <= 126, `${c}/${k}`); if (k) assert.ok(Math.hypot(q.x - p[k - 1].x, q.y - p[k - 1].y) > q.r + p[k - 1].r); });
    const s = d.S.find(x => x.c === c); assert.ok(s.top + s.h >= p.at(-1).y + p.at(-1).r);
  }
});
test("d'une disposition à l'autre : les deux bouts sont exacts", () => {
  const a = dispose(C, 10, 1), b = dispose(C, 11, 2);
  assert.deepEqual(entre(a, b, 0).S.map(s => s.h), a.S.map(s => s.h)); assert.deepEqual(entre(a, b, 1), b);
});
test("on défile jusqu'à soi, sans couper un titre de chapitre", () => {
  for (let i = 0; i < lecons.length; i++) {
    const d = dispose(C, i, lecons[i].chapitre), y = vise(d, i, 460), q = centre(d, i);
    assert.ok(q.y - q.r >= y - 1 && q.y + q.r <= y + 460, `leçon ${i}`);
    if (y > 0 && y < d.H - 460) for (const s of d.S) assert.ok(y <= s.top || y >= s.top + 54);
  }
});
test("le verrou : un chapitre pas encore atteint, sauf si une de ses leçons a déjà été essayée", () => {
  assert.equal(estFerme(C[1].rangs, 10, () => false), true);
  assert.equal(estFerme(C[1].rangs, 11, () => false), false);
  assert.equal(estFerme(C[1].rangs, 3, i => i === 12), false);
  assert.equal(estFerme(C[0].rangs, 0, () => false), false);
});
test("ce qu'il y a à travailler : « à revoir » avant « fragile », jamais les nouvelles", () => {
  assert.deepEqual(aTravailler([15, 9, 11, 8, undefined]), { sorte: "todo", n: 2 });
  assert.deepEqual(aTravailler([15, 10, 11]), { sorte: "fragile", n: 2 });
  assert.equal(aTravailler([12, 15, undefined]), null);
});
test("depuis la dernière fois : pétales gagnés, perdus, et leçon suivante", () => {
  const vu = { courant: 3, n: { a: 15, b: 8, c: 12 } };
  assert.deepEqual(changements(vu, { courant: 4, n: { a: 11, b: 13, c: 12, d: 14 } }), { effets: { a: { avant: 15 }, b: { depuis: 8 }, d: { depuis: 0 } }, avance: true });
  assert.deepEqual(changements(vu, vu), { effets: {}, avance: false });
});
test("ce que l'appareil a gardé : abîmé, inconnu ou en avance, on l'oublie", () => {
  const ici = lecons[4].id;
  assert.deepEqual(lisVu(JSON.stringify({ ici, n: { x: 12, y: "a", z: 40 } }), lecons, 6), { courant: 4, n: { x: 12 } });
  for (const t of [null, "", "{", "3", JSON.stringify({ ici: "nulle-part", n: {} }), JSON.stringify({ ici }), JSON.stringify({ ici, n: null })]) assert.equal(lisVu(t, lecons, 6), null);
  assert.equal(lisVu(JSON.stringify({ ici, n: {} }), lecons, 2), null);
});
