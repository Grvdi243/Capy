// ============================================================
//  Le carnet de bord : pourquoi l'iPhone arrête-t-il la page ? (23/12/2026 : rechargements en pleine utilisation,
//  sans rapport dans l'iPhone.) Capy écrit toutes les 2 s sur l'appareil où elle en est ; à l'ouverture suivante, si la
//  dernière page était à l'écran et n'a pas eu le temps de dire au revoir, c'est un arrêt brutal : il est gardé, puis
//  envoyé (src/lib/carnet.ts, RPC note_stop, migration 039). Rien de personnel : l'écran ouvert, le coup de folie,
//  des durées, le dernier message d'erreur.
//  Logique pure, testée par tests/carnet.test.mjs.
// ============================================================
const PAGE = "carnet", ARRETS = "carnet_arrets", GARDES = 5;

const lis = (memoire, cle) => { try { return JSON.parse(memoire.getItem(cle) ?? "null"); } catch { return null; } };
const ecris = (memoire, cle, v) => { try { memoire.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée, mémoire pleine */ } };

/** Les arrêts brutaux pas encore envoyés, du plus ancien au plus récent. */
export function arretsEnAttente(memoire) { const l = lis(memoire, ARRETS); return Array.isArray(l) ? l : []; }
/** Les n premiers sont envoyés. */
export function oublieArrets(memoire, n) { ecris(memoire, ARRETS, arretsEnAttente(memoire).slice(n)); }

/**
 * @param {{ memoire: Pick<Storage, "getItem" | "setItem">, maintenant: () => number, version: string, retour: string }} o
 *   retour : comment la page est arrivée (PerformanceNavigationTiming.type) ; WebKit rouvre une page tuée comme un « back_forward »
 */
export function ouvreCarnet({ memoire, maintenant, version, retour }) {
  const avant = lis(memoire, PAGE);
  if (avant?.visible && !avant.ferme) {
    const s = ms => Math.round(ms / 1000);
    ecris(memoire, ARRETS, [...arretsEnAttente(memoire), {
      version: avant.version, duree: s(avant.t - avant.debut), ecart: s(maintenant() - avant.t), vue: avant.vue, folie: avant.folie,
      blocage: avant.blocage, images_perdues: avant.images_perdues, erreur: avant.erreur, retour,
    }].slice(-GARDES));
  }
  const page = { version, debut: maintenant(), t: maintenant(), visible: true, ferme: false, vue: null, folie: null, blocage: 0, images_perdues: 0, erreur: null };
  const garde = () => { page.t = maintenant(); ecris(memoire, PAGE, page); };
  garde();
  return {
    /** Ce qui change : { vue } l'écran, { folie } le coup de folie en cours, { erreur }. */
    note(champs) { Object.assign(page, champs); garde(); },
    /** Toujours là ; retard : de combien ce battement est en retard (ms), donc combien de temps l'app est restée figée. */
    bat(retard) { if (!page.visible || page.ferme) return; page.blocage = Math.max(page.blocage, Math.round(retard)); garde(); },
    perd() { page.images_perdues++; garde(); }, // la carte graphique a lâché une scène 3D
    visible(on) { page.visible = on; if (on) page.ferme = false; garde(); },
    ferme() { page.ferme = true; garde(); },
  };
}

// Le carnet de cette page, pour qui n'est pas dans React (js/folies.js)
let courant = null;
export const setCarnet = c => { courant = c; };
export const noter = champs => courant?.note(champs);
