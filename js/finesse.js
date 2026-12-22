// La finesse de l'image (points dessinés par pixel) s'adapte à l'appareil : la plus haute qui reste fluide.
// Jamais sous 2 : en dessous, les animaux devenaient flous (iPhone de Glady, 22/12/2026).
// creerFinesse(écran, départ) → { valeur, image(durée en s) → nouvelle valeur, ou null si rien ne change }
const PAS = .25, IMAGES = 45, LENT = 1 / 47, FLUIDE = 1 / 56, PATIENCE = 4; // PATIENCE : lots fluides avant d'essayer plus fin

export function creerFinesse(ecran, depart = 0) {
  const haut = Math.min(ecran, 3), bas = Math.min(ecran, 2);
  let plafond = haut, valeur = Math.min(haut, Math.max(bas, depart || haut)), somme = 0, n = 0, bons = 0;
  return {
    get valeur() { return valeur; },
    image(duree) {
      if (duree > .25) { somme = n = 0; return null; } // chargement ou retour dans l'app
      somme += duree;
      if (++n < IMAGES) return null;
      const moyenne = somme / n; somme = n = 0;
      if (moyenne > LENT && valeur > bas) {
        plafond = Math.max(bas, valeur - PAS); bons = 0; // ce niveau ne tient pas : on n'y revient plus
        return valeur = plafond;
      }
      bons = moyenne < FLUIDE ? bons + 1 : 0;
      if (bons >= PATIENCE && valeur < plafond) { bons = 0; return valeur = Math.min(plafond, valeur + PAS); }
      return null;
    },
  };
}
// Le coût d'une image suit sa surface : un grand cadre (animal agrandi) et un petit (accueil) ont chacun leur finesse.
// Retenue d'une ouverture à l'autre : pas de saccades le temps de la retrouver.
export const cadre = (l, h) => (l * h > 220_000 ? "grand" : "petit");
// La toute première fois : un départ prudent, puis elle monte si l'appareil suit (l'inverse saccadait plusieurs secondes).
const DEPART = { petit: 2.5, grand: 2.25, podium: 2.5 };
export const finesseRetenue = c => { try { return Number(localStorage.getItem(`finesse_${c}`)) || DEPART[c]; } catch { return DEPART[c]; } };
export const retenirFinesse = (c, v) => { try { localStorage.setItem(`finesse_${c}`, String(v)); } catch { /* navigation privée */ } };
