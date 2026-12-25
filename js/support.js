// ============================================================
//  Sur quoi tourne Capy : ce que l'app note d'une visite (src/lib/usage.ts, seulement après un oui). Apple ne dit jamais
//  quel iPhone c'est : on garde la taille de son écran, que plusieurs modèles partagent. Pur, testé par tests/support.test.mjs.
// ============================================================
import { estAndroid } from "./installer.js";

/** @param {{ ua: string, plateforme: string, touches: number, doigt: boolean, largeur: number, hauteur: number, densite: number, modele?: unknown }} o
 *  touches : navigator.maxTouchPoints ; doigt : l'écran se touche ; modele : celui que donne le navigateur (Android)
 *  @returns {{ telephone: string, ecran?: string, modele?: string }} */
export function supportDe({ ua, plateforme, touches, doigt, largeur, hauteur, densite, modele }) {
  const apple = /iPhone|iPod/.test(ua) ? "iPhone" : /iPad/.test(ua) || (plateforme === "MacIntel" && touches > 1) ? "iPad" : null; // un iPad se dit Mac
  if (apple) return { telephone: apple, ecran: `${Math.min(largeur, hauteur)}x${Math.max(largeur, hauteur)}@${densite}` };
  if (!estAndroid(ua, doigt)) return { telephone: "ordinateur" };
  const m = typeof modele === "string" ? modele.trim().slice(0, 40) : "";
  return { telephone: "Android", ...(m.length > 1 && { modele: m }) }; // « K » : Chrome cache le modèle
}
