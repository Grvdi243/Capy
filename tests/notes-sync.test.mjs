import { test } from "node:test";
import assert from "node:assert/strict";
import { createNotes } from "../js/notes-sync.js";
import { memKey } from "../js/memoire.js";
import { COURSES } from "../js/lessons.js";
import { visibleLessons } from "../js/course.js";

const n = (n, at, o = {}) => ({ n, e: [], t: {}, at, ...o });
const ligne = (id, note, at) => ({ lesson_id: id, best: 10, passed: note >= 12, note, misses: [], exos: {}, noted_at: new Date(at).toISOString() });
function outils({ envoi = async () => [], user = "u1" } = {}) {
  const boite = new Map(), envois = [];
  const o = { user, storage: { getItem: k => boite.get(k) ?? null, setItem: (k, v) => boite.set(k, v) } };
  const neuf = () => createNotes({ storage: o.storage, sessionUserId: async () => o.user, noteLessons: async x => { envois.push(x); return envoi(x); } });
  return { o, envois, neuf, notes: neuf() };
}

test("la progression du serveur donne les notes ; une note d'ici pas encore partie gagne si elle est plus récente", () => {
  const { notes } = outils();
  assert.equal(notes.recois("u1", [ligne("a", 13, 1000)]).a.n, 13);
  notes.garde("u1", { ...notes.lis("u1"), a: n(14, 2000) });
  assert.equal(notes.recois("u1", [ligne("a", 13, 1000)]).a.n, 14);
  assert.equal(notes.recois("u1", [ligne("a", 9, 3000)]).a.n, 9);
});

test("une leçon effacée du serveur s'en va, une note pas encore partie reste", () => {
  const { notes } = outils();
  notes.recois("u1", [ligne("a", 13, 1000)]);
  notes.garde("u1", { ...notes.lis("u1"), b: n(9, 2000) });
  assert.deepEqual(Object.keys(notes.recois("u1", [])), ["b"]);
});

test("seules les notes changées partent ; reçues, elles ne repartent plus", async () => {
  const { notes, envois } = outils({ envoi: async x => [...x.map(y => ligne(y.lesson, y.n, y.at)), ligne("a", 13, 1000)] });
  notes.recois("u1", [ligne("a", 13, 1000)]);
  notes.garde("u1", { ...notes.lis("u1"), b: n(11, 2000, { e: ["sens:p00000000"] }) });
  assert.equal((await notes.envoie("u1")).length, 2);
  assert.deepEqual(envois, [[{ lesson: "b", n: 11, e: ["sens:p00000000"], t: {}, at: 2000 }]]);
  assert.equal(await notes.envoie("u1"), null);
  assert.equal(envois.length, 1);
});

test("réseau coupé ou base pas à jour : rien n'est perdu, même après avoir fermé l'app", async () => {
  let panne = true;
  const { notes, neuf, envois } = outils({ envoi: async x => { if (panne) throw new Error("coupé"); return x.map(y => ligne(y.lesson, y.n, y.at)); } });
  notes.garde("u1", { b: n(11, 2000) });
  assert.equal(await notes.envoie("u1"), null);
  panne = false;
  const apres = neuf();
  assert.equal(apres.lis("u1").b.n, 11);
  await apres.envoie("u1");
  assert.equal(envois.length, 2);
  assert.equal(await apres.envoie("u1"), null);
});

test("une réponse donnée pendant l'envoi n'est ni perdue ni oubliée", async () => {
  let ici;
  const t = outils({ envoi: async x => { if (ici) { ici = false; t.notes.garde("u1", { b: n(12, 3000) }); } return x.map(y => ligne(y.lesson, y.n, y.at)); } });
  ici = true;
  t.notes.garde("u1", { b: n(11, 2000) });
  const lignes = await t.notes.envoie("u1");
  assert.equal(t.notes.recois("u1", lignes).b.n, 12);
  await t.notes.envoie("u1");
  assert.deepEqual(t.envois.map(e => e[0].n), [11, 12]);
});

test("chacun ses notes ; rien ne part pour un autre compte que celui de la session", async () => {
  const { o, notes, envois } = outils();
  notes.garde("u1", { b: n(11, 2000) });
  assert.deepEqual(notes.lis("u2"), {});
  o.user = "u2";
  assert.equal(await notes.envoie("u1"), null);
  assert.equal(envois.length, 0);
});

test("stockage refusé : gardé jusqu'à la fermeture", () => {
  const notes = createNotes({ storage: { getItem() { throw new Error("non"); }, setItem() { throw new Error("plein"); } }, sessionUserId: async () => "u1", noteLessons: async () => [] });
  notes.garde("u1", { b: n(11, 2000) });
  assert.equal(notes.lis("u1").b.n, 11);
});

test("la reprise se fait une seule fois, quand les notes du serveur sont là", () => {
  const course = COURSES.espagnol, [L] = visibleLessons(course), { notes } = outils();
  const mem = i => ({ [memKey("espagnol", L.items[i].t)]: { l: 1, due: 5, seen: 5, m: 1 } });
  assert.equal(notes.reprend("u1", "espagnol", course, [L.id], mem(0), 7), null); // rien reçu : on réessaiera
  notes.recois("u1", [{ lesson_id: L.id, best: 9, passed: true }]);
  const r = notes.reprend("u1", "espagnol", course, [L.id], mem(0), 7)[L.id];
  assert.deepEqual([r.n, r.e.length, r.ici], [14, 1, true]); // et elle partira au serveur
  const b = outils(); b.notes.recois("u1", [{ lesson_id: L.id, best: 9, passed: true }]);
  assert.deepEqual(b.notes.reprend("u1", "espagnol", course, [L.id], {}, 7)[L.id].e, []);
  assert.equal(b.neuf().reprend("u1", "espagnol", course, [L.id], mem(1), 8), null); // déjà faite, même app rouverte
});
