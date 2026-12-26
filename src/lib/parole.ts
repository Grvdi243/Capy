// La voix de mon animal, et ce que l'appareil en retient (règles : js/parole.js). Hors de React : l'accueil se démonte et se
// remonte à chaque leçon, l'ouverture de l'app, elle, continue.
import { duckMusic } from '../../js/music.js'
import { sfxEnabled, sfxOutput, sfxReady } from '../../js/sfx.js'
import { lisGarde, nouvelleOuverture, ouvre } from '../../js/parole.js'
import { onUser, sessionUserId } from './supabase'

// ---------- Le son : la sortie des bruitages (leur réglage et leur volume dans le menu), la musique baisse ----------
const octets = new Map<string, Promise<ArrayBuffer>>(), pretes = new Map<string, AudioBuffer>()
function telecharge(url: string) {
  let o = octets.get(url)
  if (!o) {
    o = fetch(url).then(r => { if (!r.ok) throw new Error(`${url} : ${r.status}`); return r.arrayBuffer() })
    octets.set(url, o)
    o.catch(() => octets.delete(url)) // réseau coupé : on réessaiera
  }
  return o
}
/** Les phrases qu'il dira peut-être : téléchargées d'avance. */
export const prepareVoix = (urls: string[]) => { for (const u of urls) telecharge(u).catch(() => {}) }

const PATIENCE = 1500 // réseau faible : sa bulle n'attend pas plus longtemps sa voix
async function prend(url: string, ctx: AudioContext) {
  const o = await Promise.race([telecharge(url), new Promise<null>(ok => { setTimeout(ok, PATIENCE, null) })])
  if (!o) return null
  const son: AudioBuffer = await ctx.decodeAudioData(o.slice(0))
  pretes.set(url, son)
  return son
}
let tour = 0, enCours: AudioBufferSourceNode | null = null
export function tais() {
  tour++
  if (!enCours) return
  try { enCours.stop() } catch { /* déjà finie */ }
  enCours = null
  duckMusic(false)
}
/** Dit ce fichier ; rend sa durée (s), ou null : son coupé, pas encore permis (iPhone, avant le premier toucher), absent ou trop lent. */
export async function dis(url: string): Promise<number | null> {
  tais()
  const moi = tour, ctx = sfxReady() ? sfxOutput()?.ctx as AudioContext | undefined : null
  if (!ctx) return null
  try {
    const son = pretes.get(url) ?? await prend(url, ctx)
    if (!son) return null
    const sortie = sfxReady() ? sfxOutput() : null // tout a pu changer pendant le téléchargement
    if (moi !== tour || !sortie) return null
    const s = sortie.ctx.createBufferSource()
    s.buffer = son
    s.connect(sortie.master)
    s.onended = () => { if (enCours === s) { enCours = null; duckMusic(false) } }
    s.start()
    if (import.meta.env.DEV) ((window as unknown as { __voix?: string[] }).__voix ??= []).push(url) // pour tools/parole_check.py
    enCours = s
    duckMusic(true)
    return son.duration
  } catch { return null }
}
/** Le son peut-il venir plus tard, au premier toucher ? (faux : coupé dans le menu, on n'attend pas) */
export const sonAttendu = () => sfxEnabled() && !sfxReady()

// ---------- Ce que l'appareil retient, et l'ouverture en cours ----------
type Garde = ReturnType<typeof lisGarde>
export interface MemoireParole { user: string; garde: Garde; seance: ReturnType<typeof ouvre> }
let memoire: MemoireParole | null = null, cachee = 0, vecue = false
const cle = (user: string) => `parole_${user}`
const lit = (user: string) => { try { return lisGarde(localStorage.getItem(cle(user))) } catch { return lisGarde(null) } }

export async function memoireParole(): Promise<MemoireParole | null> {
  const user = await sessionUserId().catch(() => null)
  if (!user) return null
  if (memoire?.user !== user) { const garde = lit(user); memoire = { user, garde, seance: ouvre(garde, Date.now()) } }
  return memoire
}
// Lue dès l'ouverture de l'app, avant que l'accueil se monte ; un autre compte : la sienne
onUser(id => { if (memoire && memoire.user !== id) { memoire = null; vecue = false } if (id) setTimeout(() => { void memoireParole() }) })
/** Déjà lue : sans attendre. null : pas encore, ou pas connecté. */
export const memoireConnue = () => memoire
/** La rencontre vient de finir, à cette ouverture : rien d'autre ne se propose à la suite. */
export const rencontreVecue = () => vecue
export function finitRencontre(m: MemoireParole) {
  vecue = true
  const t = Date.now()
  Object.assign(m.seance, { bonjour: false, depuis: t, besoin: true }) // il a assez parlé pour aujourd'hui
  retiens(m, { rencontre: 'finie', bonjour: t, annonce: true })
}
export function retiens(m: MemoireParole, quoi: Partial<Garde>) {
  Object.assign(m.garde, quoi)
  try { localStorage.setItem(cle(m.user), JSON.stringify(m.garde)) } catch { /* stockage refusé : jusqu'à la fermeture de l'app */ }
}
/** Un compte neuf arrive de l'inscription (src/screens/Conversation.tsx) : son animal est déjà réveillé et nommé. Il reste à le
 * rencontrer chez lui, dans la langue apprise. Connecté, et avant que l'accueil se monte : il lit l'étape une seule fois. */
export async function rencontreApresInscription() { const m = await memoireParole(); if (m) retiens(m, { rencontre: 2 }) }
// L'iPhone garde l'app des heures en arrière-plan : au retour, c'est une nouvelle ouverture
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cachee = Date.now(); tais() }
  else if (memoire && cachee && nouvelleOuverture(cachee, Date.now())) { memoire.seance = ouvre(memoire.garde, Date.now()); vecue = false }
})
