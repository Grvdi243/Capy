// ============================================================
//  Voix : prononciation des mots et des phrases de la langue apprise.
//  Les MP3 sont générés hors ligne par tools/gen_audio.mjs dans audio/<langue>/<voix>/ ;
//  quand une langue a plusieurs voix, chaque écoute en tire une au hasard.
//  Partie pure en haut (partagée avec le script et testée sous Node),
//  partie navigateur en bas (rien n'est touché au chargement du module).
// ============================================================
import { normalize, tileWords, visibleLessons, canTile, sceneOf } from "./course.js";
import { duckMusic } from "./music.js";

// Le seul endroit où l'on choisit les voix. Changer ici, puis :
//   node tools/gen_audio.mjs --only <langue> --redo-all
// Formule Creator d'ElevenLabs (déc. 2026) : toutes les voix de la bibliothèque passent par l'API.
// `id` = nom du dossier des MP3 ; plusieurs voix : tirées au hasard à chaque écoute.
export const VOICES = {
  lingala: [
    { id: "mbayo", name: "Mbayo", voiceId: "W7cPrdsmulsYkUzeQZYe", model: "eleven_v4", lang: "ln" },
    { id: "abi", name: "Abi", voiceId: "XTAYpp1U7l1afYLNuHII", model: "eleven_v4", lang: "ln" },
  ],
  espagnol: [
    { id: "matilda", name: "Matilda", voiceId: "XrExE9yKIg1WjnnlVkGX", model: "eleven_v4", lang: "es" },
    { id: "esau", name: "Esaú", voiceId: "DZksvRcjbVkbnIwYVMEQ", model: "eleven_v4", lang: "es" }, // équatorien (Carchi), choisi par Glady
  ],
  anglais: [ // américaines, choisies par Claude (lectures vérifiées par Scribe)
    { id: "abigail", name: "Abigail", voiceId: "7jQ3jNk3Fcw65sWUmzun", model: "eleven_v4", lang: "en" },
    { id: "tyler", name: "Tyler", voiceId: "raMcNf2S8wCmuaBcyI6E", model: "eleven_v4", lang: "en" },
  ],
};
const firstVoice = course => VOICES[course]?.[0]?.id;
// Une voix de la langue, au hasard (rand injectable pour les tests)
export function pickVoice(course, rand = Math.random) {
  const list = VOICES[course] ?? [];
  return list[Math.min(list.length - 1, Math.floor(rand() * list.length))]?.id;
}

// FNV-1a 32 bits, en 8 caractères hexadécimaux
export function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const nfc = s => s.normalize("NFC");
// Un mot : sans casse ni ponctuation (« Mbote » en début de phrase = « mbote »)
export const wordKey = w => "w" + fnv1a(normalize(nfc(w)));
// Une phrase : telle quelle (la ponctuation change l'intonation), espaces ramenés à un
export const phraseKey = p => "p" + fnv1a(nfc(p).replace(/\s+/g, " ").trim());
// Ce que la voix lit : « Malamu / bien » → « Malamu, bien »
// Mots mal lus par les voix : ce qu'on leur donne à lire à la place (repérés par Glady le 22/12/2026)
export const SAY_AS = {
  lingala: { soso: "sosso", ntango: "tango", madesu: "madéssou", pondu: "pondou", ebele: "ébélé", litabe: "litabé", musuni: "mussuni", naye: "nayé", baye: "bayé", nalie: "nalié", mokie: "mukié" },
};
// Pareil, mais pour un mot lu seul (étiquette) : dans une phrase, la voix le dit bien. « live » est ici toujours le
// verbe (« liv »), les lettres s'épellent (repéré par tools/verifier_voix.mjs)
export const SAY_ALONE = {
  anglais: { g: "gee", h: "aitch", j: "jay", i: "I", live: "liv", lives: "livz" },
};
export const spokenWord = (w, course) => SAY_ALONE[course]?.[w] ?? spoken(w, course);
export const spoken = (p, course) => p.replace(/\s*\/\s*/g, ", ").replace(/\p{L}+/gu, w => SAY_AS[course]?.[w.toLowerCase()] ?? w);

export const wordUrl = (course, w, voice = firstVoice(course)) => `audio/${course}/${voice}/${wordKey(w)}.mp3`;
export const phraseUrl = (course, p, voice = firstVoice(course)) => `audio/${course}/${voice}/${phraseKey(p)}.mp3`;
// Le fichier de chaque voix (pour précharger)
export const wordUrls = (course, w) => (VOICES[course] ?? []).map(v => wordUrl(course, w, v.id));
export const phraseUrls = (course, p) => (VOICES[course] ?? []).map(v => phraseUrl(course, p, v.id));

