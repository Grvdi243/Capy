// Repères sur l’horloge des animations de bazar.js, en secondes.
// Les cris du compagnon restent au centre. Les poursuivants et chocs se déplacent.
import { animalDe } from "./compagnons.js";
import { playSfx, prepareSfx, sfxReady } from "./sfx.js";

const cue = (at, id, volume, options = {}) => ({ at, id, volume, ...options });
const mutedMeow = { lowpass: 820, rate: .94 };
const scores = {
  capybara: [
    [
      cue(.64, "rain", .58, { loop: true, rate: .74, lowpass: 2400 }),
      cue(1.7, "hello_canard", .66, { rate: 1.19 }),
      cue(3.4, "splash", .46, { repeat: 6.2, pan: -.38, rate: 1.2 }),
      cue(4.75, "stranger_canard", .8, { repeat: 6.2, rate: 1.23 }),
      cue(8.2, "splash", .53, { repeat: 6.2, pan: .42 }),
    ],
    [
      cue(.55, "gust", .35, { pan: -.3, rate: 1.25 }),
      cue(2.4, "pull", .43),
      cue(2.68, "gust", .75, { repeat: 4.66, pan: .4, rate: 1.18 }),
      cue(5.01, "gust", .61, { repeat: 4.66, pan: -.4, rate: 1.31 }),
      cue(3.58, "stranger_canard", .8, { repeat: 9.32, rate: .88 }),
      cue(7.5, "hello_canard", .69, { repeat: 9.32, rate: 1.1 }),
    ],
    [
      cue(.7, "gust", .22, { pan: -.34, rate: .78 }),
      cue(3.4, "gust", .52, { rate: .84 }),
      cue(5.1, "splash", .48),
      cue(5.89, "gust", .86, { repeat: 4.74, pan: .34, rate: .8 }),
      cue(6.08, "rattle", .52),
      cue(8, "stranger_canard", .82),
      cue(8.26, "gust", .64, { repeat: 4.74, pan: -.34, rate: 1.02 }),
      cue(9.26, "hello_canard", .87, { repeat: 7.11, rate: 1.32 }),
    ],
  ],
  chien: [
    [
      cue(.72, "throw", .45),
      cue(1.78, "boing", .69, { rate: .88 }),
      cue(1.88, "buzz", .65, { loop: true }),
      cue(2.72, "hello_renard", .64, { rate: 1.23, repeat: 8/.91 }),
      cue(4.12, "thump", .72, { pan: -.5 }),
      cue(6.02, "huff", .47, { repeat: 8/.91 }),
    ],
    [
      cue(.62, "growl", .75, { pan: -.5 }),
      cue(1.64, "hello_renard", .72, { rate: 1.16, repeat: 8.6 }),
      cue(2.96, "rattle", .36, { rate: 1.44, pan: .38 }),
      cue(4.98, "thump", .64, { pan: -.36 }),
      cue(2.1, "thump", .27, { rate: .68, repeat: .78 }),
      cue(5.4, "growl", .63, { repeat: 6.87, rate: .9 }),
      cue(7.35, "huff", .54, { repeat: 8.6 }),
    ],
    [
      cue(1.15, "rattle", .47),
      cue(2.5, "hello_renard", .67, { repeat: 3*Math.PI, rate: 1.13 }),
      cue(3.05, "rattle", .59, { repeat: Math.PI, rate: .86 }),
      cue(3.76, "thump", .95, { rate: .6, pan: -.6 }),
      cue(5.14, "thump", .93, { rate: .63, pan: .6 }),
      cue(7.48, "stranger_renard", .58, { repeat: 3*Math.PI, rate: 1.25 }),
    ],
  ],
  chat: [
    [
      cue(.46, "vacuum", .51, { loop: true }),
      cue(1.48, "hello_chat", .74, { rate: 1.12, repeat: 8.4 }),
      cue(1.91, "envelope", .38, { repeat: 3.65, rate: 1.23 }),
      cue(3.08, "thump", .65, { pan: -.38 }),
      cue(5.33, "rattle", .41, { rate: 1.5, pan: .42 }),
      cue(6.62, "stranger_chat", .54, { repeat: 8.4 }),
    ],
    [
      cue(1.62, "thump", .88, { pan: -.46 }),
      cue(1.7, "hello_chat", .72, { rate: 1.16 }),
      cue(2.22, "thump", .86, { pan: .46 }),
      cue(2.79, "thump", .58, { repeat: .41, until: 7.7, pan: -.32 }),
      cue(3.78, "thump", .52, { repeat: .34, until: 7.6, pan: .34, rate: .83 }),
      cue(5.13, "hello_chat", .66),
      cue(7.8, "thump", .85, { rate: .8 }),
      cue(8.46, "hello_chat", .65, { ...mutedMeow, repeat: 6.8 }),
      cue(11.9, "hello_chat", .48, { lowpass: 710, rate: 1.09, repeat: 13.6 }),
    ],
    [
      cue(.75, "squeak", .89, { rate: .8, pan: -.4 }),
      cue(1.57, "hello_chat", .76, { repeat: 8.5, rate: 1.18 }),
      cue(2.96, "rattle", .43, { rate: 1.45, pan: .5 }),
      cue(4.98, "thump", .76, { pan: -.45 }),
      cue(2.14, "thump", .23, { rate: 1.24, repeat: .616 }),
      cue(4.46, "squeak", .68, { repeat: 5.3, rate: .94 }),
      cue(7.5, "stranger_chat", .5, { repeat: 8.5 }),
    ],
  ],
};

