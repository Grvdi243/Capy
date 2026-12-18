// Retouche d'une voix générée (ffmpeg), utilisée par tools/gen_audio.mjs.
// Un réglage par voix, dosé à l'oreille par Glady (18/12/2026) :
//   - matilda : rien, l'original tel quel ;
//   - mbayo : original, attaque un tout petit peu adoucie (fondu d'entrée court, aigus et volume à peine baissés) ;
//   - abi : nettoyage léger (souffle grave, bruit de fond en douceur), sans couper les silences.
// Voix absente de PROFILES : copiée telle quelle.
// ffmpeg : variable FFMPEG, sinon « ffmpeg » du PATH
// (sous Windows sans ffmpeg : pip install imageio-ffmpeg, puis FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()).
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const FF = process.env.FFMPEG || "ffmpeg";
export const PROFILES = {
  mbayo: ["afade=t=in:st=0:d=0.03", "treble=g=-1.5:f=5000", "volume=-1.5dB"],
  abi: ["highpass=f=60", "afftdn=nr=5:nf=-50", "volume=-2dB"],
};

export function cleanVoice(input, output, voice) {
  const filters = PROFILES[voice];
  if (!filters) { fs.copyFileSync(input, output); return; }
  execFileSync(FF, ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-af",
    [...filters, "alimiter=limit=0.97:level=0"].join(","), "-ac", "1", "-ar", "44100", "-b:a", "64k", output]);
}
