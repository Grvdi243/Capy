// ============================================================
//  ESSAI : les compagnons grandissent. a = l'âge, de 0 (bébé) à 1 (adulte).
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

// tronc : [largeur, hauteur, longueur] ; patte : [épaisseur, longueur] ; cou : la tête plus haut, plus en avant ; oreille : par rapport à la tête
const FORMES = {
  renard: {
    tete: [1.22, 1.1, 1, 1], oreille: [.76, .9, 1, 1.2], queue: [.6, .82, 1, 1.24],
    tronc: [[.92, .82, .8], [.96, .92, .92], [1, 1, 1], [.92, .9, 1.06]],
    patte: [[1.04, .86], [1, .93], [1, 1], [.84, 1.42]],
    cou: [[.98, .9], [1, .96], [1, 1], [1.45, 1.1]],
  },
};
/** La forme d'une famille à cet âge, ou null si elle n'est pas encore réglée. */
export const formeA = (famille, a) => FORMES[famille] && Object.fromEntries(Object.entries(FORMES[famille]).map(([k, l]) => [k, melange(l, a)]));
