// ============================================================
//  Voix : prononciation des mots et des phrases, dans l'exercice
//  « remets les mots en ordre » du quiz seulement.
//  Les MP3 sont générés hors ligne par tools/gen_audio.mjs dans audio/<langue>/.
//  Partie pure en haut (partagée avec le script et testée sous Node),
//  partie navigateur en bas (rien n'est touché au chargement du module).
// ============================================================
import { normalize, tileWords, visibleLessons, canTile } from "./course.js";
import { duckMusic } from "./music.js";

// Le seul endroit où l'on choisit les voix. Changer ici, puis :
//   node tools/gen_audio.mjs --only <langue> --redo-all
// Formule gratuite : seulement les voix « premade » par l'API (Mbayo et Joshua demandent un abonnement).
export const VOICES = {
  lingala: { voiceId: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice", model: "eleven_v3", lang: "ln" },
  espagnol: { voiceId: "XrExE9yKIg1WjnnlVkGX", name: "Matilda", model: "eleven_v4", lang: "es" },
};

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
export const spoken = p => p.replace(/\s*\/\s*/g, ", ");

export const wordUrl = (course, w) => `audio/${course}/${wordKey(w)}.mp3`;
export const phraseUrl = (course, p) => `audio/${course}/${phraseKey(p)}.mp3`;

// Ce qui est réellement joué : les phrases qui peuvent devenir des étiquettes, et les mots
// de toutes les phrases de la leçon (les leurres en viennent), en minuscules, sans « / »
export function collectTexts(course) {
  const phrases = new Set(), words = new Set();
  for (const l of visibleLessons(course)) {
    for (const it of l.items) {
      if (canTile(it)) phrases.add(it.t);
      for (const w of tileWords(it.t)) if (w !== "/") words.add(normalize(nfc(w)));
    }
  }
  return { phrases: [...phrases], words: [...words].filter(Boolean) };
}

// ---------------- Navigateur ----------------
const MUTE_KEY = "voice_muted";
let player = null;

export const isMuted = () => localStorage.getItem(MUTE_KEY) === "1";
export function setMuted(muted) {
  localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  if (muted) player?.pause();
}

// À appeler directement dans le gestionnaire du tap, sans await avant (iPhone)
function play(url) {
  if (isMuted()) return;
  if (!player) {
    player = new Audio();
    // La musique d'ambiance baisse pendant qu'une voix parle
    player.addEventListener("play", () => duckMusic(true));
    for (const ev of ["ended", "pause", "error"]) player.addEventListener(ev, () => duckMusic(false));
  }
  player.pause();
  player.src = url;
  player.play().catch(() => {}); // fichier absent ou lecture refusée : silence, l'exercice continue
}
export const sayWord = (course, w) => play(wordUrl(course, w));
export const sayPhrase = (course, p) => play(phraseUrl(course, p));

// Remplit le cache HTTP à l'avance (preload est ignoré sur iPhone)
const warmed = new Set();
export function warm(urls) {
  for (const u of urls) {
    if (warmed.has(u)) continue;
    warmed.add(u);
    fetch(u).catch(() => {});
  }
}
