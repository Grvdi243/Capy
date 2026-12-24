// Le résultat d'une séance, gardé sur l'appareil jusqu'à ce que le serveur l'ait reçu (js/resultats.js).
import { createEnvoi } from '../../js/resultats.js'
import { leconDuJour, PASS_SCORE, scoreOn10 } from '../../js/course.js'
import { api, sessionUserId } from './supabase'

export interface Resultat { id: string; lesson: string; good: number; total: number; paie: number; erreurs?: boolean }

// Jeton à renouveler sans réseau : la session paraît vide, on se souvient de qui joue
let dernier: string | null = null
export const envoi = createEnvoi({
  memoire: { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) },
  completeLesson: api.completeLesson,
  feed: (n, r) => (r.erreurs ? api.feedErrors(n) : api.feed(n)),
  qui: async () => (dernier = await sessionUserId() ?? dernier),
  attendre: ms => new Promise(ok => setTimeout(ok, ms)),
  maintenant: () => Date.now(),
})
// Déconnecté : le prochain compte sur ce téléphone ne doit pas hériter de ce souvenir
export const oublieQui = () => { dernier = null }

// La leçon réussie aujourd'hui, notée sur l'appareil par compte (at : quand elle a été jouée, pas quand elle est partie)
const CLE_JOUR = 'lecon_du_jour_'
export function noteLecon(r: Resultat) {
  const { user, at } = r as Resultat & { user: string | null; at: number }
  if (!user || !r.lesson || scoreOn10(r) < PASS_SCORE) return
  noteJour(user, r.lesson, at)
}
export function noteJour(user: string, id: string, at: number) {
  try { localStorage.setItem(CLE_JOUR + user, JSON.stringify({ id, at })) } catch { /* stockage plein ou privé : la carte ne se calme pas, rien de grave */ }
}
export function leconFaite(user: string): string | null {
  try { return leconDuJour(JSON.parse(localStorage.getItem(CLE_JOUR + user) ?? 'null'), Date.now()) } catch { return null }
}

let n = 0
export const nouvelId = () => `${Date.now().toString(36)}-${++n}` // pas crypto.randomUUID : absent hors https (essais sur le Wi-Fi)
