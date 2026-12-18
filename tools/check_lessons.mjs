// Contrôle des leçons : `node tools/check_lessons.mjs` (code de sortie 1 si erreur)
import { COURSES } from "../js/lessons.js";
import { normalize } from "../js/course.js";
import fs from "node:fs";
import { VOICES, collectTexts, phraseUrl, wordUrl } from "../js/voice.js";

const errors = [];
const ids = new Set();
const glued = s => normalize(s).replace(/[\s-]/g, "");
for (const [key, course] of Object.entries(COURSES)) {
  const seen = new Map();
  const seenTr = new Map(); // deux traductions identiques = deux bonnes réponses au QCM
  for (const l of course.lessons) {
    const where = `${key}/${l.id}`;
    if (ids.has(l.id)) errors.push(`${where} : id en double`);
    ids.add(l.id);
    if (!/^[a-z]{2,3}-[a-z0-9-]+$/.test(l.id)) errors.push(`${where} : id invalide`);
    if (l.items.length < 8 || l.items.length > 12) errors.push(`${where} : ${l.items.length} phrases (8 à 12 attendues)`);
    for (const it of l.items) {
      const k = normalize(it.t);
      if (seen.has(k)) errors.push(`${where} : « ${it.t} » déjà dans ${seen.get(k)}`);
      seen.set(k, l.id);
      const kt = normalize(it.tr);
      if (seenTr.has(kt)) errors.push(`${where} : traduction « ${it.tr} » déjà utilisée dans ${seenTr.get(kt)}`);
      seenTr.set(kt, l.id);
    }
    const bd = glued(l.breakdown.map(p => p[0]).join(""));
    if (!l.items.some(it => glued(it.t) === bd)) errors.push(`${where} : le découpage ne correspond à aucune phrase`);
    for (const d of l.drills || []) {
      if (d.a === d.q) errors.push(`${where} : drill identique à sa question`);
      if (!d.wrong || d.wrong.length < 2 || d.wrong.includes(d.a)) errors.push(`${where} : drill « ${d.q} » : mauvais choix incorrects`);
    }
  }
}
// Chaque texte joué doit avoir son MP3, dans chaque voix (sinon : node tools/gen_audio.mjs)
for (const key of Object.keys(COURSES)) {
  const { phrases, words } = collectTexts(COURSES[key]);
  for (const { id } of VOICES[key] ?? []) {
    const missing = [...phrases.map(p => [p, phraseUrl(key, p, id)]), ...words.map(w => [w, wordUrl(key, w, id)])]
      .filter(([, url]) => !fs.existsSync(`public/${url}`)); // les MP3 sont dans public/audio/
    if (missing.length) errors.push(`${key} (${id}) : ${missing.length} textes sans audio (ex. « ${missing[0][0]} ») : lancer node tools/gen_audio.mjs`);
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK : ${ids.size} leçons vérifiées`);
