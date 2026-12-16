// ============================================================
//  Accès à Supabase : comptes + appels aux fonctions SQL (RPC).
//  Toute la logique du jeu (jauges, pièces, liaison, duel) est côté serveur
//  dans supabase/schema.sql ; ici on ne fait qu'appeler.
// ============================================================
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../config.js'
import type { GameState, LessonProgress } from './types'

// Constantes d'affichage : à garder alignées avec le SQL
export const PET_COOLDOWN_MS = 4000
export const COINS_PER_WORD = 2
export const FOOD_GAIN = 25   // une portion de croquettes : +25 ventre (eat)
export const FULL_BELLY = 90  // au-delà, il n'a plus faim (eat refuse)

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// true / false : connecté ou non. Lance une erreur si on ne peut pas le savoir (pas de réseau
// au moment de renouveler le jeton) : la session reste enregistrée, il faut réessayer,
// surtout pas afficher l'écran de connexion.
export async function hasSession() {
  const { data, error } = await supabase.auth.getSession()
  if (data.session) return true
  if (error && isAuthRetryableFetchError(error)) throw error
  return false
}

// Session vraiment terminée (jeton refusé par le serveur) : prévenir l'app
export function onSignedOut(fn: () => void) {
  const { data } = supabase.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT') fn() })
  return () => data.subscription.unsubscribe()
}

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  // Si la confirmation d'email est activée dans Supabase, il n'y a pas encore de session
  return Boolean(data.session)
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

// 'local' : seulement cet appareil (le défaut de Supabase, 'global', déconnecte aussi l'iPhone
// quand on se déconnecte sur l'ordinateur)
export async function signOut() {
  await supabase.auth.signOut({ scope: 'local' })
}

async function rpc<T = GameState>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

export const api = {
  state: () => rpc('get_state'),
  register: (name: string, learning: string) => rpc('register', { p_name: name, p_learning: learning }),
  createPair: () => rpc('create_pair'),
  joinPair: (code: string) => rpc('join_pair', { p_code: code }),
  choosePet: (species: string) => rpc('choose_pet', { p_species: species }),
  feed: (correct: number) => rpc('feed', { correct }),
  pet: () => rpc('pet'),
  eat: () => rpc('eat'),
  namePet: (name: string) => rpc('name_pet', { p_name: name }),
  buy: (item: string) => rpc('buy_item', { p_item: item }),
  placeItem: (item: string, x: number, z: number, rot: number) => rpc('place_item', { p_item: item, p_x: x, p_z: z, p_rot: rot }),
  progress: () => rpc<LessonProgress[]>('get_progress'),
  completeLesson: (lesson: string, good: number, total: number) =>
    rpc<LessonProgress[]>('complete_lesson', { p_lesson: lesson, p_good: good, p_total: total }),
  createDuel: (stake: number) => rpc('create_duel', { p_stake: stake }),
  acceptDuel: (id: string) => rpc('accept_duel', { p_id: id }),
  declineDuel: (id: string) => rpc('decline_duel', { p_id: id }),
  duelPoint: (id: string) => rpc('duel_point', { p_id: id }),
  finishDuel: (id: string) => rpc('finish_duel', { p_id: id }),
}

export interface PairChannel {
  send: (event: string, payload?: Record<string, unknown>) => Promise<unknown>
  leave: () => Promise<unknown>
}

// Canal temps réel PRIVÉ de la paire (policy sur realtime.messages, migration 003).
// Presence : savoir si l'autre a l'app ouverte. Broadcast : prévenir l'autre (invite, start, point…).
// Ce canal ne sert qu'à l'affichage : les pièces et le score officiel viennent des RPC.
export async function joinPairChannel(
  topic: string,
  { onOnline, onMessage }: { onOnline: (on: boolean) => void; onMessage: (event: string, payload: Record<string, unknown>) => void },
): Promise<PairChannel> {
  await supabase.realtime.setAuth() // « Needed for Realtime Authorization » (doc Supabase Broadcast)
  const { data } = await supabase.auth.getSession()
  const me = data.session!.user.id
  const ch = supabase.channel(topic, { config: { private: true, presence: { key: me } } })
  ch.on('presence', { event: 'sync' }, () => onOnline(Object.keys(ch.presenceState()).some(k => k !== me)))
    .on('broadcast', { event: '*' }, msg => onMessage(msg.event, msg.payload || {}))
    .subscribe(async (status, err) => {
      if (status === 'SUBSCRIBED') await ch.track({ at: Date.now() })
      else if (err) console.warn('Realtime', status, err)
    })
  return {
    send: (event, payload = {}) => ch.send({ type: 'broadcast', event, payload }),
    leave: () => supabase.removeChannel(ch),
  }
}
