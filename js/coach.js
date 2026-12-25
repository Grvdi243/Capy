// ============================================================
//  Le coach : ce que l'app sait de son joueur, et ce qu'elle lui propose (spec 2026-12-24-coach). Pur, testé.
//  Il lit les traces de chaque réponse (memoire.js, `h`) et les erreurs pas rattrapées (notes.js, `e`) :
//    profil  : son point fort, son point faible, et la leçon où il pèse ;
//    seance  : sa séance du jour, à travailler / à ne pas oublier / plus facile ;
//    erosion : ce qu'une leçon perd quand on ne la revoit plus. Affichée, jamais enregistrée.
// ============================================================
import { REVIEW_PHRASES, buildReview, canTile, canTileTr, exerciseOf, peutCompleter, peutEcouter, peutEcrire, reviewLessons, sayItemOf, shuffle, stepItems } from "./course.js";
import { DAY, memKey, reviewLens, rowOf } from "./memoire.js";
import { FRAGILE, exercicesDe, sortesDe } from "./notes.js";

const SORTE = { s: "sens", d: "dire", c: "construire", t: "traduire", g: "grammaire", e: "ecouter", m: "completer", w: "ecrire" };
const FAMILLE = { s: "comprendre", t: "comprendre", e: "comprendre", d: "retrouver", m: "retrouver", c: "construire", w: "construire", g: "transformer" };

// Les réponses gardées d'une phrase, sans les paires (jamais ratées ici : elles feraient croire qu'on comprend tout)
export const traces = row => (row?.h ?? []).filter(m => m[0] !== "p").map(m => ({ x: m[0], r: Number(m[1]), at: Number(m.slice(3)) * 1000 }));

// Réussite de 0 à 1 ; une réponse perd la moitié de son poids en 14 jours : les vieilles erreurs s'effacent
const DEMI_VIE = 14 * DAY;
export function score(reponses, now) {
  let poids = 0, points = 0;
  for (const { r, at } of reponses) { const p = 2 ** (-Math.max(0, now - at) / DEMI_VIE); poids += p; points += p * r / 2; }
  return { s: poids ? points / poids : null, n: reponses.length };
}

// ---------- Qui il est ----------
const ASSEZ = 8, ASSEZ_ICI = 4, ECART = .1, FORT = .9, FAIBLE = .85;
export function profil(course, courseKey, lessons, memory, now) {
  const dites = lessons.flatMap(l => [...l.items.map(i => rowOf(memory, courseKey, i)?.row), ...(l.drills || []).map(d => memory[memKey(courseKey, d.q)])]
    .flatMap(traces).map(t => ({ ...t, f: FAMILLE[t.x], l: l.id })));
  const familles = [...new Set(dites.map(d => d.f))].map(f => ({ f, ...score(dites.filter(d => d.f === f), now) }))
    .filter(x => x.n >= ASSEZ).sort((a, b) => b.s - a.s);
  const haut = familles[0], bas = familles.at(-1);
  if (familles.length < 2 || haut.s - bas.s < ECART) return { fort: null, faible: null, ou: null };
  const faible = bas.s < FORT ? bas.f : null; // sous 90 %, il y a à gagner
  const ici = faible ? lessons.map(l => ({ id: l.id, ...score(dites.filter(d => d.f === faible && d.l === l.id), now) }))
    .filter(x => x.n >= ASSEZ_ICI && x.s <= FAIBLE).sort((a, b) => a.s - b.s)[0] : null;
  return { fort: haut.s >= FORT ? haut.f : null, faible, ou: ici?.id ?? null };
}

// ---------- Sa séance du jour ----------
const PARTS = { travail: 5, oublier: 4, facile: 4 };
const CONSTRUCTIONS = 7; // au-delà, la séance devient pénible
const DUR = { sens: 0, ecouter: 0, traduire: 1, dire: 2, completer: 2, construire: 3, ecrire: 3 };
// Toutes les sortes d'exercice notées (tests/sortes.test.mjs vérifie que chacune est connue ici)
export const SORTES_CONNUES = new Set([...Object.keys(DUR), "paires", "grammaire"]);

