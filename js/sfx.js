// ============================================================
//  Bruitages : les sons courts de l'app (réponses, animal, boutique, duel).
//  Fichiers générés par tools/gen_sfx.mjs dans audio/sfx/<id>.mp3 (sources : design/sons/),
//  ou découpés dans un fichier fourni par tools/cut_sfx.mjs (les rires).
//
//  Web Audio (latence faible, sons superposables), contexte séparé de la musique : couper la
//  musique ne coupe pas les bruitages, et inversement. Préférence : localStorage.sfx = 'off'.
//  Les MP3 sont téléchargés et décodés au premier toucher. Les WAV synthétisés par
//  tools/farces_sons.py sont chargés à la demande. Un son pas encore prêt est
//  simplement sauté. Sur iPhone, ils passent même en mode silencieux (playThroughSilentSwitch).
//
//  Niveaux : chaque fichier est ramené au même volume perçu (RMS) au décodage, puis multiplié
//  par son gain ci-dessous (un clic d'interface doit rester discret). vary : léger changement de
//  hauteur à chaque lecture, pour les sons répétés (pas d'effet mitraillette).
// ============================================================

export const SYNTH = {
  growl: { gain: .74, vary: .07 },
  rattle: { gain: .68, vary: .06 },
  thump: { gain: .64, vary: .13 },
  squeak: { gain: .56, vary: .09 },
  gust: { gain: .58, vary: .05 },
  vacuum: { gain: .46 },
};

const common = {
  tap: { gain: 0.3, vary: 0.08 },
  tile: { gain: 0.4, vary: 0.1 },
  good: { gain: 0.8 },
  streak: { gain: 0.85 },
  bad: { gain: 0.7 },
  lesson_win: { gain: 0.9 },
  lesson_fail: { gain: 0.75 },
  coins: { gain: 0.7, vary: 0.05 },
  buy: { gain: 0.8 },
  hello_chat: { gain: 0.8, vary: 0.06 },
  pet_chat: { gain: 0.75 },
  pour: { gain: 0.7 },
  eat_kibble: { gain: 0.6 },
  eat_fruit: { gain: 0.6 },
  throw: { gain: 0.55, vary: 0.1 },
  bounce: { gain: 0.5, vary: 0.12 },
  call: { gain: 0.75 },
  stranger_chat: { gain: 0.8, vary: 0.06 },
  // Les compagnons (js/compagnons.js)
  hello_renard: { gain: 0.7, vary: 0.06 },
  pet_renard: { gain: 0.65 },
  stranger_renard: { gain: 0.75, vary: 0.06 },
  hello_alpaga: { gain: 0.7, vary: 0.06 },
  pet_alpaga: { gain: 0.65 },
  stranger_alpaga: { gain: 0.75, vary: 0.06 },
  hello_lemur: { gain: 0.7, vary: 0.06 },
  pet_lemur: { gain: 0.65 },
  stranger_lemur: { gain: 0.75, vary: 0.06 },
  hello_canard: { gain: 0.7, vary: 0.06 },
  pet_canard: { gain: 0.65 },
  stranger_canard: { gain: 0.75, vary: 0.06 },
  huff: { gain: 0.7, vary: 0.08 },
  zip: { gain: 0.6, vary: 0.08 },
  boing: { gain: 0.65 },
  playdead: { gain: 0.7 },
  letter: { gain: 0.8 },
  seal: { gain: 0.75 },
  envelope: { gain: 0.8 },
  count: { gain: 0.6 },
  go: { gain: 0.7 },
  pull: { gain: 0.55, vary: 0.12 },
  duel_win: { gain: 0.9 },
  duel_lose: { gain: 0.8 },
  splash: { gain: 0.75 },
  invite: { gain: 0.85 },
  // Découpés dans un fichier fourni (tools/cut_sfx.mjs), pas générés : l'animal de l'autre se moque
  laugh_1: { gain: 0.8 },
  laugh_2: { gain: 0.8 },
  laugh_3: { gain: 0.8 },
  laugh_4: { gain: 0.8 },
  fahh: { gain: 0.8 },
  // Urgences : la pluie (en boucle, loop) et l'animal qui s'ébroue
  rain: { gain: 0.45 },
  shake: { gain: 0.7, vary: 0.05 },
  buzz: { gain: 0.4 },
  swat: { gain: 0.7, vary: 0.12 },
  // Maladie (migration 024) : il gémit quand on le caresse malade ; la guérison
  whimper_chat: { gain: 0.7, vary: 0.05 },
  whimper_renard: { gain: 0.7, vary: 0.05 },
  whimper_alpaga: { gain: 0.7, vary: 0.05 },
  whimper_lemur: { gain: 0.7, vary: 0.05 },
  whimper_canard: { gain: 0.7, vary: 0.05 },
  heal: { gain: 0.8 },
  // Coups de folie (js/folies.js) : l'éternuement, les pas de loup
  sneeze: { gain: 0.8, vary: 0.06 },
  sneak: { gain: 0.6 },
  // Les visiteurs (js/visiteurs.js) : ovni, pince, canards, boule disco
  ufo: { gain: 0.4 },
  ufo_beam: { gain: 0.55 },
  claw: { gain: 0.35 },
  claw_grab: { gain: 0.6 },
  hug: { gain: 0.7 },
  claw_shake: { gain: 0.6, vary: 0.08 },
  ducks: { gain: 0.55 },
  fake_quack: { gain: 0.8 },
  disco: { gain: 0.6 },
  disco_stop: { gain: 0.6 },
};

