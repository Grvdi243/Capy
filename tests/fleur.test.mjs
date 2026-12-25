// La fleur de la leçon (js/fleur.js) : une part par question notée, colorée au premier essai seulement
import test from "node:test";
import assert from "node:assert/strict";
import { bilan, couronnes, etat, partDe, partsDe, place, placesDe, pleine } from "../js/fleur.js";
import { advance, createRun, noteFirst, runScore, scoreOn10 } from "../js/course.js";

const item = n => ({ t: `frase ${n}`, tr: `phrase ${n}` });
const qcm = n => ({ kind: "qcm", reverse: false, prompt: item(n).t, answer: item(n).tr, choices: [], item: item(n) });
const file = steps => steps.map((s, id) => ({ ...s, id }));
const pool = [1, 2, 3, 4, 5].map(item);
const run3 = () => createRun(file([{ kind: "new", item: item(1) }, qcm(1), { kind: "say", item: item(1) }, qcm(2), qcm(3)]));
const nom = s => s.item.t;

test("les parts se répartissent sur six couronnes, le centre d'abord", () => {
  assert.deepEqual(couronnes(15), [3, 3, 3, 2, 2, 2]);
  assert.deepEqual(couronnes(11), [2, 2, 2, 2, 2, 1]);
  assert.deepEqual(couronnes(4), [1, 1, 1, 1]);
  assert.deepEqual(couronnes(0), []);
  for (let n = 0; n <= 40; n++) assert.equal(couronnes(n).reduce((a, b) => a + b, 0), n);
});

test("chaque question a sa part, et aucune part ne sert deux fois", () => {
  assert.deepEqual(place(15, 0), { c: 0, p: 0 });
  assert.deepEqual(place(15, 8), { c: 2, p: 2 });
  assert.deepEqual(place(15, 9), { c: 3, p: 0 });
  assert.equal(place(15, 15), null);
  assert.equal(place(15, -1), null);
  for (const n of [1, 5, 6, 11, 15, 20]) assert.equal(new Set(Array.from({ length: n }, (_, i) => JSON.stringify(place(n, i)))).size, n);
});

test("une carte à regarder n'a pas de part ; un rattrapage garde celle de sa question", () => {
  let run = run3();
  assert.equal(partDe(run, run.queue[0]), -1);
  assert.equal(partDe(run, run.queue[1]), 0);
  assert.equal(partDe(run, run.queue[2]), -1);
  assert.equal(partDe(run, run.queue[4]), 2);
  run = advance(advance(run, true, pool), false, pool); // la 1re question, ratée deux fois
  assert.equal(run.queue.at(-1).retry, true);
  assert.equal(partDe(run, run.queue.at(-1)), 0);
});

test("la fleur dit toujours le score : premier essai raté, la part reste vide", () => {
  let run = advance(run3(), true, pool);
  run = advance(noteFirst(run, false), true, pool); // raté, puis réussi au deuxième essai
  run = advance(advance(run, true, pool), true, pool);
  assert.deepEqual(etat(run), { n: 3, justes: [1], ratees: [0], demis: [], note: 1 });
  run = advance(run, true, pool);
  assert.deepEqual(etat(run), { n: 3, justes: [1, 2], ratees: [0], demis: [], note: 2 });
  assert.equal(etat(run).justes.length, runScore(run).good);
});

test("une couronne est pleine quand toutes ses parts sont colorées", () => {
  assert.equal(pleine(15, 0, [0, 1]), false);
  assert.equal(pleine(15, 0, [0, 1, 2]), true);
  assert.equal(pleine(15, 3, [0, 1, 2, 9, 10]), true);
  assert.equal(pleine(4, 5, [0, 1, 2, 3]), false); // une couronne en filigrane ne se fête pas
});

