import { test } from "node:test";
import assert from "node:assert/strict";
import { createBombDeck, createClock, fuse, isNewer, LIVES, mirror, tickEvery } from "../js/bombe.js";
import { COURSES } from "../js/lessons.js";
import { normalize, tileWords, visibleLessons } from "../js/course.js";

const tous = c => new Set(visibleLessons(COURSES[c]).map(l => l.id));

test("mèches : les mêmes que _bomb_fuse (038)", () => {
  assert.equal(LIVES, 3);
  assert.deepEqual([fuse(3, 1), fuse(2, 1), fuse(1, 1)], [10, 7, 3]);
  assert.deepEqual([fuse(3, 6), fuse(3, 7), fuse(3, 8), fuse(3, 9)], [10, 9, 9, 8]);
  assert.equal(fuse(1, 40), 2);
});

test("questions : 4 choix différents, une seule bonne réponse, jamais deux possibles", () => {
  for (const c of ["lingala", "espagnol", "anglais"]) {
    const items = visibleLessons(COURSES[c]).flatMap(l => l.items), deck = createBombDeck(COURSES[c], tous(c));
    for (let k = 0; k < 400; k++) {
      const q = deck.next(k % 40);
      assert.equal(q.choices.length, 4); assert.equal(new Set(q.choices.map(normalize)).size, 4, q.question);
      assert.ok(q.choices.includes(q.answer));
      // Aucun leurre n'est lui aussi une traduction de la question, dans un sens ou dans l'autre
      const bonnes = new Set(items.flatMap(i => (normalize(i.t) === normalize(q.question) ? [i.tr] : normalize(i.tr) === normalize(q.question) ? [i.t, ...(i.alt ?? [])] : [])).map(normalize));
      assert.equal(q.choices.filter(x => bonnes.has(normalize(x))).length, 1, `${c} : ${q.question} → ${q.choices.join(" | ")}`);
    }
  }
});

test("de plus en plus dur : phrases plus longues ; pas deux fois la même question de suite", () => {
  // De vraies parties : 10 questions, un paquet neuf à chaque fois
  let debut = 0, fin = 0;
  for (let p = 0; p < 40; p++) { const d = createBombDeck(COURSES.espagnol, tous("espagnol")); for (let n = 0; n < 10; n++) { const m = tileWords(d.next(n).item.t).length; if (n < 3) debut += m / 120; if (n > 6) fin += m / 120; } }
  assert.ok(fin > debut + 1, `${debut.toFixed(1)} → ${fin.toFixed(1)} mots`);
  const deck = createBombDeck(COURSES.espagnol, tous("espagnol"));
  let avant = null;
  for (let k = 0; k < 60; k++) { const q = deck.next(4); assert.notEqual(q.item, avant); avant = q.item; }
});

test("seulement les leçons réussies ; peu de leçons : la suivante complète, la partie reste jouable", () => {
  const c = COURSES.espagnol, [un, deux] = visibleLessons(c);
  const permis = new Set([...un.items, ...deux.items]);
  const deck = createBombDeck(c, new Set([un.id, deux.id]));
  for (let k = 0; k < 80; k++) assert.ok(permis.has(deck.next(k).item));
  const debut = createBombDeck(c, new Set());
  for (let k = 0; k < 40; k++) assert.equal(debut.next(k).choices.length, 4);
  const mini = { lessons: [{ id: "a", verified: true, items: [{ t: "Sí", tr: "Oui" }, { t: "No", tr: "Non" }] }, { id: "b", verified: true, items: [{ t: "Hola", tr: "Salut" }, { t: "Adiós", tr: "Au revoir" }] }] };
  const court = createBombDeck(mini, new Set(["a"]));
  for (let k = 0; k < 20; k++) assert.equal(court.next(k).choices.length, 4);
  assert.equal(createBombDeck({ lessons: [] }, new Set()).next(0), null);
});

test("horloge : l'aller-retour le plus court fait foi, la moitié du trajet comptée", () => {
  const h = createClock(() => 100000);
  h.sample(50400, 1000, 1800);     // 800 ms de trajet : serveur ≈ 50400 à 1400 → écart 49000
  assert.equal(h.now(), 149000);
  h.sample(50150, 1000, 1100);     // 100 ms : écart 49100, meilleur
  assert.equal(h.now(), 149100);
  h.sample(60000, 2000, 2900);     // moins bon : ignoré
  assert.equal(h.now(), 149100);
});

test("un état plus ancien ne remplace jamais l'état affiché", () => {
  const e = (turn, status = "live") => ({ status, bomb: { turn } });
  assert.equal(isNewer(e(3), null), true);
  assert.equal(isNewer(e(4), e(3)), true); assert.equal(isNewer(e(2), e(3)), false); assert.equal(isNewer(e(3), e(3)), false);
  assert.equal(isNewer(e(3, "done"), e(3)), true); assert.equal(isNewer(e(4), e(3, "done")), false);
});

test("le tic accélère", () => {
  assert.deepEqual([9, 7, 4, 2].map(tickEvery), [1, .5, .25, .125]);
});

test("vu de l'autre côté : tout est inversé, deux fois = pareil", () => {
  const d = { id: "x", status: "done", challenger: true, my_score: 0, their_score: 2, result: "lose", reward: { item: "coins", qty: 10, mine: false }, bomb: { mine: true, turn: 7, last: "wrong" } };
  const m = mirror(d);
  assert.deepEqual([m.my_score, m.their_score, m.result, m.reward.mine, m.bomb.mine, m.challenger], [2, 0, "win", true, false, false]);
  assert.deepEqual(mirror(m), d);
});
