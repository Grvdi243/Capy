// Réécoute les MP3 d'une langue que Scribe connaît (espagnol, anglais) et signale ceux qui ne disent pas leur texte :
//   node tools/verifier_voix.mjs <langue> [--voice <id>] [--phrases | --mots]
// Note = celle de l'app (scoreSpeech). Un mot seul est fragile à l'écoute : à réécouter avant de le refaire
// (node tools/gen_audio.mjs --only <langue> --voice <id> --redo "<texte>"). Coûte des crédits ElevenLabs.
import fs from "node:fs";
import { COURSES } from "../js/lessons.js";
import { VOICES, collectTexts, phraseUrl, wordUrl } from "../js/voice.js";
import { scoreSpeech } from "../js/speech.js";

const args = process.argv.slice(2), course = args[0], only = args.includes("--voice") ? args[args.indexOf("--voice") + 1] : null;
const code = { espagnol: "es", anglais: "en" }[course];
if (!code) { console.error("Langue : espagnol ou anglais"); process.exit(1); }
process.loadEnvFile(".env");
const { phrases, words } = collectTexts(COURSES[course], { drafts: true });
const jobs = VOICES[course].filter(v => !only || v.id === only).flatMap(v => [
  ...(args.includes("--mots") ? [] : phrases.map(t => ({ t, v: v.id, url: phraseUrl(course, t, v.id) }))),
  ...(args.includes("--phrases") ? [] : words.map(t => ({ t, v: v.id, url: wordUrl(course, t, v.id) }))),
]);
const total = jobs.length, bad = [];
let failed = 0;
async function listen({ t, v, url }) {
  for (let attempt = 1; ; attempt++) {
    const f = new FormData();
    f.append("file", new Blob([fs.readFileSync(`public/${url}`)], { type: "audio/mpeg" }), "a.mp3");
    f.append("model_id", "scribe_v3"); f.append("language_code", code); f.append("tag_audio_events", "false");
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY }, body: f });
    if (!r.ok) {
      if ((r.status === 429 || r.status >= 500) && attempt < 6) { await new Promise(z => setTimeout(z, 1000 * attempt)); continue; }
      failed++; console.error(`${v} « ${t} » : HTTP ${r.status}`); return;
    }
    const out = await r.json();
    const conf = (out.words ?? []).filter(x => x.type === "word").map(x => ({ w: x.text, p: x.logprob ?? 0 }));
    const { score } = scoreSpeech(course, out.text, t, [], conf);
    if (score < 10) bad.push(`${v} ${score}/10 « ${t} » entendu « ${out.text} » (${conf.length ? Math.min(...conf.map(x => x.p)).toFixed(2) : "rien"})`);
    return;
  }
}
await Promise.all([1, 2, 3, 4, 5].map(async () => { for (let j; (j = jobs.shift());) await listen(j); }));
console.log(bad.sort().join("\n"));
console.log(`${total - failed} écoutés, ${bad.length} à vérifier${failed ? `, ${failed} pas écoutés` : ""}`);
process.exit(failed ? 1 : 0);
