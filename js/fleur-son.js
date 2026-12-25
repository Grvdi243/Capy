// ============================================================
//  Les sons de la fleur, fabriqués par le téléphone (aucun fichier) : un accord de verre qui monte d'une part à l'autre, le
//  souffle de la couleur, deux notes douces quand la part reste vide. Par la sortie des bruitages : coupés avec eux.
// ============================================================
import { sfxOutput } from "./sfx.js";

const PENTE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33]; // demi-tons, une gamme sans fausse note
const TIMBRES = { verre: [["sine", 1, .8], ["sine", 2.76, .3], ["sine", 5.4, .13]], bois: [["sine", 1, 1], ["sine", 3.01, .22], ["triangle", 6.2, .06]] };

function note(n, { t = 0, dur = .6, vol = .16, timbre = "bois" } = {}) {
  const s = sfxOutput(); if (!s || s.ctx.state !== "running") return;
  const { ctx, master } = s, quand = ctx.currentTime + t, g = ctx.createGain(), f = ctx.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = 9000;
  g.gain.setValueAtTime(0, quand); g.gain.linearRampToValueAtTime(vol, quand + .006); g.gain.exponentialRampToValueAtTime(.0008, quand + dur);
  f.connect(g).connect(master);
  for (const [type, k, v] of TIMBRES[timbre]) {
    const o = ctx.createOscillator(), h = ctx.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((n - 69) / 12) * k; h.gain.value = v;
    o.connect(h).connect(f); o.start(quand); o.stop(quand + dur + .05);
  }
}
/** La part i sur n vient de se colorer : l'accord monte jusqu'au même sommet, quelle que soit la longueur de la leçon. */
export function accord(i, n, vol = .14, notes = [0, 4, 7, 12]) {
  const haut = PENTE[Math.round((i / Math.max(1, n - 1)) * (PENTE.length - 1))] ?? 0;
  notes.forEach((d, k) => note(Math.floor(55 + haut / 1.5 + d), { t: k * .055, vol, dur: 1.4, timbre: "verre" }));
}
/** Juste, mais pas du premier coup. */
export function deuxNotes() { note(64); note(67, { t: .1 }); }

let bruit = null;
/** La réponse s'envole vers la fleur. */
export function souffle() {
  const s = sfxOutput(); if (!s || s.ctx.state !== "running") return;
  const { ctx, master } = s, quand = ctx.currentTime, dur = .5;
  if (bruit?.sampleRate !== ctx.sampleRate) { bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  b.buffer = bruit; b.loop = true; f.type = "bandpass"; f.frequency.setValueAtTime(500, quand); f.frequency.exponentialRampToValueAtTime(4200, quand + dur);
  g.gain.setValueAtTime(.0001, quand); g.gain.linearRampToValueAtTime(.07, quand + .02); g.gain.exponentialRampToValueAtTime(.0005, quand + dur);
  b.connect(f).connect(g).connect(master); b.start(quand, Math.random() * .5); b.stop(quand + dur + .02);
}
