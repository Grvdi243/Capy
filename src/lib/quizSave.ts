// Une leçon (ou une révision) quittée en cours reprend là où on s'était arrêté.
// Le déroulé (file d'exercices, position, premiers essais) est gardé sur cet appareil
// (localStorage) à chaque exercice ; la note et les pièces restent calculées à la fin par le serveur.
// id = id de la leçon, 'review' (la révision) ou 'review:<leçon>' (une leçon refaite), une place pour chacune des trois ; un déroulé
// trop vieux (7 jours ; une révision : la veille), fini ou dont le contenu a changé est ignoré.
import { runFits, runFresh } from '../../js/course.js'

const key = (learning: string, id: string) => `quiz_${learning}_${id === 'review' ? 'review' : id.startsWith('review:') ? 'refaite' : 'lesson'}`
interface Saved<R> { id: string; at: number; run: R }

export function loadRun<R>(learning: string, id: string, course: unknown): R | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key(learning, id)) || 'null') as Saved<R> | null
    if (!saved || saved.id !== id || !runFresh(id, saved.at, Date.now()) || !runFits(saved.run, course)) return null
    return saved.run
  } catch { return null }
}
export function saveRun<R>(learning: string, id: string, run: R) {
  try { localStorage.setItem(key(learning, id), JSON.stringify({ id, at: Date.now(), run })) } catch { /* stockage plein ou privé : tant pis */ }
}
export function clearRun(learning: string, id: string) {
  try { localStorage.removeItem(key(learning, id)) } catch { /* rien */ }
}
