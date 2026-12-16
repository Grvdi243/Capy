// ============================================================
//  Musique d'ambiance. D'abord le morceau de Glady (TRACK, public/audio/musique/), bouclé sans
//  coupure ; s'il ne se charge pas, une musique composée en direct par le navigateur (Web Audio) :
//  douce, « jeu vidéo cosy » : marimba, nappes, basse, écho ; en fa majeur, 84 bpm.
//  Grille de 8 mesures qui tourne en boucle ; la mélodie change à chaque tour (graine = n° du tour),
//  et un tour sur trois est plus calme (quelques clochettes), pour ne jamais lasser.
//
//  composeBar(bar) est PURE (testée par tests/music.test.mjs) ; le reste joue ses notes.
//  Préférence « musique coupée » : localStorage.music = 'off'. Sur iPhone, le son ne peut
//  démarrer qu'après un toucher, et le bouton « silencieux » du téléphone la coupe aussi.
// ============================================================

export const BPM = 84;
const BEAT = 60 / BPM;
const BAR = 4 * BEAT;

// Accords (notes MIDI des nappes) et basse, une mesure chacun
export const PROGRESSION = [
  { pad: [53, 57, 60, 64], bass: 53 }, // Fmaj7
  { pad: [50, 53, 57, 60], bass: 50 }, // Dm7
  { pad: [53, 57, 58, 62], bass: 46 }, // Bbmaj7
  { pad: [52, 55, 58, 62], bass: 48 }, // C9
  { pad: [50, 53, 55, 58], bass: 55 }, // Gm7
  { pad: [52, 55, 58, 60], bass: 48 }, // C7
  { pad: [52, 55, 57, 60], bass: 57 }, // Am7
  { pad: [53, 55, 58, 60], bass: 48 }, // C7sus4
];

// Mélodie : gamme pentatonique de fa (fa sol la do ré), registre du marimba
export const SCALE = [69, 72, 74, 77, 79, 81, 84, 86];

// Rythmes possibles d'une mesure, en croches (0 à 7)
const RHYTHMS = [[0, 2, 3, 4, 6], [0, 2, 4], [0, 3, 4, 6, 7], [0, 1, 2, 4], [0, 4, 6], [1, 2, 4, 6], [0, 2, 4, 5, 6]];

// Générateur pseudo-aléatoire à graine (mulberry32) : même graine → même mélodie
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Note de la gamme la plus proche d'un son de l'accord (temps forts : la mélodie « tombe juste »)
function nearestChordTone(idx, pad) {
  const pcs = new Set(pad.map(n => n % 12));
  for (let d = 0; d < SCALE.length; d++) {
    for (const i of [idx - d, idx + d]) if (i >= 0 && i < SCALE.length && pcs.has(SCALE[i] % 12)) return i;
  }
  return idx;
}

/**
 * Les notes d'une mesure. bar = numéro de mesure depuis le début (0, 1, 2…).
 * @returns {{ at: number, dur: number, midi: number, voice: 'pad'|'bass'|'lead'|'bell'|'shaker', vel: number }[]}
 *          at et dur en temps (0 ≤ at < 4).
 */
export function composeBar(bar) {
  const pos = bar % PROGRESSION.length;
  const cycle = Math.floor(bar / PROGRESSION.length);
  const chord = PROGRESSION[pos];
  const calm = cycle % 3 === 2;
  const notes = [];

  for (const midi of chord.pad) notes.push({ at: 0, dur: 4, midi, voice: 'pad', vel: 1 });
  notes.push({ at: 0, dur: 1.5, midi: chord.bass, voice: 'bass', vel: 1 });
  notes.push({ at: 2, dur: 1.5, midi: chord.bass + 7, voice: 'bass', vel: .7 });

  const rand = rng(cycle * 7919 + 17);
  // La mélodie se construit mesure après mesure à partir du début du tour : on rejoue le tirage
  // depuis la mesure 0 du tour pour que chaque mesure soit la même quel que soit l'ordre d'appel.
  let idx = 3;
  let barNotes = [];
  for (let b = 0; b <= pos; b++) {
    const c = PROGRESSION[b];
    barNotes = [];
    // Motif A (mesures 0-1) rejoué en 4-5 ; 3 et 7 finissent sur une note longue
    const rhythm = b === 3 || b === 7 ? [0, 2] : RHYTHMS[Math.floor(rand() * RHYTHMS.length)];
    if (b === 4) idx = 3;
    rhythm.forEach((eighth, k) => {
      if (k > 0) idx = Math.max(0, Math.min(SCALE.length - 1, idx + [-2, -1, -1, 1, 1, 2][Math.floor(rand() * 6)]));
      const strong = eighth % 4 === 0;
      const i = strong ? nearestChordTone(idx, c.pad) : idx;
      if (strong) idx = i;
      const last = k === rhythm.length - 1;
      const dur = ((last ? 8 : rhythm[k + 1]) - eighth) / 2;
      barNotes.push({ at: eighth / 2, dur, midi: SCALE[i], voice: 'lead', vel: strong ? 1 : .75 });
    });
  }

  if (calm) {
    // Tour calme : deux clochettes par mesure, prises dans la mélodie
    barNotes.filter((_, k) => k % 2 === 0).slice(0, 2).forEach(n => notes.push({ ...n, voice: 'bell', vel: .8 }));
  } else {
    notes.push(...barNotes);
    for (let e = 1; e < 8; e += 2) notes.push({ at: e / 2, dur: .1, midi: 0, voice: 'shaker', vel: e === 3 || e === 7 ? 1 : .6 });
  }
  return notes;
}

