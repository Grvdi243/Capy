// Les sons : fichiers de l'app, voix, notes fabriquées, et les vibrations là où le téléphone les permet
let ctx, sortie, coupe = false
const banque = new Map()
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
export const doux = calme

export function reveille() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback' // iPhone : on entend même en mode silencieux
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (!sortie) { sortie = ctx.createGain(); sortie.gain.value = coupe ? 0 : 1; const c = ctx.createDynamicsCompressor(); sortie.connect(c).connect(ctx.destination) }
    if (ctx.state !== 'running') ctx.resume()
  } catch { /* sans son, la maquette marche */ }
}
export const temps = () => ctx?.currentTime ?? 0
export const contexte = () => ctx
export const bus = () => sortie
export function silence(v) { coupe = v; if (sortie) sortie.gain.value = v ? 0 : 1 }
export const muet = () => coupe

// Tous les sons d'une page en un seul fichier (donnees-lecon.mjs) ; sans lui, un fichier par son
let paquet = null
export const paquetSons = url => { paquet = fetch(url).then(r => r.json()).catch(() => null) }
async function octets(nom) {
  const p = (await paquet)?.[nom]; if (!p) return fetch(`son/${nom}${nom === 'thump' ? '.wav' : '.mp3'}`).then(r => r.arrayBuffer())
  const b = Uint8Array.from(atob(p), c => c.charCodeAt(0)).buffer; window.__noms?.set(b, nom); return b // __noms : la mesure du rythme
}
async function charge(nom) {
  if (!ctx) return null
  if (!banque.has(nom)) banque.set(nom, octets(nom).then(b => new Promise((ok, non) => ctx.decodeAudioData(b, ok, non))).catch(() => null))
  return banque.get(nom)
}
export const prepare = noms => noms.forEach(charge)
export async function joue(nom, { volume = 1, delai = 0, vitesse = 1 } = {}) {
  const t = temps() + delai, b = await charge(nom)
  if (!b) return 0
  const s = ctx.createBufferSource(), g = ctx.createGain()
  s.buffer = b; s.playbackRate.value = vitesse; g.gain.value = volume; s.connect(g).connect(sortie); s.start(Math.max(t, ctx.currentTime))
  return b.duration
}
// Une seule voix à la fois, phrase ou mot. Rend sa durée dès qu'elle part ; finVoix() attend qu'elle ait fini.
let parle = null, tour = 0, enCours = Promise.resolve()
export const taisToi = () => { tour++; try { parle?.stop() } catch { /* déjà finie */ } parle = null }
export function voix(nom, volume = 1.5) { return dis(`v-${nom}`, volume) }
export async function dis(nom, volume) {
  taisToi(); const moi = tour; let finie
  enCours = new Promise(ok => { finie = ok }) // posée avant le chargement : une voix qui arrive en retard est attendue aussi
  const b = await charge(nom)
  if (!b || moi !== tour) { finie(); return 0 }
  const s = parle = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = volume; s.connect(g).connect(sortie)
  s.onended = finie; setTimeout(finie, b.duration * 1000 + 400) // secours : son bloqué par le téléphone
  s.start()
  return b.duration
}
export async function finVoix() {
  const trop = Date.now() + 6000 // réseau en panne : on n'attend jamais plus
  for (let v = null; !coupe && v !== enCours && Date.now() < trop;) { v = enCours; await Promise.race([v, new Promise(ok => setTimeout(ok, 6000))]) }
}

export const hz = n => 440 * 2 ** ((n - 69) / 12)
// Une note : timbre 'bois' (kalimba), 'verre', 'cuivre', 'flute', 'basse'
const TIMBRES = {
  bois: [['sine', 1, 1], ['sine', 3.01, .22], ['triangle', 6.2, .06]], verre: [['sine', 1, .8], ['sine', 2.76, .3], ['sine', 5.4, .13]],
  cuivre: [['sawtooth', 1, .4], ['sawtooth', 1.005, .4], ['square', .5, .12]], flute: [['sine', 1, .8], ['triangle', 2, .12]], basse: [['triangle', 1, 1], ['sine', .5, .6]],
}
export function note(n, { t = 0, abs = null, dur = .6, vol = .22, timbre = 'bois', vers = null } = {}) {
  if (!ctx || !sortie) return
  const quand = abs ?? ctx.currentTime + t, g = ctx.createGain(), f = ctx.createBiquadFilter()
  f.type = 'lowpass'; f.frequency.value = timbre === 'cuivre' ? 2400 : 9000
  g.gain.setValueAtTime(0, quand); g.gain.linearRampToValueAtTime(vol, quand + (timbre === 'flute' ? .05 : .006)); g.gain.exponentialRampToValueAtTime(.0008, quand + dur)
  f.connect(g).connect(vers ?? sortie)
  for (const [type, k, v] of TIMBRES[timbre]) {
    const o = ctx.createOscillator(), h = ctx.createGain(); o.type = type; o.frequency.value = hz(n) * k; h.gain.value = v
    o.connect(h).connect(f); o.start(quand); o.stop(quand + dur + .05)
  }
}
let bruitBlanc
export function souffle({ t = 0, abs = null, dur = .12, vol = .12, freq = 6000, type = 'highpass', vers = null, monte = 0 } = {}) {
  if (!ctx || !sortie) return
  if (!bruitBlanc) { bruitBlanc = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = bruitBlanc.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const quand = abs ?? ctx.currentTime + t, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = bruitBlanc; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, quand); if (monte) f.frequency.exponentialRampToValueAtTime(monte, quand + dur)
  g.gain.setValueAtTime(.0001, quand); g.gain.linearRampToValueAtTime(vol, quand + Math.min(.02, dur / 4)); g.gain.exponentialRampToValueAtTime(.0005, quand + dur)
  s.connect(f).connect(g).connect(vers ?? sortie); s.start(quand, Math.random()); s.stop(quand + dur + .02)
}

// Vibrations : Android ; sur iPhone, un interrupteur caché donne un petit coup jusqu'à iOS 26.4, plus rien ensuite
let interrupteur
export function vibre(motif) {
  if (navigator.vibrate) { try { navigator.vibrate(motif) } catch { /* refusé */ } return }
  if (!interrupteur) {
    interrupteur = document.createElement('label'); interrupteur.setAttribute('aria-hidden', 'true')
    interrupteur.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden'
    interrupteur.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(interrupteur)
  }
  interrupteur.click()
}
