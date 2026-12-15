// tests/course.test.mjs : lancer avec `node --test tests/`
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, tileWords, currentLesson, isCorrectTiles, makeTiles, buildSession, SESSION_SIZE, REVIEW_COUNT, MAX_TILES } from "../js/course.js";

const rng = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const item = (t, tr, alt) => ({ t, tr, ...(alt ? { alt } : {}) });
const mk = (id, verified, n = 10) => ({
  id, verified, title: id, explain: "", breakdown: [],
  items: Array.from({ length: n }, (_, i) => item(`${id} mot${i} fin`, `${id} trad${i}`)),
  drills: [{ q: `${id} q`, a: `${id} a`, wrong: [`${id} w1`, `${id} w2`] }],
});
const course = { lessons: [mk("a", true), mk("b", true), mk("c", false), mk("d", true)] };

test("normalize enlève casse, ponctuation et espaces superflus", () => {
  assert.equal(normalize("  ¿Qué  TAL? "), "qué tal");
  assert.equal(normalize("¡Hola!"), "hola");
});

test("tileWords garde la casse mais retire la ponctuation", () => {
  assert.deepEqual(tileWords("¿Dónde estás?"), ["Dónde", "estás"]);
});

test("currentLesson : première leçon visible non réussie, ignore les non vérifiées", () => {
  assert.equal(currentLesson(course, new Set()).id, "a");
  assert.equal(currentLesson(course, new Set(["a"])).id, "b");
  assert.equal(currentLesson(course, new Set(["a", "b"])).id, "d"); // c non vérifiée
  assert.equal(currentLesson(course, new Set(["a", "b", "d"])).id, "d"); // tout réussi : dernière
  assert.equal(currentLesson({ lessons: [mk("x", false)] }, new Set()), null);
});

test("isCorrectTiles accepte la phrase, ses variantes, sans casse ni ponctuation", () => {
  const it = item("Quiero comer", "Je veux manger", ["Yo quiero comer"]);
  assert.ok(isCorrectTiles("quiero comer", it));
  assert.ok(isCorrectTiles("Yo quiero comer", it));
  assert.ok(!isCorrectTiles("comer quiero", it));
});

test("makeTiles : tous les mots, leurres hors réponses acceptées, au plus MAX_TILES", () => {
  const it = item("Quiero comer", "Je veux manger", ["Yo quiero comer"]);
  const others = [it, item("Yo tengo hambre", "J'ai faim"), item("Quiero agua", "Je veux de l'eau")];
  for (let s = 1; s < 30; s++) {
    const tiles = makeTiles(it, others, rng(s));
    assert.ok(tiles.includes("Quiero") && tiles.includes("comer"));
    assert.ok(!tiles.map(normalize).includes("yo"), "« yo » rendrait une variante correcte");
    assert.ok(tiles.length <= MAX_TILES);
  }
});

test("buildSession : 10 exercices, dont 3 révisions si des leçons sont réussies", () => {
  const passed = new Set(["a"]);
  const ex = buildSession(course, course.lessons[1], passed, rng(3));
  assert.equal(ex.length, SESSION_SIZE);
  const fromA = ex.filter(e => e.prompt.startsWith("a ")); // les leurres peuvent venir de « a », pas la question
  assert.equal(fromA.length, REVIEW_COUNT);
});

test("une phrase avec « / » n'est jamais un exercice à étiquettes", () => {
  const l = mk("s", true);
  l.items = l.items.map(it => ({ ...it, t: it.t.replace(" fin", " / fin") }));
  const c = { lessons: [l] };
  for (let s = 1; s < 20; s++) for (const e of buildSession(c, l, new Set(), rng(s))) assert.notEqual(e.kind, "tiles");
});

test("buildSession sans révision : tout vient de la leçon", () => {
  const ex = buildSession(course, course.lessons[0], new Set(), rng(5));
  assert.equal(ex.length, SESSION_SIZE);
  for (const e of ex) assert.ok(JSON.stringify(e).includes('"a '), JSON.stringify(e));
});

test("QCM et drills : la réponse fait partie de choix uniques", () => {
  for (const e of buildSession(course, course.lessons[0], new Set(), rng(7))) {
    if (e.kind === "tiles") continue;
    assert.ok(e.choices.includes(e.answer));
    assert.equal(new Set(e.choices).size, e.choices.length);
  }
});
