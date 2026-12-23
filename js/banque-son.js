// Les sons propres à un jeu (La Bombe, tir à la corde) : téléchargés à l'ouverture de la page Duels, gardés d'une partie à l'autre,
// rendus en quittant les duels (free) : décodés, les deux jeux pèsent ~58 Mo, et l'iPhone tue une page trop lourde.
//  createBank(dossier, ids) → { ids, url(id), get(id), preload(), free() } ; get → { b (AudioBuffer), gain, start } ou undefined.
import { sfxOutput } from "./sfx.js";

// Volume ramené au même niveau ; silence du début sauté (un tic en retard casse le rythme)
function measure(b) {
  const d = b.getChannelData(0); let sum = 0, n = 0, peak = 0, start = -1;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; if (a > .01) { sum += a * a; n++; } }
  for (let i = 0; i < d.length && start < 0; i++) if (Math.abs(d[i]) > peak * .06) start = i;
  return { b, gain: n ? Math.min(.18 / Math.sqrt(sum / n), .95 / peak) : 1, start: Math.max(0, start / b.sampleRate - .004) };
}

export function createBank(dossier, ids, sortie = sfxOutput) {
  const buffers = new Map(), loading = new Map(), url = id => `audio/${dossier}/${id}.mp3`;
  let visite = 0; // change quand on quitte les duels : ce qui arrive encore n'est pas gardé
  return {
    ids, url, get: id => buffers.get(id),
    /** Télécharge et décode ce qui manque (à l'ouverture de la page Duels, jamais au lancement de l'app). */
    preload() {
      const out = sortie(), ici = visite;
      if (!out) return Promise.resolve(); // pas encore de toucher : retenté à la partie
      return Promise.all(ids.map(id => {
        if (buffers.has(id)) return null;
        if (!loading.has(id)) loading.set(id, (async () => {
          try {
            const res = await fetch((import.meta.env?.BASE_URL ?? "/Capy/") + url(id));
            if (!res.ok) throw new Error(`${id} : ${res.status}`);
            const b = await res.arrayBuffer();
            if (ici !== visite) return;
            const son = measure(await out.ctx.decodeAudioData(b));
            if (ici === visite) buffers.set(id, son);
          } catch (e) { console.warn(`son du jeu (${dossier})`, e); } finally { if (ici === visite) loading.delete(id); }
        })());
        return loading.get(id);
      }));
    },
    free() { visite++; buffers.clear(); loading.clear(); },
  };
}
