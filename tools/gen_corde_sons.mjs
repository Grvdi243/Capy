// ============================================================
//  Les sons du tir à la corde, à la kermesse (ElevenLabs) : design/sons/corde/<id>.mp3 (source) et public/audio/corde/<id>.mp3 (servi).
//    node tools/gen_corde_sons.mjs                → les sons manquants
//    node tools/gen_corde_sons.mjs --redo orgue   → refait ces sons (nouveau tirage)
//  Mêmes id que ROPE_SOUNDS de js/corde-son.js (tests/corde-son.test.mjs). Jamais de vraies paroles : l'app sert toutes les langues.
// ============================================================
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";

export const SONS = {
  // Boucles, superposées et dosées selon la partie
  kermesse: { d: 16, loop: true, text: "Sunny outdoor village fair ambience, cheerful small crowd chatter in the distance without clear words, children laughing softly, birds, gentle breeze, no music, constant level" },
  orgue: { d: 20, loop: true, text: "Cheerful fairground barrel organ music loop, bouncy playful waltz with glockenspiel and light tambourine, comedic village fete, major key, steady tempo 126 bpm" },
  tambours: { d: 10, loop: true, text: "Urgent playful tension music loop, fast hand drums, rolling snare and stomping feet, comedic sport final countdown, building excitement, no melody, steady tempo 160 bpm" },
  tension: { d: 6, loop: true, text: "Thick hemp rope stretched very tight, slow creaking and straining fibers, close up, constant, no voices, no music" },
  clameur: { d: 10, loop: true, text: "Small outdoor crowd cheering and rooting loudly for a tug of war, rhythmic clapping and excited shouting without clear words, constant energy, no music" },
  // Les coups de corde
  hisse_1: { d: 1.4, text: "A small cheerful crowd shouting one big effort heave together, hooo-hey, wordless, rhythmic, starts immediately, outdoors" },
  hisse_2: { d: 1.4, text: "A group of cute cartoon creatures grunting heeeave together in one strong pull, wordless, comedic, starts immediately" },
  claque: { d: 0.7, text: "Thick rope suddenly yanked tight, sharp snap with a deep fibrous twang and short whoosh, starts immediately" },
  glisse: { d: 1, text: "Small cartoon paws skidding and scrambling on dirt, quick comedic slide, gritty scrape, starts immediately" },
  mottes: { d: 1.2, text: "Several clods of wet mud thrown and landing one after another, soft splats, plop plop, starts immediately" },
  effort_1: { d: 0.9, text: "One tiny cute cartoon animal straining with effort, high pitched adorable grunt, nnngh, close up, starts immediately" },
  effort_2: { d: 1, text: "One small round cartoon animal pulling as hard as it can, funny squeaky growl then a puff of breath, close up, starts immediately" },
  // La foule et la fête
  hourra_1: { d: 1.8, text: "A small crowd bursting into a happy hooray with a few claps, wordless, starts immediately, outdoors" },
  hourra_2: { d: 1.8, text: "A small crowd of cute cartoon creatures cheering yay with one whistle, wordless, joyful, starts immediately, outdoors" },
  oh: { d: 1.4, text: "A small crowd going ooooh in funny suspense, rising pitch, wordless, starts immediately, outdoors" },
  cloche: { d: 1.4, text: "Fairground high striker bell hit, one bright loud ding with a cheerful shimmering ring, starts immediately" },
  klaxon: { d: 0.8, text: "One funny old bulb horn honk, honk-honk, clown car, slightly distant, starts immediately" },
  ballon: { d: 1, text: "One balloon popping in the distance at a fair followed by one tiny surprised squeak, comedic, starts immediately" },
  final: { d: 4, text: "Village fete victory, crowd exploding with cheers, applause and whistles, paper party horns and confetti pops, starts immediately, outdoors" },
};

if (process.argv[1]?.endsWith("gen_corde_sons.mjs")) {
  const src = "design/sons/corde", out = "public/audio/corde", i = process.argv.indexOf("--redo"), refaire = i > 0 ? process.argv[i + 1].split(",") : [];
  for (const d of [src, out]) mkdirSync(d, { recursive: true });
  process.loadEnvFile(process.env.CAPY_ENV ?? ".env");
  const file = Object.entries(SONS).filter(([id]) => (refaire.length ? refaire.includes(id) : !existsSync(`${out}/${id}.mp3`)));
  // Trois à la fois : plus vite, sans dépasser ce qu'ElevenLabs accepte en même temps
  await Promise.all([0, 1, 2].map(async () => {
    for (let s; (s = file.shift());) {
      const [id, { d, text, loop = false }] = s;
      const r = await fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_96", {
        method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({ text, model_id: "eleven_text_to_sound_v3", duration_seconds: d, prompt_influence: .7, loop }),
      });
      if (!r.ok) { console.error(`ÉCHEC ${id} : ${r.status} ${(await r.text()).slice(0, 200)}`); process.exitCode = 1; continue; }
      writeFileSync(`${src}/${id}.mp3`, Buffer.from(await r.arrayBuffer())); copyFileSync(`${src}/${id}.mp3`, `${out}/${id}.mp3`); console.log("ok ", id);
    }
  }));
}
