// ============================================================
//  Le niveau d'une leçon : une note sur 15 et ses erreurs pas encore rattrapées (règle de Glady, 24/12/2026 ;
//  spec 2026-12-24-notes-des-lecons). Une note = { n, e, t, at } :
//    n : 0 à 15 ; e : les erreurs, « sorte:phrase » (« construire:p12ab34cd ») ;
//    t : exercices faits par sorte, vide tant que la leçon n'a pas été faite en entier depuis que l'app note ainsi
//    (ancienne leçon : on connaît sa note, pas ses erreurs) ; at : date (ms).
//  La mémoire des phrases (memoire.js) dit QUAND revoir une phrase ; ici, si une leçon est sue. Pur, testé.
// ============================================================
import { PASS_SCORE, REVIEW_PHRASES, exerciseOf, isGraded, scoreOn10, stepItems, visibleLessons } from "./course.js";
import { phraseKey } from "./voice.js";
import { rowOf } from "./memoire.js";

export const SUR = 15;
export const SOLIDE = 12, FRAGILE = 10;
export const FORME = /^(sens|dire|construire|traduire|paires|grammaire|phrase):p[0-9a-f]{8}(,p[0-9a-f]{8}){0,4}$/; // vérifiée aussi en SQL (046)

export const etatDe = n => (n >= SOLIDE ? "solid" : n >= FRAGILE ? "fragile" : "todo");

// Solide et réussie (8/10 au serveur) vont toujours ensemble, même si la séance n'avait pas 15 exercices
export function noteDe({ good, total }) {
  const n = total ? Math.round((SUR * good) / total) : 0;
  return scoreOn10({ good, total }) >= PASS_SCORE ? Math.max(SOLIDE, n) : Math.min(SOLIDE - 1, n);
}

// ---------- Le nom d'un exercice, et l'exercice d'un nom ----------
const sorteDe = step => step.kind === "tiles" ? (step.native ? "traduire" : "construire")
  : step.kind === "qcm" ? (step.reverse ? "dire" : "sens") : step.kind === "pairs" ? "paires" : "grammaire";
export const exoDe = step => `${sorteDe(step)}:${step.kind === "drill" ? phraseKey(step.drill.q) : stepItems(step).map(i => phraseKey(i.t)).sort().join(",")}`; // triées : des paires se remélangent
const lire = exo => { const [sorte, cles] = exo.split(":"); return { sorte, cles: cles.split(",") }; };
const estPhrase = (item, cle) => [item.t, ...(item.was || [])].some(t => phraseKey(t) === cle); // même corrigée depuis

function exerciceDe(course, exo, rnd) {
  const { sorte, cles } = lire(exo), lessons = visibleLessons(course), pool = lessons.flatMap(l => l.items);
  if (sorte === "grammaire") {
    const drill = lessons.flatMap(l => l.drills || []).find(d => phraseKey(d.q) === cles[0]);
    return drill ? exerciseOf(sorte, { drill }, pool, rnd) : null;
  }
  const items = cles.map(c => pool.find(i => estPhrase(i, c))).filter(Boolean);
  if (items.length < cles.length) return null;
  return exerciseOf(sorte, { items, lessonItems: lessons.find(l => l.items.includes(items[0])).items }, pool, rnd);
}
// Refaire ses erreurs : le même exercice, sur la même phrase
export const exercicesDe = (course, exos, rnd = Math.random) =>
  exos.map(e => exerciceDe(course, e, rnd)).filter(Boolean).map((s, id) => ({ ...s, id }));

// ---------- La note bouge ----------
// Des erreurs s'en vont : chacune rend son point, la dernière rend tout. Jamais 15 tant qu'il en reste une
function rend(note, e) {
  const avant = note.e.length, reste = e.length;
  if (reste === avant) return note;
  const connue = Object.keys(note.t).length > 0;
  const n = connue ? Math.round(SUR - ((SUR - note.n) * reste) / avant) : note.n + avant - reste;
  return { ...note, n: Math.min(reste ? SUR - 1 : SUR, n), e };
}

// Une phrase retirée des leçons ne peut plus se refaire : elle ne doit pas bloquer la note
export const nettoie = (note, course) => rend(note, note.e.filter(e => exerciceDe(course, e, () => 0)));

// La leçon entière : la dernière note remplace la précédente. Seuls les premiers essais comptent
export function apresSeance(run, at) {
  const notes = run.queue.filter(s => isGraded(s) && !s.retry), t = {};
  for (const s of notes) t[sorteDe(s)] = (t[sorteDe(s)] ?? 0) + 1;
  const good = notes.filter(s => run.first[s.id]).length;
  return { n: noteDe({ good, total: notes.length }), e: [...new Set(notes.filter(s => !run.first[s.id]).map(exoDe))], t, at };
}

