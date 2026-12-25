// La voix de l'animal (js/parole.js) : Teddy en espagnol, Leo en lingala et en anglais, de vraies voix d'enfant.
//   node tools/gen_paroles.mjs [--env <chemin du .env>] [--redo "<texte>" [--modele esau]], puis python tools/paroles.py (la hausse, choisie par Glady)
//   node tools/gen_paroles.mjs --ecoute [--env …] : Scribe réécoute les fichiers finis (espagnol et anglais ; il ne connaît pas le lingala)
// Elle reprend la prononciation des leçons (Matilda, Abi, Abigail) avec son timbre : aucun accent étranger. Une phrase qui n'est dans
// aucune leçon est d'abord lue par la voix des leçons. Bruts dans design/voix/brut/animal/ (hors git). Ne fait que ce qui manque.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { DIT, NEUVES, paroleUrl, textesDits, VOIX_ANIMAL } from "../js/parole.js";
import { phraseUrl, spoken, VOICES, wordUrl } from "../js/voice.js";
import { scoreSpeech } from "../js/speech.js";

const args = process.argv.slice(2), option = n => args[args.indexOf(n) + 1], racine = f => new URL(`../${f}`, import.meta.url);
process.loadEnvFile(args.includes("--env") ? option("--env") : ".env");
const cle = { "xi-api-key": process.env.ELEVENLABS_API_KEY }, API = "https://api.elevenlabs.io/v1/";
const ENFANTS = { leo: "1tDEBGOo8EqEPApM49eJ", teddy: "XjGYkUkzth8BPs29fmcV" }, MODELE = { espagnol: "matilda", lingala: "abi", anglais: "abigail" };
if (args.includes("--modele")) for (const l in MODELE) if (VOICES[l].some(v => v.id === option("--modele"))) MODELE[l] = option("--modele"); // mal comprise : partir de l'autre voix des leçons
async function appel(chemin, options, essai = 1) {
  const r = await fetch(API + chemin, { method: "POST", ...options() });
  if (r.ok) return r;
  if ((r.status === 429 || r.status === 409 || r.status >= 500) && essai < 6) { await new Promise(z => setTimeout(z, 1000 * essai)); return appel(chemin, options, essai + 1); }
  throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
}
const garde = (url, octets) => { mkdirSync(dirname(url.pathname.replace(/^\/(\w:)/, "$1")), { recursive: true }); writeFileSync(url, Buffer.from(octets)); };
export const brut = (langue, t) => racine(`design/voix/brut/animal/${paroleUrl(langue, t).split("audio/animal/")[1]}`);

const AUTREMENT = { "Ven aquí": "¡Ven aquí!" }; // mal comprise en partant de la leçon : relue par Esaú, comme une invitation
async function modele(langue, t) { // la même phrase, dite par la voix des leçons
  const v = VOICES[langue].find(x => x.id === (AUTREMENT[t] ? "esau" : MODELE[langue]));
  const f = [phraseUrl(langue, t, v.id), wordUrl(langue, t, v.id)].map(u => racine(`public/${u}`)).find(existsSync);
  if (f && !AUTREMENT[t]) return readFileSync(f);
  if (!AUTREMENT[t] && !NEUVES[langue].includes(t)) throw new Error("pas de voix dans les leçons");
  const r = await appel(`text-to-speech/${v.voiceId}?output_format=mp3_44100_128`, () => ({ headers: { ...cle, "content-type": "application/json" }, body: JSON.stringify({ text: spoken((AUTREMENT[t] ?? t).replace("…", "..."), langue), model_id: v.model, language_code: v.lang }) }));
  return Buffer.from(await r.arrayBuffer());
}
async function fabrique({ langue, t }) {
  const voix = await modele(langue, t);
  const r = await appel(`voice-changer/${ENFANTS[VOIX_ANIMAL[langue]]}?output_format=mp3_44100_128`, () => {
    const f = new FormData(); f.append("audio", new Blob([voix]), "a.mp3"); f.append("model_id", "eleven_voice_changer_v2"); f.append("accent_strength", "0");
    return { headers: cle, body: f };
  });
  garde(brut(langue, t), await r.arrayBuffer()); console.log("fait :", langue, t);
}
async function ecoute({ langue, t }) {
  const r = await appel("speech-to-text", () => {
    const f = new FormData(); f.append("file", new Blob([readFileSync(racine(`public/${paroleUrl(langue, t)}`))], { type: "audio/mpeg" }), "a.mp3");
    f.append("model_id", "scribe_v3"); f.append("language_code", { espagnol: "es", anglais: "en" }[langue]); f.append("tag_audio_events", "false");
    return { headers: cle, body: f };
  });
  const out = await r.json(), mots = (out.words ?? []).filter(x => x.type === "word").map(x => ({ w: x.text, p: x.logprob ?? 0 }));
  const { score } = scoreSpeech(langue, out.text, t.replace("…", ""), [], mots);
  console.log(score < 10 ? "A VOIR" : "ok    ", `${score}/10`, langue, "|", t, "| entendu :", out.text);
}
const aFaire = Object.keys(DIT).flatMap(langue => textesDits(langue).map(t => ({ langue, t })))
  .filter(({ langue, t }) => args.includes("--ecoute") ? langue !== "lingala" && (!args.includes("--redo") || t === option("--redo")) : args.includes("--redo") ? t === option("--redo") : !existsSync(brut(langue, t)) && !existsSync(racine(`public/${paroleUrl(langue, t)}`)));
let rates = 0;
await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = aFaire.shift());) await (args.includes("--ecoute") ? ecoute : fabrique)(j).catch(e => { rates++; console.error("RATÉ", j.langue, j.t, e.message); }); }));
process.exitCode = rates ? 1 : 0;
