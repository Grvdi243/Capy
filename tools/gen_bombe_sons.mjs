// ============================================================
//  Les sons de La Bombe (ElevenLabs) : design/sons/bombe/<id>.mp3 (source) et public/audio/bombe/<id>.mp3 (servi).
//    node tools/gen_bombe_sons.mjs               → les sons manquants
//    node tools/gen_bombe_sons.mjs --redo boum   → refait ces sons (nouveau tirage)
//  Mêmes id que BOMB_SOUNDS de js/bombe-son.js (tests/bombe-son.test.mjs).
// ============================================================
import { copyFileSync, existsSync, writeFileSync } from "node:fs";

export const SONS = {
  // Boucles d'ambiance, superposées et dosées selon le temps qui reste
  foule: { d: 12, loop: true, text: "Small outdoor village crowd gathered around a game, low excited murmuring and whispering, anticipation, no clear words, no music, constant level" },
  suspense: { d: 14, loop: true, text: "Sneaky comedic suspense music loop, tiptoeing pizzicato strings, soft marimba and light shaker, minor key, cartoon heist, steady tempo 100 bpm" },
  panique: { d: 10, loop: true, text: "Frantic comedic chase music loop, very fast hand drums, racing xylophone and nervous plucked strings, cartoon panic, urgent, steady tempo 170 bpm" },
  meche: { d: 6, loop: true, text: "Burning dynamite fuse, constant bright sizzling and crackling sparks, close up, no explosion, no music" },
  // Le temps
  tic: { d: 0.5, text: "One single dry loud mechanical clock tick, close up, starts immediately, no reverb" },
  coeur: { d: 0.8, text: "One single deep heartbeat, lub-dub, heavy low thump, close, starts immediately, no background" },
  // La bombe
  lance: { d: 0.9, text: "Cartoon rising slide whistle with a quick whoosh, an object tossed through the air, playful, starts immediately" },
  attrape: { d: 0.6, text: "Cartoon heavy round object caught in small paws, soft thud and a rubber squeak, starts immediately" },
  pschit: { d: 1, text: "A burning fuse suddenly goes out with a tiny pathetic wet fizzle, pfffft, then silence, comedic" },
  grillon: { d: 1.6, text: "One lonely cricket chirping twice in an awkward dead silence, comedic, no background" },
  boum: { d: 3.5, text: "Huge exaggerated cartoon bomb explosion, starts immediately with a massive deep boom, followed by small debris raining down and one metal lid spinning on the ground" },
  scratch: { d: 0.7, text: "Vinyl record scratch, abrupt music stop, comedic, starts immediately" },
  toux: { d: 1.6, text: "A tiny cute cartoon animal coughing twice and puffing out soot after an explosion, comedic, close up, no background" },
  // Le cirque (2e version : décor et effets)
  projo: { d: 0.8, text: "A big theatre spotlight switching on, heavy electric clunk with a short hum, starts immediately" },
  lampes: { d: 2, text: "Many light bulbs shattering and flickering out in quick succession, electric crackle and buzz, starts immediately" },
  rallume: { d: 1.6, text: "Old circus bulbs buzzing and flickering back on one after another, electric hum rising, playful" },
  passage: { d: 0.7, text: "Fast heavy fireball whoosh passing by from left to right, starts immediately" },
  serie: { d: 1, text: "Bright magical power-up chime with a quick rising sparkle, arcade combo, starts immediately" },
  fete: { d: 3, text: "Confetti cannons popping one after another with festive party blowers, joyful, starts immediately" },
  // Le public
  ooh: { d: 1.8, text: "A small crowd gasping together in shock, loud collective ooooh, starts immediately, outdoors" },
  ouf: { d: 1.6, text: "A small crowd letting out a big relieved sigh together, phew, with a little chuckle, outdoors" },
  rires: { d: 3, text: "A small crowd bursting into loud contagious laughter, comedic, starts immediately, outdoors" },
  joie: { d: 4, text: "A small crowd cheering and clapping wildly for the winner, whistles, joyful, starts immediately, outdoors" },
  tambour: { d: 3, text: "A snare drum roll building up tension then ending with a cymbal hit, circus" },
};

if (process.argv[1]?.endsWith("gen_bombe_sons.mjs")) {
  const src = "design/sons/bombe", out = "public/audio/bombe", i = process.argv.indexOf("--redo");
  const refaire = i > 0 ? process.argv[i + 1].split(",") : [];
  process.loadEnvFile(process.env.CAPY_ENV ?? ".env");
  for (const [id, { d, text, loop = false }] of Object.entries(SONS)) {
    const f = `${out}/${id}.mp3`;
    if (refaire.length ? !refaire.includes(id) : existsSync(f)) continue;
    const r = await fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_96", {
      method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: "eleven_text_to_sound_v3", duration_seconds: d, prompt_influence: .7, loop }),
    });
    if (!r.ok) { console.error(`ÉCHEC ${id} : ${r.status} ${(await r.text()).slice(0, 200)}`); continue; }
    writeFileSync(`${src}/${id}.mp3`, Buffer.from(await r.arrayBuffer()));
    copyFileSync(`${src}/${id}.mp3`, f);
    console.log("ok ", id);
  }
}
