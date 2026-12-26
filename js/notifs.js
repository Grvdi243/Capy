// Proposer les notifications sur l'accueil (branché par src/lib/push.ts). Pur, testé (tests/notifs.test.mjs).
// Le choix vit sur l'appareil : une icône supprimée puis remise l'efface, et l'app ne sonnait plus sans le dire.

export const REPOSE = 3 * 24 * 3600_000; // « Plus tard » : pas avant 3 jours

/**
 * possible : ce navigateur sait les recevoir ici (sur iPhone : Capy ouverte depuis son icône) ;
 * permission : Notification.permission ; choix : '1' allumées, '0' coupées exprès, null jamais choisi sur cet appareil ;
 * plusTard : quand on a répondu « Plus tard » (ms, 0 : jamais) ; lecon : il a fait une leçon. Avant, il n'a pas encore de raison
 * de dire oui (Glady, 26/12/2026).
 */
export function proposeNotifs({ possible, permission, choix, plusTard, lecon, maintenant }) {
  if (!lecon) return false;
  if (!possible || permission === "denied" || choix === "0") return false; // refusées : seul le téléphone peut les rouvrir (le menu l'explique)
  if (choix === "1" && permission === "granted") return false;
  return !plusTard || maintenant - plusTard >= REPOSE || plusTard > maintenant;
}
