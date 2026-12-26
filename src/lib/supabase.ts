// ============================================================
//  Accès à Supabase : comptes + appels aux fonctions SQL (RPC).
//  Toute la logique du jeu (jauges, pièces, liaison, duel) est côté serveur
//  dans supabase/schema.sql ; ici on ne fait qu'appeler.
// ============================================================
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../config.js'
import { FOOD } from '../../js/catalog.js'
import type { GameState, LessonProgress, MessLevel, Duel, DuelGame, Memory, MemoryNote } from './types'

// Constantes d'affichage : à garder alignées avec le SQL
export const PET_COOLDOWN_MS = 2000 // une caresse comptée toutes les 2 s, +20 d'amour (migration 023)
export const COINS_PER_WORD = 2
export { CURE_KIT } from '../../js/catalog.js' // la trousse de soins (boutique, 15 pièces, 3 au plus)
export const FULL_BELLY = 90  // au-delà, il n'a plus faim (eat refuse)
// Farces et gentillesses
export const MESS_COINS: Record<MessLevel, number> = { 1: 15, 2: 25, 3: 35 }
export const GIFT_FOOD_COINS = 10 // offrir une portion
export const GIFTS_PER_DAY = 3
export const NOTE_MAX = 200       // caractères d'une lettre
export const MESS_HOURS = 48      // la farce s'arrête toute seule

