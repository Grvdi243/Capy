import { test } from "node:test";
import assert from "node:assert/strict";
import * as Co from "../js/coach.js";
import { DAY, applyNotes, fixOf, memKey, notesOf, seedNotes } from "../js/memoire.js";
import { exoDe } from "../js/notes.js";
import { COURSES } from "../js/lessons.js";
import { canTile, isGraded, runFits, createRun, stepItems, visibleLessons } from "../js/course.js";

const course = COURSES.espagnol, L = visibleLessons(course), NOW = Date.UTC(2026, 11, 24, 12), S = Math.floor(NOW / 1000), J = 86400;
const k = i => memKey("espagnol", i.t);
const mem = (item, h, o = {}) => ({ [k(item)]: { l: 2, due: NOW + 3 * DAY, seen: NOW - DAY, m: 0, h, ...o } });
const fois = (n, mot) => Array.from({ length: n }, (_, i) => `${mot}:${S - i - 1}`);
const note = (n, e = []) => ({ n, e, t: { sens: 3 }, at: 1 });

test("score : 1 du premier coup, la moitié au deuxième essai, 0 raté ; les vieilles réponses pèsent moins", () => {
  assert.deepEqual(Co.score([], NOW), { s: null, n: 0 });
  assert.equal(Co.score(Co.traces({ h: [`c2:${S}`, `c1:${S}`, `c0:${S}`] }), NOW).s, .5);
  const s = Co.score(Co.traces({ h: [`c0:${S - 28 * J}`, `c2:${S}`] }), NOW).s; // une erreur d'il y a 4 semaines : un quart du poids
  assert.ok(Math.abs(s - .8) < .001, String(s));
});

test("profil : point fort, point faible et la leçon où il pèse ; rien sans assez de réponses", () => {
  const [a, b, c] = L[1].items;
  assert.deepEqual(Co.profil(course, "espagnol", L, mem(a, fois(7, "c0")), NOW), { fort: null, faible: null, ou: null });
  const m = { ...mem(a, [...fois(5, "c0"), ...fois(5, "s2")]), ...mem(b, [...fois(5, "c0"), ...fois(5, "s2")]), ...mem(L[2].items[0], fois(3, "c2")) };
  assert.deepEqual(Co.profil(course, "espagnol", L, m, NOW), { fort: "comprendre", faible: "construire", ou: L[1].id });
  // Les paires ne sont jamais ratées dans l'historique : elles ne disent rien
  assert.equal(Co.profil(course, "espagnol", L, { ...mem(a, fois(12, "p2")), ...mem(c, fois(12, "c0")) }, NOW).fort, null);
  // Les transformations comptent
  const g = { [memKey("espagnol", L[1].drills[0].q)]: { l: 1, due: NOW, seen: NOW, m: 1, h: fois(9, "g0") } };
  assert.deepEqual(Co.profil(course, "espagnol", L, { ...mem(a, fois(9, "s2")), ...g }, NOW), { fort: "comprendre", faible: "transformer", ou: L[1].id });
});

test("séance : les erreurs avec leur exercice, les phrases échues, des faciles aux deux bouts, chacune une seule fois", () => {
  const passed = new Set(L.slice(0, 5).map(l => l.id)), rate = L[1].items.find(canTile);
  let m = {};
  for (const l of L.slice(0, 5)) for (const i of l.items) m = { ...m, ...mem(i, fois(2, "s2")) };
  for (const i of L[3].items) m[k(i)].due = NOW - 9 * DAY;
  const exo = exoDe({ kind: "tiles", item: rate });
  const { steps, mix } = Co.seance(course, "espagnol", passed, { [L[1].id]: note(14, [exo]) }, m, NOW, () => .3);
  const notes = steps.filter(isGraded), phrases = notes.flatMap(stepItems).map(i => i.t);
  assert.equal(new Set(phrases).size, phrases.length); assert.equal(phrases.length, 13);
  assert.ok(notes.map(exoDe).includes(exo));
  assert.equal(mix.travail, 1); assert.equal(mix.travail + mix.oublier + mix.facile, 13);
  assert.ok(phrases.filter(t => L[3].items.some(i => i.t === t)).length >= 9); // les échues d'abord, dans tous les tiers
  assert.ok(notes.slice(0, 2).every(s => s.kind !== "tiles" || s.native)); // on commence doucement
  assert.ok(runFits(createRun(steps), course)); // elle se reprend
  assert.deepEqual(steps.map(s => s.id), steps.map((_, i) => i));
});

