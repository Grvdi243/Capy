// tests/duel.test.mjs : lancer avec `node --test tests/`
import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedStakes, duelPool, createDeck, tugPosition } from "../js/duel.js";

const rng = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const item = (t, tr) => ({ t, tr });
const mk = (id, verified) => ({
  id, verified, title: id, explain: "", breakdown: [],
  items: [
    ...Array.from({ length: 4 }, (_, i) => item(`${id} mot${i} fin`, `${id} trad${i}`)),
    item("Malamu / bien", "Bien"), // pas étiquetable (« / »)
  ],
});
const course = { lessons: [mk("a", true), mk("b", true), mk("c", false)] };

test("allowedStakes : seulement les mises couvertes par le plus petit solde", () => {
  assert.deepEqual(allowedStakes(0), []);
  assert.deepEqual(allowedStakes(12), [10]);
  assert.deepEqual(allowedStakes(20), [10, 15, 20]);
  assert.deepEqual(allowedStakes(500), [10, 15, 20]);
});

test("duelPool : phrases étiquetables des leçons visibles réussies", () => {
  const pool = duelPool(course, new Set(["a", "c"])); // c n'est pas visible
  assert.equal(pool.length, 4);
  assert.ok(pool.every(p => p.item.t.startsWith("a ")));
  assert.ok(pool.every(p => p.items === course.lessons[0].items)); // leurres pris dans la même leçon
});

test("duelPool : aucune leçon réussie → la leçon en cours", () => {
  const pool = duelPool(course, new Set());
  assert.equal(pool.length, 4);
  assert.ok(pool.every(p => p.item.t.startsWith("a ")));
  assert.deepEqual(duelPool({ lessons: [mk("x", false)] }, new Set()), []);
});

test("createDeck : tout le paquet avant de répéter, jamais deux fois la même d'affilée", () => {
  const pool = [1, 2, 3, 4, 5].map(n => ({ item: item(`p${n} x`, `t${n}`), items: [] }));
  const deck = createDeck(pool, rng(7));
  const first = Array.from({ length: 5 }, () => deck.next());
  assert.equal(new Set(first).size, 5);
  let prev = first[4];
  for (let i = 0; i < 50; i++) {
    const cur = deck.next();
    assert.notEqual(cur, prev);
    prev = cur;
  }
  assert.equal(createDeck([]).next(), null);
});

test("tugPosition : 50 à égalité, penche vers celui qui mène, reste entre 5 et 95", () => {
  assert.equal(tugPosition(0, 0), 50);
  assert.equal(tugPosition(5, 5), 50);
  assert.equal(tugPosition(3, 0), 84);
  assert.equal(tugPosition(0, 3), 16);
  assert.equal(tugPosition(10, 0), 95);
  assert.equal(tugPosition(0, 10), 5);
});
