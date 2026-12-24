// Le résultat d'une séance, gardé sur l'appareil jusqu'à ce que le serveur l'ait reçu (js/resultats.js).
import { createEnvoi } from '../../js/resultats.js'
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

let n = 0
export const nouvelId = () => `${Date.now().toString(36)}-${++n}` // pas crypto.randomUUID : absent hors https (essais sur le Wi-Fi)
