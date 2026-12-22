// Contrôle des leçons : `node tools/check_lessons.mjs` (code de sortie 1 si erreur)
import { COURSES } from "../js/lessons.js";
import { normalize } from "../js/course.js";
import fs from "node:fs";
import { VOICES, collectTexts, phraseUrl, wordUrl } from "../js/voice.js";

const errors = [], warnings = [];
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
// Les scènes Mbayo ↔ Abi (relues ou non) : forme du dialogue ; une réplique qui n'est pas une phrase
// des leçons jusque-là est permise, mais signalée (elle demande une relecture plus attentive)
for (const [key, course] of Object.entries(COURSES)) {
  const voices = new Set((VOICES[key] ?? []).map(v => v.id));
  const known = new Set();
  for (const l of course.lessons) {
    for (const it of l.items) known.add(normalize(it.t));
    const sc = l.scene;
    if (!sc) continue;
    const where = `${key}/${l.id} (scène)`;
    if (typeof sc.verified !== "boolean") errors.push(`${where} : verified manquant`);
    if (!sc.where?.trim()) errors.push(`${where} : situation (where) manquante`);
    const lines = sc.lines ?? [];
    if (lines.length < 2 || lines.length > 6) errors.push(`${where} : ${lines.length} répliques (2 à 6 attendues)`);
    const per = {};
    lines.forEach((ln, i) => {
      if (!voices.has(ln.who)) errors.push(`${where} : personnage « ${ln.who} » inconnu (voix de ${key} : ${[...voices].join(", ")})`);
      else if (!course.cast?.[ln.who]) errors.push(`${key} : pas de prénom pour la voix « ${ln.who} » (cast)`);
      if (!ln.t?.trim() || !ln.tr?.trim()) errors.push(`${where} : réplique ${i + 1} sans texte ou sans sens`);
      if (i > 0 && lines[i - 1].who === ln.who) errors.push(`${where} : ${ln.who} parle deux fois de suite (réplique ${i + 1})`);
      per[ln.who] = (per[ln.who] ?? 0) + 1;
      if (ln.t && !known.has(normalize(ln.t))) warnings.push(`${where} : « ${ln.t} » n'est pas une phrase des leçons jusque-là`);
    });
    for (const [who, n] of Object.entries(per)) if (n > 3) errors.push(`${where} : ${who} a ${n} répliques (3 au plus)`);
  }
}
// Les phrases folles (relues ou non) : trois sens différents, une phrase qui n'est à personne d'autre ; un mot
// jamais vu jusque-là est signalé
for (const [key, course] of Object.entries(COURSES)) {
  const mots = new Set(), vues = new Set();
  for (const l of course.lessons) {
    for (const t of [...l.items.map(i => i.t), ...(l.drills ?? []).flatMap(d => [d.a, ...d.wrong]), ...(l.scene?.lines ?? []).map(x => x.t), ...l.breakdown.map(b => b[0])]) for (const w of normalize(t).split(" ")) mots.add(w);
    const f = l.folle;
    if (!f) continue;
    const where = `${key}/${l.id} (phrase folle)`;
    if (typeof f.verified !== "boolean") errors.push(`${where} : verified manquant`);
    if (!f.t?.trim() || !f.tr?.trim() || f.wrong?.length !== 2) { errors.push(`${where} : phrase, sens ou deux mauvais sens manquants`); continue; }
    if (new Set([f.tr, ...f.wrong].map(normalize)).size !== 3) errors.push(`${where} : deux sens identiques`);
    if (vues.has(normalize(f.t)) || course.lessons.some(x => x.items.some(i => normalize(i.t) === normalize(f.t)))) errors.push(`${where} : « ${f.t} » existe déjà`);
    vues.add(normalize(f.t));
    const neufs = normalize(f.t).split(" ").filter(w => !mots.has(w));
    if (neufs.length) warnings.push(`${where} : mots pas encore vus : ${neufs.join(", ")}`);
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
if (warnings.length) console.warn(warnings.map(w => `attention : ${w}`).join("\n"));
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK : ${ids.size} leçons vérifiées`);
