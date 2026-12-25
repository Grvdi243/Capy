import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../js/memoire.js";
import { REVIEW_PHRASES } from "../js/course.js";

const NOW = Date.UTC(2026, 11, 24, 12), D = M.DAY;
const K = M.memKey("espagnol", "Estoy bien");
const note = (o = {}) => ({ k: K, ok: true, kind: "see", at: NOW, ...o });

test("clé : langue + hash de la phrase", () => assert.match(K, /^espagnol:p[0-9a-f]{8}$/));
test("nouvelle, réussie : niveau 1, revient demain", () =>
  assert.deepEqual(M.applyNote(undefined, note(), NOW), { l: 1, due: NOW + D, seen: NOW, m: 0 }));
test("see ne dépasse pas 2, mais repousse l'échéance", () => {
  const r = M.applyNote({ l: 2, due: NOW - D, seen: NOW - 4 * D, m: 0 }, note(), NOW);
  assert.deepEqual(r, { l: 2, due: NOW + 3 * D, seen: NOW, m: 0 });
});
test("build fait passer de 2 à 3 : solide, revient dans 7 jours", () => {
  const r = M.applyNote({ l: 2, due: NOW - D, seen: NOW - 4 * D, m: 0 }, note({ kind: "build" }), NOW);
  assert.equal(r.l, 3); assert.equal(r.due, NOW + 7 * D);
});
test("réussie trop tôt : niveau et échéance inchangés, seule la date de vue bouge", () => {
  const before = { l: 2, due: NOW + 2 * D, seen: NOW - D, m: 0 };
  assert.deepEqual(M.applyNote(before, note({ kind: "build" }), NOW), { ...before, seen: NOW });
});
test("ratée : -2 niveaux, jamais sous 1, à revoir tout de suite", () => {
  assert.deepEqual(M.applyNote({ l: 4, due: NOW + 9 * D, seen: NOW - D, m: 1 }, note({ ok: false }), NOW), { l: 2, due: NOW, seen: NOW, m: 2 });
  assert.equal(M.applyNote({ l: 1, due: NOW, seen: NOW - D, m: 0 }, note({ ok: false }), NOW).l, 1);
  assert.equal(M.applyNote(undefined, note({ ok: false }), NOW).l, 1);
});
test("note rejouée ou plus ancienne que la dernière vue : ignorée", () => {
  const r = M.applyNote(undefined, note({ kind: "build" }), NOW);
  assert.deepEqual(M.applyNote(r, note({ kind: "build" }), NOW), r);
  assert.deepEqual(M.applyNote(r, note({ at: NOW - 1000, ok: false }), NOW), r);
});
test("heure bornée : jamais dans le futur, jamais plus de 7 jours en arrière", () => {
  assert.equal(M.applyNote(undefined, note({ at: NOW + 9 * D }), NOW).seen, NOW);
  assert.equal(M.applyNote(undefined, note({ at: NOW - 30 * D }), NOW).seen, NOW - 7 * D);
});
test("lot envoyé le lendemain : l'échéance part de l'heure de la réponse", () => {
  const r = M.applyNote({ l: 1, due: NOW - D, seen: NOW - 2 * D, m: 0 }, note({ at: NOW - D }), NOW);
  assert.equal(r.due, NOW - D + 3 * D);
});
test("amorçage : niveau 1, étalé sur 14 jours, jamais sur une ligne existante", () => {
  const r = M.applyNote(undefined, note({ kind: "seed" }), NOW);
  assert.deepEqual(r, { l: 1, due: NOW + M.seedDay(K) * D, seen: NOW, m: 0 });
  assert.ok(M.seedDay(K) >= 0 && M.seedDay(K) < 14);
  const old = { l: 4, due: NOW + D, seen: NOW - D, m: 0 };
  assert.deepEqual(M.applyNote(old, note({ kind: "seed", at: NOW }), NOW), old);
});
test("phrase corrigée : la ligne suit sous la nouvelle clé (was / from)", () => {
  const item = { t: "Estoy muy bien", was: ["Estoy bien"] };
  const mem = { [K]: { l: 3, due: NOW - D, seen: NOW - 8 * D, m: 0 } };
  assert.equal(M.rowOf(mem, "espagnol", item).key, K);
  const step = { kind: "tiles", native: false, item };
  const notes = M.notesOf(step, true, "espagnol", mem, NOW);
  assert.deepEqual(notes, [{ k: M.memKey("espagnol", item.t), ok: true, kind: "build", at: NOW, x: "c", r: 2, from: K }]);
  const after = M.applyNotes(mem, notes, NOW);
  assert.equal(after[K], undefined); assert.equal(after[notes[0].k].l, 4);
});
test("sorte de chaque exercice", () => {
  const it = { t: "Estoy bien", tr: "Je vais bien" }, mot = { t: "Hola", tr: "Bonjour" };
  assert.equal(M.kindOf({ kind: "tiles", native: false, item: it }), "build");
  assert.equal(M.kindOf({ kind: "tiles", native: true, item: { t: it.tr }, source: it }), "see");
  assert.equal(M.kindOf({ kind: "qcm", reverse: false, item: it }), "see");
  assert.equal(M.kindOf({ kind: "qcm", reverse: true, item: it }), "see");
  assert.equal(M.kindOf({ kind: "qcm", reverse: true, item: mot }), "build"); // mot seul : « comment dit-on »
  assert.equal(M.kindOf({ kind: "pairs", items: [it, mot] }), "see");
  assert.equal(M.kindOf({ kind: "drill" }), "see");
  for (const kind of ["new", "scene", "say"]) assert.equal(M.kindOf({ kind }), null);
});
test("paires : +1 à chacune si tout est juste, rien s'il y a eu une erreur ; rattrapage : rien", () => {
  const items = [{ t: "Hola", tr: "Bonjour" }, { t: "Adiós", tr: "Au revoir" }];
  assert.equal(M.notesOf({ kind: "pairs", items }, true, "espagnol", {}, NOW).length, 2);
  assert.deepEqual(M.notesOf({ kind: "pairs", items }, false, "espagnol", {}, NOW), []);
  assert.deepEqual(M.notesOf({ kind: "qcm", reverse: false, item: items[0], retry: true }, true, "espagnol", {}, NOW), []);
});
test("compteurs : seulement les phrases des leçons données, clés inconnues ignorées", () => {
  const lessons = [{ items: [{ t: "Hola" }, { t: "Adiós" }, { t: "Gracias" }] }];
  const k = t => M.memKey("espagnol", t);
  const mem = { [k("Hola")]: { l: 3, due: NOW + D, seen: NOW, m: 0 }, [k("Adiós")]: { l: 1, due: NOW - D, seen: NOW, m: 0 },
    "espagnol:p00000000": { l: 5, due: NOW - D, seen: NOW, m: 0 } };
  assert.equal(M.dueCount("espagnol", lessons, mem, NOW), 1);
});
test("amorçage : une note par phrase absente, et un raté pour celles ratées sur l'appareil", () => {
  const lessons = [{ items: [{ t: "Hola" }, { t: "Adiós" }] }];
  const mem = { [M.memKey("espagnol", "Hola")]: { l: 2, due: NOW, seen: NOW, m: 0 } };
  const notes = M.seedNotes("espagnol", lessons, mem, { "Adiós": { s: NOW - D, m: 2 } }, NOW);
  assert.deepEqual(notes.map(n => [n.kind, n.ok]), [["seed", true], ["see", false]]);
  assert.ok(notes[1].at > notes[0].at);
});
test("ordre de révision : les plus en retard, puis les nouvelles, puis les plus fragiles", () => {
  const k = t => M.memKey("espagnol", t), it = t => ({ t });
  const mem = { [k("a")]: { l: 2, due: NOW - 5 * D, seen: 0, m: 0 }, [k("b")]: { l: 1, due: NOW - D, seen: 0, m: 0 },
    [k("c")]: { l: 4, due: NOW + 9 * D, seen: 0, m: 0 }, [k("d")]: { l: 1, due: NOW + D, seen: 0, m: 0 } };
  const lens = M.reviewLens("espagnol", mem, NOW, () => 0);
  const order = ["c", "d", "e", "b", "a"].map(it).sort((x, y) => lens.urgency(y) - lens.urgency(x)).map(x => x.t);
  assert.deepEqual(order, ["a", "b", "e", "d", "c"]);
  assert.equal(lens.level(it("c")), 4); assert.equal(lens.level(it("e")), 0);
});
test("amorçage appliqué tout de suite : le raté de l'appareil n'est pas perdu", () => {
  const notes = M.seedNotes("espagnol", [{ items: [{ t: "Adiós" }] }], {}, { "Adiós": { s: NOW - D, m: 2 } }, NOW);
  const row = M.applyNotes({}, notes, NOW)[M.memKey("espagnol", "Adiós")];
  assert.equal(row.m, 1); assert.equal(row.due, NOW);
});
test("lot rejoué plus de 7 jours après : compté une seule fois", () => {
  for (const ok of [true, false]) {
    const n = note({ kind: "build", ok });
    const r = M.applyNote({ l: 3, due: NOW - D, seen: NOW - 8 * D, m: 0 }, n, NOW);
    assert.deepEqual(M.applyNote(r, n, NOW + 9 * D), r);
  }
});
test("réponse du serveur + file en attente : la file est rejouée par-dessus", () => {
  const remote = { [K]: { l: 1, due: NOW - D, seen: NOW - 2 * D, m: 0 } };
  const mem = M.mergeRemote(remote, [note({ kind: "build", at: NOW - 1000 })], NOW);
  assert.equal(mem[K].l, 2);
});
test("lots de 80 au plus, dans l'ordre", () => {
  const notes = Array.from({ length: 170 }, (_, i) => note({ at: NOW + i }));
  assert.deepEqual(M.chunks(notes, 80).map(c => c.length), [80, 80, 10]);
  assert.deepEqual(M.chunks(notes, 80).flat(), notes);
});
test("nombre montré : une révision suffit à en venir à bout", () => assert.equal(M.DUE_SHOWN, REVIEW_PHRASES));
test("révision faite aujourd'hui : le jour de l'appareil, pas 24 heures", () => {
  const at = (d, h, m) => new Date(2026, 11, d, h, m).getTime();
  assert.equal(M.doneToday(at(24, 0, 5), at(24, 23, 50)), true);
  assert.equal(M.doneToday(at(23, 23, 59), at(24, 0, 1)), false);
  assert.equal(M.doneToday(null, at(24, 12, 0)), false);
});