// Ce qui est réellement joué : les phrases qui peuvent devenir des étiquettes, les répliques
// des scènes relues, et les mots de toutes les phrases de la leçon (les leurres en viennent),
// en minuscules, sans « / »
// drafts : aussi les leçons et les scènes pas encore relues (tools/gen_audio.mjs, pour les écouter avant de les valider)
export function collectTexts(course, { drafts = false } = {}) {
  const phrases = new Set(), words = new Set();
  for (const l of drafts ? course.lessons : visibleLessons(course)) {
    for (const it of l.items) {
      if (canTile(it)) phrases.add(it.t);
      for (const w of tileWords(it.t)) if (w !== "/") words.add(normalize(nfc(w)));
    }
    // Les répliques d'une scène relue : lues en entier (dans la voix de leur personnage)
    for (const line of (drafts ? l.scene : sceneOf(l))?.lines ?? []) phrases.add(line.t);
  }
  return { phrases: [...phrases], words: [...words].filter(Boolean) };
}

// ---------------- Navigateur ----------------
const MUTE_KEY = "voice_muted";
let player = null;

export const isMuted = () => localStorage.getItem(MUTE_KEY) === "1";
export function setMuted(muted) {
  localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  if (muted) stopVoice(); // une scène en cours s'arrête aussi
  else if (typeof Audio !== "undefined") debloqueVoix(); // remise en route d'un toucher
}

// Lecture enchaînée (scènes) : `seq` annule une séquence dès qu'autre chose joue ou qu'on l'arrête ;
// `afterEnd` = la suite de la séquence en cours (la musique reste baissée entre deux répliques)
let seq = 0;
let afterEnd = null;
let onStop = null; // prévient la séquence arrêtée (la bulle ne reste pas surlignée)
let parle = null; // la voix en cours : { fin, depart (promesses), finie(), part(), partie } ; une voix remplacée finit, la suivante prend sa place
// La voix ne part pas (fichier absent, lecture refusée, réseau faible) : les exercices à l'oreille cèdent la place (src/lib/ecoute.ts).
// Remis à zéro dès qu'une voix joue
let panne = false;
export const voiceBroken = () => panne;
const LENT = .62; // « Lentement » : le même enregistrement ralenti, sans devenir grave
// Qui veut savoir quelle voix part (son fichier) ou se tait (null) : les mots qui s'allument (src/components/Dits.tsx)
const oreilles = new Set();
/** @param {(url: string | null) => void} f @returns {() => void} */
export function onVoix(f) { oreilles.add(f); return () => { oreilles.delete(f); }; }
const annonce = url => { for (const f of oreilles) f(url); };
function commence() { let finie, part; const fin = new Promise(ok => { finie = ok; }), depart = new Promise(ok => { part = ok; }); parle = { fin, finie, depart, part, partie: false }; }
function termine() { const p = parle; parle = null; p?.finie(); }
function cancel() {
  seq++; afterEnd = null; termine(); annonce(null);
  const f = onStop; onStop = null; f?.();
}

function getPlayer() {
  if (!player) {
    player = new Audio();
    // La musique d'ambiance baisse pendant qu'une voix parle
    player.addEventListener("play", () => { if (parle) duckMusic(true); }); // le silence de debloqueVoix ne compte pas
    player.addEventListener("playing", () => { panne = false; if (parle) { parle.partie = true; parle.part(); } });
    player.addEventListener("error", () => { panne = true; });
    player.addEventListener("ended", () => {
      if (!player.ended) return; // la fin d'une voix déjà remplacée, arrivée en retard
      const next = afterEnd;
      afterEnd = null;
      if (next) next(); else { termine(); duckMusic(false); }
    });
    for (const ev of ["pause", "error"]) player.addEventListener(ev, () => { if (!afterEnd) duckMusic(false); });
  }
  return player;
}

// La voix coupée est un réglage du quiz ; ailleurs, toucher « Écouter » veut dire qu'on veut entendre : `force`.
// lent : ralentie sans changer de hauteur (exercices à l'oreille). À appeler directement dans le gestionnaire du tap, sans await avant (iPhone)
function play(url, { force = false, lent = false } = {}) {
  cancel(); // une séquence en cours s'arrête
  if (isMuted() && !force) return;
  const p = getPlayer();
  p.pause();
  const my = seq;
  commence();
  p.src = url;
  p.preservesPitch = true; p.webkitPreservesPitch = true;
  p.defaultPlaybackRate = p.playbackRate = lent ? LENT : 1;
  annonce(url);
  p.play().catch(() => { if (my === seq) { panne = true; termine(); } }); // remplacée ou arrêtée avant d'avoir commencé : rien de cassé ; fichier absent ou lecture refusée : silence, l'exercice continue
}