export function seance(course, courseKey, passed, notes, memory, now, rnd = Math.random) {
  const lessons = reviewLessons(course, passed), lens = reviewLens(courseKey, memory, now, rnd);
  const vues = new Set();
  const fiches = shuffle(lessons.flatMap(l => l.items.map(item => ({ item, l }))), rnd).filter(({ item }) => !vues.has(item.t) && vues.add(item.t)).map(({ item, l }) => {
    const row = rowOf(memory, courseKey, item)?.row, reponses = traces(row);
    return { item, l, row, reponses, sc: score(reponses, now), due: Boolean(row && row.due <= now), erreurs: notes[l.id] ? sortesDe(notes[l.id], item) : [] };
  });
  if (!fiches.some(f => f.reponses.length || f.erreurs.length)) // on ne le connaît pas encore
    return { steps: buildReview(course, passed, lens, now, rnd), mix: null };

  const dure = f => f.erreurs.length > 0 || (f.sc.n >= 2 && f.sc.s < .75);
  const sue = f => !dure(f) && ((f.sc.n >= 1 && f.sc.s >= FORT) || (f.row?.l ?? 0) >= 3);
  const tri = (liste, ...cles) => [...liste].sort((a, b) => { for (const c of cles) { const d = c(a) - c(b); if (d) return d; } return 0; });
  // Dans chaque part, les phrases échues d'abord : sinon elles s'accumulent et les leçons s'effacent
  const echue = f => (f.due ? 0 : 1);
  const file = {
    travail: tri(fiches.filter(dure), echue, f => (f.erreurs.length ? 0 : 1), f => f.sc.s ?? 0),
    oublier: tri(fiches.filter(f => f.due && !dure(f)), f => f.row.due),
    facile: tri(fiches.filter(sue), echue, f => -(f.row?.l ?? 0)),
  };
  const prises = new Set(), choix = { travail: [], oublier: [], facile: [] };
  const prends = (part, liste, n) => { for (const f of liste) if (choix[part].length < n && !prises.has(f)) { prises.add(f); choix[part].push(f); } };
  for (const part of Object.keys(PARTS)) prends(part, file[part], PARTS[part]);
  // Une part vide va aux autres : ce qui est échu, ce qui résiste, puis le reste
  const manque = () => REVIEW_PHRASES - prises.size;
  prends("oublier", file.oublier, choix.oublier.length + manque());
  prends("travail", file.travail, choix.travail.length + manque());
  prends("facile", tri(fiches, f => -lens.urgency(f.item)), choix.facile.length + manque());

  let constructions = 0;
  const pose = (f, sorte) => {
    if (sorte === "ecrire" && (!peutEcrire(f.item) || constructions >= CONSTRUCTIONS)) sorte = "construire";
    if (sorte === "construire" && (!canTile(f.item) || constructions >= CONSTRUCTIONS)) sorte = "dire";
    if (sorte === "ecouter" && !peutEcouter(f.item)) sorte = "sens";
    if (sorte === "completer" && !peutCompleter(f.item, f.l.items)) sorte = "dire";
    if (sorte === "traduire" && !canTileTr(f.item)) sorte = "sens";
    if (sorte === "construire" || sorte === "ecrire") constructions++;
    return { sorte, step: exerciseOf(sorte, { items: [f.item], lessonItems: f.l.items }, pool, rnd) };
  };
  const pool = lessons.flatMap(l => l.items);
  const pire = f => {
    const e = f.erreurs.filter(s => s !== "phrase").map(s => (s === "paires" ? "sens" : s)); // on ne refait pas des paires seul
    if (e.length) return tri(e, s => -DUR[s])[0];
    const vus = [...new Set(f.reponses.map(r => r.x))].map(x => ({ x, ...score(f.reponses.filter(r => r.x === x), now) }));
    return vus.length ? SORTE[tri(vus, v => v.s)[0].x] : "dire";
  };
  const travail = choix.travail.map(f => pose(f, pire(f)));
  // Écouter, compléter et écrire se mêlent aux autres (leçon en deux moitiés, 25/12/2026)
  const oublier = choix.oublier.map((f, i) => pose(f, (f.row?.l ?? 0) >= 2 ? (i % 2 ? "ecrire" : "construire") : ["sens", "ecouter", "dire", "completer"][i % 4]));
  const facile = choix.facile.map((f, i) => pose(f, ["sens", "traduire", "ecouter", "dire", "completer"][i % 5]).step);
  // La grammaire : ses transformations ratées (2 au plus), sinon une au hasard
  const ratees = exercicesDe(course, lessons.flatMap(l => (notes[l.id]?.e ?? []).filter(e => e.startsWith("grammaire:"))).slice(0, 2), rnd);
  const drills = shuffle(lessons.flatMap(l => l.drills || []), rnd).slice(0, 1).map(drill => exerciseOf("grammaire", { drill }, pool, rnd));
  // Doux au début et à la fin, le plus dur au milieu
  const milieu = tri([...oublier, ...travail], p => DUR[p.sorte]).map(p => p.step);
  const steps = [...facile.slice(0, 2), ...milieu, ...(ratees.length ? ratees : drills), ...facile.slice(2)];
  const say = sayItemOf(steps.flatMap(stepItems), rnd);
  if (say) steps.unshift({ kind: "say", item: say });
  return { steps: steps.map((s, id) => ({ ...s, id })), mix: { travail: travail.length, oublier: oublier.length, facile: facile.length } };
}

// ---------- Ce qui s'efface ----------
const GRACE = 7 * DAY, EFFACEE = 21 * DAY, PERTE_MAX = 5;
export function erosion(note, lesson, courseKey, memory, now) {
  const effacee = item => {
    const row = rowOf(memory, courseKey, item)?.row;
    // Sans trace (phrase d'une ancienne leçon, seulement amorcée), on ne sait rien : elle ne s'efface pas
    return row?.h?.length ? Math.min(1, Math.max(0, (now - row.due - GRACE) / EFFACEE)) : 0;
  };
  const perte = Math.round(PERTE_MAX * lesson.items.reduce((s, i) => s + effacee(i), 0) / lesson.items.length);
  const n = Math.max(Math.min(note.n, FRAGILE), note.n - perte); // jamais « à revoir » à cause du temps
  return { n, perdu: note.n - n };
}