export const SOUNDS = { ...common, ...SYNTH };
export const sfxUrl = id => `audio/sfx/${id}.${SYNTH[id] ? "wav" : "mp3"}`;

const MASTER = 0.9; // à volume 100 %
const TARGET_RMS = 0.18; // niveau commun avant le gain propre à chaque son

let ctx = null, master = null, broken = false;
const loading = new Set();
// Un téléchargement interrompu sera repris au prochain geste, y compris pour les WAV.
const pending = new Set(Object.keys(common));
const buffers = new Map(); // id → { buffer, norm }
const lastPlayed = new Map();

export function sfxEnabled() {
  try { return localStorage.getItem("sfx") !== "off"; } catch { return true; }
}

// Volume réglé dans le menu (0 à 1), mémorisé dans localStorage.sfx_volume
export function sfxVolume() {
  try { const v = parseFloat(localStorage.getItem("sfx_volume") ?? ""); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1; } catch { return 1; }
}

/** Règle le volume des bruitages (0 à 1, mémorisé). */
export function setSfxVolume(v) {
  const vol = Math.min(1, Math.max(0, v));
  try { localStorage.setItem("sfx_volume", String(vol)); } catch { /* navigation privée */ }
  if (master) master.gain.setTargetAtTime(sfxEnabled() ? MASTER * vol : 0, ctx.currentTime, 0.02);
}

/** Active ou coupe les bruitages (mémorisé). */
export function setSfxEnabled(on) {
  try { localStorage.setItem("sfx", on ? "on" : "off"); } catch { /* navigation privée */ }
  if (on) unlock();
  if (master) master.gain.setTargetAtTime(on ? MASTER * sfxVolume() : 0, ctx.currentTime, .02);
}

// Volume perçu : RMS des passages audibles (le silence de fin ne compte pas), plafonné par la crête
function normalize(buffer) {
  const data = buffer.getChannelData(0);
  let sum = 0, n = 0, peak = 0;
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
    if (a > 0.01) { sum += a * a; n++; }
  }
  if (!n || !peak) return 1;
  const rms = Math.sqrt(sum / n);
  return Math.min(TARGET_RMS / rms, 0.95 / peak);
}

export async function prepareSfx(id) {
  if (!ctx || loading.has(id) || buffers.has(id)) return;
  pending.add(id);
  loading.add(id);
  try {
    const res = await fetch((import.meta.env?.BASE_URL ?? "/Capy/") + sfxUrl(id));
    if (!res.ok) throw new Error(`${id} : ${res.status}`);
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
    buffers.set(id, { buffer, norm: normalize(buffer) });
    pending.delete(id);
  } catch (e) { console.warn("bruitage", e); }
  finally { loading.delete(id); }
}

export function sfxReady() {
  return ctx?.state === "running" && !document.hidden && sfxEnabled();
}

/** Le contexte et la sortie des bruitages (réglage et volume du menu compris), pour js/bombe-son.js ; null avant le premier toucher ou s'ils sont coupés. */
export const sfxOutput = () => (ctx && master && sfxEnabled() ? { ctx, master } : null);

// Crée le contexte audio (ou le recrée : iOS peut le laisser « interrupted » ou muet après un
// passage en arrière-plan ou un appel). Les sons déjà décodés (AudioBuffer) resservent tels quels.
function createContext() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  if (ctx) ctx.close().catch(() => {});
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = MASTER * sfxVolume();
  master.connect(ctx.destination);
  return true;
}

