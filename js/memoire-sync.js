// La mémoire des phrases sur un appareil (la règle : memoire.js) : ce qu'on sait (cache) et les réponses pas
// encore reçues par le serveur (file). Sans serveur (migration 042 pas appliquée, pas de réseau), l'app vit
// sur le cache. Tout est rangé par compte et par langue : sur un appareil partagé, les réponses de l'un ne
// partent jamais dans la mémoire de l'autre.
// Le serveur, la session et le stockage sont fournis (src/lib/memoire.ts) : la suite des échanges se teste.
import { applyNotes, chunks, mergeRemote, seedNotes } from "./memoire.js";

const QUEUE_MAX = 600; // au-delà, les plus anciennes tombent
const BATCH = 80;      // limite de note_phrases
const idOf = n => `${n.k}|${n.at}|${n.kind}|${n.ok}`;

export function createMemoire({ api, sessionUserId, storage, loadPractice }) {
  const cacheKey = (user, learning) => `memoire_${user}_${learning}`;
  const queueKey = (user, learning) => `memoire_file_${user}_${learning}`;
  const doneKey = (user, learning) => `memoire_fait_${user}_${learning}`;
  // Stockage plein ou refusé (navigation privée) : gardé ici jusqu'à la fermeture de l'app, sinon ce que le
  // serveur vient de répondre serait relu vide
  const unsaved = new Map();
  const read = (key, empty) => {
    if (unsaved.has(key)) return unsaved.get(key);
    try { return JSON.parse(storage.getItem(key) || "null") ?? empty; } catch { return empty; }
  };
  const write = (key, value) => {
    try { storage.setItem(key, JSON.stringify(value)); unsaved.delete(key); } catch { unsaved.set(key, value); }
  };
  const readQueue = (user, learning) => read(queueKey(user, learning), []);
  const writeQueue = (user, learning, queue) => write(queueKey(user, learning), queue.slice(-QUEUE_MAX));
  const load = (user, learning) => read(cacheKey(user, learning), {});

  // Une réponse : appliquée tout de suite ici, gardée pour le serveur
  function queue(user, learning, notes) {
    const memory = applyNotes(load(user, learning), notes, Date.now());
    write(cacheKey(user, learning), memory);
    writeQueue(user, learning, [...readQueue(user, learning), ...notes]);
    return memory;
  }

  // Le serveur répond pour la session en cours : si ce n'est plus ce compte, on n'échange rien
  async function stillMe(user) {
    if (await sessionUserId() !== user) throw new Error("autre compte");
  }

  async function exchange(user, learning, lessons) {
    let memory;
    let online = false;
    try {
      await stillMe(user);
      const remote = await api.getMemory();
      await stillMe(user);
      // File relue après l'attente : on a pu répondre entre-temps
      memory = mergeRemote(remote, readQueue(user, learning), Date.now());
      online = true;
    } catch {
      // On garde la mémoire de l'appareil, relue : on a pu répondre pendant l'attente
      memory = load(user, learning);
    }

    // Amorçage des leçons déjà réussies. Sans le serveur, on ne sait pas ce qu'il connaît déjà : les lignes
    // restent sur l'appareil, sans file (un « raté » de l'ancienne mémoire ferait reculer une ligne du compte)
    const seeds = seedNotes(learning, lessons, memory, loadPractice(learning), Date.now());
    memory = applyNotes(memory, seeds, Date.now());
    write(cacheKey(user, learning), memory);
    if (!online) return memory;
    if (seeds.length) writeQueue(user, learning, [...readQueue(user, learning), ...seeds]);

    try {
      for (const batch of chunks(readQueue(user, learning), BATCH)) {
        await stillMe(user);
        const remote = await api.notePhrases(batch);
        // Seul un lot reçu quitte la file ; ce qui s'est ajouté pendant l'envoi reste
        const sent = new Set(batch.map(idOf));
        const rest = readQueue(user, learning).filter(n => !sent.has(idOf(n)));
        writeQueue(user, learning, rest);
        memory = mergeRemote(remote, rest, Date.now());
        write(cacheKey(user, learning), memory);
      }
    } catch { /* l'envoi reprendra à la prochaine synchro, rien n'est perdu */ }
    return memory;
  }

  // Une synchro à la fois : deux en même temps, et la réponse la plus ancienne écraserait la plus récente
  let running = Promise.resolve();
  function sync(user, learning, lessons) {
    const next = running.then(() => exchange(user, learning, lessons)).catch(() => load(user, learning));
    running = next;
    return next;
  }

  // La fin de la dernière révision mélangée, sur cet appareil (js/memoire.js doneToday)
  const doneAt = (user, learning) => read(doneKey(user, learning), null);
  const markDone = (user, learning, at) => write(doneKey(user, learning), at);

  return { load, queue, sync, doneAt, markDone };
}
