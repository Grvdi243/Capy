import { test } from "node:test";
import assert from "node:assert/strict";
import * as N from "../js/notes.js";
import { COURSES } from "../js/lessons.js";
import { advance, buildReview, buildSession, createRun, currentStep, isGraded, runDone, scoreOn10, stepItems, visibleLessons } from "../js/course.js";
import { phraseKey } from "../js/voice.js";
import { memKey } from "../js/memoire.js";

const course = COURSES.espagnol, [L1, L2] = visibleLessons(course);
const id = (sorte, ...items) => `${sorte}:${items.map(i => phraseKey(i.t)).join(",")}`;
const etape = (item, o = {}) => ({ kind: "qcm", reverse: false, item, ...o });
const note = (n, e = [], t = {}) => ({ n, e, t, at: 1 });
// Joue une séance entière ; rate(step, i) : ce premier essai est faux
function joue(steps, rate) {
  let run = createRun(steps), i = 0;
  while (!runDone(run)) { const s = currentStep(run); run = advance(run, s.retry || !isGraded(s) || !rate(s, i++), L1.items); }
  return run;
}

test("la règle de Glady : 12 solide, 10 et 11 fragile, moins de 10 à revoir", () => {
  assert.deepEqual([15, 12, 11, 10, 9, 0].map(N.etatDe), ["solid", "solid", "fragile", "fragile", "todo", "todo"]);
});

test("solide veut toujours dire réussie, quel que soit le nombre d'exercices", () => {
  for (let total = 1; total <= 20; total++) for (let good = 0; good <= total; good++)
    assert.equal(N.etatDe(N.noteDe({ good, total })) === "solid", scoreOn10({ good, total }) >= 8, `${good}/${total}`);
  assert.equal(N.noteDe({ good: 12, total: 15 }), 12);
  assert.equal(N.noteDe({ good: 15, total: 15 }), 15);
});

test("une leçon entière : sa note, ses erreurs, ses exercices par sorte", () => {
  const steps = buildSession(course, L1, new Set());
  const run = joue(steps, (s, i) => i < 3), n = N.apresSeance(run, 5);
  assert.deepEqual([n.n, n.at], [12, 5]);
  assert.equal(n.e.length, new Set(steps.filter(isGraded).slice(0, 3).map(N.exoDe)).size);
  assert.equal(Object.values(n.t).reduce((a, b) => a + b, 0), 15);
  const parfaite = N.apresSeance(joue(steps, () => false), 5);
  assert.deepEqual([parfaite.n, parfaite.e], [15, []]);
});

test("chaque erreur refaite rend son point, jusqu'à 15", () => {
  const [a, b, c] = L1.items;
  let notes = { [L1.id]: note(12, [id("sens", a), id("sens", b), id("sens", c)]) };
  const vues = [a, b, c].map(it => (notes = N.apresReponse(notes, course, etape(it), true, 2))[L1.id].n);
  assert.deepEqual(vues, [13, 14, 15]);
  assert.deepEqual(notes[L1.id].e, []);
});

test("une leçon devient réussie quand sa note passe la barre des 12, pas quand elle y était déjà", () => {
  const avant = { a: note(11, ["sens:p00000001"]), b: note(13), c: note(9), d: note(11) };
  assert.deepEqual(N.passentLaBarre(avant, { ...avant, a: note(12), b: note(14), c: note(10) }), ["a"]);
  assert.deepEqual(N.passentLaBarre(avant, avant), []);
  // Pour de vrai : une leçon ratée à 11, dont on refait une erreur
  const steps = buildSession(course, L1, new Set()), ratee = { [L1.id]: N.apresSeance(joue(steps, (s, i) => i < 4), 1) };
  assert.equal(ratee[L1.id].n, 11);
  const [e] = N.exercicesDe(course, ratee[L1.id].e);
  assert.deepEqual(N.passentLaBarre(ratee, N.apresReponse(ratee, course, e, true, 2)), [L1.id]);
});

test("jamais 15 tant qu'il reste une erreur ; ancienne note sans détail : elle ne bouge pas", () => {
  const [a, b] = L1.items;
  assert.equal(N.apresReponse({ [L1.id]: note(14, [id("sens", a), id("sens", b)]) }, course, etape(a), true, 2)[L1.id].n, 14);
  assert.equal(N.apresReponse({ [L1.id]: note(12) }, course, etape(a), true, 2)[L1.id].n, 12);
});

