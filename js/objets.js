// ============================================================
//  À quoi sert chaque objet de la pièce, sans 3D ni DOM (testé par tests/objets.test.mjs).
//  L'usage est écrit dans js/catalog.js (use, eau) ; js/animals.js le joue.
//  Conception : docs/superpowers/specs/2026-12-24-objets-utiles-design.md
// ============================================================
// Les massifs et la plante du premier plan font partie du modèle du lieu (public/models/lieux) : leur place au sol, pour que
// rien ne passe à travers (rectangles de js/collisions.js ; tests/places.test.mjs les compare aux modèles).
const massif = (x, z, hx, hz, top) => ({ x, z, hx, hz, rot: 0, top });
export const PREMIER_PLAN = {
  chat: [massif(-2.05, 5.34, .57, .66, .9)],
  chien: [massif(-2.48, 5.23, 1.26, .47, .9), massif(2.52, 5.28, .81, .42, .8)],
  capybara: [massif(-2.42, 5.32, 1.37, .65, .7), massif(2.4, 5.38, .97, .55, .65)],
};

const COTE = 0.24; // gamelle double : le milieu de chaque bol, en part de sa largeur (mesuré sur les quatre modèles)

/**
 * Où il met le museau dans sa gamelle : à gauche pour manger, à droite pour boire (vue de face).
 * Une mangeoire n'a qu'un milieu, et pas d'eau (null).
 * @param {{ eau?: boolean, size: { width?: number } }} item  (js/catalog.js)
 * @param {{ x: number, z: number, rot: number }} solide  la gamelle dans la pièce
 * @param {"manger" | "boire"} pour
 */
export function coteDe(item, solide, pour) {
  if (!item.eau) return pour === "boire" ? null : { x: solide.x, z: solide.z };
  const k = item.size.width * (pour === "boire" ? COTE : -COTE);
  return { x: solide.x + Math.cos(solide.rot) * k, z: solide.z - Math.sin(solide.rot) * k };
}

/** Les caps où se placer autour d'un objet, vers = cap de l'objet vers nous : derrière d'abord (on voit sa tête), dos à nous en dernier ; haut, il cacherait sa tête : de profil d'abord. */
export function autour(vers, haut = false, n = 16) {
  const l = Array.from({ length: n }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2 * Math.PI / n); // écart avec « derrière »
  if (haut) l.sort((a, b) => Math.abs(Math.abs(a) - Math.PI / 2) - Math.abs(Math.abs(b) - Math.PI / 2));
  return l.map(e => vers + Math.PI + e);
}
