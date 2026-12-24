// Thèmes de couleur (menu → Thème). Les couleurs vivent dans src/styles/global.css
// (html[data-theme=…]) ; ici seulement le choix, mémorisé dans localStorage.theme.
// Un thème ne teinte que le papier et l'encre principale : les formes restent. « carnet » = le thème par défaut, affiché « Falaise ».

export const THEMES = ['carnet', 'rose', 'corail'] as const
export type Theme = typeof THEMES[number]

// Couleur de la barre du navigateur / de l'iPhone = le papier du thème (même valeur que --paper)
const BAR: Record<Theme, string> = {
  carnet: '#f7f6f3', rose: '#fde8ea', corail: '#fdf1ea',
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