test("une erreur en révision enlève un point à la leçon de la phrase, une seule fois", () => {
  let notes = { [L1.id]: note(12), [L2.id]: note(15) };
  notes = N.apresReponse(notes, course, etape(L1.items[0]), false, 2);
  assert.deepEqual([notes[L1.id].n, notes[L1.id].e, notes[L2.id].n], [11, [id("sens", L1.items[0])], 15]);
  assert.equal(N.apresReponse(notes, course, etape(L1.items[0]), false, 3)[L1.id].n, 11);
  assert.equal(N.apresReponse({ [L1.id]: note(0) }, course, etape(L1.items[0]), false, 2)[L1.id].n, 0);
});

test("un exercice plus dur rattrape, un plus facile non", () => {
  const a = L1.items[0], construire = { kind: "tiles", native: false, item: a };
  assert.deepEqual(N.apresReponse({ [L1.id]: note(14, [id("sens", a)]) }, course, construire, true, 2)[L1.id].e, []);
  assert.equal(N.apresReponse({ [L1.id]: note(14, [id("construire", a)]) }, course, etape(a), true, 2)[L1.id].e.length, 1);
});

test("rattrapage de fin de séance et paires ratées : rien ne bouge", () => {
  const notes = { [L1.id]: note(12) };
  assert.equal(N.apresReponse(notes, course, etape(L1.items[0], { retry: true }), false, 2), notes);
  assert.equal(N.apresReponse(notes, course, { kind: "pairs", items: L1.items.slice(0, 4) }, false, 2), notes);
});

test("refaire ses erreurs repose le même exercice sur la même phrase ; tout refaire juste donne 15", () => {
  const run = joue(buildSession(course, L1, new Set()), () => true);
  let notes = { [L1.id]: N.apresSeance(run, 1) };
  assert.equal(notes[L1.id].n, 0);
  const steps = N.exercicesDe(course, notes[L1.id].e);
  assert.deepEqual(steps.map(N.exoDe), notes[L1.id].e);
  assert.deepEqual(steps.map(s => s.id), steps.map((_, i) => i));
  for (const s of steps) notes = N.apresReponse(notes, course, s, true, 2);
  assert.deepEqual([notes[L1.id].n, notes[L1.id].e], [15, []]);
});

test("une phrase corrigée garde son erreur ; une phrase disparue ne bloque pas la note", () => {
  const corrigee = { ...course, lessons: course.lessons.map(l => l.id === L1.id
    ? { ...l, items: [{ ...L1.items[0], t: "Texte corrigé", was: [L1.items[0].t] }, ...L1.items.slice(1)] } : l) };
  assert.equal(N.exercicesDe(corrigee, [id("sens", L1.items[0])]).length, 1);
  const n = N.nettoie(note(13, ["sens:p00000000", id("sens", L1.items[1])]), course);
  assert.deepEqual([n.n, n.e], [14, [id("sens", L1.items[1])]]);
});

test("ancienne leçon : la note vient de la meilleure note sur 10", () => {
  const l = N.duServeur([{ lesson_id: "a", best: 8 }, { lesson_id: "b", best: 9 }, { lesson_id: "c", best: 10 }, { lesson_id: "d", best: 7 }]);
  assert.deepEqual(Object.values(l).map(x => x.n), [12, 14, 15, 11]);
  const [m] = Object.values(N.duServeur([{ lesson_id: "a", best: 10, note: 11, misses: ["sens:p00000000"], exos: { sens: 3 }, noted_at: "2026-12-24T10:00:00Z" }]));
  assert.deepEqual(m, { n: 11, e: ["sens:p00000000"], t: { sens: 3 }, at: Date.UTC(2026, 11, 24, 10) });
});

test("l'état d'une phrase vient de ses erreurs", () => {
  const [a, b, c] = L1.items, n = note(12, [id("sens", a), id("construire", a), id("dire", b)]);
  assert.deepEqual([a, b, c].map(i => N.etatPhrase(n, i).etat), ["todo", "fragile", "solid"]);
  assert.deepEqual(N.etatPhrase(n, a).sortes, ["comprendre", "construire"]);
});

test("toute étape notée d'une leçon et d'une révision a son nom, dans la forme que le serveur accepte", () => {
  const lens = { level: () => 2, urgency: () => 0 }, passed = new Set([L1.id, L2.id]);
  for (const s of [...buildSession(course, L1, new Set()), ...buildReview(course, passed, lens)].filter(isGraded)) {
    assert.match(N.exoDe(s), N.FORME);
    assert.ok(s.kind === "drill" || stepItems(s).length);
  }
});

