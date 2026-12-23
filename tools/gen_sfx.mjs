// ============================================================
//  Bruitages : génère les sons de l'app par l'API ElevenLabs (text-to-sound-effects).
//  Chaque son : design/sons/<id>.mp3 (source gardée) et public/audio/sfx/<id>.mp3 (servi).
//  Un son déjà présent n'est pas refait (pas de crédits dépensés pour rien).
//
//  node tools/gen_sfx.mjs                  → génère les sons manquants
//  node tools/gen_sfx.mjs --dry-run        → liste ce qui serait généré, sans appel
//  node tools/gen_sfx.mjs --redo good,bad  → refait ces sons (nouveau tirage)
//  node tools/gen_sfx.mjs --only pet_chat  → seulement ces sons (s'ils manquent)
//
//  Clé : ELEVENLABS_API_KEY dans .env (ignoré par git, jamais affichée).
//  La liste des id doit rester alignée avec SOUNDS de js/sfx.js (tests/sfx.test.mjs).
// ============================================================
import { existsSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";

// Ambiance « carnet de voyage Kinshasa ↔ Madrid » : kalimba / likembe, marimba, bois, papier.
// d = durée en secondes (0.5 à 30), p = fidélité au texte (0 à 1).
export const PROMPTS = {
  // Interface et leçons
  tap: { d: 0.5, p: 0.7, text: "Very short soft wooden tap, like pressing a thick paper sticker on a wooden table, gentle UI click, no reverb" },
  tile: { d: 0.5, p: 0.7, text: "Tiny soft wooden block click, light and pleasant, a word card placed on a table, UI sound" },
  good: { d: 1, p: 0.75, text: "Two quick bright kalimba notes rising, cheerful correct answer chime, warm and clean, solo instrument" },
  streak: { d: 1.5, p: 0.75, text: "Three quick ascending kalimba notes with a soft shaker sparkle at the end, joyful combo reward chime" },
  bad: { d: 1, p: 0.75, text: "Two soft muted marimba notes descending, gentle wrong answer sound, kind and not harsh, solo instrument" },
  lesson_win: { d: 3.5, p: 0.6, text: "Short joyful celebration jingle on kalimba and marimba with shaker and light hand drums, Congolese rumba flavor, ends on a bright happy chord" },
  lesson_fail: { d: 2.5, p: 0.6, text: "Short gentle descending marimba phrase, encouraging and warm, ends softly, solo instrument, try again feeling" },
  coins: { d: 1.2, p: 0.7, text: "A few small metal coins clinking and dropping into a cloth pouch, reward sound, close up" },
  buy: { d: 1.5, p: 0.7, text: "Coins placed on a wooden shop counter followed by a small bright shop bell ding" },
  // Les animaux
  hello_chat: { d: 1, p: 0.7, text: "A single short cute friendly cat meow, close up, clean, no background" },
  pet_chat: { d: 2.5, p: 0.7, text: "A cat purring contentedly, warm close up purr, soft and relaxing, clean, no background" },
  pour: { d: 1.2, p: 0.75, text: "Dry pet kibble poured into a ceramic bowl, short, close up" },
  eat_kibble: { d: 3, p: 0.7, text: "A small pet eating dry kibble, crunchy chewing and munching, close up, clean, no background" },
  eat_fruit: { d: 3, p: 0.7, text: "An animal munching juicy watermelon and a crunchy carrot, wet crunchy chewing, close up, clean" },
  throw: { d: 0.5, p: 0.7, text: "Quick light whoosh of a small toy thrown through the air, short" },
  bounce: { d: 0.5, p: 0.75, text: "A single soft bounce of a small rubber toy on the ground, short thud, no reverb" },
  call: { d: 1.2, p: 0.75, text: "A person whistling a short friendly two-note call for their pet, outdoors, clean" },
  // L'animal de l'autre, touché par un inconnu (Espionner) : réactions drôles
  stranger_chat: { d: 1.2, p: 0.75, text: "An annoyed cat hissing sharply at a stranger, short angry hiss, close up, clean, no background" },
  // Les compagnons (js/compagnons.js) : chacun sa voix
  hello_renard: { d: 1, p: 0.7, text: "A single short cute baby fox yip, friendly and curious, close up, clean, no background" },
  pet_renard: { d: 2.5, p: 0.7, text: "A small fox making soft happy chirping and purring sounds while being petted, close up, clean" },
  stranger_renard: { d: 1.5, p: 0.7, text: "A small fox giving a short grumpy chattering bark at a stranger, comedic, close up, clean" },
  hello_alpaga: { d: 1, p: 0.7, text: "A single short gentle alpaca hum, cute and curious, close up, clean, no background" },
  pet_alpaga: { d: 2.5, p: 0.7, text: "An alpaca humming softly and contentedly while being petted, close up, clean" },
  stranger_alpaga: { d: 1.5, p: 0.7, text: "An alpaca giving an indignant grumpy hum then a short snort at a stranger, comedic, close up, clean" },
  hello_lemur: { d: 1, p: 0.7, text: "A single short cute baby lemur chirp, soft friendly squeaky purr-like grunt, close up, clean, no background" },
  pet_lemur: { d: 2.5, p: 0.7, text: "A baby lemur purring softly with tiny happy squeaks while being petted, close up, clean" },
  stranger_lemur: { d: 1.5, p: 0.7, text: "A small lemur giving two quick indignant barks then a tiny huff at a stranger, comedic, close up, clean" },
  hello_canard: { d: 1, p: 0.7, text: "Two short cute duckling peeps, friendly, close up, clean, no background" },
  pet_canard: { d: 2.5, p: 0.7, text: "A fluffy duckling peeping softly and happily while being petted, close up, clean" },
  stranger_canard: { d: 1.5, p: 0.7, text: "A small duckling giving an outraged burst of fast squeaky quacks at a stranger, comedic, close up, clean" },
  huff: { d: 0.8, p: 0.75, text: "Cartoon annoyed exhale through the nose, short comedic pfff sound, dismissive" },
  zip: { d: 0.8, p: 0.75, text: "Cartoon zip sound of a character running away very fast, quick whoosh with comedic skid, classic animation" },
  boing: { d: 1, p: 0.75, text: "Cartoon spinning sound followed by a dizzy wobbly boing, comedic, classic animation" },
  playdead: { d: 1.5, p: 0.75, text: "Comedic descending slide whistle followed by a soft cartoon thud, a character dramatically falling over" },
  // Mot doux
  letter: { d: 1.2, p: 0.75, text: "A paper envelope sliding onto a wooden table, soft paper rustle, gentle and pleasant, close up" },
  seal: { d: 0.6, p: 0.75, text: "A small wax seal cracking and popping off an envelope, crisp short snap, close up" },
  envelope: { d: 1.5, p: 0.75, text: "Opening a paper envelope flap and sliding a letter out, crisp paper rustle, close up, clean" },
  // Duel (tir à la corde)
  count: { d: 0.5, p: 0.75, text: "A single wooden block tick, crisp countdown beat, short, no reverb" },
  go: { d: 1, p: 0.75, text: "A short bright referee whistle blast, start of the game" },
  pull: { d: 0.6, p: 0.7, text: "A thick rope tugged hard, quick creak and strain of rope fibers, short" },
  duel_win: { d: 3.5, p: 0.6, text: "Short cheerful victory fanfare with hand drums, kalimba and a small group cheering, playful" },
  duel_lose: { d: 3, p: 0.6, text: "Playful cartoon sad trombone wah wah wah, comedic and friendly" },
  splash: { d: 1.2, p: 0.75, text: "Comedic splash of something falling into thick wet mud, squelchy, short" },
  invite: { d: 1, p: 0.75, text: "Playful notification, two quick bright bell notes, someone challenges you, friendly" },
  // Urgences (migration 013) : l'averse sur la berge, joue en boucle ; l'animal s'ébroue à l'abri
  rain: { d: 8, p: 0.7, text: "Steady tropical rain shower falling on sand and on a river, constant patter, no thunder, no music, seamless ambience" },
  shake: { d: 1.2, p: 0.75, text: "A small furry animal shaking water off its wet fur, quick spray of droplets flapping, short" },
  // Les guêpes autour du chien : bourdonnement en boucle, et le coup qui en chasse une
  buzz: { d: 6, p: 0.7, text: "A few wasps buzzing angrily around close by, continuous buzzing, cartoonish, no music" },
  swat: { d: 0.6, p: 0.75, text: "Quick cartoon swat, a whoosh and a tiny pop, short and playful" },
  // Maladie (migration 024) : un petit gémissement de l'animal malade, et la guérison
  whimper_chat: { d: 1.2, p: 0.75, text: "A sick little cat making a weak, soft, sad mew, quiet and tired, close up, clean, no background" },
  whimper_renard: { d: 1.2, p: 0.75, text: "A sick baby fox giving a soft weak whimper, quiet and sad, close up, clean, no background" },
  whimper_alpaga: { d: 1.2, p: 0.75, text: "A sick young alpaca making a weak soft sad hum, quiet and tired, close up, clean, no background" },
  whimper_lemur: { d: 1.2, p: 0.75, text: "A sick baby lemur making a weak soft sad squeak, quiet and tired, close up, clean, no background" },
  whimper_canard: { d: 1.2, p: 0.75, text: "A sick duckling making one weak soft sad peep, quiet and tired, close up, clean, no background" },
  heal: { d: 1.8, p: 0.7, text: "Gentle warm healing chime, a soft kalimba arpeggio rising with a light sparkle, comforting recovery sound, solo instrument" },
  // Coups de folie (js/folies.js)
  sneeze: { d: 0.8, p: 0.75, text: "One sudden loud comedic cartoon sneeze from a small cute animal, starts immediately with the burst, short, close up, no build up, no background" },
  stab: { d: 1.4, p: 0.75, text: "A single dramatic orchestral hit, soap opera shock reveal sting, brass and timpani, starts immediately, short decay" },
  static: { d: 3, p: 0.75, text: "Old television white noise static, no signal, constant hiss, seamless, no voices, no music" },
  // Les visiteurs (js/visiteurs.js)
  ufo: { d: 4, p: 0.7, text: "Small retro cartoon flying saucer hovering, soft wobbling theremin-like hum, continuous, seamless, no music" },
  ufo_beam: { d: 2, p: 0.7, text: "Cartoon tractor beam lifting something, soft shimmering rising tone, playful sci-fi, starts immediately" },
  claw: { d: 3, p: 0.75, text: "Arcade claw machine electric motor moving, small steady servo whir, continuous, seamless, no music" },
  claw_grab: { d: 0.6, p: 0.75, text: "Small metal claw snapping shut, one short mechanical clack, clean, no reverb" },
  float: { d: 2.5, p: 0.7, text: "Gravity turning off, soft deep whoom then airy weightless shimmer rising, gentle, cartoon, no music" },
  crash: { d: 1.4, p: 0.75, text: "Toys and light wooden furniture all dropping on the floor at once, comedic thud and small clatter, starts immediately, short" },
  elevator: { d: 2, p: 0.7, text: "Old small elevator moving, low rumble with a soft mechanical hum, short, no bell, no voices" },
  ding: { d: 1, p: 0.8, text: "A single polite elevator arrival bell ding, clean, short decay" },
  muzak: { d: 5, p: 0.6, text: "Bland cheesy bossa nova elevator music, soft electric organ and brushed drums, seamless loop, instrumental, slightly tinny speaker" },
  ducks: { d: 7, p: 0.7, text: "A mother duck quacking softly now and then while a line of ducklings follows her peeping cheerfully, tiny webbed footsteps, close up, no background" },
  fake_quack: { d: 0.8, p: 0.75, text: "A terrible unconvincing fake duck quack made with a cheap kazoo, one single awkward quack, starts immediately, comedic" },
  disco: { d: 6, p: 0.65, text: "Funky 1970s disco groove at 120 bpm, four on the floor drums, slap bass, wah guitar, starts immediately on the beat, instrumental" },
  scratch: { d: 0.7, p: 0.8, text: "Vinyl record scratch stop, music abruptly interrupted, one short scratch, starts immediately" },
};

const SRC = "design/sons", OUT = "public/audio/sfx";
const args = process.argv.slice(2);
const flag = n => args.includes(n);
const list = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1].split(",") : null; };

