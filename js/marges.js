// ============================================================
//  La place que l'écran prend sur la scène : tant de pixels en haut (menu, jauges), tant en bas (la leçon).
//  L'accueil les mesure et les donne à la scène (js/animals.js setMarges → camera.userData.marges). Le flacon du
//  soin, les visiteurs, les lettres et la vue s'y tiennent : rien d'important ne passe sous la carte.
//  Sans marges (Espionner, aperçus) : celles d'un cadre simple, sa bulle en haut et ses jauges en bas.
// ============================================================
export const MARGES = { haut: 62, bas: 58, cotes: 0 }; // cotes : hauteur des boutons posés sur les côtés, au-dessus de « bas »

const PATTES = .57;  // où sont ses pattes dans l'image sans décalage (0 en haut, 1 en bas)
const POSE = .76;    // où on les veut dans la partie libre

export const margesDe = camera => camera.userData?.marges ?? MARGES;
/** px au-dessus du bas pris par l'écran → ordonnée dans l'image (de -1 à 1). */
export const auDessus = (marges, px, h) => -1 + 2 * (marges.bas + px) / h;
/** Jusqu'où aller sur les côtés (0 au milieu, 1 au bord) à cette hauteur de l'image : moins loin là où sont les boutons. */
export const largeurLibre = (marges, y, h, max) => (marges.cotes && y < auDessus(marges, marges.cotes, h) ? Math.min(.5, max) : max);
/** Le décalage de l'image (part de sa hauteur) qui pose l'animal dans la partie libre. */
export function decalage(h, { haut, bas }) {
  const libre = Math.max(0, h - haut - bas);
  return Math.min(.3, Math.max(-.2, PATTES - (haut + POSE * libre) / h));
}
