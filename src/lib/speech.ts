// Prononciation (carte « À toi de dire ») : micro, enregistrement et envoi à l'Edge Function `speech`,
// qui fait transcrire par ElevenLabs Scribe ; la note est calculée ici (js/speech.js).
// Spec : docs/superpowers/specs/2026-12-20-prononciation-design.md
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'

export const MAX_SECONDS = 12   // arrêt automatique
const TAIL_MS = 400              // on continue un peu après le toucher d'arrêt (la dernière syllabe)
const MIN_MS = 500               // plus court : ignoré
const OK_KEY = 'speech_ok'       // accord donné (fiche de première fois), sur cet appareil
const OFF_KEY = 'speech_off_until' // « Je ne peux pas parler maintenant » : jusqu'à cette heure

export const speechSupported = () =>
  typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined'
export const speechAccepted = () => localStorage.getItem(OK_KEY) === '1'
export const acceptSpeech = () => localStorage.setItem(OK_KEY, '1')
export const speechPaused = () => Number(localStorage.getItem(OFF_KEY) || 0) > Date.now()
export const pauseSpeech = (ms = 15 * 60e3) => localStorage.setItem(OFF_KEY, String(Date.now() + ms))
// Micro refusé ou quota du jour atteint : plus de carte jusqu'au prochain lancement de l'app
let blocked = false
export const speechBlocked = () => blocked
export const blockSpeech = () => { blocked = true }
// La carte est-elle montrable ? (sinon elle est sautée, la leçon continue)
export const canSpeak = (course: string, courses: readonly string[]) =>
  courses.includes(course) && speechSupported() && !speechPaused() && !speechBlocked()

// iPhone : Capy met la session audio en « playback » (le son passe en mode silencieux, js/sfx.js) ;
// le micro demande « play-and-record », puis on revient à « playback ». Safari seulement.
type WithSession = Navigator & { audioSession?: { type: string } }
function audioSession(type: 'playback' | 'play-and-record') {
  try { const s = (navigator as WithSession).audioSession; if (s) s.type = type } catch { /* non pris en charge */ }
}

/** Demande l'accès au micro (hors du geste d'enregistrement), puis le relâche aussitôt. */
export async function askMic(): Promise<boolean> {
  try {
    audioSession('play-and-record')
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach(t => t.stop())
    return true
  } catch { return false } finally { audioSession('playback') }
}

const MIME = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']

export interface Recording {
  /** Arrête (après un court délai) : l'enregistrement, ou null s'il est trop court. */
  stop: () => Promise<Blob | null>
  /** Abandonne sans rien rendre (carte quittée). */
  cancel: () => void
}

/** Démarre l'enregistrement. onStart : il a vraiment commencé ; onLimit : MAX_SECONDS atteint. */
export async function startRecording(onStart: () => void, onLimit: () => void): Promise<Recording> {
  audioSession('play-and-record')
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  } catch (e) { audioSession('playback'); throw e }
  const mimeType = MIME.find(m => MediaRecorder.isTypeSupported?.(m))
  const rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 })
  const chunks: Blob[] = []
  let began = 0
  let finish: (b: Blob | null) => void = () => {}
  const done = new Promise<Blob | null>(r => { finish = r })
  const release = () => { stream.getTracks().forEach(t => t.stop()); audioSession('playback') }
  const limit = window.setTimeout(onLimit, MAX_SECONDS * 1000)
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
  rec.onstart = () => { began = performance.now(); onStart() }
  rec.onstop = () => {
    clearTimeout(limit); release()
    const long = began && performance.now() - began >= MIN_MS + TAIL_MS
    finish(long && chunks.length ? new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' }) : null)
  }
  rec.start()
  let stopping = false
  return {
    stop: () => {
      if (!stopping) { stopping = true; window.setTimeout(() => { if (rec.state !== 'inactive') rec.stop() }, TAIL_MS) }
      return done
    },
    cancel: () => { clearTimeout(limit); rec.onstop = () => release(); if (rec.state !== 'inactive') rec.stop(); else release() },
  }
}

export class SpeechQuota extends Error {
  reason: 'mine' | 'all'
  constructor(reason: 'mine' | 'all') { super('quota'); this.reason = reason }
}

/** Ce que Scribe a entendu ; words : ses mots avec sa confiance (logprob), absent avant le 21/12/2026 */
export interface Transcript { text: string; words?: { w: string; p: number }[]; left: number }

/** Envoie l'essai : le texte entendu par Scribe (et sa confiance par mot), les essais restants du jour. */
export async function transcribe(course: string, audio: Blob): Promise<Transcript> {
  const form = new FormData()
  form.append('audio', audio, audio.type.includes('mp4') ? 'essai.mp4' : 'essai.webm')
  form.append('course', course)
  const { data, error } = await supabase.functions.invoke('speech', { body: form })
  if (error) {
    if (error instanceof FunctionsHttpError && (error.context as Response)?.status === 429) {
      const body = await (error.context as Response).json().catch(() => ({}))
      throw new SpeechQuota(body?.reason === 'all' ? 'all' : 'mine')
    }
    throw error
  }
  return data as Transcript
}