// ---------------------------------------------------------------------------
//  Lecture (navigateur seulement)
// ---------------------------------------------------------------------------
const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);
const VOLUME = 0.9;
const DUCKED = 0.25; // pendant que les voix des leçons parlent

// Le morceau (original : design/musique/). loop = durée musicale, résonance de la fin exclue :
// « Calm Exploration » = 15 mesures à 84 bpm = 60 temps × 60/84 s (tempo et fin mesurés sur le
// fichier). Chaque tour repart à loop, la résonance du précédent se fond dedans : ni blanc ni
// décalage. gain : le fichier est ~4 fois plus fort que la musique composée, on l'aligne.
// Changer de morceau = remplacer le fichier, puis url, loop (en secondes) et gain.
export const TRACK = { url: 'audio/musique/calm-exploration.m4a', loop: 60 * 60 / 84, gain: 0.22 };

let ctx = null, master = null, dry = null, wet = null, noise = null, trackOut = null;
let timer = 0, nextTime = 0, bar = 0, ducked = false;
let track = null; // null : pas encore chargé · 'loading' · AudioBuffer · 'failed' (→ musique composée)

export function musicEnabled() {
  try { return localStorage.getItem('music') !== 'off'; } catch { return true; }
}

function setup() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.connect(ctx.destination);
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(comp);
  trackOut = ctx.createGain();
  trackOut.gain.value = TRACK.gain;
  trackOut.connect(master);
  dry = ctx.createGain();
  dry.connect(master);
  // Écho : réverbération d'une pièce douce (bruit qui s'éteint en 2,5 s)
  const verb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 2.5);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  verb.buffer = ir;
  wet = ctx.createGain();
  wet.gain.value = .35;
  wet.connect(verb);
  verb.connect(master);
  // Bruit blanc pour le shaker
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .2), ctx.sampleRate);
  const n = noise.getChannelData(0);
  for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  return true;
}

// Une enveloppe : montée en a secondes, puis extinction exponentielle jusqu'à t + len
function env(t, peak, a, len) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(dry);
  g.connect(wet);
  return g;
}

function osc(type, f, t, end, out, detune = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = f;
  o.detune.value = detune;
  o.connect(out);
  o.start(t);
  o.stop(end + .05);
}

function play(note, t0) {
  const t = t0 + note.at * BEAT;
  const dur = note.dur * BEAT;
  switch (note.voice) {
    case 'pad': {
      const g = env(t, .022 * note.vel, .9, dur + 1.2);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      lp.connect(g);
      osc('triangle', freq(note.midi), t, t + dur + 1.2, lp, -6);
      osc('triangle', freq(note.midi), t, t + dur + 1.2, lp, 6);
      break;
    }
    case 'bass': {
      const g = env(t, .09 * note.vel, .02, dur + .4);
      osc('triangle', freq(note.midi), t, t + dur + .4, g);
      break;
    }
    case 'lead': { // marimba : une sinusoïde + un harmonique aigu qui s'éteint vite
      const g = env(t, .07 * note.vel, .005, 1.1);
      osc('sine', freq(note.midi), t, t + 1.1, g);
      const h = env(t, .018 * note.vel, .003, .25);
      osc('sine', freq(note.midi) * 4, t, t + .25, h);
      break;
    }
    case 'bell': { // clochette : partiel inharmonique, longue extinction
      const g = env(t, .04 * note.vel, .005, 2.2);
      osc('sine', freq(note.midi + 12), t, t + 2.2, g);
      const h = env(t, .012 * note.vel, .005, 1.2);
      osc('sine', freq(note.midi + 12) * 2.76, t, t + 1.2, h);
      break;
    }
    case 'shaker': {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 7000;
      const g = env(t, .012 * note.vel, .004, .07);
      src.connect(hp);
      hp.connect(g);
      src.start(t);
      src.stop(t + .1);
      break;
    }
  }
}

// Programme ce qui doit sonner dans la seconde et demie qui vient
function tick() {
  if (!ctx || ctx.state !== 'running') return;
  while (nextTime < ctx.currentTime + 1.5) {
    if (track instanceof AudioBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = track;
      src.connect(trackOut);
      src.start(nextTime);
      nextTime += TRACK.loop;
    } else {
      for (const note of composeBar(bar)) play(note, nextTime);
      nextTime += BAR;
      bar++;
    }
  }
}

// Télécharge et décode le morceau (une fois, au premier toucher : rien pour qui a coupé la musique)
async function loadTrack() {
  track = 'loading';
  try {
    const res = await fetch(TRACK.url);
    if (!res.ok) throw new Error(`musique : ${res.status}`);
    track = await ctx.decodeAudioData(await res.arrayBuffer());
  } catch (e) {
    console.warn(e);
    track = 'failed';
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
  if (!ctx && !setup()) return;
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch { return; } }
  if (track === null) loadTrack(); // start() est rappelé quand il est prêt
  if (track === 'loading') return;
  if (!timer) {
    nextTime = Math.max(nextTime, ctx.currentTime + .1);
    tick();
    timer = window.setInterval(tick, 300);
  }
  fadeTo(ducked ? DUCKED : VOLUME, 1.5);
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
  if (ctx && timer) fadeTo(on ? DUCKED : VOLUME, on ? .15 : .8);
}

/** À appeler une fois au démarrage : la musique démarre au premier toucher, s'arrête en arrière-plan. */
export function initMusic() {
  const unlock = () => start();
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else start(); });
}
