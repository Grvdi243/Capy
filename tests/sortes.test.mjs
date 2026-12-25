// Chaque sorte d'exercice passe dans chaque fonction qui trie par sorte : une sorte oubliée ne fait aucune erreur visible
// (la note passe sur 16, la trace n'est pas gardée…). Sur le vrai contenu des trois langues.
import { test } from "node:test";
import assert from "node:assert/strict";
import { COURSES } from "../js/lessons.js";
import { buildSession, createRun, explainMiss, isGraded, pratique, remplacant, retryOf, runFits, sessionPool, sorteDe, stepItems, visibleLessons } from "../js/course.js";
import { kindOf, notesOf } from "../js/memoire.js";
import { FORME, exercicesDe, exoDe } from "../js/notes.js";
import { SORTES_CONNUES } from "../js/coach.js";

const rng = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cle = s => s.kind + (s.kind === "qcm" ? (s.reverse ? "+" : "-") : s.kind === "tiles" ? (s.native ? "+" : "-") : "");

test("chaque sorte, dans chaque fonction", () => {
  const vues = new Set();
  for (const [key, course] of Object.entries(COURSES)) for (const l of visibleLessons(course)) {
    const pool = sessionPool(course, l, new Set()), steps = buildSession(course, l, new Set(), rng(2)).filter(isGraded);
    for (const s of steps) {
      vues.add(cle(s));
      const sorte = sorteDe(s);
      assert.ok(sorte && SORTES_CONNUES.has(sorte), `${l.id} : sorte ${sorte} inconnue du coach`);
      assert.ok(kindOf(s), `${l.id} : kindOf ${s.kind}`);
      const [n] = notesOf({ ...s, id: 1 }, true, key, {}, 1e12);
      assert.ok(n && "sdctpgemw".includes(n.x) && n.r === 2, `${l.id} : trace ${s.kind}`);
      const exo = exoDe(s);
      assert.match(exo, FORME, `${l.id} : ${exo}`);
      const [refait] = exercicesDe(course, [exo], rng(3));
      assert.ok(refait && sorteDe(refait) === sorte, `${l.id} : exercicesDe ${exo} → ${refait && sorteDe(refait)}`);
      assert.ok(isGraded(retryOf(s, pool, rng(4))), `${l.id} : retryOf ${s.kind}`);
      assert.ok(isGraded(remplacant(s, pool, l.items, rng(5))), `${l.id} : remplacant ${s.kind}`);
      assert.ok(s.kind === "drill" || stepItems(s).length, `${l.id} : stepItems ${s.kind}`);
      if (s.kind !== "pairs") assert.ok(explainMiss(s, "x", course).answer, `${l.id} : explainMiss ${s.kind}`); // les paires se corrigent sur place
    }
    const run = createRun(steps.map((s, id) => ({ ...s, id })));
    assert.ok(runFits(JSON.parse(JSON.stringify(run)), course), l.id);
    const fait = pratique({ ...run, pos: run.queue.length });
    assert.equal(Object.values(fait).reduce((a, b) => a + b, 0), steps.length, l.id);
  }
  for (const k of ["qcm-", "qcm+", "tiles-", "tiles+", "pairs", "drill", "ecoute", "trou", "dictee"]) assert.ok(vues.has(k), `${k} jamais produit`);
});