test("refaire ses erreurs : la même fleur, ses trous se remplissent", () => {
  // Le même exercice est tombé deux fois et a été raté deux fois : une seule erreur à refaire, deux parts
  const steps = file([qcm(1), qcm(2), qcm(1), qcm(3)]);
  const run = { ...createRun(steps), pos: 4, first: { 0: false, 1: true, 2: false, 3: false } };
  const erreurs = file([qcm(3), qcm(1)]);
  assert.deepEqual(placesDe(run, erreurs, nom), [[3], [0, 2]]);
  const fleur = { n: 4, justes: [1], places: placesDe(run, erreurs, nom) };
  let suite = createRun(erreurs);
  assert.deepEqual(partsDe(suite, suite.queue[1], fleur), [0, 2]);
  assert.deepEqual(etat(suite, fleur), { n: 4, justes: [1], ratees: [0, 2, 3], demis: [], note: 1 });
  suite = advance(suite, false, pool);
  suite = advance(suite, true, pool);
  assert.deepEqual(etat(suite, fleur), { n: 4, justes: [0, 1, 2], ratees: [3], demis: [], note: 3 });
  assert.deepEqual(partsDe(suite, suite.queue.at(-1), fleur), [3]); // son rattrapage
});

test("sans fleur d'origine : une part par exercice", () => {
  const run = run3();
  assert.deepEqual(partsDe(run, run.queue[3]), [1]);
  assert.deepEqual(partsDe(run, run.queue[0]), []);
  assert.deepEqual(etat(run), { n: 3, justes: [], ratees: [], demis: [], note: 0 });
});

test("la fin : sans faute, réussie, presque, sinon il encourage", () => {
  assert.equal(bilan(15, 15), "entiere");
  assert.equal(bilan(1, 1), "entiere");
  for (const k of [12, 13, 14]) assert.equal(bilan(15, k), "reussie"); // 12 sur 15 : 8/10, comme au serveur
  for (const k of [10, 11]) assert.equal(bilan(15, k), "presque"); // dès 2/3
  for (const k of [0, 5, 9]) assert.equal(bilan(15, k), "encourage");
  for (let n = 1; n <= 20; n++) for (let k = 0; k < n; k++) assert.equal(bilan(n, k) === "reussie", scoreOn10({ good: k, total: n }) >= 8, `${k}/${n}`);
});

test("une demi-part est ouverte et comptée à moitié : 14 justes + 1 demi donnent 14, 11 + 1 demi donnent 12 ; refaire ses erreurs garde les demis", () => {
  const steps = file(Array.from({ length: 15 }, (_, i) => qcm(i)));
  const joue = (justes, demi) => { let r = createRun(steps); for (let i = 0; i < 15; i++) r = advance(r, i < justes, pool, Math.random, i === demi); return r; };
  const e = etat(joue(12, 0));
  assert.deepEqual([e.justes.length, e.demis, e.note, e.ratees], [12, [0], 12, [12, 13, 14]]); // 11,5 → 12
  const f = etat(joue(15, 3));
  assert.deepEqual([f.justes.length, f.demis, f.note], [15, [3], 14]); // 14,5 → 14
  assert.equal(etat(joue(15, -1)).note, 15);
  const fleur = { n: 4, justes: [1, 2], demis: [2], places: [[0], [3]] };
  const suite = advance(createRun(file([qcm(0), qcm(3)])), true, pool);
  assert.deepEqual([etat(suite, fleur).justes, etat(suite, fleur).demis, etat(suite, fleur).note], [[0, 1, 2], [2], 3]); // 2,5 → 3
  // Un demi-point se refait : on retrouve sa part, et juste elle s'ouvre en entier
  const r = joue(15, 3), ses = placesDe(r, [steps[3]], s => s.prompt ?? s.item.t);
  assert.deepEqual(ses, [[3]]);
  assert.deepEqual([etat(advance(createRun(file([qcm(3)])), true, pool), { ...f, places: ses }).demis, etat(advance(createRun(file([qcm(3)])), true, pool), { ...f, places: ses }).note], [[], 15]);
});
