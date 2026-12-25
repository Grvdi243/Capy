// Où passe leur temps (js/usage.js), branché sur la page. Rien ne se note ni ne part sans un oui (migration 050, `usage_ok`) :
// tant qu'on ne connaît pas la réponse, le chronomètre n'existe pas. Hors de l'état React : un toucher ne redessine rien.
import { useSyncExternalStore } from 'react'
import { creerUsage, DEHORS } from '../../js/usage.js'
import { standalone } from './appareil'
import { api } from './supabase'
import { VERSION } from './version'

interface Visite { id: string; debut: number; vu: number; rev: number; info: Record<string, unknown> & { etapes: object[] } }
interface Rangees { cours: Visite | null; file: Visite[] } // file : finies, pas encore parties
/** true, false, null (jamais demandé), undefined (on ne sait pas : base pas à jour, pas de réseau, développement) */
export type Accord = boolean | null | undefined

const SUIVIS = new Set(['home', 'lesson', 'quiz', 'review', 'end', 'savoir', 'shop', 'amenager', 'games', 'duel', 'spy', 'invite'])
const ENTRE_ENVOIS = 15_000, FILE = 10, DEMANDES = 3
// En développement, seulement si on le demande : localStorage.usage_dev = 1
const coupe = () => { try { return import.meta.env.DEV && !localStorage.getItem('usage_dev') } catch { return true } }

let qui: string | null = null
let accord: Accord
let montre: ReturnType<typeof creerUsage> | null = null
let ecran = ''
let ouverture: number | null | undefined // undefined : pas encore à l'accueil ; null : ne veut rien dire (connexion, arrière-plan)
const abonnes = new Set<() => void>()
const dit = (a: Accord) => { accord = a; for (const f of abonnes) f() }

// ---------- Sur l'appareil, par compte ----------
const cle = (uid: string) => `usage_${uid}`
function lis(uid: string): Rangees {
  try { const r = JSON.parse(localStorage.getItem(cle(uid)) ?? 'null'); return r && Array.isArray(r.file) ? r : { cours: null, file: [] } } catch { return { cours: null, file: [] } }
}
function ecris(uid: string, r: Rangees) { try { localStorage.setItem(cle(uid), JSON.stringify({ ...r, file: r.file.slice(-FILE) })) } catch { /* stockage plein ou privé : ce qui n'est pas parti se perd */ } }
const efface = (uid: string) => { try { localStorage.removeItem(cle(uid)) } catch { /* rien à effacer */ } }
function garde(uid: string, v: Visite) {
  const r = lis(uid)
  if (r.cours && r.cours.id !== v.id) r.file.push(r.cours)
  ecris(uid, { ...r, cours: v })
}

// ---------- Vers le serveur ----------
let enRoute = false, dernierEnvoi = -Infinity, partie = ''
async function envoie(presse = false) {
  const uid = qui
  if (!uid || accord !== true || enRoute || (!presse && performance.now() - dernierEnvoi < ENTRE_ENVOIS)) return
  enRoute = true; dernierEnvoi = performance.now()
  try {
    const { cours, file } = lis(uid)
    for (const v of [...file, cours]) {
      if (!v || partie === `${v.id}:${v.rev}`) continue
      const garder = await api.saveVisit(v.id, v.rev, Math.max(0, Math.round((Date.now() - v.debut) / 1000)), v.info)
        .catch((e: { message?: string }) => { if (e?.message?.includes('illisible')) return true; throw e }) // la renvoyer ne servirait à rien
      if (qui !== uid) return // on s'est déconnecté entre-temps
      if (!garder) { arrete(); efface(uid); dit(false); return } // l'accord a été retiré ailleurs
      if (v === cours) partie = `${v.id}:${v.rev}`
      else { const r = lis(uid); ecris(uid, { ...r, file: r.file.filter(o => o.id !== v.id) }) }
    }
  } catch { /* hors ligne : au prochain changement d'écran, ou à la prochaine ouverture */ } finally { enRoute = false }
}