const FORCE = { phrase: 1, sens: 1, traduire: 1, dire: 2, construire: 3 };
// Une réponse hors d'une leçon entière (révision, erreurs refaites) : premier essai seulement
export function apresReponse(notes, course, step, ok, at) {
  if (step.retry || !isGraded(step)) return notes;
  const exo = exoDe(step), sorte = sorteDe(step), items = step.kind === "pairs" ? [] : stepItems(step);
  const rattrape = e => {
    if (e === exo) return true;
    const vu = lire(e);
    return FORCE[vu.sorte] <= FORCE[sorte] && items.some(i => estPhrase(i, vu.cles[0]));
  };
  const siennes = new Set(visibleLessons(course) // la leçon de cette phrase, ou de cette transformation
    .filter(l => items.some(i => l.items.some(x => x.t === i.t)) || (step.kind === "drill" && (l.drills || []).some(d => d.q === step.drill.q))).map(l => l.id));
  let suite = notes;
  for (const [id, note] of Object.entries(notes)) {
    let n = note;
    if (ok) n = rend(n, n.e.filter(e => !rattrape(e)));
    else if (siennes.has(id) && !n.e.includes(exo)) n = { ...n, n: Math.max(0, n.n - 1), e: [...n.e, exo] };
    if (siennes.has(id) && Object.keys(n.t).length) n = { ...n, t: { ...n.t, [sorte]: (n.t[sorte] ?? 0) + 1 } };
    if (n !== note) suite = { ...suite, [id]: { ...n, at } };
  }
  return suite;
}

// Les leçons que ce changement fait passer à 12 : réussies aujourd'hui, même sans refaire la leçon entière
export const passentLaBarre = (avant, apres) => Object.keys(apres).filter(id => apres[id].n >= SOLIDE && avant[id] && avant[id].n < SOLIDE);

// Ce que le serveur sait. Sans note (leçon d'avant la 046) : la meilleure note sur 10, ramenée sur 15
export const duServeur = rows => Object.fromEntries(rows.map(r => [r.lesson_id, r.noted_at
  ? { n: r.note, e: r.misses ?? [], t: r.exos ?? {}, at: Date.parse(r.noted_at) }
  : { n: noteDe({ good: r.best ?? 0, total: 10 }), e: [], t: {}, at: 0 }]));

// Une fois, à l'arrivée de cette règle : les phrases dont la dernière réponse était fausse (mémoire des phrases) sont
// les erreurs connues des anciennes leçons (« phrase » : on ne sait pas quel exercice). Elles expliquent les points
// qui manquent ; seules celles en plus (ratées depuis, en révision) en retirent
export function reprise(notes, course, courseKey, memory, at) {
  let suite = notes;
  for (const l of visibleLessons(course)) {
    if (notes[l.id]?.at !== 0) continue;
    const e = l.items.filter(i => { const r = rowOf(memory, courseKey, i)?.row; return r && r.m > 0 && r.due <= r.seen; }).map(i => `phrase:${phraseKey(i.t)}`);
    if (e.length) suite = { ...suite, [l.id]: { n: Math.min(notes[l.id].n, SUR - e.length), e, t: {}, at } };
  }
  return suite;
}

// ---------- Ce qu'on en dit ----------
const FAMILLE = { phrase: "phrase", sens: "comprendre", traduire: "comprendre", paires: "comprendre", dire: "retrouver", construire: "construire", grammaire: "transformer" };

export function etatPhrase(note, item) {
  const siennes = note.e.map(lire).filter(({ cles }) => cles.some(c => estPhrase(item, c)));
  return { etat: !siennes.length ? "solid" : siennes.length === 1 ? "fragile" : "todo", sortes: [...new Set(siennes.map(x => FAMILLE[x.sorte]))] };
}

// Les erreurs à refaire en une fois : les leçons les plus basses d'abord
export const aRefaire = (notes, lessons) => [...new Set(lessons.filter(l => notes[l.id])
  .sort((a, b) => notes[a.id].n - notes[b.id].n).flatMap(l => notes[l.id].e))].slice(0, REVIEW_PHRASES);

// Point fort et point faible : des taux de réussite comparés, jamais des nombres d'erreurs (construire se pratique plus)
const ASSEZ = 8, ECART = .1;
export function analyse(notes) {
  const fait = {}, rate = {};
  for (const { e, t } of Object.values(notes)) {
    if (!Object.keys(t).length) continue;
    for (const [s, n] of Object.entries(t)) fait[FAMILLE[s]] = (fait[FAMILLE[s]] ?? 0) + n;
    for (const x of e) rate[FAMILLE[lire(x).sorte]] = (rate[FAMILLE[lire(x).sorte]] ?? 0) + 1;
  }
  const taux = Object.keys(fait).filter(f => fait[f] >= ASSEZ).map(f => ({ f, r: 1 - (rate[f] ?? 0) / fait[f] })).sort((a, b) => b.r - a.r);
  const haut = taux[0], bas = taux.at(-1);
  if (taux.length < 2 || haut.r - bas.r < ECART) return { fort: null, faible: null };
  return { fort: haut.r >= .9 ? haut.f : null, faible: bas.r <= .85 ? bas.f : null };
}
