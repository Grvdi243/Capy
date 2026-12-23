// L'app à jour (js/version.js) : vérifiée à l'ouverture et à chaque retour au premier plan.
import { mettreAJour } from '../../js/version.js'

declare const __VERSION__: string
export const VERSION = typeof __VERSION__ === 'undefined' ? 'dev' : __VERSION__ // absent des serveurs d'aperçu

// Rien n'est coupé : ni une leçon, un duel ou un essayage (signalé par le contexte), ni une saisie en cours
let occupe = false
export const setOccupe = (on: boolean) => { occupe = on }
const libre = () => !occupe && !document.hidden && !document.activeElement?.matches('input, textarea')

export function initVersion() {
  if (import.meta.env.DEV) return
  let memoire: Record<string, string>
  try { memoire = sessionStorage } catch { return } // sans mémoire, rien n'empêcherait une boucle
  delete memoire.page_reprise // l'app a démarré : index.html pourra de nouveau reprendre la page
  const verifier = () => { if (!document.hidden) void mettreAJour({ ici: VERSION, base: import.meta.env.BASE_URL, chercher: (url, o) => fetch(url, o), memoire, libre, recharger: () => location.reload() }) }
  verifier()
  document.addEventListener('visibilitychange', verifier)
}
