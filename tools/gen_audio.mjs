// Génère les MP3 des phrases et des mots, pour chaque voix de chaque langue (js/voice.js VOICES),
// à lancer depuis la racine du projet :
//   node tools/gen_audio.mjs [options]
//   --dry-run          compte seulement (fichiers, caractères) ; n'appelle pas l'API
//   --only <langue>    lingala, espagnol ou anglais
//   --voice <id>       une seule voix (ex. abi)
//   --limit <N>        au plus N fichiers générés (essai)
//   --redo "<texte>"   régénère ce mot ou cette phrase même s'il existe déjà
//   --redo-all         régénère tout (après un changement de voix dans js/voice.js)
//   --clean-only       ne génère rien : renettoie tout depuis les originaux (après un réglage de tools/clean_audio.mjs)
//   Deux textes à la fois ; deux voix en même temps : lancer le script deux fois avec --voice (4 demandes, sous la limite Creator)
//   --prune            supprime les MP3 qui ne correspondent plus à aucun texte
// Original d'ElevenLabs gardé dans design/voix/brut/<langue>/<voix>/ (hors git), puis retouché selon la voix
// (PROFILES de tools/clean_audio.mjs, ffmpeg : variable FFMPEG) vers public/audio/<langue>/<voix>/.
// Clé : ELEVENLABS_API_KEY dans .env (ignoré par git, jamais affichée).
import fs from "node:fs";
import path from "node:path";
import { COURSES } from "../js/lessons.js";
import { normalize } from "../js/course.js";
import { VOICES, collectTexts, spoken, spokenWord, wordKey, phraseKey } from "../js/voice.js";
import { cleanVoice } from "./clean_audio.mjs";

const args = process.argv.slice(2);
const has = name => args.includes(name);
const value = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const dry = has("--dry-run"), prune = has("--prune"), redoAll = has("--redo-all"), cleanOnly = has("--clean-only");
const only = value("--only"), redo = value("--redo"), onlyVoice = value("--voice");
const limit = value("--limit") ? Number(value("--limit")) : Infinity;
if (only && !COURSES[only]) { console.error(`Langue inconnue : ${only}`); process.exit(1); }

const sleep = ms => new Promise(r => setTimeout(r, ms));

function jobsFor(course) {
  const { phrases, words } = collectTexts(COURSES[course], { drafts: true }); // scènes à relire comprises
  return [
    ...phrases.map(p => ({ file: `${phraseKey(p)}.mp3`, label: p, text: spoken(p, course) })),
    ...words.map(w => ({ file: `${wordKey(w)}.mp3`, label: w, text: spokenWord(w, course) })),
  ];
}

async function tts(voice, text, key) {
  // 44,1 kHz 64 kbit/s : le 22 kHz 32 kbit/s d'avant ajoutait du grain
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}?output_format=mp3_44100_64`;
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(url, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: voice.model, language_code: voice.lang }),
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    // 409 : voix de la bibliothèque en cours d'ajout par une autre demande
    if ((r.status === 409 || r.status === 429 || r.status >= 500) && attempt < 5) { await sleep(2000 * attempt); continue; }
    throw new Error(`HTTP ${r.status} : ${(await r.text()).slice(0, 300)}`);
  }
}

let key = null;
if (!dry && !cleanOnly) {
  process.loadEnvFile(".env");
  key = process.env.ELEVENLABS_API_KEY;
  if (!key) { console.error("ELEVENLABS_API_KEY absente de .env"); process.exit(1); }
}

let left = limit, made = 0, chars = 0, cleaned = 0;
for (const course of only ? [only] : Object.keys(COURSES)) {
  const jobs = jobsFor(course);
  for (const voice of VOICES[course].filter(v => !onlyVoice || v.id === onlyVoice)) {
    const dir = path.join("public", "audio", course, voice.id);    // servi tel quel par Vite (public/)
    const raw = path.join("design", "voix", "brut", course, voice.id); // originaux, hors git
    fs.mkdirSync(dir, { recursive: true });
    fs.mkdirSync(raw, { recursive: true });
    if (prune) {
      const keep = new Set(jobs.map(j => j.file));
      for (const d of [dir, raw]) for (const f of fs.readdirSync(d)) {
        if (f.endsWith(".mp3") && !keep.has(f)) { fs.unlinkSync(path.join(d, f)); console.log(`supprimé ${d}/${f}`); }
      }
    }
    if (cleanOnly) {
      for (const j of jobs) {
        if (!fs.existsSync(path.join(raw, j.file))) continue;
        cleanVoice(path.join(raw, j.file), path.join(dir, j.file), voice.id);
        cleaned++;
      }
      console.log(`${course}/${voice.id} : renettoyé depuis les originaux`);
      continue;
    }
    const todo = jobs.filter(j =>
      redoAll || (redo ? normalize(j.label) === normalize(redo) : !fs.existsSync(path.join(dir, j.file))));
    const cost = todo.reduce((s, j) => s + j.text.length, 0);
    console.log(`${course}/${voice.id} : ${jobs.length} textes, ${todo.length} à générer (${cost} caractères), voix ${voice.name}`);
    if (dry) continue;
    const queue = [...todo];
    await Promise.all([1, 2].map(async () => {
      for (let j; left > 0 && (j = queue.shift());) {
        left--;
        fs.writeFileSync(path.join(raw, j.file), await tts(voice, j.text, key));
        cleanVoice(path.join(raw, j.file), path.join(dir, j.file), voice.id);
        made++; chars += j.text.length;
        console.log(`  ✓ ${course}/${voice.id}/${j.file}  ${j.label}`);
      }
    }));
  }
}
if (cleanOnly) console.log(`Terminé : ${cleaned} fichiers renettoyés.`);
else if (!dry) console.log(`Terminé : ${made} fichiers, ${chars} caractères.`);