// ---------- L'historique des réponses (coach, migration 047) ----------
const S = Math.floor(NOW / 1000);
test("chaque réponse laisse une trace : sorte, résultat, heure", () => {
  const r = M.applyNote(undefined, note({ x: "s", r: 2 }), NOW);
  assert.deepEqual(r.h, [`s2:${S}`]);
  assert.deepEqual(M.applyNote(r, note({ x: "c", r: 0, ok: false, at: NOW + 5000 }), NOW + 5000).h, [`s2:${S}`, `c0:${S + 5}`]);
});
test("rejouée ou en retard : même trace, une seule fois, à sa place", () => {
  let m = M.applyNotes({}, [note({ x: "s", r: 2, at: NOW + 9000 })], NOW + 9000);
  const tard = [note({ x: "d", r: 0, ok: false, at: NOW })];
  m = M.applyNotes(M.applyNotes(m, tard, NOW + 9000), tard, NOW + 9000);
  assert.deepEqual(m[K].h, [`d0:${S}`, `s2:${S + 9}`]);
  assert.equal(m[K].l, 1); // l'échéance, elle, ignore toujours une réponse dépassée
});
test("réussie au deuxième essai : la trace passe de 0 à 1, l'échéance ne bouge pas", () => {
  const rate = M.applyNote(undefined, note({ x: "c", r: 0, ok: false }), NOW);
  const fix = M.applyNote(rate, note({ x: "c", r: 1, kind: "fix" }), NOW + 4000);
  assert.deepEqual(fix, { ...rate, h: [`c1:${S}`] });
  assert.equal(M.applyNote(undefined, note({ x: "c", r: 1, kind: "fix" }), NOW), undefined);
});
test("juste moins d'une heure après un raté : dans la trace, sans remonter", () => {
  const rate = M.applyNote({ l: 4, due: NOW - D, seen: NOW - 9 * D, m: 0 }, note({ x: "c", r: 0, ok: false }), NOW);
  const vite = M.applyNote(rate, note({ x: "c", r: 2, kind: "build", at: NOW + 60_000 }), NOW + 60_000);
  assert.deepEqual([vite.l, vite.due, vite.h.length], [2, NOW, 2]);
  assert.equal(M.applyNote(rate, note({ x: "c", r: 2, kind: "build", at: NOW + 3_600_000 }), NOW + 3_600_000).l, 3);
});
test("douze traces au plus, les dernières", () => {
  let r; for (let i = 0; i < 20; i++) r = M.applyNote(r, note({ x: "s", r: 2, at: NOW + i * 1000 }), NOW + i * 1000);
  assert.equal(r.h.length, 12); assert.equal(r.h.at(-1), `s2:${S + 19}`);
});
test("notes d'un exercice : sorte et résultat ; une transformation a sa ligne ; le deuxième essai corrige le premier", () => {
  const item = { t: "Estoy bien", tr: "Je vais bien" };
  const [n] = M.notesOf({ kind: "tiles", item }, true, "espagnol", {}, NOW);
  assert.deepEqual([n.x, n.r, n.kind], ["c", 2, "build"]);
  assert.equal(M.notesOf({ kind: "qcm", reverse: true, item }, false, "espagnol", {}, NOW)[0].r, 0);
  const [g] = M.notesOf({ kind: "drill", drill: { q: "Réponds : ¿Qué tal?" } }, true, "espagnol", {}, NOW);
  assert.deepEqual([g.x, g.k], ["g", M.memKey("espagnol", "Réponds : ¿Qué tal?")]);
  assert.deepEqual(M.fixOf([{ ...n, r: 0, ok: false }]), [{ ...n, r: 1, ok: true, kind: "fix" }]);
});
test("écouter et compléter font reconnaître, écrire construit ; un demi-point laisse la trace 1 et avance comme une réussite", () => {
  const it = { t: "Estoy bien", tr: "Je vais bien" };
  assert.equal(M.kindOf({ kind: "ecoute", item: it }), "see");
  assert.equal(M.kindOf({ kind: "trou", item: it, mot: "bien", pos: 1 }), "see");
  assert.equal(M.kindOf({ kind: "dictee", item: it }), "build");
  assert.equal(M.kindOf({ kind: "pause" }), null);
  const [n] = M.notesOf({ kind: "dictee", item: it }, true, "espagnol", {}, NOW, true);
  assert.deepEqual([n.k, n.x, n.r, n.ok, n.kind], [K, "w", 1, true, "build"]);
  assert.equal(M.notesOf({ kind: "ecoute", item: it }, true, "espagnol", {}, NOW)[0].x, "e");
  assert.deepEqual(M.notesOf({ kind: "trou", item: it, mot: "bien", pos: 1 }, false, "espagnol", {}, NOW).map(x => [x.x, x.r]), [["m", 0]]);
  const row = M.applyNote(undefined, n, NOW);
  assert.deepEqual([row.l, row.due, row.h], [1, NOW + D, [`w1:${Math.floor(NOW / 1000)}`]]);
});
