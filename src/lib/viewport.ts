// Hauteur réelle de l'app installée sur l'écran d'accueil d'un iPhone.
// Bug d'iOS (barre d'état « black-translucent » + viewport-fit=cover) : en mode app, la page (100 %,
// 100dvh, position: fixed + bottom: 0) peut s'arrêter avant le bas de l'écran, d'une bande de la
// hauteur de l'encoche (menu coupé sous « Se déconnecter », 18/12/2026). Installée, l'app couvre
// tout l'écran : sa hauteur est celle de l'écran. On la pose dans --app-h, que global.css et les
// couches plein écran utilisent (sinon : 100 % / 100dvh, comme avant). Rien sur iPad (fenêtres
// redimensionnables), dans Safari ni sur ordinateur.
const isIphone = () => /iPhone|iPod/.test(navigator.userAgent)
const standalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function fixAppHeight() {
  if (!isIphone() || !standalone()) return
  const set = () => {
    const portrait = matchMedia('(orientation: portrait)').matches
    const h = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
    document.documentElement.style.setProperty('--app-h', `${h}px`)
  }
  set()
  addEventListener('resize', set)
  addEventListener('orientationchange', set)
}
