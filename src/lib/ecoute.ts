// Les exercices à l'oreille (écouter, écrire ce qu'on entend) : peut-on écouter maintenant ? Non si la voix est coupée (bouton du
// quiz), si elle ne part pas (js/voice.js voiceBroken), ou après « Je ne peux pas écouter maintenant » : 15 minutes, comme le micro
// (src/lib/speech.ts). L'exercice est alors remplacé avant le premier essai (js/course.js remplacant).
import { isMuted, voiceBroken } from '../../js/voice.js'

const OFF_KEY = 'ecoute_off_until' // un réglage de l'appareil, effacé avec le compte (js/oubli.js)
export const ECOUTE_OFF_MS = 15 * 60e3

export const listeningPaused = () => Number(localStorage.getItem(OFF_KEY) || 0) > Date.now()
export const pauseListening = (ms = ECOUTE_OFF_MS) => localStorage.setItem(OFF_KEY, String(Date.now() + ms))
export const canListen = () => !isMuted() && !voiceBroken() && !listeningPaused()
