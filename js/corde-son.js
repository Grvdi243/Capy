// ============================================================
//  La bande-son du tir à la corde : la kermesse, joyeuse, puis de plus en plus pressante.
//  Cinq boucles superposées et dosées : la fête au loin, l'orgue de Barbarie, la foule qui encourage, la corde qui grince,
//  les tambours des dix dernières secondes (l'orgue s'emballe, puis leur laisse la place).
//  Passe par le contexte des bruitages (js/sfx.js) : réglage et volume du menu. Un son absent n'empêche jamais de jouer.
//  API : preloadRopeSound() ; createRopeSound() → { play(id, options), mix(doses), pull(who, options), start(), finish(result), stop() }
//  La musique de l'app se met en pause par holdMusic (js/music.js), comme pour La Bombe : à l'écran de le demander.
// ============================================================
import { createBank } from "./banque-son.js";
import { playSfx, sfxOutput, SOUNDS } from "./sfx.js";

const LOOPS = ["kermesse", "orgue", "clameur", "tension", "tambours"];
export const ROPE_SOUNDS = [...LOOPS, "hisse_1", "hisse_2", "claque", "glisse", "mottes", "effort_1", "effort_2", "hourra_1", "hourra_2", "oh", "cloche", "klaxon", "ballon", "final"];
const bank = createBank("corde", ROPE_SOUNDS);
export const ropeSoundUrl = bank.url, preloadRopeSound = bank.preload;
const borne = x => Math.min(1, Math.max(0, x)), entre = (a, b) => a + Math.random() * (b - a);

/** Les doses de chaque boucle (pur, testé). left : secondes restantes, null hors partie ; joie, effort : 0 → 1 après un coup ; lead : -1 → 1. */
export function doses({ left = null, joie = 0, effort = 0, lead = 0, fini = false } = {}) {
  const jeu = left !== null && !fini, presse = jeu ? borne((12 - left) / 10) : 0; // monte de 12 s à 2 s de la fin
  return {
    presse,
    kermesse: fini ? .3 : .34 - .16 * presse,
    orgue: fini ? .34 : jeu ? .4 * (1 - .8 * borne((10 - left) / 3)) : .3,
    clameur: fini ? .3 : jeu ? .06 + .26 * joie + .24 * presse : 0,
    tension: jeu ? .07 + .2 * effort + .1 * Math.abs(lead) + .1 * presse : 0,
    tambours: jeu && left < 10.5 ? .3 + .24 * presse : 0,
    vite: 1 + .14 * presse, // l'orgue s'emballe
  };
}

