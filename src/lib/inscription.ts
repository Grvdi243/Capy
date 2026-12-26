// L'inscription en cours, sur cet appareil, et la création du compte (règles : js/inscription.js, testées).
import { aFaire, cle, cleDepart, creeCompte as cree, ecrit, envoieDepart, leDepart, lis } from '../../js/inscription.js'
import { COMPAGNONS } from '../../js/compagnons.js'
import { api, sessionUserId, signIn, signUp } from './supabase'
import type { GameState } from './types'

export type Inscription = import('../../js/inscription.js').Inscription
export type Reponses = import('../../js/inscription.js').Reponses
export type Fin = 'ok' | 'deja' | 'connu' | 'adresse' | 'faible' | 'mail'

/** L'inscription gardée ici, ou null. compte : celui qui est connecté (rien : pas encore de compte). */
export function reprend(compte: string | null): Inscription | null {
  const ins = lis(localStorage.getItem(cle(compte)), Date.now(), Boolean(compte))
  if (ins) return ins
  localStorage.removeItem(cle(compte)) // périmée ou abîmée
  // Connecté, mais la page s'est arrêtée juste avant de ranger les réponses sous son nom
  const seule = compte ? lis(localStorage.getItem(cle(null)), Date.now(), false) : null
  return seule?.etape === 'secret' ? seule : null
}
export const garde = (ins: Inscription, compte: string | null) => { try { localStorage.setItem(cle(compte), ecrit(ins)) } catch { /* stockage plein : elle continue, sans reprise */ } }
export const oublie = (compte: string | null) => { localStorage.removeItem(cle(null)); if (compte) localStorage.removeItem(cle(compte)) }

/** La leçon où commencer, gardée ici jusqu'à ce que le serveur l'ait reçue. */
export async function gardeDepart(compte: string, lecon: string) {
  try { localStorage.setItem(cleDepart(compte), lecon) } catch { await api.poseDepart(lecon).catch(() => {}) } // stockage plein
}
/** Celle de ce compte : envoyée si elle attendait encore, sinon relue ; réseau coupé, la dernière connue. */
export async function monDepart() {
  const u = await sessionUserId()
  return u ? leDepart(localStorage, u, api.poseDepart, api.monDepart) : null
}
/** Encore à envoyer ? Avant tout résultat : une leçon réussie la ferait refuser. */
export async function envoieLeDepart() { const u = await sessionUserId(); if (u) await envoieDepart(localStorage, u, api.poseDepart) }

/** Crée ou finit le compte (rejouable) ; range : appelé dès qu'on connaît son identifiant. */
export async function creeCompte(rep: Reponses, motDePasse: string, range: (id: string) => void): Promise<{ fin: Fin; etat?: GameState }> {
  const r = await cree(rep, motDePasse, {
    session: sessionUserId,
    inscrit: async (email: string, mdp: string) => ((await signUp(email, mdp)) ? sessionUserId() : null),
    connecte: async (email: string, mdp: string) => { await signIn(email, mdp); return sessionUserId() },
    range,
    etat: api.state,
    register: api.register,
    choose_pet: (look: string) => api.choosePet((COMPAGNONS as Record<string, { species: string }>)[look].species, look),
    name_pet: api.namePet,
  })
  return r as { fin: Fin; etat?: GameState }
}
export { aFaire }
