// ============================================================
//  L'app se remet à jour toute seule. Pourquoi : quand l'iPhone tue la page (mémoire), il la recharge aussitôt depuis
//  sa mémoire, même périmée (WebKit, WebPageProxy::launchProcessForReload : « We allow stale content ») ; l'ancienne
//  version de Capy réapparaissait donc après un plantage (23/12/2026).
//  Chaque construction porte un numéro (vite.config.ts) : dans l'app, et en ligne dans version.json. Différents : on
//  reprend la page du réseau (cache: 'reload' remplace celle que l'appareil garde), puis on recharge.
//  Branché par src/lib/version.ts ; testé par tests/version.test.mjs.
// ============================================================
const ESSAYEE = "maj_essayee"; // la version déjà demandée : un seul rechargement pour chacune, jamais de boucle

/**
 * @param {{ ici: string, base: string, chercher: (url: string, o: RequestInit) => Promise<any>, memoire: Record<string, any>,
 *           libre: () => boolean, recharger: () => void }} o  libre : personne n'est dérangé (ni leçon, ni duel, ni saisie)
 * @returns {Promise<boolean>} vrai : la page se recharge
 */
export async function mettreAJour({ ici, base, chercher, memoire, libre, recharger }) {
  try {
    const r = await chercher(`${base}version.json`, { cache: "no-store" });
    const enLigne = r.ok ? (await r.json()).version : null;
    if (!enLigne || enLigne === ici || memoire[ESSAYEE] === enLigne || !libre()) return false;
    const page = await chercher(base, { cache: "reload" });
    if (!page.ok || !libre()) return false; // une leçon a pu commencer entre-temps
    memoire[ESSAYEE] = enLigne;
    recharger();
    return true;
  } catch { return false; } // hors ligne : on garde la version qui marche
}