test("séance : la phrase qui résiste revient avec son pire exercice", () => {
  const i = L[0].items.find(canTile), m = mem(i, [`s2:${S - 9}`, `s2:${S - 8}`, `c0:${S - 7}`, `c0:${S - 6}`]);
  const { steps } = Co.seance(course, "espagnol", new Set([L[0].id]), {}, m, NOW);
  assert.ok(steps.some(s => isGraded(s) && exoDe(s) === exoDe({ kind: "tiles", item: i })));
});

test("séance sans historique : la révision d'avant ; une seule leçon : plus courte, jamais vide", () => {
  const passed = new Set([L[0].id]), m = applyNotes({}, seedNotes("espagnol", [L[0]], {}, {}, NOW), NOW);
  const { steps, mix } = Co.seance(course, "espagnol", passed, {}, m, NOW);
  assert.equal(mix, null); assert.ok(steps.filter(isGraded).length >= 5);
});

test("érosion : 7 jours de grâce, au plus 5 points, jamais sous 10 à cause du temps, et une note basse ne bouge pas", () => {
  const l = L[0], tous = jours => Object.assign({}, ...l.items.map(i => mem(i, fois(1, "s2"), { due: NOW - jours * DAY })));
  const e = (n, jours) => Co.erosion(note(n), l, "espagnol", tous(jours), NOW);
  assert.deepEqual(e(15, 7), { n: 15, perdu: 0 });
  assert.deepEqual([e(15, 18).n, e(15, 28).n, e(15, 300).n], [12, 10, 10]);
  assert.deepEqual([e(12, 300).n, e(10, 300).n, e(8, 300).n], [10, 10, 8]);
  // Phrases seulement amorcées (anciennes leçons) : aucune trace, rien ne s'efface
  const amorcees = Object.fromEntries(Object.entries(tous(300)).map(([c, r]) => [c, { ...r, h: undefined }]));
  assert.equal(Co.erosion(note(12), l, "espagnol", amorcees, NOW).n, 12);
});

test("un joueur régulier et juste ne perd presque rien ; après un mois d’absence, deux semaines font remonter ses leçons", () => {
  const passed = new Set(L.map(l => l.id)), notes = Object.fromEntries(L.map(l => [l.id, note(15)]));
  let m = applyNotes({}, seedNotes("espagnol", L, {}, {}, NOW), NOW), t = NOW;
  const jour = () => { t += DAY; let at = t; for (const s of Co.seance(course, "espagnol", passed, notes, m, t).steps.filter(isGraded)) m = applyNotes(m, notesOf(s, true, "espagnol", m, at += 1000), at); };
  const perte = () => L.reduce((a, l) => a + Co.erosion(notes[l.id], l, "espagnol", m, t).perdu, 0) / L.length;
  for (let d = 0; d < 60; d++) jour();
  assert.ok(perte() < .8, `régulier : ${perte()}`);
  t += 30 * DAY; const avant = perte();
  for (let d = 0; d < 14; d++) jour();
  assert.ok(avant > 1 && perte() < avant, `${avant} → ${perte()}`);
});

test("deuxième essai : le profil le voit", () => {
  const i = L[0].items.find(canTile), n = notesOf({ kind: "tiles", item: i }, false, "espagnol", {}, NOW);
  const m = applyNotes(applyNotes({}, n, NOW), fixOf(n), NOW + 5000);
  assert.equal(Co.score(Co.traces(m[k(i)]), NOW).s, .5);
});
