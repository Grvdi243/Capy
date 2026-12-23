// La touche (ou le geste) Retour d'Android. Chaque chose qu'on peut fermer s'annonce avec ajoute() ;
// Retour ferme celle du dessus, une seule à la fois. Rien d'annoncé : Android quitte l'app.
// Par CloseWatcher (fait pour cette touche, Échap sur ordinateur) et non par l'historique : l'adresse sert
// déjà au lien « mot de passe oublié », et le geste de bord de l'iPhone garde son sens.
// Spec : docs/superpowers/specs/2026-12-23-android-design.md

// Qui passe devant : une fiche ou le menu, puis un état de l'écran (Aménager, étape d'inscription, duel), puis la vue
export const VUE = 0, ECRAN = 1, FICHE = 2;

export function createRetour(Watcher) {
  const pile = [];
  let guet = null;
  const revenir = () => {
    const haut = pile.reduce((a, b) => (!a || b.rang >= a.rang ? b : a), null);
    haut?.fn();
    return Boolean(haut);
  };
  // Un seul guetteur à la fois : Chrome regroupe ceux créés sans toucher de l'écran, et les fermerait ensemble
  const regle = () => {
    if (!Watcher) return;
    if (pile.length && !guet) {
      guet = new Watcher();
      guet.onclose = () => { guet = null; revenir(); regle(); };
    } else if (!pile.length && guet) { guet.destroy(); guet = null; }
  };
  return {
    revenir,
    /** fn : ce que Retour doit faire tant que c'est ouvert. Renvoie de quoi l'oublier. */
    ajoute(fn, rang) {
      const moi = { fn, rang };
      pile.push(moi); regle();
      return () => { const i = pile.indexOf(moi); if (i >= 0) { pile.splice(i, 1); regle(); } };
    },
  };
}
