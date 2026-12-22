// La finesse de l'image (points dessinés par pixel) s'adapte à l'appareil : la plus haute qui reste fluide.
// Jamais sous 2 : en dessous, les animaux devenaient flous (iPhone de Glady, 22/12/2026).
// creerFinesse(écran, départ) → { valeur, image(durée en s) → nouvelle valeur, ou null si rien ne change }
const PAS = .25, IMAGES = 45, LENT = 1 / 47, FLUIDE = 1 / 56;
const PATIENCE = 4;   // lots fluides avant d'essayer plus fin
const RETENTE = 60;   // lots fluides (~45 s) avant de retenter un niveau qui saccadait

export function creerFinesse(ecran, depart = 0) {
  const haut = Math.min(ecran, 3), bas = Math.min(ecran, 2);
  let plafond = haut, valeur = Math.min(haut, Math.max(bas, depart || haut)), lot = [], bons = 0, lents = 0, calme = 0;
  return {
    get valeur() { return valeur; },
    image(duree) {
      if (duree > .25) { lot = []; return null; } // chargement ou retour dans l'app
      lot.push(duree);
      if (lot.length < IMAGES) return null;
      const typique = lot.sort((a, b) => a - b)[IMAGES >> 1]; lot = []; // l'image du milieu : quelques accrocs ne comptent pas
      lents = typique > LENT ? lents + 1 : 0;
      bons = typique < FLUIDE ? bons + 1 : 0;
      calme = bons ? calme + 1 : 0;
      if (lents >= 2 && valeur > bas) {
        plafond = Math.max(bas, valeur - PAS); lents = 0;
        return valeur = plafond;
      }
      if (calme >= RETENTE) { calme = 0; plafond = haut; }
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
