// ============================================================
//  Les compagnons grandissent avec les leçons. a = l'âge, de 0 (bébé) à 1 (adulte), calculé depuis l'xp (ageDe).
//  On ne change pas de modèle : chaque os a sa taille selon l'âge (js/squelette.js, grandir), la peau, la fourrure et les habits suivent.
//  Chaque réglage est une part de la forme d'aujourd'hui, qui est exactement celle de l'ado (1 partout).
// ============================================================
export const AGES = [["Bébé", 0], ["Petit", 1 / 3], ["Ado", 2 / 3], ["Adulte", 1]];

const melange = (liste, a) => {
  const x = Math.min(1, Math.max(0, a)) * (liste.length - 1), i = Math.min(liste.length - 2, Math.floor(x)), k = x - i;
  const m = (p, q) => (Array.isArray(p) ? p.map((v, e) => m(v, q[e])) : p + (q - p) * k);
  return m(liste[i], liste[i + 1]);
};
// Hauteur, en parts de sa hauteur de référence (tall) ; 1.25 : le plus grand aujourd'hui dans l'app
export const tailleA = a => melange([.62, .82, 1.02, 1.25], a);

// ----- L'âge selon l'xp (1 par bonne réponse, 10 au plus par leçon ou révision) -----
const SEUILS = [0, 50, 170, 400];   // bébé, petit, ado, adulte : 5, 17 et 40 sessions parfaites
export const ADULTE_XP = SEUILS[3];
const parXp = xp => {
  if (xp >= ADULTE_XP) return 1;
  const i = SEUILS.findLastIndex(s => xp >= s);
  return (i + (xp - SEUILS[i]) / (SEUILS[i + 1] - SEUILS[i])) / 3;
};
/** L'âge qui donne cette taille (l'inverse de tailleA). */
function agePour(taille) {
  let a = 0, b = 1;
  if (taille >= tailleA(1)) return 1;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (tailleA(m) < taille) a = m; else b = m; }
  return b;
}
/**
 * avant : son xp le jour où la croissance est arrivée (pets.xp_avant, migration 043) ; null : né après.
 * Un animal d'avant part de l'âge qui lui garde sa taille, puis monte jusqu'à l'adulte sans s'arrêter ni rapetisser.
 * undefined : la base n'a pas encore la migration, on garde sa taille.
 */
export function ageDe(xp, avant = xp) {
  if (avant === null || xp >= ADULTE_XP) return parXp(xp);
  const depart = agePour(.8 + Math.min(.45, avant / 500));
  return Math.max(parXp(xp), depart + (1 - depart) * Math.max(0, xp - avant) / (ADULTE_XP - avant));
}
/** 0 bébé, 1 petit, 2 ado, 3 adulte (seulement quand il a fini de grandir). */
export const etapeDe = a => Math.min(3, Math.floor(a * 3 + 1e-6));

// tronc : [largeur, hauteur, longueur] ; patte : [épaisseur, longueur] ; cou : la tête plus haut, plus en avant ; oreille : par rapport à la tête.
// assis, couAssis : le corps assis du chat et du lémur ; aile, pied : le canard.
// Harmonie (demande de Glady) : l'adulte grandit de partout un peu. Pattes : 20 % de plus au maximum, à peine plus fines, sinon il a l'air monté sur des échasses.
const FORMES = {
  renard: {
    tete: [1.22, 1.1, 1, .95], oreille: [.76, .9, 1, 1.14], queue: [.6, .82, 1, 1.16],
    tronc: [[.92, .82, .8], [.96, .92, .92], [1, 1, 1], [.96, .98, 1.07]],
    patte: [[1.04, .86], [1, .93], [1, 1], [.95, 1.18]],
    cou: [[.98, .9], [1, .96], [1, 1], [1.2, 1.08]],
  },
  chat: {
    tete: [1.14, 1.07, 1, .92], oreille: [.8, .91, 1, 1.08], queue: [.72, .87, 1, 1.12],
    tronc: [[.92, .86, .8], [.96, .94, .9], [1, 1, 1], [.97, 1, 1.08]],
    patte: [[1.04, .86], [1.02, .93], [1, 1], [.96, 1.16]],
    cou: [[1, .92], [1, .96], [1, 1], [1.05, 1.05]],
    assis: [[.98, .78, .96], [.99, .89, .98], [1, 1, 1], [.98, 1.14, 1.02]], couAssis: [[1, 1], [1, 1], [1, 1], [1, 1]],
  },
  lemur: {
    tete: [1.14, 1.07, 1, .92], oreille: [.84, .93, 1, 1.05], queue: [.74, .88, 1, 1.12],
    tronc: [[.92, .86, .82], [.96, .94, .91], [1, 1, 1], [.97, 1, 1.08]],
    patte: [[1.04, .86], [1.02, .93], [1, 1], [.96, 1.16]],
    cou: [[1, .92], [1, .96], [1, 1], [1.05, 1.05]],
    assis: [[.98, .78, .96], [.99, .89, .98], [1, 1, 1], [.98, 1.14, 1.02]], couAssis: [[1, 1], [1, 1], [1, 1], [1, 1]],
  },
  alpaga: {
    tete: [1.18, 1.09, 1, .92], oreille: [.78, .9, 1, 1.1], queue: [.8, .9, 1, 1.1],
    tronc: [[.92, .84, .82], [.96, .93, .92], [1, 1, 1], [.97, 1, 1.05]],
    patte: [[1.04, .84], [1.02, .92], [1, 1], [.96, 1.18]],
    cou: [[.96, .92], [.98, .96], [1, 1], [1.3, 1.04]],
  },
  canard: {
    tete: [1.13, 1.06, 1, .9], oreille: [1, 1, 1, 1], queue: [.7, .85, 1, 1.25],
    tronc: [[.9, .78, .88], [.95, .9, .95], [1, 1, 1], [1.02, 1.1, 1.14]],
    patte: [[1, 1], [1, 1], [1, 1], [1, 1]], aile: [.74, .88, 1, 1.14], pied: [.92, .96, 1, 1.02],
    cou: [[1, 1], [1, 1], [1, 1], [1.12, 1.05]],
  },
};
/** La forme d'une famille à cet âge, ou null si elle n'est pas encore réglée. */
export const formeA = (famille, a) => FORMES[famille] && Object.fromEntries(Object.entries(FORMES[famille]).map(([k, l]) => [k, melange(l, a)]));
