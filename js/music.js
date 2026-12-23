// ============================================================
//  Musique d'ambiance : le morceau de Glady (TRACK), joué en boucle sans coupure (Web Audio).
//  Rien d'autre : si le fichier ne se charge pas, silence, et on réessaie au toucher suivant.
//
//  Préférence « musique coupée » : localStorage.music = 'off'. Sur iPhone, le son ne peut
//  démarrer qu'après un toucher ; il passe même en mode silencieux (playThroughSilentSwitch de
//  js/sfx.js). Un contexte audio bloqué (iOS : « interrupted », ou reprise refusée) est recréé.
// ============================================================
import { playThroughSilentSwitch } from './sfx.js';

// Le morceau (original : design/musique/). loop = durée musicale, résonance de la fin exclue :
// « Calm Exploration » = 15 mesures à 84 bpm = 60 temps × 60/84 s (tempo et fin mesurés sur le
// fichier). Chaque tour repart à loop, la résonance du précédent se fond dedans : ni blanc ni
// décalage. gain : ramène le fichier, assez fort, à un niveau de musique de fond.
// Changer de morceau = remplacer le fichier, puis url, loop (en secondes) et gain.
// En MP3 : Safari sur iPhone ne décode pas l'Opus (le .m4a de Suno en contenait) → pas de musique chez les autres.
export const TRACK = { url: 'audio/musique/calm-exploration.mp3', loop: 60 * 60 / 84, gain: 0.33 };

const DUCK = 0.28; // part du volume gardée pendant que les voix des leçons parlent

// Volume réglé dans le menu (0 à 1), mémorisé dans localStorage.music_volume
export function musicVolume() {
  try { const v = parseFloat(localStorage.getItem('music_volume') ?? ''); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.9; } catch { return 0.9; }
}
let volume = musicVolume();
const level = () => (held ? 0 : ducked ? volume * DUCK : volume);

/** Règle le volume (0 à 1, mémorisé) ; s'applique tout de suite si la musique joue. */
export function setMusicVolume(v) {
  volume = Math.min(1, Math.max(0, v));
  try { localStorage.setItem('music_volume', String(volume)); } catch { /* navigation privée */ }
  if (ctx && timer) fadeTo(level(), .1);
}

let ctx = null, master = null, out = null;
let timer = 0, nextTime = 0, ducked = false, held = false, broken = false;
let track = null; // null : pas encore chargé (ou échec, on réessaiera) · 'loading' · AudioBuffer

export function musicEnabled() {
  try { return localStorage.getItem('music') !== 'off'; } catch { return true; }
}

function setup() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  if (ctx) ctx.close().catch(() => {}); // contexte bloqué remplacé (le morceau décodé resservira)
  clearInterval(timer);
  timer = 0;
  nextTime = 0;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  out = ctx.createGain();
  out.gain.value = TRACK.gain;
  out.connect(master);
  return true;
}

// Programme les tours du morceau qui commencent dans la seconde et demie qui vient
function tick() {
  if (!ctx || ctx.state !== 'running' || !(track instanceof AudioBuffer)) return;
  while (nextTime < ctx.currentTime + 1.5) {
    const src = ctx.createBufferSource();
    src.buffer = track;
    src.connect(out);
    src.start(nextTime);
    nextTime += TRACK.loop;
  }
}

// Télécharge et décode le morceau (au premier toucher : rien pour qui a coupé la musique)
async function loadTrack() {
  track = 'loading';
  try {
    const res = await fetch(TRACK.url);
    if (!res.ok) throw new Error(`musique : ${res.status}`);
    track = await ctx.decodeAudioData(await res.arrayBuffer());
  } catch (e) {
    console.warn(e);
    track = null; // silence ; nouvel essai au prochain toucher
    return;
  }
  start();
}

function fadeTo(v, s = .8) {
  if (!master) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(v, now + s);
}

async function start() {
  if (!musicEnabled() || document.hidden) return;
  if (timer && ctx?.state === 'running') return; // déjà en train de jouer
  const dead = !ctx || ctx.state === 'closed' || ctx.state === 'interrupted';
  // broken : le toucher d'avant n'a pas réussi à le relancer
  if ((dead || (broken && ctx.state !== 'running')) && !setup()) return;
  broken = false;
  const c = ctx;
  // Télécharger tout de suite, sans attendre resume() (sur iPhone sa promesse peut ne jamais se régler) :
  // loadTrack rappelle start() quand le morceau est prêt
  if (track === null) loadTrack();
  if (c.state !== 'running') {
    // Sur iPhone, la promesse de resume() peut ne jamais se régler : on regarde l'état un peu après
    setTimeout(() => { if (c === ctx && c.state !== 'running' && !document.hidden && musicEnabled()) broken = true; }, 600);
    try { await c.resume(); } catch { return; }
    if (c !== ctx || c.state !== 'running') return; // remplacé entre-temps, ou toujours bloqué
  }
  if (!(track instanceof AudioBuffer)) return;
  if (!timer) {
    nextTime = Math.max(nextTime, ctx.currentTime + .1);
    tick();
    timer = window.setInterval(tick, 300);
  }
  fadeTo(level(), 1.5);
}

function pause() {
  clearInterval(timer);
  timer = 0;
  if (ctx?.state === 'running') ctx.suspend();
}

/** Coupe ou remet la musique (mémorisé) ; à appeler depuis un toucher pour que l'iPhone accepte. */
export function setMusicEnabled(on) {
  try { localStorage.setItem('music', on ? 'on' : 'off'); } catch { /* navigation privée */ }
  if (on) start();
  else if (ctx) { fadeTo(0, .4); setTimeout(() => { if (!musicEnabled()) pause(); }, 450); }
}

/** Baisse la musique pendant qu'une voix parle (js/voice.js). */
export function duckMusic(on) {
  ducked = on;
  if (ctx && timer) fadeTo(level(), on ? .15 : .8);
}

/** Fait taire la musique pendant un jeu qui a la sienne (La Bombe), sans toucher au réglage du menu. */
export function holdMusic(on) {
  held = on;
  if (ctx && timer) fadeTo(level(), on ? .4 : 1.2);
}

/** À appeler une fois au démarrage : la musique démarre au premier toucher, s'arrête en arrière-plan. */
export function initMusic() {
  playThroughSilentSwitch();
  const unlock = () => start();
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else start(); });
}
