// L'anglais : le contenu des leçons et les formes longues (« I'm » = « I am »)
import { test } from "node:test";
import assert from "node:assert/strict";
import { COURSES } from "../js/lessons.js";
import { longForms } from "../js/anglais.js";
import { chapterOf, isCorrectTiles, makeTiles, normalize, sceneOf, visibleLessons } from "../js/course.js";

const course = COURSES.anglais;

test("longForms : chaque contraction, une par une et toutes ensemble", () => {
  assert.deepEqual(longForms("I'm tired"), ["I am tired"]);
  assert.deepEqual(longForms("She doesn't live here"), ["She does not live here"]);
  assert.deepEqual(longForms("Where's my phone?"), ["Where is my phone?"]);
  assert.deepEqual(longForms("I can't come"), ["I cannot come"]);
  assert.deepEqual(longForms("I'm staying because it's raining").sort(),
    ["I am staying because it is raining", "I am staying because it's raining", "I'm staying because it is raining"]);
  assert.deepEqual(longForms("My sister's name"), []);  // la possession n'est pas une contraction
  assert.deepEqual(longForms("Let's go!"), []);          // « Let us go » ne se dit pas
});

test("25 leçons visibles : 11 de base, 14 du quotidien, une scène partout", () => {
  const v = visibleLessons(course);
  assert.equal(v.length, 25);
  assert.equal(v.filter(l => chapterOf(l) === 1).length, 11);
  assert.equal(v.filter(l => chapterOf(l) === 2).length, 14);
  for (const l of v) assert.ok(sceneOf(l), l.id);
  for (const l of v) assert.match(l.id, /^en-/);
});

test("apostrophe droite partout (la même que dans les étiquettes et les fichiers audio)", () => {
  for (const l of course.lessons) for (const t of [...l.items.map(i => i.t), ...l.scene.lines.map(x => x.t), ...l.drills.flatMap(d => [d.a, ...d.wrong])])
    assert.doesNotMatch(t, /[’‘]/, t);
});

test("la forme longue est juste partout où la contraction est enseignée", () => {
  for (const l of course.lessons) for (const it of l.items)
    for (const long of longForms(it.t)) assert.ok(isCorrectTiles(long, it), `${l.id} : ${long}`);
});

test("les étiquettes ne permettent jamais une phrase juste comptée fausse (mêmes mots que la forme longue)", () => {
  for (const l of course.lessons) for (const it of l.items) {
    const known = new Set([it.t, ...(it.alt ?? [])].flatMap(s => normalize(s).split(" ")));
    const own = normalize(it.t).split(" ");
    for (let i = 0; i < 20; i++) for (const w of makeTiles(it, l.items)) {
      const n = normalize(w);
      assert.ok(own.includes(n) || !known.has(n), `${l.id} : ${w} dans ${it.t}`);
    }
  }
});

test("un mauvais choix n'est jamais une bonne réponse (contraction comprise)", () => {
  for (const l of course.lessons) for (const d of l.drills) {
    const right = new Set([d.a, ...longForms(d.a)].map(normalize));
    for (const w of d.wrong) for (const x of [w, ...longForms(w)]) assert.ok(!right.has(normalize(x)), `${l.id} : ${w}`);
  }
});