export function createRopeSound() {
  let g = null, stopped = false, coups = 0, gag = 0, dernier = null, suite = 0; // g : le montage audio, refait si le contexte a été recréé (iPhone)

  function build() {
    const out = sfxOutput();
    if (stopped || !out || out.ctx.state !== "running") return null;
    if (g?.ctx === out.ctx) return g;
    const { ctx } = out, limiter = ctx.createDynamicsCompressor(), end = ctx.createGain(), bed = ctx.createGain();
    limiter.threshold.value = -14; limiter.ratio.value = 10; limiter.attack.value = .002; end.gain.value = .72;
    bed.connect(limiter); limiter.connect(end).connect(out.master);
    return (g = { ctx, end, limiter, bed, layers: {} });
  }
  const to = (param, v, tau) => param.setTargetAtTime(v, g.ctx.currentTime, tau);
  function layer(id) { // une boucle démarre dès que son fichier est prêt
    if (g.layers[id]) return g.layers[id];
    const s = bank.get(id); if (!s) return null;
    const src = g.ctx.createBufferSource(), gain = g.ctx.createGain(), pan = g.ctx.createStereoPanner();
    src.buffer = s.b; src.loop = true; gain.gain.value = 0;
    src.connect(gain).connect(pan).connect(g.bed); src.start();
    return (g.layers[id] = { src, gain, pan, base: s.gain });
  }
  function play(id, { volume = 1, rate = 1, delay = 0, pan = 0 } = {}) {
    if (SOUNDS[id]) { playSfx(id, { volume, rate, delay, pan }); return; } // un bruitage de l'app (sifflet, voix des animaux…)
    const s = bank.get(id); if (!s || !build()) return;
    const src = g.ctx.createBufferSource(), gain = g.ctx.createGain(), p = g.ctx.createStereoPanner();
    src.buffer = s.b; src.playbackRate.value = rate; gain.gain.value = s.gain * volume; p.pan.value = pan;
    src.connect(gain).connect(p).connect(g.limiter);
    src.start(g.ctx.currentTime + delay, s.start);
  }

  return {
    play,
    /** À chaque image : voir doses(). */
    mix(etat = {}) {
      if (!build()) return;
      const d = doses(etat), t = g.ctx.currentTime;
      for (const id of LOOPS) { const l = layer(id); if (l) to(l.gain.gain, d[id] * l.base, id === "clameur" ? .25 : .15); }
      const o = g.layers.orgue, c = g.layers.tension;
      if (o) to(o.src.playbackRate, d.vite, .6);
      if (c) { to(c.pan.pan, -.5 * (etat.lead ?? 0), .3); to(c.src.playbackRate, 1 + .25 * (etat.effort ?? 0) + .15 * d.presse, .1); }
      // La fête continue derrière : un klaxon, un ballon qui éclate, de temps en temps, jamais pendant la tension
      if (!gag) gag = t + entre(5, 9);
      if (t > gag) { gag = t + entre(8, 15); if (!d.presse && !etat.fini) play(Math.random() < .5 ? "klaxon" : "ballon", { volume: .4, pan: entre(-.8, .8), rate: entre(.92, 1.1) }); }
    },
    start() { play("go"); play("hourra_1", { delay: .15, volume: .8 }); },
    /** Un coup de corde. who : "me" (à gauche) ou "them" ; mine / other : l'animal qui tire, celui qui dérape. */
    pull(who, { mine = null, other = null } = {}) {
      const ici = who === "me" ? -.5 : .5; coups++; suite = who === dernier ? suite + 1 : 1; dernier = who;
      play(coups % 2 ? "hisse_1" : "hisse_2", { volume: .75, rate: entre(.95, 1.08), pan: ici * .4 });
      play("claque", { volume: .95, rate: entre(.9, 1.1), pan: ici });
      play(Math.random() < .5 ? "effort_1" : "effort_2", { volume: .6, rate: entre(.95, 1.2), pan: ici, delay: .06 });
      play("glisse", { volume: .6, rate: entre(.9, 1.15), pan: -ici, delay: .1 });
      play("mottes", { volume: .5, rate: entre(.9, 1.15), pan: -ici, delay: .3 });
      if (other && Math.random() < .5) play(`stranger_${other}`, { volume: .6, pan: -ici, delay: .22, rate: 1.15 });
      if (mine && suite > 1) play(`hello_${mine}`, { volume: .6, pan: ici, delay: .55, rate: 1.2 });
      // La foule fête les deux camps ; plus fort quand c'est moi
      play(suite > 2 || Math.random() < .7 ? `hourra_${1 + (coups >> 1) % 2}` : "oh", { volume: who === "me" ? .75 : .5, delay: .35 });
      if (suite > 2) play("cloche", { volume: .8, delay: .3, rate: .9 + .08 * Math.min(6, suite) }); // la série sonne de plus en plus haut
    },
    /** La dernière image est jouée : sifflet, foule, puis la fanfare ou le trombone. */
    finish(result) {
      play("go"); play("final", { volume: .95, delay: .25 });
      play(result === "draw" ? "streak" : result === "win" ? "duel_win" : "duel_lose", { delay: .6 });
    },
    stop() {
      stopped = true;
      if (!g || g.ctx.state === "closed") return;
      to(g.end.gain, 0, .12);
      const old = g; g = null;
      setTimeout(() => { for (const l of Object.values(old.layers)) l.src.stop(); old.end.disconnect(); }, 700);
    },
  };
}
