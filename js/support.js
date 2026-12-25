// ============================================================
//  Sur quoi tourne Capy. supportDe : ce que l'app note d'une visite (src/lib/usage.ts, seulement après un oui) ;
//  nomSupport : le nom qu'en tire Capy tracking. Apple ne dit jamais quel iPhone c'est : on garde la taille de son écran,
//  que plusieurs modèles partagent, et le nom est un groupe. Pur, testé par tests/support.test.mjs.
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

// Taille en points, densité → les modèles qui la partagent (vérifié en décembre 2026). Nouvel iPhone : l'ajouter ici.
const IPHONES = {
  "320x568@2": "SE (2016)", "375x667@2": "7, 8 ou SE", "414x736@3": "7 Plus ou 8 Plus", "375x812@3": "X, XS, 11 Pro ou mini",
  "414x896@2": "XR ou 11", "414x896@3": "XS Max ou 11 Pro Max", "390x844@3": "12, 13, 14, 16e ou 17e", "428x926@3": "12 ou 13 Pro Max, ou 14 Plus",
  "393x852@3": "14 Pro, 15, 15 Pro ou 16", "430x932@3": "14 ou 15 Pro Max, 15 ou 16 Plus", "402x874@3": "16 Pro, 17, 17 Pro ou 18 Pro",
  "440x956@3": "16, 17 ou 18 Pro Max", "420x912@3": "Air",
};
// Les Galaxy : SM-S921… = S24 (90 = S22, 91 = S23, 92 = S24, 93 = S25) ; SM-A546… = A54, le dernier chiffre 7 = « s »
function galaxy(m) {
  const s = /^SM-S9([0-3])([168])/.exec(m), a = /^SM-A(\d\d)([4-7])/.exec(m);
  if (s) return `Galaxy S${22 + Number(s[1])}${{ 1: "", 6: "+", 8: " Ultra" }[s[2]]}`;
  return a ? `Galaxy A${a[1]}${a[2] === "7" ? "s" : ""}` : null;
}

/** Le nom de l'appareil d'une visite ; sorte : iPhone, iPad, Android ou ordinateur. null : pas noté. */
export function nomSupport({ telephone, ecran, modele } = {}) {
  if (!telephone) return null;
  const nom = telephone === "ordinateur" ? "Ordinateur" : telephone === "iPhone" ? `iPhone ${IPHONES[ecran] ?? ""}`.trim()
    : telephone === "Android" && modele ? galaxy(modele) ?? (/^SM-/.test(modele) ? `Samsung ${modele}` : /^\d/.test(modele) ? `Android ${modele}` : modele) : telephone;
  return { sorte: telephone, nom };
}
