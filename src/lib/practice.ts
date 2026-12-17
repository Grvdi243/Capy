// Mémoire de la révision mélangée (js/course.js buildReview) : quand chaque phrase a été vue,
// et combien d'erreurs restent à rattraper. Sur cet appareil seulement (localStorage) : la priorité
// des phrases est approximative d'un appareil à l'autre, rien n'est perdu (progression et pièces : serveur).
type Memory = Record<string, { s: number; m: number }>
const key = (learning: string) => `practice_${learning}`

export function loadPractice(learning: string): Memory {
  try { return JSON.parse(localStorage.getItem(key(learning)) || '{}') as Memory } catch { return {} }
}
export function savePractice(learning: string, memory: Memory) {
  try { localStorage.setItem(key(learning), JSON.stringify(memory)) } catch { /* stockage plein ou privé : tant pis */ }
}
