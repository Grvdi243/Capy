// Où commencer : le test de l'inscription et la leçon de départ (js/niveau.js). node --test tests/niveau.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { commence, departMax, echelle, hauteur, leconPour, planDe, RAISONS, suivant } from "../js/niveau.js";
import { connues, currentLesson, isCorrectTiles, isUpToDate, normalize, visibleLessons } from "../js/course.js";
import { COURSES } from "../js/lessons.js";

const LANGUES = ["lingala", "espagnol", "anglais"];
const L = [1, 2, 5, 6, 9, 16];
function joue(sait, depart, lecons = L, total = 25) {
  const rep = [];
  for (let i; (i = suivant(rep, depart, lecons.length)) != null;) { assert.ok(!rep.some(r => r.i === i), "jamais deux fois le même"); rep.push({ i, ok: sait(i) }); }
  return [commence(rep, lecons, total), rep.length];
}

test("il reste toujours au moins 10 leçons à faire", () => {
  assert.equal(departMax(25), 16); assert.equal(departMax(20), 11); assert.equal(departMax(5), 1); assert.equal(departMax(0), 1);
});
test("ne sait rien : deux exercices, première leçon", () => assert.deepEqual(joue(() => false, 0), [1, 2]));
test("sait tout : au plus haut, jamais plus", () => assert.deepEqual(joue(() => true, 0), [16, 6]));
test("sait les quatre premiers", () => assert.deepEqual(joue(i => i < 4, 0), [7, 6]));
test("une seule erreur ne l'arrête pas", () => assert.deepEqual(joue(i => i < 5 && i !== 2, 0), [10, 6]));
test("s'est surestimé : on redescend jusqu'à ce qu'il sait", () => assert.deepEqual(joue(i => i < 2, 3), [3, 4]));
test("s'est surestimé et ne sait rien", () => assert.deepEqual(joue(() => false, 3), [1, 5]));
test("jamais bloqué, jamais trop haut, quoi qu'on réponde", () => {
  for (let d = 0; d < L.length; d++) for (let m = 0; m < 2 ** L.length; m++) {
    const [l, n] = joue(i => m >> i & 1, d);
    assert.ok(l >= 1 && l <= 16 && n <= L.length);
  }
});

for (const k of LANGUES) {
  const course = COURSES[k], v = visibleLessons(course);
  test(`${k} : l'échelle du test vient des leçons relues, de plus en plus loin, et s'arrête au départ le plus haut`, () => {
    const e = echelle(course, k, () => .3), max = departMax(v.length);
    assert.ok(e.length >= 4, `${e.length} exercices`);
    e.reduce((avant, x) => { assert.ok(x.lecon >= avant, x.item.t); return x.lecon; }, 1);
    assert.equal(commence(e.map((_, i) => ({ i, ok: true })), e.map(x => x.lecon), v.length) <= max, true);
    assert.ok(e.slice(0, -1).every(x => x.lecon + 1 < max), "rien d'inutile après le plus haut départ");
    for (const x of e) {
      assert.ok(v[x.lecon - 1].items.includes(x.item), x.item.t);
      if (x.sorte === "b") { assert.ok(x.tuiles.length > 2); continue; }
      assert.equal(new Set(x.choix.map(normalize)).size, 3, `${x.item.t} : ${x.choix}`);
      assert.equal(x.choix.filter(c => c === x.bon).length, 1);
      if (x.sorte === "d") assert.equal(x.choix.filter(c => isCorrectTiles(c, x.item)).length, 1, "un seul choix juste");
    }
  });
  test(`${k} : la leçon choisie pour toi vient après le départ, ou n'est pas promise`, () => {
    for (const raison of RAISONS) for (let d = 1; d <= departMax(v.length); d++) {
      const id = leconPour(course, k, raison, d);
      if (id) assert.ok(v.findIndex(l => l.id === id) + 1 > d, `${raison} ${d}`);
    }
    assert.ok(RAISONS.every(r => leconPour(course, k, r, 1)), "à la leçon 1, chaque raison a la sienne");
  });
}

test("les leçons d'avant le départ sont connues, pas réussies", () => {
  const course = COURSES.espagnol, v = visibleLessons(course).map(l => l.id), passed = new Set([v[8]]);
  const faites = connues(course, passed, v[6]);
  assert.deepEqual([...faites].sort(), [...v.slice(0, 6), v[8]].sort());
  assert.equal(passed.size, 1, "les réussies ne bougent pas");
  assert.equal(currentLesson(course, faites).id, v[6]);
  assert.equal(currentLesson(course, connues(course, new Set([v[6]]), v[6])).id, v[7]);
  assert.equal(isUpToDate(course, faites), false);
  assert.equal(isUpToDate(course, connues(course, new Set(v.slice(6)), v[6])), true);
});
test("sans départ, ou un départ que l'app ne connaît plus : rien ne change", () => {
  const course = COURSES.anglais, passed = new Set(["en-x"]);
  for (const d of [null, undefined, "", "en-disparue"]) assert.deepEqual([...connues(course, passed, d)], ["en-x"]);
});

test("où commence le test : au début, plus haut pour qui se débrouille", () => {
  assert.equal(hauteur("mots", 9), 0); assert.equal(hauteur("debrouille", 9), 3); assert.equal(hauteur("debrouille", 2), 1);
});
for (const k of LANGUES) test(`${k} : le plan dit la leçon de départ, et une leçon plus loin`, () => {
  const course = COURSES[k], v = visibleLessons(course), e = echelle(course, k), tout = e.map((_, i) => ({ i, ok: true }));
  const zero = planDe(course, k, "famille", []);
  assert.equal(zero.rang, 1); assert.equal(zero.lecon, v[0]);
  const haut = planDe(course, k, "famille", tout);
  assert.equal(haut.lecon, v[haut.rang - 1]); assert.ok(haut.rang > 5 && haut.rang <= departMax(v.length));
  for (const p of [zero, haut]) if (p.plusLoin) assert.ok(v.indexOf(p.plusLoin) >= p.rang);
  assert.equal(currentLesson(course, connues(course, new Set(), haut.lecon.id)), haut.lecon);
});
