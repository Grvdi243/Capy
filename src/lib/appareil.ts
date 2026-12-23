// Sur quoi tourne Capy
import { estAndroid } from '../../js/installer.js'

export const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isAndroid = () => estAndroid(navigator.userAgent, matchMedia('(pointer: coarse)').matches)
// Ouverte depuis son icône, sur l'écran d'accueil
export const standalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