// La fin de chaque farce, sur l'horloge qui démarre à l'arrêt. hush : quand la boucle (pluie, essaim,
// moteur) commence à s'éteindre, en combien de temps, et à quelle hauteur elle finit (le moteur cale).
const endings = {
  capybara: [
    { hush: [.4, 3.2, .8], cues: [cue(.05, "splash", .34, { pan: -.3 }), cue(1.45, "splash", .5, { pan: .4, rate: 1.15 }), cue(2.5, "splash", .2, { rate: .7 })] },
    { cues: [cue(.2, "gust", .42, { rate: .95, pan: .3 }), cue(1.5, "gust", .2, { rate: .74, pan: -.3 }), cue(2.9, "huff", .5)] },
    { cues: [cue(.15, "gust", .55, { rate: .9 }), cue(1.7, "thump", .5), cue(2.4, "gust", .32, { rate: .74, pan: .2 }), cue(4, "gust", .13, { rate: .62, pan: .4 })] },
  ],
  chien: [
    { hush: [2.3, 1.9, 1.15], cues: [cue(.55, "boing", .7, { rate: 1.1 }), cue(1.95, "throw", .35, { rate: .9 })] },
    { cues: [cue(1.05, "growl", .42, { rate: .74 }), cue(1.75, "huff", .6, { rate: .72 }),
      cue(2.85, "thump", .2, { rate: .72, repeat: .52, until: 4.6, pan: .3 })] },
    { cues: [cue(.55, "rattle", .55, { rate: .84 }), cue(.95, "thump", .7, { rate: .62 }), cue(1.95, "huff", .5), cue(2.05, "rattle", .22, { rate: 1.3 })] },
  ],
  chat: [
    { hush: [.95, .8, .3], cues: [cue(.15, "envelope", .4, { rate: 1.4 }), cue(1.2, "rattle", .36, { rate: 1.5 }),
      cue(2.65, "squeak", .22, { rate: .7, repeat: .7, until: 4.5, pan: .3 })] },
    { cues: [cue(.1, "thump", .4, { rate: .8 }), cue(.58, "hello_chat", .75, { rate: 1.12 }), cue(.62, "throw", .5), cue(1.6, "thump", .4)] },
    { cues: [cue(.95, "stranger_chat", .85), cue(1.25, "squeak", .85, { rate: 1.3 }), cue(2.1, "squeak", .5, { rate: 1.45, pan: .4 }),
      cue(1.85, "thump", .16, { rate: 1.3, repeat: .24, until: 3.2, pan: .35 })] },
  ],
};

const audio = { play: playSfx, ready: sfxReady, prepare: prepareSfx };
// voix : le compagnon qui crie à la place de l'animal du lieu
export function farceSounds(species, level, calm, volume = 1, player = audio, voix = animalDe({ species })) {
  const cues = calm
    ? [cue(0, "hello_"+voix, .5, species === "chat" && level === 2 ? mutedMeow : {})]
    : scores[species][level-1];
  const voice = id => id.replace(/^(hello|stranger|pet)_\w+$/, "$1_"+voix);
  const playing = new Set();
  const finale = endings[species][level-1];
  let ending = false, hushed = false;
  let last = 0, loop = null, prepared = false, reacted = false;
  function stop() {
    for (const sound of playing) sound.stop();
    playing.clear();
    loop = null;
  }
  // La farce s'arrête : plus aucun cri de panique, la fin joue ses propres repères.
  function end() {
    if (calm) return;
    ending = true;
    last = -1;
  }
  function tick(time, track, e = 0) {
    const t = ending ? e : time;
    const from = last;
    last = t;
    if (!player.ready()) {
      if (playing.size) stop();
      return;
    }
    if (!prepared) {
      for (const id of new Set([...cues, ...finale.cues].map(c => voice(c.id)))) player.prepare(id);
      prepared = true;
    }
    for (const sound of playing) if (sound.ended) playing.delete(sound);
    if (calm && reacted) return;
    if (ending && loop && !hushed && t >= finale.hush[0]) {
      loop.stop(finale.hush[1], finale.hush[2]);
      hushed = true;
    }
    // La fiche d'arrêt avait coupé la boucle : elle reprend le temps de s'éteindre.
    const motor = ending && !hushed && finale.hush ? cues.filter(c => c.loop) : [];
    for (const c of ending ? [...motor, ...finale.cues] : cues) {
      if ((t < c.at && !motor.includes(c)) || t > (c.until ?? Infinity)) continue;
      if (c.loop) {
        if (loop && !loop.ended) continue;
      } else if (!calm) {
        // Au plus un passage par image. Ne pas rattraper les sons après une pause.
        const hit = c.repeat ? c.at + Math.floor((t-c.at)/c.repeat)*c.repeat : c.at;
        if (hit <= from || t-hit > .2) continue;
      }
      const pan = c.pan ?? (track ? track.x*.075 : 0);
      const sound = player.play(voice(c.id), {
        volume: volume*c.volume, loop: c.loop, rate: c.rate, lowpass: c.lowpass, pan,
      });
      if (!sound) continue;
      playing.add(sound);
      if (c.loop) loop = sound;
      if (calm) reacted = true;
    }
  }
  return { tick, stop, end };
}
