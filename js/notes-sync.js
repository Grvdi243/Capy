// Les notes des leçons sur un appareil (la règle : notes.js) : ce qu'on sait, et ce que le serveur n'a pas encore
// reçu (`ici`). Sans serveur (migration 046 pas appliquée, pas de réseau), l'app vit sur l'appareil et réessaie.
// Par leçon, la note la plus récente gagne. Tout est fourni (src/lib/notes.ts) : les échanges se testent.
import { duServeur, reprise } from "./notes.js";

const LOT = 60; // limite de note_lessons

export function createNotes({ storage, sessionUserId, noteLessons }) {
  const cle = user => `notes_${user}`;
  const memoire = new Map(); // stockage plein ou refusé : gardé jusqu'à la fermeture de l'app
  const lis = user => {
    if (memoire.has(user)) return memoire.get(user);
    try { return JSON.parse(storage.getItem(cle(user)) || "null") ?? {}; } catch { return {}; }
  };
  const ecris = (user, notes) => {
    try { storage.setItem(cle(user), JSON.stringify(notes)); memoire.delete(user); } catch { memoire.set(user, notes); }
    return notes;
  };

  // De nouvelles notes, données ici : celles qui ont changé partiront
  function garde(user, notes) {
    const avant = lis(user);
    return ecris(user, Object.fromEntries(Object.entries(notes).map(([id, n]) =>
      [id, avant[id] && avant[id].at === n.at && avant[id].n === n.n ? avant[id] : { ...n, ici: true }])));
  }

  // La progression du serveur, et par-dessus ce qu'il n'a pas encore
  function recois(user, rows) {
    const notes = duServeur(rows);
    for (const [id, n] of Object.entries(lis(user))) if (n.ici && !(notes[id]?.at >= n.at)) notes[id] = n;
    return ecris(user, notes);
  }

  // Envoie ce qui attend ; rend la progression du serveur, ou null s'il n'y avait rien ou si ce n'est pas passé
  async function envoie(user) {
    let rows = null;
    try {
      for (let encore = true; encore;) {
        const lot = Object.entries(lis(user)).filter(([, n]) => n.ici).slice(0, LOT);
        encore = lot.length === LOT;
        if (!lot.length || await sessionUserId() !== user) break;
        rows = await noteLessons(lot.map(([lesson, { n, e, t, at }]) => ({ lesson, n, e, t, at })));
        // Reçues ; une note changée pendant l'envoi attend encore
        const notes = lis(user);
        for (const [id, n] of lot) if (notes[id]?.at === n.at && notes[id].n === n.n) { const { ici: _, ...reste } = notes[id]; notes[id] = reste; }
        ecris(user, notes);
      }
    } catch { return null; } // repartira à la prochaine occasion
    return rows;
  }

  // Les phrases ratées d'avant (notes.js reprise) : une seule fois par compte et par langue, une fois ses leçons reçues
  function reprend(user, learning, course, passed, memory, at) {
    const notes = lis(user), fait = `notes_reprise_${user}_${learning}`;
    if (!passed.length || passed.some(id => !notes[id])) return null;
    try { if (storage.getItem(fait)) return null; storage.setItem(fait, "1"); } catch { return null; }
    return garde(user, reprise(notes, course, learning, memory, at));
  }

  return { lis, garde, recois, envoie, reprend };
}
