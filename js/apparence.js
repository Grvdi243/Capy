// ============================================================
//  Clair ou sombre (menu → Thème, src/lib/theme.ts). « auto », par défaut : comme le téléphone, et l'app le suit
//  s'il change. Le petit script d'index.html applique la même règle avant le premier affichage : changer les deux.
//  Testé par tests/apparence.test.mjs.
// ============================================================
export const APPARENCES = /** @type {const} */ (["auto", "clair", "sombre"]);

/** Le choix gardé sur l'appareil ; rien, ou autre chose : auto. @param {string | null} garde */
export const choixDe = garde => APPARENCES.find(a => a === garde) ?? "auto";

/** @param {typeof APPARENCES[number]} choix @param {boolean} telephoneSombre */
export const estSombre = (choix, telephoneSombre) => choix === "sombre" || (choix === "auto" && telephoneSombre);
