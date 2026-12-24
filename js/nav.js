// Dans quel sens glisse l'écran : 1 on avance (il entre par la droite), -1 on revient (par la gauche).
// Une vue (src/app/context.tsx, View) est plus ou moins loin de l'accueil (null).
const LOIN = { lesson: 1, games: 1, spy: 1, amenager: 1, invite: 1, savoir: 1, quiz: 2, shop: 2, duel: 2, end: 3 };
// Une leçon du carnet est un pas plus loin que le carnet
export const depthOf = view => (view ? (LOIN[view.kind] ?? 1) + (view.kind === "savoir" && view.lesson ? 1 : 0) : 0);

/** @returns {1 | -1} */
export function directionOf(de, vers) {
  if (vers && vers === de?.from) return -1; // la page d'où l'on venait
  if (de?.kind === "end" && vers) return 1; // après une leçon, on continue : ce n'est pas un retour
  return depthOf(vers) < depthOf(de) ? -1 : 1;
}

/** Où ramènent Retour, la croix et « Terminer » : la page d'où l'on vient (`from`, une vue entière), sinon l'accueil (null).
 *  Une vue ouverte depuis une autre page que l'accueil doit donc toujours recevoir son `from`. */
export const precedente = view => view?.from ?? null;
