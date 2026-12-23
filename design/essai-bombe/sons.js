// Essai jetable : la bande-son de la Bombe. Des boucles superposées (foule, suspense, panique, mèche), dosées selon le
// danger, plus un grondement fabriqué ici, et des sons courts. Une explosion assourdit tout un instant.
import { playThroughSilentSwitch } from "../../js/sfx.js";

const BOUCLES = ["foule", "suspense", "panique", "meche"];
const COURTS = ["tic", "coeur", "lance", "attrape", "pschit", "grillon", "boum", "scratch", "toux", "ooh", "ouf", "rires", "joie", "tambour", "projo", "lampes", "rallume", "passage", "serie", "fete"];
const APP = ["good", "count", "duel_win", "duel_lose", "fahh", "laugh_1", "laugh_2", "laugh_3", "laugh_4",
  ...["chat", "renard", "alpaga", "lemur", "canard"].flatMap(a => [`hello_${a}`, `stranger_${a}`, `whimper_${a}`])];

let ctx = null, sortie, assourdi, ambiance, grondement;
const sons = new Map(), couches = {};

function mesure(b) { // volume ramené au même niveau, silence du début sauté (un tic en retard casse le rythme)
  const d = b.getChannelData(0); let s = 0, n = 0, pic = 0, debut = -1;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pic) pic = a; if (a > .01) { s += a * a; n++; } }
  for (let i = 0; i < d.length && debut < 0; i++) if (Math.abs(d[i]) > pic * .06) debut = i;
  return { b, gain: n ? Math.min(.18 / Math.sqrt(s / n), .95 / pic) : 1, debut: Math.max(0, debut / b.sampleRate - .004) };
}

/** À appeler dans un toucher (règle de l'iPhone). */
export async function demarre() {
  if (ctx) { ctx.resume(); return; }
  playThroughSilentSwitch();
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  const frein = ctx.createDynamicsCompressor(); // beaucoup de sons à la fois : rien ne sature
  frein.threshold.value = -14; frein.ratio.value = 10; frein.attack.value = .001;
  const fin = ctx.createGain(); fin.gain.value = .68; frein.connect(fin).connect(ctx.destination); // mesuré : le boum dépassait 1
  sortie = ctx.createGain(); sortie.gain.value = .9; sortie.connect(frein);
  assourdi = ctx.createBiquadFilter(); assourdi.type = "lowpass"; assourdi.frequency.value = 20000; assourdi.connect(sortie);
  ambiance = ctx.createGain(); ambiance.connect(assourdi);
  document.addEventListener("visibilitychange", () => (document.hidden ? ctx.suspend() : ctx.resume()));
  const lis = async (id, url) => {
    try { sons.set(id, mesure(await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()))); } catch (e) { console.warn("son", id, e); }
  };
  await Promise.all([...BOUCLES, ...COURTS].map(id => lis(id, new URL(`./sons/${id}.mp3`, import.meta.url)))
    .concat(APP.map(id => lis(id, `/Capy/audio/sfx/${id}.mp3`))));
  for (const id of BOUCLES) {
    const s = sons.get(id); if (!s) continue;
    const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
    src.buffer = s.b; src.loop = true; g.gain.value = 0;
    src.connect(g).connect(p).connect(ambiance); src.start();
    couches[id] = { g, p, src, base: s.gain };
  }
  // Le grondement : deux notes graves presque pareilles, qui battent et montent avec le danger
  const g = ctx.createGain(), f = ctx.createBiquadFilter(); g.gain.value = 0; f.type = "lowpass"; f.frequency.value = 300;
  const voix = [1, 1.012].map(k => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 55 * k; o.connect(f); o.start(); return [o, k]; });
  f.connect(g).connect(ambiance);
  grondement = { g, f, voix };
}

const vers = (param, v, tau) => param.setTargetAtTime(v, ctx.currentTime, tau);
export const joue = (id, { vol = 1, rate = 1, dans = 0, pan = 0, franc = false } = {}) => {
  const s = sons.get(id); if (!ctx || !s) return;
  const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
  src.buffer = s.b; src.playbackRate.value = rate; g.gain.value = s.gain * vol; p.pan.value = pan;
  src.connect(g).connect(p).connect(franc ? sortie : assourdi);
  src.start(ctx.currentTime + dans, s.debut);
  journal.push([id, Math.round(performance.now())]);
};
export const journal = []; // pour vérifier l'enchaînement sans écouter

/** Dose les couches. danger : 0 calme → 1 va sauter ; cote : -1 chez moi, 1 chez l'autre. */
export function doses({ danger, cote, allumee, attente = false }) {
  if (!ctx || !grondement) return;
  const d = danger, met = (id, v, tau = .15) => couches[id] && vers(couches[id].g.gain, v * couches[id].base, tau);
  met("foule", .32 * (1 - .75 * d));                       // la foule retient son souffle
  met("suspense", attente ? .35 : .5 * Math.max(0, 1 - 1.6 * d));
  met("panique", d > .45 ? .28 + .4 * d : 0);
  met("meche", allumee ? .22 + .5 * d : 0, .05);
  if (couches.meche) { vers(couches.meche.p.pan, cote * .5, .1); vers(couches.meche.src.playbackRate, 1 + .35 * d, .2); }
  if (couches.panique) vers(couches.panique.src.playbackRate, 1 + .15 * d, .3);
  vers(grondement.g.gain, allumee ? .02 + .12 * d * d : 0, .1);
  vers(grondement.f.frequency, 160 + 700 * d * d, .2);
  for (const [o, k] of grondement.voix) vers(o.frequency, k * 55 * 2 ** (d * 1.2), .2);
}
/** Silence net (l'effet comique avant le boum), puis retour. */
export const silence = oui => ctx && vers(ambiance.gain, oui ? 0 : 1, oui ? .015 : .5);

/** Le boum : sourd et sifflement d'oreille pendant deux secondes quand il est chez moi. */
export function boum(cote, chezMoi) {
  joue("boum", { vol: 1.5, pan: cote * .35, franc: true });
  if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); // le choc grave
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(28, t + .7);
  g.gain.setValueAtTime(.8, t); g.gain.exponentialRampToValueAtTime(.001, t + .9);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + 1);
  if (!chezMoi) return;
  assourdi.frequency.cancelScheduledValues(t);
  assourdi.frequency.setValueAtTime(350, t); assourdi.frequency.setValueAtTime(350, t + 1); assourdi.frequency.exponentialRampToValueAtTime(20000, t + 2.8);
  const s = ctx.createOscillator(), h = ctx.createGain();
  s.frequency.value = 3800; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(.03, t + .3); h.gain.exponentialRampToValueAtTime(.0005, t + 2.4);
  s.connect(h).connect(sortie); s.start(t); s.stop(t + 2.5);
}
