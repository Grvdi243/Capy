// Génère les MP3 des phrases et des mots, à lancer depuis la racine du projet :
//   node tools/gen_audio.mjs [options]
//   --dry-run          compte seulement (fichiers, caractères) ; n'appelle pas l'API
//   --only <langue>    lingala ou espagnol
//   --limit <N>        au plus N fichiers générés (essai)
//   --redo "<texte>"   régénère ce mot ou cette phrase même s'il existe déjà
//   --redo-all         régénère tout (après un changement de voix dans js/voice.js)
//   --prune            supprime les MP3 qui ne correspondent plus à aucun texte
// Clé : ELEVENLABS_API_KEY dans .env (ignoré par git, jamais affichée).
import fs from "node:fs";
import path from "node:path";
import { COURSES } from "../js/lessons.js";
import { normalize } from "../js/course.js";
import { VOICES, collectTexts, spoken, wordKey, phraseKey } from "../js/voice.js";

const args = process.argv.slice(2);
const has = name => args.includes(name);
const value = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const dry = has("--dry-run"), prune = has("--prune"), redoAll = has("--redo-all");
const only = value("--only"), redo = value("--redo");
const limit = value("--limit") ? Number(value("--limit")) : Infinity;
if (only && !COURSES[only]) { console.error(`Langue inconnue : ${only}`); process.exit(1); }

const sleep = ms => new Promise(r => setTimeout(r, ms));

function jobsFor(course) {
  const { phrases, words } = collectTexts(COURSES[course]);
  return [
    ...phrases.map(p => ({ file: `${phraseKey(p)}.mp3`, label: p, text: spoken(p) })),
    ...words.map(w => ({ file: `${wordKey(w)}.mp3`, label: w, text: w })),
  ];
}

async function tts(voice, text, key) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}?output_format=mp3_22050_32`;
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(url, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: voice.model, language_code: voice.lang }),
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if ((r.status === 429 || r.status >= 500) && attempt < 5) { await sleep(2000 * attempt); continue; }
    throw new Error(`HTTP ${r.status} : ${(await r.text()).slice(0, 300)}`);
  }
}

let key = null;
if (!dry) {
  process.loadEnvFile(".env");
  key = process.env.ELEVENLABS_API_KEY;
  if (!key) { console.error("ELEVENLABS_API_KEY absente de .env"); process.exit(1); }
}

let left = limit, made = 0, chars = 0;
for (const course of only ? [only] : Object.keys(COURSES)) {
  const dir = path.join("public", "audio", course); // servi tel quel par Vite (public/)
  fs.mkdirSync(dir, { recursive: true });
  const jobs = jobsFor(course);
  if (prune) {
    const keep = new Set(jobs.map(j => j.file));
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith(".mp3") && !keep.has(f)) { fs.unlinkSync(path.join(dir, f)); console.log(`supprimé ${course}/${f}`); }
    }
  }
  const todo = jobs.filter(j =>
    redoAll || (redo ? normalize(j.label) === normalize(redo) : !fs.existsSync(path.join(dir, j.file))));
  const cost = todo.reduce((s, j) => s + j.text.length, 0);
  console.log(`${course} : ${jobs.length} textes, ${todo.length} à générer (${cost} caractères), voix ${VOICES[course].name}`);
  if (dry) continue;
  for (const j of todo) {
    if (left-- <= 0) break;
    const audio = await tts(VOICES[course], j.text, key);
    fs.writeFileSync(path.join(dir, j.file), audio);
    made++; chars += j.text.length;
    console.log(`  ✓ ${course}/${j.file}  ${j.label}`);
  }
}
if (!dry) console.log(`Terminé : ${made} fichiers, ${chars} caractères.`);