// ---------- La visite ----------
function demarre(uid: string, depuisOuverture: boolean) {
  const r = lis(uid)
  montre = creerUsage({
    maintenant: () => performance.now(), heure: () => Date.now(), nouvelId: () => nouvelId(),
    infos: { version: VERSION, installee: standalone(), telephone: /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'ordinateur' },
    garde: v => garde(uid, v as Visite), reprise: r.cours,
  })
  if (r.cours && Date.now() - r.cours.vu >= DEHORS) ecris(uid, { cours: null, file: [...r.file, r.cours] })
  if (!depuisOuverture) ouverture = null
  if (SUIVIS.has(ecran)) montre.ecran(ecran)
  if (typeof ouverture === 'number') montre.detail({ ouverture })
  if (document.hidden) montre.cache(true)
  void envoie(true)
}
function arrete() { montre = null }
// crypto.randomUUID est absent hors https (essais sur le Wi-Fi) ; le serveur attend un uuid
function nouvelId() {
  const o = crypto.getRandomValues(new Uint8Array(16)); o[6] = (o[6] & 15) | 64; o[8] = (o[8] & 63) | 128
  return [...o].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('')
}

/** Connecté : a-t-il dit oui ? Un oui déjà connu ici (une visite rangée) démarre sans attendre la réponse. */
export async function ouvreUsage(uid: string) {
  if (coupe() || qui === uid) return
  qui = uid; dit(undefined)
  const connu = Boolean(lis(uid).cours)
  if (connu) { accord = true; demarre(uid, true) }
  const reponse = await api.myUsage().catch(() => undefined)
  if (qui !== uid) return
  if (reponse === undefined) { dit(connu ? true : undefined); return }
  if (reponse === true) { dit(true); if (!montre) demarre(uid, true) }
  else { arrete(); efface(uid); dit(reponse) }
}
/** Déconnexion ou compte supprimé : avant d'effacer quoi que ce soit, le chronomètre se tait. */
export function fermeUsage() {
  montre?.garde(); void envoie(true)
  arrete(); qui = null; ouverture = null; dit(undefined)
}
/** Sa réponse, sur la fiche ou au menu. Couper efface aussi ce que le serveur gardait. */
export async function repondsUsage(ok: boolean) {
  const uid = qui
  if (!uid) return
  if (!ok) { arrete(); efface(uid) }
  await api.setUsage(ok)
  if (qui !== uid) return
  dit(ok)
  if (ok && !montre) demarre(uid, false)
}

// ---------- Ce que l'app raconte ----------
export function suisEcran(nom: string) {
  if (nom === 'auth' || nom === 'reset' || nom === 'choose' || nom === 'profile') ouverture = null
  ecran = nom
  if (!SUIVIS.has(nom) || !montre) return
  montre.ecran(nom); void envoie()
}
/** La pièce de l'accueil est là : fin de l'ouverture de l'app. */
export function accueilPret() {
  if (ouverture !== undefined) return
  ouverture = Math.round(performance.now())
  montre?.detail({ ouverture })
}
export const suisGeste = (nom: 'caresse' | 'nourrir' | 'soigner') => montre?.geste(nom)
export const suisSeance = (l: string | null, n: number) => montre?.seance({ l, n })
export const suisExercice = (i: number, sorte: string) => montre?.exercice(i, sorte)
export const suisRate = () => montre?.rate()
export const suisFini = () => montre?.fini()

export function initUsage() {
  if (coupe()) return
  if (document.hidden) ouverture = null
  let n = 0
  setInterval(() => { montre?.bat(); if (++n % 3 === 0 && !document.hidden) montre?.garde() }, 5000)
  const touche = (e: Event) => montre?.touche(e.target instanceof Element && Boolean(e.target.closest('[data-mien]')))
  for (const quoi of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(quoi, touche, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ouverture ??= null
    montre?.cache(document.hidden); void envoie(true)
  })
  window.addEventListener('pagehide', () => montre?.garde())
}

// ---------- La fiche et le menu ----------
export const useAccord = () => useSyncExternalStore(f => { abonnes.add(f); return () => abonnes.delete(f) }, () => accord)
const vues = (uid: string) => Number(localStorage.getItem(`usage_vu_${uid}`)) || 0
/** Faut-il poser la question ? Trois fois au plus, une fois par ouverture. */
export const aDemander = (a: Accord) => a === null && qui !== null && !sessionStorage.getItem('usage_vu') && vues(qui) < DEMANDES
/** Fermée sans répondre : pas avant la prochaine ouverture. */
export function plusTardUsage() {
  if (!qui) return
  try { sessionStorage.setItem('usage_vu', '1'); localStorage.setItem(`usage_vu_${qui}`, String(vues(qui) + 1)) } catch { /* navigation privée */ }
}
