// ============================================================
//  La bande-son de La Bombe : drôle, stressante, immersive.
//  Quatre boucles superposées (foule, suspense, panique, mèche) dosées selon le danger, un grondement fabriqué ici, des sons
//  courts. Une explosion chez soi assourdit tout un instant, avec un sifflement d'oreille.
//  Passe par le contexte des bruitages (js/sfx.js) : même réglage du menu, même volume, même déverrouillage iPhone.
//  Un son absent ou un téléphone muet n'empêche jamais de jouer.
//  API : preloadBombSound() ; createBombSound() → { play(id, options), mix(doses), hush(on), boom(side, mine), stop() }
// ============================================================
import { playSfx, sfxOutput, SOUNDS } from "./sfx.js";

const LOOPS = ["foule", "suspense", "panique", "meche"];
export const BOMB_SOUNDS = [...LOOPS, "tic", "coeur", "lance", "attrape", "pschit", "grillon", "boum", "scratch", "toux", "ooh", "ouf", "rires",
  "joie", "tambour", "projo", "lampes", "rallume", "passage", "serie", "fete"];
export const bombSoundUrl = id => `audio/bombe/${id}.mp3`;

const buffers = new Map(), loading = new Map(); // gardés d'une partie à l'autre

// Volume ramené au même niveau ; silence du début sauté (un tic en retard casse le rythme)
function measure(b) {
  const d = b.getChannelData(0); let sum = 0, n = 0, peak = 0, start = -1;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; if (a > .01) { sum += a * a; n++; } }
  for (let i = 0; i < d.length && start < 0; i++) if (Math.abs(d[i]) > peak * .06) start = i;
  return { b, gain: n ? Math.min(.18 / Math.sqrt(sum / n), .95 / peak) : 1, start: Math.max(0, start / b.sampleRate - .004) };
}

/** Télécharge et décode ce qui manque (à l'ouverture de la page Duels, jamais au lancement de l'app). */
export function preloadBombSound() {
  const out = sfxOutput();
  if (!out) return Promise.resolve(); // pas encore de toucher : retenté à la partie
  return Promise.all(BOMB_SOUNDS.map(id => {
    if (buffers.has(id)) return null;
    if (!loading.has(id)) loading.set(id, (async () => {
      try {
        const res = await fetch((import.meta.env?.BASE_URL ?? "/Capy/") + bombSoundUrl(id));
        if (!res.ok) throw new Error(`${id} : ${res.status}`);
        buffers.set(id, measure(await out.ctx.decodeAudioData(await res.arrayBuffer())));
      } catch (e) { console.warn("son de la bombe", e); } finally { loading.delete(id); }
    })());
    return loading.get(id);
  }));
}

