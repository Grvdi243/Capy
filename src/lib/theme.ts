// Thèmes de couleur (menu → Thème). Les couleurs vivent dans src/styles/global.css
// (html[data-theme=…]) ; ici seulement le choix, mémorisé dans localStorage.theme.
// Un thème ne teinte que le papier et l'encre principale : la D.A. du carnet reste.

export const THEMES = ['carnet', 'rose', 'ciel', 'turquoise', 'sombre'] as const
export type Theme = typeof THEMES[number]

// Couleur de la barre du navigateur / de l'iPhone = le papier du thème (même valeur que --paper)
const BAR: Record<Theme, string> = {
  carnet: '#f4ecdc', rose: '#f7e5e3', ciel: '#e5eef3', turquoise: '#e3f0ea', sombre: '#1b211d',
}

export function getTheme(): Theme {
  try {
    const v = localStorage.getItem('theme')
    return (THEMES as readonly string[]).includes(v ?? '') ? v as Theme : 'carnet'
  } catch { return 'carnet' }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'carnet') delete root.dataset.theme
  else root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme])
}

export function setTheme(theme: Theme) {
  try { localStorage.setItem('theme', theme) } catch { /* navigation privée */ }
  applyTheme(theme)
}