/**
 * Tenue quand plus aucune voix ne parle (finie, arrêtée, coupée, en échec) : la question suivante l'attend. Pas partie au bout de
 * depart ms (réseau faible), ou encore là au bout de max ms (un appel l'a mise en pause) : elle est arrêtée, on n'attend plus.
 */
export async function voiceEnd({ max = 6000, depart = 1500 } = {}) {
  let trop = false; const minuteries = [];
  const dans = (ms, f) => new Promise(ok => { minuteries.push(setTimeout(() => { f?.(); ok(); }, ms)); });
  const assez = dans(max, () => { trop = true; });
  while (parle && !trop) {
    const p = parle;
    if (p.partie) { await Promise.race([p.fin, assez]); continue; }
    await Promise.race([p.fin, p.depart, assez, dans(depart)]);
    if (parle === p && !p.partie) { panne = true; break; } // elle n'est pas partie à temps
  }
  if (parle) stopVoice();
  minuteries.forEach(clearTimeout);
}

/**
 * Exercices à l'oreille : la voix lancée toute seule est-elle partie ? Sinon (réseau faible, lecture refusée), elle est arrêtée et
 * l'exercice cède sa place. Ne coupe jamais une voix qui joue : on peut réécouter, « Lentement » compris, aussi longtemps qu'on veut.
 */
export async function voicePartie(depart = 1500) {
  while (parle && !parle.partie) {
    const p = parle; let m;
    await Promise.race([p.fin, p.depart, new Promise(ok => { m = setTimeout(ok, depart); })]);
    clearTimeout(m);
    if (parle === p && !p.partie) { panne = true; stopVoice(); }
  }
  return !panne;
}

// iPhone : un lecteur qui n'a jamais joué dans un toucher peut refuser une voix qui part seule. À appeler dans le toucher
// qui ouvre un exercice (setView de src/app/context.tsx) : il joue un court silence, une fois.
let debloque = false;
export function debloqueVoix() {
  if (debloque || parle || isMuted()) return;
  debloque = true;
  const wav = new Uint8Array(44 + 400).fill(128), v = new DataView(wav.buffer), mot = (i, s) => [...s].forEach((c, k) => { wav[i + k] = c.charCodeAt(0); });
  mot(0, "RIFF"); v.setUint32(4, 436, true); mot(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); // 8 bits, une voie
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); mot(36, "data"); v.setUint32(40, 400, true);
  const p = getPlayer();
  p.src = URL.createObjectURL(new Blob([wav], { type: "audio/wav" })); // blob: permis par la CSP, data: non
  p.play().catch(() => { debloque = false; });
}

// Avancement (0 à 1) de la voix en cours, pour la forme d'onde d'une bulle de message vocal
export function voiceProgress() {
  if (!player || !player.duration || !isFinite(player.duration)) return 0;
  return Math.min(1, player.currentTime / player.duration);
}

export function stopVoice() {
  cancel();
  player?.pause();
}

// Joue les fichiers l'un après l'autre ; onLine(i) à chaque début, onLine(-1) à la fin ou à l'arrêt.
// Lecture refusée en cours de route (iPhone) : la séquence s'arrête, chaque réplique reste jouable au toucher.
/** @param {string[]} urls @param {(i: number) => void} [onLine] @param {{ force?: boolean }} [options] */
export function playSequence(urls, onLine = () => {}, { force = false } = {}) {
  stopVoice();
  if ((isMuted() && !force) || !urls.length) return;
  const my = seq;
  const p = getPlayer();
  p.defaultPlaybackRate = p.playbackRate = 1; // la voix d'avant a pu être ralentie (« Lentement »)
  commence();
  onStop = () => onLine(-1);
  const step = i => {
    if (my !== seq) return;
    if (i >= urls.length) { afterEnd = null; onStop = null; termine(); onLine(-1); duckMusic(false); return; }
    onLine(i);
    afterEnd = () => step(i + 1);
    p.src = urls[i];
    p.play().catch(() => { if (my === seq) stopVoice(); }); // stopVoice prévient (onLine(-1))
  };
  step(0);
}

/** @param {string} course @param {string} w @param {{ force?: boolean, lent?: boolean }} [options] */
export const sayWord = (course, w, options) => play(wordUrl(course, w, pickVoice(course)), options);
/** @param {string} course @param {string} p @param {{ force?: boolean, lent?: boolean }} [options] */
export const sayPhrase = (course, p, options) => play(phraseUrl(course, p, pickVoice(course)), options);

// Remplit le cache HTTP à l'avance (preload est ignoré sur iPhone)
const warmed = new Set();
export function warm(urls) {
  for (const u of urls) {
    if (warmed.has(u)) continue;
    warmed.add(u);
    fetch(u).catch(() => {});
  }
}