export function createBombSound() {
  let g = null, stopped = false, quiet = false; // g : le montage audio, refait si le contexte a été recréé (iPhone)

  function build() {
    const out = sfxOutput();
    if (stopped || !out || out.ctx.state !== "running") return null;
    if (g?.ctx === out.ctx) return g;
    const { ctx } = out;
    // Beaucoup de sons à la fois : un limiteur, puis .68 (mesuré : le boum dépassait le maximum)
    const limiter = ctx.createDynamicsCompressor(), end = ctx.createGain();
    limiter.threshold.value = -14; limiter.ratio.value = 10; limiter.attack.value = .001; end.gain.value = .68;
    limiter.connect(end).connect(out.master);
    const direct = ctx.createGain(), muffle = ctx.createBiquadFilter(), bed = ctx.createGain();
    direct.gain.value = .9; muffle.type = "lowpass"; muffle.frequency.value = 20000; bed.gain.value = quiet ? 0 : 1;
    bed.connect(muffle).connect(direct).connect(limiter);
    // Le grondement : deux notes graves presque pareilles, qui battent et montent avec le danger
    const rumble = ctx.createGain(), tone = ctx.createBiquadFilter();
    rumble.gain.value = 0; tone.type = "lowpass"; tone.frequency.value = 300;
    const voices = [1, 1.012].map(k => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 55 * k; o.connect(tone); o.start(); return [o, k]; });
    tone.connect(rumble).connect(bed);
    g = { ctx, end, direct, muffle, bed, rumble, tone, voices, layers: {} };
    return g;
  }
  const to = (param, v, tau) => param.setTargetAtTime(v, g.ctx.currentTime, tau);
  function layer(id) { // une boucle démarre dès que son fichier est prêt
    if (g.layers[id]) return g.layers[id];
    const s = buffers.get(id); if (!s) return null;
    const src = g.ctx.createBufferSource(), gain = g.ctx.createGain(), pan = g.ctx.createStereoPanner();
    src.buffer = s.b; src.loop = true; gain.gain.value = 0;
    src.connect(gain).connect(pan).connect(g.bed); src.start();
    return (g.layers[id] = { src, gain, pan, base: s.gain });
  }

  function play(id, { volume = 1, rate = 1, delay = 0, pan = 0, direct = false } = {}) {
    if (SOUNDS[id]) { playSfx(id, { volume, rate, delay, pan }); return; } // un bruitage de l'app (rires, voix des animaux…)
    const s = buffers.get(id); if (!s || !build()) return;
    const src = g.ctx.createBufferSource(), gain = g.ctx.createGain(), p = g.ctx.createStereoPanner();
    src.buffer = s.b; src.playbackRate.value = rate; gain.gain.value = s.gain * volume; p.pan.value = pan;
    src.connect(gain).connect(p).connect(direct ? g.direct : g.muffle);
    src.start(g.ctx.currentTime + delay, s.start);
  }

  return {
    play,
    /** danger 0 calme → 1 va sauter ; side -1 chez moi, 1 chez l'autre ; lit : la mèche brûle ; waiting : avant le départ. */
    mix({ danger = 0, side = 0, lit = false, waiting = false }) {
      if (!build()) return;
      const d = danger, set = (id, v, tau = .15) => { const l = layer(id); if (l) to(l.gain.gain, v * l.base, tau); return l; };
      set("foule", .32 * (1 - .75 * d));                    // la foule retient son souffle
      set("suspense", waiting ? .35 : .5 * Math.max(0, 1 - 1.6 * d));
      const panic = set("panique", d > .45 ? .28 + .4 * d : 0), fuse = set("meche", lit ? .22 + .5 * d : 0, .05);
      if (panic) to(panic.src.playbackRate, 1 + .15 * d, .3);
      if (fuse) { to(fuse.pan.pan, side * .5, .1); to(fuse.src.playbackRate, 1 + .35 * d, .2); }
      to(g.rumble.gain, lit ? .02 + .12 * d * d : 0, .1);
      to(g.tone.frequency, 160 + 700 * d * d, .2);
      for (const [o, k] of g.voices) to(o.frequency, k * 55 * 2 ** (d * 1.2), .2);
    },
    /** Silence net (l'effet comique avant le boum), puis retour. */
    hush(on) { quiet = on; if (build()) to(g.bed.gain, on ? 0 : 1, on ? .015 : .5); },
    boom(side, mine) {
      play("boum", { volume: 1.5, pan: side * .35, direct: true });
      if (!build()) return;
      const { ctx, direct, muffle } = g, t = ctx.currentTime, o = ctx.createOscillator(), v = ctx.createGain(); // le choc grave
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(28, t + .7);
      v.gain.setValueAtTime(.8, t); v.gain.exponentialRampToValueAtTime(.001, t + .9);
      o.connect(v).connect(direct); o.start(t); o.stop(t + 1);
      if (!mine) return;
      const f = muffle.frequency;
      f.cancelScheduledValues(t); f.setValueAtTime(350, t); f.setValueAtTime(350, t + 1); f.exponentialRampToValueAtTime(20000, t + 2.8);
      const ring = ctx.createOscillator(), r = ctx.createGain();
      ring.frequency.value = 3800; r.gain.setValueAtTime(0, t); r.gain.linearRampToValueAtTime(.03, t + .3); r.gain.exponentialRampToValueAtTime(.0005, t + 2.4);
      ring.connect(r).connect(direct); ring.start(t); ring.stop(t + 2.5);
    },
    stop() {
      stopped = true;
      if (!g || g.ctx.state === "closed") return;
      to(g.end.gain, 0, .12);
      const old = g; g = null;
      setTimeout(() => { for (const l of Object.values(old.layers)) l.src.stop(); for (const [o] of old.voices) o.stop(); old.end.disconnect(); }, 700);
    },
  };
}