async function generate(key, { d, p, text }) {
  const r = await fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_64", {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_text_to_sound_v3", duration_seconds: d, prompt_influence: p }),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return Buffer.from(await r.arrayBuffer());
}

if (process.argv[1]?.endsWith("gen_sfx.mjs")) { // lancé en script (pas importé par les tests)
  const redo = list("--redo") ?? [], only = list("--only");
  for (const id of [...redo, ...(only ?? [])]) if (!PROMPTS[id]) { console.error(`son inconnu : ${id}`); process.exit(1); }
  const todo = Object.keys(PROMPTS).filter(id =>
    redo.includes(id) || (!redo.length && (!only || only.includes(id)) && !existsSync(`${OUT}/${id}.mp3`)));
  console.log(`${todo.length} son(s) à générer, ${todo.reduce((s, id) => s + PROMPTS[id].d, 0)} s en tout`);
  if (flag("--dry-run")) { console.log(todo.join(", ")); process.exit(0); }
  process.loadEnvFile(process.env.CAPY_ENV ?? ".env"); // CAPY_ENV : depuis une copie de travail (worktree)
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) { console.error("ELEVENLABS_API_KEY absente de .env"); process.exit(1); }
  mkdirSync(SRC, { recursive: true }); mkdirSync(OUT, { recursive: true });
  for (const id of todo) {
    try {
      writeFileSync(`${SRC}/${id}.mp3`, await generate(key, PROMPTS[id]));
      copyFileSync(`${SRC}/${id}.mp3`, `${OUT}/${id}.mp3`);
      console.log(`ok  ${id}`);
    } catch (e) { console.error(`ÉCHEC ${id} : ${e.message}`); }
  }
}
