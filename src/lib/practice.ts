// L'ancienne mémoire de la révision, par texte, sur cet appareil : quand chaque phrase a été vue et combien
// d'erreurs restaient. Plus rien ne l'écrit (la mémoire des phrases la remplace, src/lib/memoire.ts) ; elle
// est lue pour l'amorçage, qui met en tête les phrases ratées.
type Practice = Record<string, { s: number; m: number }>
const key = (learning: string) => `practice_${learning}`

export function loadPractice(learning: string): Practice {
  try { return JSON.parse(localStorage.getItem(key(learning)) || '{}') as Practice } catch { return {} }
}
