// ============================================================
//  Bruitages : les sons courts de l'app (réponses, animal, boutique, duel).
//  Fichiers générés par tools/gen_sfx.mjs dans audio/sfx/<id>.mp3 (sources : design/sons/),
//  ou découpés dans un fichier fourni par tools/cut_sfx.mjs (les rires).
//
//  Web Audio (latence faible, sons superposables), contexte séparé de la musique : couper la
//  musique ne coupe pas les bruitages, et inversement. Préférence : localStorage.sfx = 'off'.
//  Tout est téléchargé et décodé au premier toucher (~400 Ko) ; un son pas encore prêt est
//  simplement sauté. Sur iPhone, ils passent même en mode silencieux (playThroughSilentSwitch).
//
//  Niveaux : chaque fichier est ramené au même volume perçu (RMS) au décodage, puis multiplié
//  par son gain ci-dessous (un clic d'interface doit rester discret). vary : léger changement de
//  hauteur à chaque lecture, pour les sons répétés (pas d'effet mitraillette).
// ============================================================

export const SOUNDS = {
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
  hello_chien: { gain: 0.75, vary: 0.06 },
  hello_capybara: { gain: 0.8, vary: 0.06 },
  pet_chat: { gain: 0.75 },
  pet_chien: { gain: 0.7 },
  pet_capybara: { gain: 0.75 },
  pour: { gain: 0.7 },
  eat_kibble: { gain: 0.6 },
  eat_fruit: { gain: 0.6 },
  throw: { gain: 0.55, vary: 0.1 },
  bounce: { gain: 0.5, vary: 0.12 },
  call: { gain: 0.75 },
  stranger_chat: { gain: 0.8, vary: 0.06 },
  stranger_chien: { gain: 0.8, vary: 0.06 },
  stranger_capybara: { gain: 0.8, vary: 0.06 },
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
  whimper_chien: { gain: 0.7, vary: 0.05 },
  whimper_capybara: { gain: 0.7, vary: 0.05 },
  heal: { gain: 0.8 },
};

export const sfxUrl = id => `audio/sfx/${id}.mp3`;

const MASTER = 0.9; // à volume 100 %
const TARGET_RMS = 0.18; // niveau commun avant le gain propre à chaque son

let ctx = null, master = null, loading = false, broken = false;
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
  if (master) master.gain.setTargetAtTime(MASTER * vol, ctx.currentTime, 0.02);
}

/** Active ou coupe les bruitages (mémorisé). */
export function setSfxEnabled(on) {
  try { localStorage.setItem("sfx", on ? "on" : "off"); } catch { /* navigation privée */ }
  if (on) unlock();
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

async function loadAll() {
  loading = true;
  await Promise.all(Object.keys(SOUNDS).map(async id => {
    try {
      const res = await fetch(sfxUrl(id));
      if (!res.ok) throw new Error(`${id} : ${res.status}`);
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      buffers.set(id, { buffer, norm: normalize(buffer) });
    } catch (e) { console.warn("bruitage", e); }
  }));
  loading = false;
}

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
  if (!loading && buffers.size < Object.keys(SOUNDS).length) loadAll();
}

/**
 * Joue un bruitage. Options : volume (multiplicateur), delay (s), every (s : pas plus d'une fois
 * par intervalle, pour les sons déclenchés en rafale), loop (en boucle jusqu'à stop : la pluie ;
 * les bords du fichier, silence d'encodage du MP3, sont sautés). Renvoie { stop } (fondu court), ou null.
 */
export function playSfx(id, { volume = 1, delay = 0, every = 0, loop = false } = {}) {
  if (!sfxEnabled() || !ctx || ctx.state !== "running") return null;
  const entry = buffers.get(id), def = SOUNDS[id];
  if (!entry || !def) return null;
  const now = ctx.currentTime;
  if (every && now - (lastPlayed.get(id) ?? -1e9) < every) return null;
  lastPlayed.set(id, now);
  const src = ctx.createBufferSource();
  src.buffer = entry.buffer;
  if (def.vary) src.playbackRate.value = 1 + (Math.random() * 2 - 1) * def.vary;
  if (loop) {
    src.loop = true;
    src.loopStart = 0.15;
    src.loopEnd = Math.max(0.3, entry.buffer.duration - 0.15);
  }
  const g = ctx.createGain();
  g.gain.value = entry.norm * def.gain * volume;
  src.connect(g).connect(master);
  src.start(now + delay);
  const c = ctx; // le contexte peut être recréé entre-temps
  return {
    stop() {
      if (c.state === "closed") return;
      const t = c.currentTime;
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.15);
      src.stop(t + 0.2);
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
    const icon = new URL(`${import.meta.env?.BASE_URL ?? "/Capy/"}icons/icon-512.png`, location.href).href;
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
