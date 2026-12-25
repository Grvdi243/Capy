// La mémoire des phrases : niveau et échéance de chacune (spec 2026-12-24-apprendre).
// Règle pure, refaite à l'identique en SQL (note_phrases) : changer les deux ensemble.
import { phraseKey } from "./voice.js";
import { REVIEW_PHRASES, canTile, sameDay, stepItems } from "./course.js";

export const DAY = 864e5;
export const INTERVALS = [0, 1, 3, 7, 16, 35]; // jours avant de revoir, par niveau
export const CAPS = { see: 2, build: 5 };      // niveau que chaque sorte d'exercice permet d'atteindre
export const SEED_DAYS = 14;
export const DUE_SHOWN = REVIEW_PHRASES;       // ce qu'une révision traite : jamais tout ce qui attend à l'écran
export const LATE_MS = 7 * DAY;
const SEED_LEAD = 60_000;

export const memKey = (courseKey, text) => `${courseKey}:${phraseKey(text)}`;

// La ligne d'une phrase, même corrigée depuis (`was` : ses anciens textes)
export function rowOf(memory, courseKey, item) {
  for (const text of [item.t, ...(item.was || [])]) {
    const key = memKey(courseKey, text);
    if (memory[key]) return { key, row: memory[key] };
  }
  return null;
}

// Un mot seul (ou « a / b ») ne se met pas en étiquettes : « comment dit-on » vaut alors construire
export function kindOf(step) {
  if (step.kind === "tiles") return step.native ? "see" : "build";
  if (step.kind === "qcm") return step.reverse && !canTile(step.item) ? "build" : "see";
  if (step.kind === "dictee") return "build"; // écrire la phrase : savoir la dire
  return ["pairs", "drill", "ecoute", "trou"].includes(step.kind) ? "see" : null;
}

// La trace d'une réponse (coach, migration 047) : « <sorte><résultat>:<seconde> », 2 du premier coup, 1 au deuxième, 0 ratée
const LETTRE = { pairs: "p", drill: "g", ecoute: "e", trou: "m", dictee: "w" };
const traceDe = step => step.kind === "tiles" ? (step.native ? "t" : "c") : step.kind === "qcm" ? (step.reverse ? "d" : "s") : LETTRE[step.kind];
export const HIST = 12;
const HEURE = 36e5;
// Fusionnées par sorte et seconde, le meilleur résultat gardé : un lot rejoué ou en retard ne change rien
function trace(row, note, at) {
  if (!note.x) return row;
  const mots = new Map((row.h ?? []).map(m => [m[0] + m.slice(2), m])), cle = `${note.x}:${Math.floor(at / 1000)}`;
  mots.set(cle, `${note.x}${Math.max(note.r, Number(mots.get(cle)?.[1] ?? 0))}${cle.slice(1)}`);
  const sec = m => Number(m.slice(3));
  return { ...row, h: [...mots.values()].sort((a, b) => sec(a) - sec(b) || (a < b ? -1 : 1)).slice(-HIST) };
}
// Réussi au deuxième essai : à la même heure que le premier, la trace passe de 0 à 1
export const fixOf = notes => notes.map(n => ({ ...n, ok: true, r: 1, kind: "fix" }));

// Les notes d'un exercice répondu : premier essai seulement. demi : juste avec une petite faute (dictée) : l'échéance avance
// comme une réussite, la trace dit « moyen » (1)
export function notesOf(step, ok, courseKey, memory, at, demi = false) {
  const kind = kindOf(step);
  // Paires : avec une erreur, on ne sait pas laquelle punir
  if (!kind || step.retry || (step.kind === "pairs" && !ok)) return [];
  const x = traceDe(step), r = ok ? (demi ? 1 : 2) : 0;
  if (step.kind === "drill") return [{ k: memKey(courseKey, step.drill.q), ok: Boolean(ok), kind, at, x, r }];
  return stepItems(step).map(item => {
    const k = memKey(courseKey, item.t);
    const from = rowOf(memory, courseKey, item)?.key;
    return { k, ok: Boolean(ok), kind, at, x, r, ...(from && from !== k && { from }) };
  });
}

export const seedDay = key => parseInt(key.slice(-4), 16) % SEED_DAYS;

