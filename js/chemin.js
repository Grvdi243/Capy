// ============================================================
//  Le chemin des leçons, dans le carnet (src/components/Chemin.tsx ; spec 2026-12-25-chemin-des-lecons). Pur, testé.
//  Une leçon est un rang : { id, chapitre }. `courant` : le rang où attend l'animal ; `ouvert` : le chapitre déroulé (null : aucun).
//  dispose() dit où va chaque chose (px) ; entre() mélange deux dispositions : tout ce qui bouge suit cette seule horloge.
// ============================================================
import { FRAGILE, SOLIDE } from "./notes.js";

/** @typedef {{ x: number, y: number, h: number, r: number }} Noeud
 *  @typedef {{ S: { c: number, o: number, top: number, h: number, noeuds: Record<number, Noeud> }[], H: number }} Dispo
 *  @typedef {{ courant: number, n: Record<string, number> }} Vu */

const { max, min, sin, PI } = Math;
export const mele = (a, b, k) => a + (b - a) * k;
export const adouci = k => k * k * (3 - 2 * k);

const TETE = 54, BOUQUET = 34, RANG = 68, GRAND = 122; // hauteurs : titre d'un chapitre, ses petites fleurs, une leçon, celle où l'on est
export const RAYON = 26, RAYON_ICI = 50, NOMS_A = 132;  // rayons des fleurs, et où commencent les noms

/** Les chapitres dans l'ordre, avec le rang de leurs leçons.
 * @param {{ id: string, chapitre: number }[]} lecons  @returns {{ c: number, rangs: number[] }[]} */
export function chapitresDe(lecons) {
  /** @type {Map<number, number[]>} */ const par = new Map();
  lecons.forEach((l, i) => par.set(l.chapitre, [...(par.get(l.chapitre) ?? []), i]));
  return [...par].map(([c, rangs]) => ({ c, rangs }));
}
/** Fermé (le verrou) : on n'y est pas encore arrivé. Une leçon de ce chapitre déjà essayée l'ouvre.
 * @param {number[]} rangs  @param {number} courant  @param {(i: number) => boolean} essayee */
export const estFerme = (rangs, courant, essayee) => rangs[0] > courant && !rangs.some(essayee);

/** Ce qui demande du travail dans un chapitre : { sorte, n } ou null. « À revoir » passe avant « fragile ».
 * @param {(number | undefined)[]} notes  @returns {{ sorte: "todo" | "fragile", n: number } | null} */
export function aTravailler(notes) {
  const dites = notes.filter(n => n != null), revoir = dites.filter(n => n < FRAGILE).length, fragiles = dites.filter(n => n >= FRAGILE && n < SOLIDE).length;
  return revoir ? { sorte: "todo", n: revoir } : fragiles ? { sorte: "fragile", n: fragiles } : null;
}

/** u : la taille du texte (1 = normale) ; les hauteurs grandissent avec lui, les fleurs non.
 * @param {{ c: number, rangs: number[] }[]} chapitres  @param {number} courant  @param {number | null} ouvert  @returns {Dispo} */
export function dispose(chapitres, courant, ouvert, u = 1) {
  let top = 2;
  const S = chapitres.map(({ c, rangs }) => {
    const o = c === ouvert ? 1 : 0; /** @type {Record<number, Noeud>} */ const noeuds = {};
    let y = TETE * u + 4;
    rangs.forEach((i, k) => {
      const ici = i === courant, h = (ici ? GRAND : RANG) * u, v = sin((k + (c - 1) * 2) * PI / 3.1); // le chemin serpente
      noeuds[i] = { x: 66 + v * (ici ? 6 : 28), y, h, r: ici ? RAYON_ICI : RAYON }; y += h;
    });
    const s = { c, o, top, h: o ? y + 10 : TETE * u + BOUQUET, noeuds };
    top += s.h + 12;
    return s;
  });
  return { S, H: top + 4 };
}
/** @param {Dispo} a  @param {Dispo} b  @param {number} k  @returns {Dispo} */
export function entre(a, b, k) {
  const m = (p, q) => mele(p, q, k);
  return { H: m(a.H, b.H), S: b.S.map((s, j) => { const d = a.S[j]; return { c: s.c, o: m(d.o, s.o), top: m(d.top, s.top), h: m(d.h, s.h),
    noeuds: Object.fromEntries(Object.entries(s.noeuds).map(([i, q]) => { const p = d.noeuds[i]; return [i, { x: m(p.x, q.x), y: m(p.y, q.y), h: m(p.h, q.h), r: m(p.r, q.r) }]; })) }; }) };
}
/** Le milieu d'une fleur, dans la liste ; o : à quel point son chapitre est déroulé (0 à 1).
 * @param {Dispo} d  @param {number} i */
export function centre(d, i) {
  const s = d.S.find(q => q.noeuds[i]), q = s.noeuds[i];
  return { x: q.x, y: s.top + q.y + q.h / 2, r: q.r, o: s.o };
}
/** Où faire défiler pour voir la leçon i ; jamais un titre de chapitre coupé en deux.
 * @param {Dispo} d  @param {number} i  @param {number} haut */
export function vise(d, i, haut) {
  let y = centre(d, i).y - haut * .42;
  for (const s of d.S) if (y > s.top - 4 && y < s.top + TETE + BOUQUET) y = s.top - 4;
  return max(0, min(d.H - haut, y));
}
/** Le trait d'une fleur à la suivante.
 * @param {{ x: number, y: number }} a  @param {{ x: number, y: number }} b */
export const trait = (a, b) => `M${a.x} ${a.y}C${a.x} ${mele(a.y, b.y, .5)} ${b.x} ${mele(a.y, b.y, .5)} ${b.x} ${b.y}`;

// ---------- Ce qui a changé depuis la dernière fois qu'on a regardé ----------
/** Ce qu'on garde sur l'appareil : la leçon où l'on était et la note de chacune. Illisible, ou d'un autre contenu : null.
 * @param {string | null} texte  @param {{ id: string }[]} lecons  @param {number} courant  @returns {Vu | null} */
export function lisVu(texte, lecons, courant) {
  try {
    const vu = JSON.parse(texte ?? ""), rang = lecons.findIndex(l => l.id === vu.ici);
    if (rang < 0 || rang > courant || typeof vu.n !== "object" || !vu.n) return null; // revenu en arrière (partie recommencée) : rien à fêter
    return { courant: rang, n: Object.fromEntries(Object.entries(vu.n).filter(([, n]) => Number.isInteger(n) && n >= 0 && n <= 15)) };
  } catch { return null; }
}
/** effets : par leçon, { depuis } (des pétales gagnés) ou { avant } (des pétales perdus). avance : l'animal change de leçon.
 * @param {Vu} vu  @param {Vu} la  @returns {{ effets: Record<string, { depuis?: number, avant?: number }>, avance: boolean }} */
export function changements(vu, la) {
  /** @type {Record<string, { depuis?: number, avant?: number }>} */ const effets = {};
  for (const [id, n] of Object.entries(la.n)) {
    const avant = vu.n[id] ?? 0;
    if (n > avant) effets[id] = { depuis: avant }; else if (n < avant) effets[id] = { avant };
  }
  return { effets, avance: la.courant > vu.courant };
}
