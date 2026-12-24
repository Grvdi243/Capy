// ============================================================
//  Le résultat d'une séance n'est jamais perdu : gardé sur l'appareil AVANT l'envoi, effacé une fois arrivé.
//  Réseau coupé : il repart avec « Réessayer », au retour du réseau, ou à l'ouverture suivante de l'app.
//  Une leçon s'envoie en deux temps (progression, puis pièces) ; `fait` retient que la progression est passée.
//  Limite acceptée : si la réponse se perd après le paiement, un renvoi plus de 20 s après paie une seconde fois.
//  Pur (tout est injecté) ; branché par src/lib/resultats.ts, testé par tests/resultats.test.mjs.
// ============================================================
const CLE = "resultats";
const PAYE = "resultats_paye"; // heure du dernier paiement
const AGE_MAX = 14 * 864e5;
const ENTRE_DEUX = 21_000; // le serveur ne paie qu'une séance toutes les 20 s, et refuse les autres en silence

/**
 * @typedef {{ id: string, lesson: string, good: number, total: number, paie: number, erreurs?: boolean }} Resultat  lesson '' : une révision ; erreurs : on a revu ses erreurs
 * @typedef {{ progres?: (r: Resultat, liste: any) => void, paye?: (r: Resultat, etat: any) => void, refuse?: (r: Resultat, e: unknown) => void }} Suites
 * @param {{ memoire: { getItem: (k: string) => string | null, setItem: (k: string, v: string) => void },
 *   completeLesson: (id: string, good: number, total: number) => Promise<any>, feed: (n: number, r: Resultat) => Promise<any>,
 *   qui: () => Promise<string | null>, attendre: (ms: number) => Promise<unknown>, maintenant: () => number }} o
 */
export function createEnvoi({ memoire, completeLesson, feed, qui, attendre, maintenant }) {
  /** @type {(Resultat & { user: string | null, at: number, fait?: boolean })[]} */
  let file = [];
  try {
    const lu = JSON.parse(memoire.getItem(CLE) || "[]");
    if (Array.isArray(lu)) file = lu.filter(r => r?.id && maintenant() - r.at < AGE_MAX);
  } catch { /* illisible : on repart de rien */ }
  const ecrire = () => { try { memoire.setItem(CLE, JSON.stringify(file)); } catch { /* stockage plein ou privé : gardé jusqu'à la fermeture */ } };
  const oter = r => { file = file.filter(x => x !== r); ecrire(); };

  let paye = -Infinity;
  try { paye = Number(memoire.getItem(PAYE)) || -Infinity; } catch { /* rien */ }
  /** @param {Suites} suites */
  async function vider(suites) {
    const moi = await qui();
    if (!moi) throw new Error("pas de session");
    let r;
    while ((r = file.find(x => x.user === moi))) {
      try {
        if (r.lesson && !r.fait) {
          const liste = await completeLesson(r.lesson, r.good, r.total);
          r.fait = true; ecrire();
          suites.progres?.(r, liste);
        }
        if (r.paie > 0) {
          const reste = Math.min(ENTRE_DEUX, paye + ENTRE_DEUX - maintenant());
          if (reste > 0) await attendre(reste);
          const etat = await feed(r.paie, r);
          paye = maintenant();
          try { memoire.setItem(PAYE, String(paye)); } catch { /* rien */ }
          oter(r);
          suites.paye?.(r, etat);
        } else oter(r);
      } catch (e) {
        if (/** @type {any} */ (e)?.code !== "P0001") throw e; // coupure : gardé, on réessaiera
        oter(r); // refusé par une règle du serveur : le renvoyer ne changerait rien
        suites.refuse?.(r, e);
      }
    }
  }

  /** @type {Promise<void> | null} */
  let enCours = null;
  return {
    /** @param {Resultat} r */
    async garder(r) { file.push({ ...r, user: await qui(), at: maintenant() }); ecrire(); },
    /** Un seul envoi à la fois : un second appel attend le premier, puis envoie ce qui resterait. @param {Suites} [suites] @returns {Promise<void>} */
    envoyer(suites = {}) {
      if (enCours) return enCours.then(() => this.envoyer(suites));
      return (enCours = vider(suites).finally(() => { enCours = null; }));
    },
  };
}