test("ancienne note sans détail : l'erreur rattrapée ne rend que son point ; leçon notée sur moins de 15 : la dernière rend le reste", () => {
  const a = L1.items[0];
  let vieille = N.apresReponse({ [L1.id]: note(12) }, course, etape(a), false, 2);
  assert.equal(N.apresReponse(vieille, course, etape(a), true, 3)[L1.id].n, 12);
  const courte = { [L1.id]: note(11, [id("sens", a)], { sens: 11 }) };
  assert.equal(N.apresReponse(courte, course, etape(a), true, 3)[L1.id].n, 15);
});

test("reprise : les phrases ratées gardées sur le téléphone expliquent les points manquants, sans en retirer", () => {
  const [a, b, c] = L1.items, k = i => memKey("espagnol", i.t);
  const rate = { l: 1, due: 5, seen: 5, m: 1 }, rattrapee = { l: 1, due: 9, seen: 6, m: 2 };
  const mem = { [k(a)]: rate, [k(b)]: rate, [k(c)]: rattrapee };
  const vieille = n => ({ [L1.id]: { n, e: [], t: {}, at: 0 } });
  const r = N.reprise(vieille(12), course, "espagnol", mem, 7)[L1.id];
  assert.deepEqual(r, { n: 12, e: [id("phrase", a), id("phrase", b)], t: {}, at: 7 });
  assert.equal(N.reprise(vieille(15), course, "espagnol", mem, 7)[L1.id].n, 13); // ratées depuis : un point chacune
  const deja = { [L1.id]: note(15) };
  assert.equal(N.reprise(deja, course, "espagnol", mem, 7), deja); // déjà notée par la nouvelle app : on n'y touche pas
  assert.deepEqual(N.reprise(vieille(12), course, "espagnol", {}, 7), vieille(12));
});

test("une phrase reprise se refait, et n'importe quel exercice juste dessus la rattrape", () => {
  const a = L1.items[0], exo = id("phrase", a);
  assert.match(exo, N.FORME);
  const [step] = N.exercicesDe(course, [exo]);
  assert.equal(step.item.t, a.t);
  for (const s of [step, etape(a)]) assert.deepEqual(N.apresReponse({ [L1.id]: note(12, [exo]) }, course, s, true, 2)[L1.id], { n: 13, e: [], t: {}, at: 2 });
  assert.deepEqual(N.etatPhrase(note(12, [exo]), a), { etat: "fragile", sortes: ["phrase"] });
});

test("demi-point : il ne rend ni n'enlève une erreur ; une leçon avec un demi-point se note arrondie, 15 reste le sans-faute", () => {
  const steps = buildSession(course, L1, new Set()), notes = steps.filter(isGraded);
  assert.equal(N.apresSeance({ ...joue(steps, () => false), demis: [notes[0].id] }, 5).n, 14); // 14,5 → 14
  assert.equal(N.apresSeance({ ...joue(steps, (s, i) => i < 3), demis: [notes[3].id] }, 5).n, 12); // 11,5 → 12 : réussie
  assert.equal(N.apresSeance({ ...joue(steps, () => false), demis: [] }, 5).n, 15);
  // Il se refait avec les erreurs : sinon une leçon à 14 ne pourrait plus jamais arriver à 15
  const petite = N.apresSeance({ ...joue(steps, () => false), demis: [notes[0].id] }, 5);
  assert.deepEqual(petite.e, [N.exoDe(notes[0])]);
  const refaite = N.apresReponse({ [L1.id]: petite }, course, N.exercicesDe(course, petite.e)[0], true, 6)[L1.id];
  assert.deepEqual([refaite.n, refaite.e], [15, []]);
  const avant = { [L1.id]: note(13, [id("dire", L1.items[0])]) }, step = { kind: "dictee", item: L1.items[0] };
  assert.equal(N.apresReponse(avant, course, step, true, 9, true), avant); // un demi-point : rien ne bouge
  assert.deepEqual(N.apresReponse(avant, course, step, true, 9)[L1.id].e, []); // juste : écrire rattrape retrouver
  assert.equal(N.apresReponse(avant, course, step, false, 9)[L1.id].e.length, 2);
});