// Lien « mot de passe oublié » : l'email ramène ici avec #...&type=recovery (flux « implicit » par défaut
// de supabase-js) ; le client ouvre alors une session de récupération et efface l'adresse. On le note
// AVANT de créer le client. Lien expiré ou déjà utilisé : #error=...&error_code=otp_expired.
const hash = typeof location === 'undefined' ? '' : location.hash
export const RECOVERY_LINK = /(^|[#&])type=recovery(&|$)/.test(hash)
export const LINK_ERROR = /(^|[#&])error_code=/.test(hash)
// Notre email (supabase/emails/reset-password.html) pointe directement sur l'app : ?reset=<token_hash>.
// C'est l'app qui valide le jeton (verifyRecovery) : pas de passage par l'adresse technique de Supabase,
// et un antivirus de messagerie qui « pré-ouvre » le lien ne le consomme pas.
export const RESET_TOKEN = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('reset')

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

// Qui est connecté sur cet appareil : ce qui est gardé localement est rangé par compte
export const sessionUserId = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null

// Le même, tout de suite puis à chaque changement (connexion, déconnexion, autre compte depuis un autre onglet)
export function onUser(fn: (id: string | null) => void) {
  void sessionUserId().then(fn)
  const { data } = supabase.auth.onAuthStateChange((_event, session) => fn(session?.user.id ?? null))
  return () => data.subscription.unsubscribe()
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

// Supprimer son compte : on redemande le mot de passe avant (src/lib/compte.ts)
export class MauvaisMotDePasse extends Error {}
export async function verifiePassword(password: string) {
  const { data } = await supabase.auth.getSession()
  const { error } = await supabase.auth.signInWithPassword({ email: data.session?.user.email ?? '', password })
  if (error) throw error.code === 'invalid_credentials' ? new MauvaisMotDePasse() : error
}

// Supprimé depuis un autre appareil ? Celui-ci garde jusqu'à une heure un jeton que la base accepte encore
export async function compteDisparu() {
  const { error } = await supabase.auth.getUser()
  return error?.code === 'user_not_found'
}

// Mot de passe oublié : envoie un lien qui ramène sur l'app (cette adresse doit figurer dans
// Supabase → Authentication → URL Configuration → Redirect URLs)
export async function sendPasswordReset(email: string) {
  const redirectTo = location.origin + import.meta.env.BASE_URL
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
  if (error) throw error
}

// Nouveau mot de passe, avec la session ouverte par le lien de récupération
export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

// Valide le jeton du lien « mot de passe oublié » : ouvre la session de récupération, puis efface ?reset=.
// Une seule fois (le jeton ne sert qu'une fois ; React peut lancer deux fois l'effet de démarrage).
let recovery: Promise<void> | null = null
export function verifyRecovery(tokenHash: string) {
  recovery ??= (async () => {
    history.replaceState(null, '', location.pathname + location.hash)
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
    if (error) throw error
  })()
  return recovery
}

// Le lien de récupération vient d'être utilisé (au cas où RECOVERY_LINK ne l'aurait pas vu)
export function onPasswordRecovery(fn: () => void) {
  const { data } = supabase.auth.onAuthStateChange(event => { if (event === 'PASSWORD_RECOVERY') fn() })
  return () => data.subscription.unsubscribe()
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

// Le serveur date en ISO, l'app compte en ms
type ServerRow = { k: string; l: number; due: string; seen: string; m: number; h?: string[] }
const toMemory = (rows: ServerRow[]): Memory =>
  Object.fromEntries(rows.map(r => [r.k, { l: r.l, due: Date.parse(r.due), seen: Date.parse(r.seen), m: r.m, ...(r.h?.length && { h: r.h }) }]))

export const api = {
  state: () => rpc('get_state'),
  register: (name: string, learning: string) => rpc('register', { p_name: name, p_learning: learning }),
  createPair: () => rpc('create_pair'),
  joinPair: (code: string) => rpc('join_pair', { p_code: code }),
  choosePet: (species: string, look: string) => rpc('choose_pet', { p_species: species, p_look: look }),
  chooseLook: (look: string) => rpc('choose_look', { p_look: look }),
  leavePair: () => rpc('leave_pair'),
  deleteAccount: () => rpc<null>('delete_account'), // définitif (049)
  feed: (correct: number) => rpc('feed', { correct }),
  feedErrors: (correct: number) => rpc('feed_errors', { correct }), // revoir ses erreurs : 5 pièces en tout (045)
  pet: () => rpc('pet'),
  // La portion ordinaire sans paramètre : marche aussi avant la migration 035
  eat: (item: string) => (item === FOOD ? rpc('eat') : rpc('eat', { p_item: item })),
  cure: (id: string) => rpc('cure', { p_illness: id }),
  namePet: (name: string) => rpc('name_pet', { p_name: name }),
  buy: (item: string) => rpc('buy_item', { p_item: item }),
  useItem: (item: string, on: boolean) => rpc('use_item', { p_item: item, p_on: on }), // mettre / enlever, sortir / ranger
  placeItem: (item: string, x: number, z: number, rot: number) => rpc('place_item', { p_item: item, p_x: x, p_z: z, p_rot: rot }),
  setSalon: (salon: string) => rpc('set_salon', { p_salon: salon }),
  progress: () => rpc<LessonProgress[]>('get_progress'),
  monDepart: () => rpc<string | null>('mon_depart'), // la leçon où l'inscription nous a fait commencer (054)
  poseDepart: (lesson: string) => rpc<string>('pose_depart', { p_lesson: lesson }),
  completeLesson: (lesson: string, good: number, total: number) =>
    rpc<LessonProgress[]>('complete_lesson', { p_lesson: lesson, p_good: good, p_total: total }),
  noteLessons: (notes: object[]) => rpc<LessonProgress[]>('note_lessons', { p_notes: notes }), // le niveau des leçons (046)
  // La mémoire des phrases (migration 042). `at` part en ms : note_phrases saute toute autre forme
  getMemory: () => rpc<ServerRow[]>('get_memory').then(toMemory),
  notePhrases: (notes: MemoryNote[]) => rpc<ServerRow[]>('note_phrases', { p_notes: notes }).then(toMemory),
  // p_game seulement pour La Bombe : le tir à la corde marche aussi sans la migration 038
  createDuel: (stake: number, game: DuelGame) => rpc('create_duel', { p_stake: stake, ...(game === 'tug' ? {} : { p_game: game }) }),
  acceptDuel: (id: string, game: DuelGame) => rpc<Duel>('accept_duel', { p_id: id, ...(game === 'tug' ? {} : { p_game: game }) }),
  bombAnswer: (id: string, turn: number, ok: boolean) => rpc<Duel>('bomb_answer', { p_id: id, p_turn: turn, p_ok: ok }),
  bombState: (id: string) => rpc<Duel>('bomb_state', { p_id: id }),
  bombQuit: (id: string) => rpc<Duel>('bomb_quit', { p_id: id }),
  declineDuel: (id: string) => rpc('decline_duel', { p_id: id }),
  duelPoint: (id: string) => rpc('duel_point', { p_id: id }),
  finishDuel: (id: string) => rpc('finish_duel', { p_id: id }),
  // Farces et gentillesses
  prankMess: (level: MessLevel) => rpc('prank_mess', { p_level: level }),
  repairMess: (how: 'quiz' | 'coins', id: string) => rpc('repair_mess', { p_how: how, p_id: id }),
  giftFood: () => rpc('gift_food'),
  sendLetter: (id: string, body: string) => rpc('send_letter', { p_id: id, p_body: body }), // 041 ; id : pas de doublon si on renvoie
  openNote: (id: string) => rpc('open_note', { p_id: id }),
  markSeen: () => rpc('mark_seen'),
  // Urgences (migrations/013_urgences.sql)
  resolveEvent: (id: string) => rpc('resolve_event', { p_id: id }),
  noteStop: (info: Record<string, unknown>) => rpc<null>('note_stop', { p_info: info }), // carnet de bord (039)
  // Où passe leur temps, si on dit oui (migrations 050 et 051, src/lib/usage.ts)
  usageAccords: () => rpc<{ ok: boolean | null; lieu: boolean | null } | null>('usage_accords'),
  repondsLieu: (ok: boolean) => rpc<{ ok: boolean; lieu: boolean }>('reponds_lieu', { p_ok: ok }),
  lieu: async (): Promise<object | null> => (await supabase.functions.invoke('lieu')).data?.lieu ?? null, // pays et ville, ou rien
  setUsage: (ok: boolean) => rpc<boolean>('set_usage', { p_ok: ok }),
  saveVisit: (id: string, rev: number, age: number, info: object) => rpc<boolean>('save_visit', { p_id: id, p_rev: rev, p_age: age, p_info: info }),
  setTz: (tz: string) => rpc<null>('set_tz', { p_tz: tz }),
  // Notifications (migrations/012_push.sql) : l'abonnement Web Push de cet appareil
  savePush: (endpoint: string, p256dh: string, auth: string, lang: string, tz: string) =>
    rpc('save_push', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_lang: lang, p_tz: tz }),
  deletePush: (endpoint: string) => rpc('delete_push', { p_endpoint: endpoint }),
  testPush: () => supabase.functions.invoke('notify', { body: { kind: 'test' } }), // « C'est prêt ! » sur mes appareils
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
  { onOnline, onMessage }: { onOnline: (on: boolean, bomb: boolean) => void; onMessage: (event: string, payload: Record<string, unknown>) => void },
): Promise<PairChannel> {
  await supabase.realtime.setAuth() // « Needed for Realtime Authorization » (doc Supabase Broadcast)
  const { data } = await supabase.auth.getSession()
  const me = data.session!.user.id
  const ch = supabase.channel(topic, { config: { private: true, presence: { key: me } } })
  // Chaque appareil annonce les jeux qu'il connaît. La Bombe seulement si TOUS ceux de l'autre la connaissent
  // (simple confort : le vrai verrou est dans accept_duel)
  ch.on('presence', { event: 'sync' }, () => {
    const theirs = Object.entries(ch.presenceState<{ games?: string[] }>()).filter(([k]) => k !== me).flatMap(([, devices]) => devices)
    onOnline(theirs.length > 0, theirs.length > 0 && theirs.every(d => d.games?.includes('bomb')))
  })
    .on('broadcast', { event: '*' }, msg => onMessage(msg.event, msg.payload || {}))
    .subscribe(async (status, err) => {
      if (status === 'SUBSCRIBED') await ch.track({ at: Date.now(), games: ['tug', 'bomb'] })
      else if (err) console.warn('Realtime', status, err)
    })
  return {
    send: (event, payload = {}) => ch.send({ type: 'broadcast', event, payload }),
    leave: () => supabase.removeChannel(ch),
  }
}
