// ============================================================
//  Compte supprimé : ce que l'appareil doit oublier (src/lib/compte.ts). Pas tout : l'adresse grvdi243.github.io est
//  partagée avec d'autres apps, un autre compte a pu jouer ici, et le thème ou le volume sont à l'appareil.
//  Une nouvelle clé qui parle de la personne : son identifiant dans le nom, ou une ligne ici. Testé par tests/compte.test.mjs.
// ============================================================
const PERSO = /^(pending_profile|inscription|age_vu|dernier_animal|lettres_posees|lettre_brouillon|name_later|notify|notify_later|speech_ok|speech_off_until|ecoute_off_until|spy_look|carnet|carnet_arrets|resultats_paye)$|^(quiz|practice|duel_seen|folie)_/;

/**
 * @param {Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">} memoire
 * @param {string | null} user
 */
export function oublie(memoire, user) {
  const cles = Array.from({ length: memoire.length }, (_, i) => memoire.key(i) ?? "");
  for (const cle of cles) if (PERSO.test(cle) || (user && cle.includes(user))) memoire.removeItem(cle);
  // Les séances pas encore envoyées : une seule liste pour tous les comptes
  try {
    const file = JSON.parse(memoire.getItem("resultats") ?? "null");
    if (Array.isArray(file)) memoire.setItem("resultats", JSON.stringify(file.filter(r => r?.user !== user)));
  } catch { memoire.removeItem("resultats"); }
}
