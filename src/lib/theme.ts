// Thèmes de couleur (menu → Thème). Les couleurs vivent dans src/styles/global.css
// (html[data-theme=…]) ; ici seulement le choix, mémorisé dans localStorage.theme.
// Un thème ne teinte que le papier et l'encre principale : les formes restent. « carnet » = le thème par défaut, affiché « Falaise ».

import { APPARENCES, choixDe, estSombre } from '../../js/apparence.js'

export { APPARENCES }
export type Apparence = typeof APPARENCES[number]

export const THEMES = ['carnet', 'rose', 'corail'] as const
export type Theme = typeof THEMES[number]

// Couleur de la barre du navigateur / de l'iPhone = le papier du thème (même valeur que --paper) : [clair, sombre]
const BAR: Record<Theme, [string, string]> = {
  carnet: ['#f7f6f3', '#111a27'], rose: ['#fde8ea', '#21121a'], corail: ['#fdf1ea', '#1b1618'],
}

export function getTheme(): Theme {
  try {
    const v = localStorage.getItem('theme')
    return (THEMES as readonly string[]).includes(v ?? '') ? v as Theme : 'carnet'
  } catch { return 'carnet' }
}

// Clair, sombre, ou comme le téléphone (js/apparence.js) ; « apparence » et pas « theme » : l'adresse est partagée avec d'autres apps
const telephone = matchMedia('(prefers-color-scheme: dark)')
export function getApparence(): Apparence {
  try { return choixDe(localStorage.getItem('apparence')) } catch { return 'auto' }
}
export function setApparence(a: Apparence) {
  try { localStorage.setItem('apparence', a) } catch { /* navigation privée */ }
  applyTheme(getTheme(), a)
}
/** Le téléphone passe en sombre ou en clair pendant que Capy est ouverte : elle suit (sauf si on a choisi) */
export const suisTelephone = () => telephone.addEventListener('change', () => applyTheme(getTheme()))

export function applyTheme(theme: Theme, apparence = getApparence()) {
  const root = document.documentElement
  const sombre = estSombre(apparence, telephone.matches)
  if (sombre) root.dataset.mode = 'sombre'
  else delete root.dataset.mode
  if (theme === 'carnet') delete root.dataset.theme
  else root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme][sombre ? 1 : 0])
  // Icône de l'app aux couleurs du thème (fichiers : tools/icons.mjs). L'iPhone la copie au moment
  // de « Sur l'écran d'accueil » : une icône déjà posée ne change plus.
  const link = (rel: string, file: string) =>
    document.querySelector(`link[rel="${rel}"]`)?.setAttribute('href', import.meta.env.BASE_URL + file)
  link('apple-touch-icon', `icons/${theme}-180.png`)
  link('icon', `icons/${theme}-192.png`)
  link('manifest', theme === 'carnet' ? 'manifest.json' : `manifest-${theme}.json`)
}

export function setTheme(theme: Theme) {
  try { localStorage.setItem('theme', theme) } catch { /* navigation privée */ }
  applyTheme(theme)
}
