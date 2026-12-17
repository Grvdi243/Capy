// ============================================================
//  Bruitages découpés dans des fichiers fournis (pas générés par tools/gen_sfx.mjs).
//  Source gardée dans design/sons/fournis/ ; chaque découpe → public/audio/sfx/<id>.mp3
//  (mono, 64 kb/s, fondu d'entrée 10 ms et de sortie FADE s : pas de clic à la coupe).
//
//  node tools/cut_sfx.mjs            → refait toutes les découpes
//  node tools/cut_sfx.mjs laugh_2    → seulement celles-ci
//
//  ffmpeg : variable FFMPEG, sinon « ffmpeg » du PATH
//  (sous Windows sans ffmpeg : pip install imageio-ffmpeg, puis FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()).
//  Les id doivent exister dans SOUNDS de js/sfx.js (tests/sfx.test.mjs).
// ============================================================
import { execFileSync } from "node:child_process";

const FADE = 0.12;

// id → fichier source, début et fin (s), repérés sur l'enveloppe du son (rires séparés par des silences)
export const CUTS = {
  // L'animal de l'autre qui se moque pendant une leçon (js/taunt.js) : rires courts, ~1,3 à 2 s,
  // le temps de sa moquerie. Source : « Bruitage Rire funny #08 » (rires enchaînés).
  laugh_1: { src: "rire-funny-08.m4a", from: 15.55, to: 17.5 },
  laugh_2: { src: "rire-funny-08.m4a", from: 37.85, to: 39.75 },
  laugh_3: { src: "rire-funny-08.m4a", from: 59.05, to: 60.55 },
  laugh_4: { src: "rire-funny-08.m4a", from: 55.65, to: 57.0 },
  // Le « Fahhh » (mème « Fahhh - Sound Effect (HD) »), même usage que les rires
  fahh: { src: "fahhh.m4a", from: 0.85, to: 2.78 },
};

if (process.argv[1]?.endsWith("cut_sfx.mjs")) { // lancé en script (pas importé par les tests)
  const ff = process.env.FFMPEG || "ffmpeg";
  const only = process.argv.slice(2);
  for (const [id, c] of Object.entries(CUTS)) {
    if (only.length && !only.includes(id)) continue;
    const d = c.to - c.from;
    execFileSync(ff, [
      "-hide_banner", "-loglevel", "error", "-y",
      "-ss", String(c.from), "-t", String(d), "-i", `design/sons/fournis/${c.src}`,
      "-af", `afade=t=in:d=0.01,afade=t=out:st=${(d - FADE).toFixed(3)}:d=${FADE}`,
      "-ac", "1", "-ar", "44100", "-b:a", "64k", `public/audio/sfx/${id}.mp3`,
    ]);
    console.log(`${id} : ${d.toFixed(2)} s`);
  }
}