// À chaque toucher : démarre le son, ou le répare s'il est bloqué
function unlock() {
  if (!sfxEnabled()) return;
  const dead = !ctx || ctx.state === "closed" || ctx.state === "interrupted";
  // broken : le toucher d'avant n'a pas réussi à le relancer
  if ((dead || (broken && ctx.state !== "running")) && !createContext()) return;
  broken = false;
  if (ctx.state !== "running") {
    const c = ctx;
    // Sur iPhone, la promesse de resume() peut ne jamais se régler : on regarde l'état un peu après.
    // Toujours pas parti : contexte cassé, on en refait un au toucher suivant.
    c.resume().catch(() => {});
    setTimeout(() => { if (c === ctx && c.state !== "running" && !document.hidden) broken = true; }, 600);
  }
  for (const id of pending) prepareSfx(id);
}

/**
 * Joue un bruitage. Options : volume (multiplicateur), delay (s), every (s : pas plus d'une fois
 * par intervalle, pour les sons déclenchés en rafale), loop (en boucle jusqu'à stop : la pluie ;
 * les bords du fichier, silence d'encodage du MP3, sont sautés). Renvoie { stop(fade, rate) }, ou null :
 * fondu de `fade` secondes, la hauteur glissant jusqu'à `rate` fois l'actuelle (un moteur qui cale).
 */
export function playSfx(id, { volume = 1, delay = 0, every = 0, loop = false, rate = 1, lowpass = 0, pan = 0 } = {}) {
  if (!sfxEnabled() || !ctx || ctx.state !== "running") return null;
  const entry = buffers.get(id), def = SOUNDS[id];
  if (!entry || !def) return null;
  const now = ctx.currentTime;
  if (every && now - (lastPlayed.get(id) ?? -1e9) < every) return null;
  lastPlayed.set(id, now);
  const src = ctx.createBufferSource();
  src.buffer = entry.buffer;
  src.playbackRate.value = rate * (def.vary ? 1 + (Math.random() * 2 - 1) * def.vary : 1);
  if (loop) {
    src.loop = true;
    src.loopStart = 0.15;
    src.loopEnd = Math.max(0.3, entry.buffer.duration - 0.15);
  }
  const g = ctx.createGain();
  g.gain.value = entry.norm * def.gain * volume;
  let node = src;
  if (lowpass) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    node = node.connect(filter);
  }
  if (pan && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    node = node.connect(stereo);
  }
  node.connect(g).connect(master);
  let ended = false;
  src.onended = () => { ended = true; };
  src.start(now + delay);
  const c = ctx; // le contexte peut être recréé entre-temps
  return {
    get ended() { return ended || c.state === "closed"; },
    stop(fade = 0.15, rate = 1) {
      if (c.state === "closed") return;
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + fade);
      if (rate !== 1) {
        src.playbackRate.setValueAtTime(src.playbackRate.value, t);
        src.playbackRate.linearRampToValueAtTime(src.playbackRate.value * rate, t + fade);
      }
      src.stop(t + fade + 0.05);
    },
  };
}

/**
 * iPhone : par défaut, Web Audio est un son « d'ambiance » que le bouton silencieux coupe (le
 * téléphone de Christina, en silencieux, n'entendait rien). « playback » : les sons de l'app
 * passent quand même ; contrepartie : la musique d'une autre app (Spotify…) se met en pause tant
 * que Capy joue. Audio Session API : Safari seulement, ignorée ailleurs. Partagée avec js/music.js.
 */
export function playThroughSilentSwitch() {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* non pris en charge */ }
  showAppInNowPlaying();
}

/**
 * En « playback », iOS traite Capy comme un lecteur : l'île dynamique et l'écran verrouillé montrent
 * « en cours de lecture », avec un haut-parleur gris faute d'image. On lui donne le nom et l'icône
 * de l'app (Media Session API ; 512 px carrée, sinon iOS ne l'affiche pas).
 */
function showAppInNowPlaying() {
  try {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    const icon = new URL(`${import.meta.env?.BASE_URL ?? "/Capy/"}icons/${document.documentElement.dataset.theme || "carnet"}-512.png`, location.href).href;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: "Capy", artist: "Capy",
      artwork: [{ src: icon, sizes: "512x512", type: "image/png" }],
    });
  } catch { /* non pris en charge */ }
}

/** À appeler une fois au démarrage : les sons se chargent au premier toucher (règle iPhone). */
export function initSfx() {
  playThroughSilentSwitch();
  for (const ev of ["pointerdown", "touchend", "click", "keydown"]) window.addEventListener(ev, unlock, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (sfxEnabled()) ctx.resume().catch(() => {});
  });
}
