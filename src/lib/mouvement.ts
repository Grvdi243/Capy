// La courbe des mouvements de l'interface : la même que --ease-out (global.css). Vif au départ, doux à l'arrivée.
// Jamais « easeIn » : il démarre lentement, au moment précis où on regarde.
export const EASE_OUT = [.2, .8, .2, 1] as const

// « La tresse » : la jauge démarre à 56 % du geste, pendant l'arrivée des derniers cœurs.
export const TRESSE_MS = 1050
export const CONTACT_MS = Math.round(TRESSE_MS * .56)
export const GAIN_MS = TRESSE_MS - CONTACT_MS

// Mesurer le texte lui-même, même dans une ligne qui prend toute la largeur.
export function repereTexte(el?: HTMLElement | null, limite?: HTMLElement | null) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const texte = document.createRange()
  texte.selectNodeContents(el)
  const r = texte.getBoundingClientRect(), zone = limite?.getBoundingClientRect()
  if (!r.width || (zone && (r.top < zone.top || r.bottom > zone.bottom))) return
  return { x: r.left, y: r.top + r.height / 2, hauteur: r.height, taille: parseFloat(getComputedStyle(el).fontSize) }
}
export type Repere = NonNullable<ReturnType<typeof repereTexte>>

// Le fond s'ouvre autour du texte. Le contenu suit le même trajet jusqu'à sa place définitive.
export function ouvreFiche(depart: Repere, fond: HTMLElement, contenu: HTMLElement, titre: HTMLElement, duree: number, termine?: () => void) {
  const fin = repereTexte(titre)
  if (!fin) { termine?.(); return }
  const cadre = fond.getBoundingClientRect(), boite = titre.getBoundingClientRect()
  const haut = Math.max(0, depart.y - cadre.top - depart.hauteur / 2 - 16)
  const bas = Math.max(0, cadre.bottom - depart.y - depart.hauteur / 2 - 16)
  const temps = { duration: duree, easing: 'cubic-bezier(.24,.74,.18,1)' }
  const origine = `${fin.x - boite.left}px ${fin.y - boite.top}px`
  const ouverture = fond.animate([
    { clipPath: `inset(${haut}px 0 ${bas}px round 22px)` },
    { clipPath: 'inset(0px 0 0px round 0px)' },
  ], temps)
  ouverture.onfinish = termine ?? null
  const page = contenu.animate([{ translate: `${depart.x - fin.x}px ${depart.y - fin.y}px` }, { translate: '0 0' }], temps)
  const mot = titre.animate([
    { transformOrigin: origine, transform: `scale(${depart.taille / fin.taille})` },
    { transformOrigin: origine, transform: 'scale(1)' },
  ], temps)
  return () => { ouverture.cancel(); page.cancel(); mot.cancel() }
}
