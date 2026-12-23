// Le carnet de bord (js/carnet.js) branché sur la page ; les arrêts brutaux partent une fois connecté.
import { arretsEnAttente, noter, oublieArrets, ouvreCarnet, setCarnet } from '../../js/carnet.js'
import { api } from './supabase'
import { VERSION } from './version'

const BATTEMENT = 2000
export const noterVue = (vue: string) => noter({ vue })

export function initCarnet() {
  if (import.meta.env.DEV) return
  let memoire: Storage
  try { memoire = localStorage } catch { return }
  const [arrivee] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const carnet = ouvreCarnet({ memoire, maintenant: () => Date.now(), version: VERSION, retour: arrivee?.type ?? '' })
  setCarnet(carnet)
  if (document.hidden) carnet.visible(false)
  let attendu = performance.now() + BATTEMENT
  setInterval(() => { const ici = performance.now(); carnet.bat(Math.max(0, ici - attendu)); attendu = ici + BATTEMENT }, BATTEMENT)
  document.addEventListener('visibilitychange', () => { attendu = performance.now() + BATTEMENT; carnet.visible(!document.hidden) })
  window.addEventListener('pagehide', () => carnet.ferme())
  window.addEventListener('pageshow', e => { if (e.persisted) carnet.visible(true) })
  document.addEventListener('webglcontextlost', () => carnet.perd(), true)
  window.addEventListener('error', e => { if (e.message) carnet.note({ erreur: e.message.slice(0, 200) }) })
  window.addEventListener('unhandledrejection', e => carnet.note({ erreur: String((e.reason as Error)?.message ?? e.reason).slice(0, 200) }))
}

// Sans la migration 039, l'envoi échoue en silence : les arrêts attendent sur l'appareil
let envoi = false
export async function envoieArrets() {
  if (import.meta.env.DEV || envoi) return
  envoi = true
  try {
    const appareil = { ua: navigator.userAgent.slice(0, 160), points: devicePixelRatio, installee: matchMedia('(display-mode: standalone)').matches }
    for (const a of arretsEnAttente(localStorage)) { await api.noteStop({ ...a, ...appareil }); oublieArrets(localStorage, 1) }
  } catch { /* hors ligne, ou base pas à jour : à la prochaine ouverture */ } finally { envoi = false }
}