export function applyNote(row, note, now) {
  const at = Math.min(now, Math.max(now - LATE_MS, note.at));
  if (note.kind === "fix") return row && trace(row, note, at);
  const suite = echeance(row, note, now, at);
  return trace(suite === row || !row?.h ? suite : { ...suite, h: row.h }, note, at);
}
// Le niveau et l'échéance
function echeance(row, note, now, at) {
  // Amorçage : ne crée que les lignes absentes
  if (note.kind === "seed") return row ?? { l: 1, due: now + seedDay(note.k) * DAY, seen: at, m: 0 };
  // Rejouée ou dépassée : on juge aussi sur l'heure de la réponse, qu'un envoi tardif ne rajeunit pas
  if (row && Math.min(note.at, at) <= row.seen) return row;
  if (!note.ok) return { l: Math.max(1, (row?.l ?? 0) - 2), due: at, seen: at, m: (row?.m ?? 0) + 1 };
  // On vient de lire la correction : la phrase reste à revoir
  if (row && row.due <= row.seen && at - row.seen < HEURE) return row;
  if (row && row.due > at) return { ...row, seen: at }; // réussie trop tôt : pas de bachotage
  const level = row?.l ?? 0;
  const l = Math.max(level, Math.min(level + 1, CAPS[note.kind]));
  return { l, due: at + INTERVALS[l] * DAY, seen: at, m: row?.m ?? 0 };
}

export function applyNotes(memory, notes, now) {
  const next = { ...memory };
  for (const note of notes) {
    if (note.from && next[note.from] && !next[note.k]) {
      next[note.k] = next[note.from];
      delete next[note.from];
    }
    const row = applyNote(next[note.k], note, now);
    if (row) next[note.k] = row;
  }
  return next;
}

// La réponse du serveur, puis ce qu'il n'a pas encore reçu : une réponse donnée ici ne recule pas à l'écran
export const mergeRemote = (remote, queue, now) => applyNotes(remote, queue, now);
// Des lots à la taille que le serveur accepte, dans l'ordre des réponses
export const chunks = (notes, size) =>
  Array.from({ length: Math.ceil(notes.length / size) }, (_, i) => notes.slice(i * size, (i + 1) * size));

// La révision mélangée du jour est-elle faite ? (jour de l'appareil ; stamp : fin de la dernière) Sans ça,
// il restait des phrases à revoir après chaque révision, tous les jours
export const doneToday = (stamp, now) => stamp !== null && sameDay(stamp, now);

// Les phrases des leçons réussies qui attendent (les clés inconnues ne comptent pas). Solide ou fragile : js/notes.js
export function dueCount(courseKey, lessons, memory, now) {
  return lessons.flatMap(l => l.items).filter(item => rowOf(memory, courseKey, item)?.row.due <= now).length;
}

// Première entrée des leçons déjà réussies ; `practice` (ancienne mémoire de l'appareil,
// par texte) met en tête les phrases ratées. L'amorçage est daté d'une minute en arrière : un raté
// daté dans le futur serait ramené à `now`, puis ignoré comme dépassé (horloge en avance comprise)
export function seedNotes(courseKey, lessons, memory, practice, now) {
  const seeds = [], misses = [];
  for (const item of lessons.flatMap(l => l.items)) {
    if (rowOf(memory, courseKey, item)) continue;
    const k = memKey(courseKey, item.t);
    seeds.push({ k, ok: true, kind: "seed", at: now - SEED_LEAD });
    if ([item.t, ...(item.was || [])].some(t => practice[t]?.m > 0)) misses.push({ k, ok: false, kind: "see", at: now });
  }
  return [...seeds, ...misses];
}

// Pour la révision : les plus en retard, puis les nouvelles, puis les plus fragiles
export function reviewLens(courseKey, memory, now, rnd = Math.random) {
  const row = item => rowOf(memory, courseKey, item)?.row;
  return {
    level: item => row(item)?.l ?? 0,
    urgency: item => {
      const r = row(item);
      const u = !r ? 500 : r.due <= now ? 1000 + (now - r.due) / DAY : 100 - r.l * 10 - (r.due - now) / DAY;
      return u + rnd() * 0.5;
    },
  };
}
