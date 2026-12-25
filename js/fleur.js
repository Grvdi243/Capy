// ============================================================
//  La fleur de la leçon : une part par question notée, sur six couronnes, colorée si le PREMIER essai est juste.
//  Elle ne dit donc jamais autre chose que la note (js/course.js runScore). Pur, testé par tests/fleur.test.mjs ;
//  dessinée par src/components/Fleur.tsx. Un exercice = son rang parmi les notés, sans les rattrapages.
//  « Refaire mes erreurs » ramène la fleur de la leçon : { n, justes, demis, places }, places[i] = les parts de la ie erreur.
//  Un demi-point (petite faute à l'écrit, run.demis) : la part est ouverte à moitié (demis ⊂ justes) ; note = points arrondis en sa faveur.
// ============================================================
import { PASS_SCORE, arrondi, isGraded, scoreOn10 } from "./course.js";

export const COURONNES = 6;

/** Combien de parts par couronne, du centre vers le bord. Moins de six questions : autant de couronnes que de questions. */
export function couronnes(n) {
  const k = Math.min(COURONNES, n);
  return Array.from({ length: k }, (_, c) => Math.floor(n / k) + (c < n % k ? 1 : 0));
}

/** La couronne c et la part p de la question i ; null si elle n'existe pas. */
export function place(n, i) {
  if (i < 0) return null;
  for (const [c, parts] of couronnes(n).entries()) { if (i < parts) return { c, p: i }; i -= parts; }
  return null;
}

const notes = run => run.queue.filter(s => isGraded(s) && !s.retry);

/** Le rang de cet exercice (un rattrapage : celui de sa question), -1 pour une carte à regarder. */
export const partDe = (run, step) => (isGraded(step) ? notes(run).findIndex(s => s.id === (step.root ?? step.id)) : -1);

/** Les parts que cet exercice colore. */
export function partsDe(run, step, fleur) {
  const i = partDe(run, step);
  return i < 0 ? [] : fleur?.places ? fleur.places[i] ?? [] : [i];
}

/** La fleur telle qu'elle est : { n, justes, ratees, demis, note }, d'après les premiers essais. */
export function etat(run, fleur) {
  const justes = new Set(fleur?.justes ?? []), demis = new Set(fleur?.demis ?? []), n = fleur?.n ?? notes(run).length, ratees = new Set();
  const moitie = new Set(run.demis ?? []);
  for (const s of notes(run)) {
    const ok = run.first[s.id];
    if (ok === undefined && !fleur) continue; // pas encore jouée ; une erreur à refaire est déjà un trou
    for (const p of partsDe(run, s, fleur)) {
      (ok ? justes : ratees).add(p);
      if (ok && moitie.has(s.id)) demis.add(p); else if (ok) demis.delete(p);
    }
  }
  const trie = e => [...e].sort((a, b) => a - b);
  const js = trie(justes), ds = trie(demis).filter(p => justes.has(p));
  return { n, justes: js, ratees: trie(ratees).filter(p => !justes.has(p)), demis: ds, note: arrondi(js.length - ds.length / 2, n) };
}

/** Toutes les parts de cette couronne sont colorées. */
export function pleine(n, c, justes) {
  const parts = couronnes(n);
  if (!parts[c]) return false;
  const debut = parts.slice(0, c).reduce((a, b) => a + b, 0);
  return Array.from({ length: parts[c] }, (_, p) => debut + p).every(i => justes.includes(i));
}

/** Ce que vaut la fin d'une séance (règle de Glady, 25/12/2026). Sans faute, il danse ; réussie (8/10, comme au serveur) ou presque
 *  (dès 2/3), il est fier ; en dessous il encourage à faire mieux, attentif, ni triste ni en fête. */
export function bilan(n, bonnes) {
  if (n && bonnes >= n) return "entiere";
  if (scoreOn10({ good: bonnes, total: n }) >= PASS_SCORE) return "reussie";
  return bonnes * 3 >= n * 2 ? "presque" : "encourage";
}

/** Pour chaque erreur à refaire, ses parts dans la fleur de la leçon. nom(step) : le nom d'un exercice (js/notes.js exoDe). */
export const placesDe = (run, erreurs, nom) => erreurs.map(e => notes(run)
  .map((s, i) => ((!run.first[s.id] || run.demis?.includes(s.id)) && nom(s) === nom(e) ? i : -1)).filter(i => i >= 0));
