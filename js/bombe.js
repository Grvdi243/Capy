// ============================================================
//  La Bombe : règles et questions, sans DOM ni réseau (tests/bombe.test.mjs).
//  Le serveur arbitre (supabase/migrations/038_bombe.sql) ; ici, ce que l'écran doit savoir en même temps que lui.
// ============================================================
import { currentLesson, normalize, shuffle, tileWords, visibleLessons } from "./course.js";

export const LIVES = 3;

/** Longueur de la mèche en secondes. MÊME calcul que _bomb_fuse (038) : changer les deux. turn commence à 1. */
export const fuse = (lives, turn) => Math.max(2, Math.round((10 * lives) / LIVES) - Math.max(0, Math.ceil((turn - 6) / 2)));

/** Secondes entre deux tics selon le temps qui reste. */
export const tickEvery = left => (left > 8 ? 1 : left > 5 ? 0.5 : left > 2.5 ? 0.25 : 0.125);

const words = s => tileWords(s).length;
const same = (a, b) => normalize(a) === normalize(b);

/**
 * Les questions d'un joueur : ses leçons réussies, dans l'ordre (au moins de quoi faire 4 réponses : sinon la leçon
 * en cours et les suivantes complètent). next(n) : n = combien de questions il a déjà eues ; plus n monte, plus les leçons
 * vont loin, plus les phrases sont longues, et plus souvent il faut traduire vers la langue apprise.
 */
export function createBombDeck(course, passed, rnd = Math.random) {
  const visible = visibleLessons(course), known = visible.filter(l => passed.has(l.id));
  const lessons = known.length ? [...known] : [currentLesson(course, passed)].filter(Boolean);
  const meanings = () => new Set(lessons.flatMap(l => l.items).map(i => normalize(i.tr))).size;
  for (const l of visible) { if (meanings() >= 6) break; if (!lessons.includes(l)) lessons.push(l); }
  let seen = [];
  const all = lessons.flatMap(l => l.items);

  function ask(item, open, reverse) {
    const q = reverse ? "tr" : "t", a = reverse ? "t" : "tr", answer = item[a], size = words(answer);
    // Tout ce qui répondrait juste aussi (même question, ou autre façon de le dire) n'est jamais un leurre
    const taken = new Set([answer, ...(reverse ? item.alt ?? [] : []), ...all.filter(o => same(o[q], item[q])).map(o => o[a])].map(normalize));
    const decoys = [];
    // Des leurres de longueur voisine : la bonne réponse ne se devine pas à sa taille
    for (const pool of [open, all]) for (const o of shuffle(pool, rnd).sort((x, y) => Math.abs(words(x[a]) - size) - Math.abs(words(y[a]) - size))) {
      if (decoys.length === 3) break;
      if (!taken.has(normalize(o[a]))) { taken.add(normalize(o[a])); decoys.push(o[a]); }
    }
    return { item, question: item[q], answer, choices: shuffle([answer, ...decoys], rnd) };
  }

  return {
    next(n) {
      if (!all.length) return null;
      const open = lessons.slice(0, 3 + n).flatMap(l => l.items);
      const max = 2 + Math.floor(n / 2), min = Math.min(4, 1 + Math.floor(n / 3)); // une partie : 7 à 10 questions chacun
      const pick = f => open.filter(i => !seen.includes(i) && f(words(i.t)));
      let list = pick(w => w >= min && w <= max);
      if (!list.length) list = pick(() => true);
      if (!list.length) { const last = seen.at(-1); seen = all.length > 1 ? [last] : []; list = pick(() => true); }
      const item = shuffle(list, rnd)[0] ?? all[0];
      seen.push(item);
      return ask(item, open, n > 2 && rnd() < 0.5);
    },
  };
}

/** L'heure du serveur vue du téléphone : le trajet le plus court est le plus juste, on en compte la moitié. */
export function createClock(local = Date.now) {
  let best = Infinity, offset = 0;
  return {
    sample(server, sent, received) {
      const trip = received - sent;
      if (trip < 0 || trip > best) return;
      best = trip; offset = server - (sent + trip / 2);
    },
    now: () => local() + offset,
  };
}

/** Cet état du serveur est-il plus récent que celui affiché ? (Une relecture lente peut arriver après un message.) */
export function isNewer(next, shown) {
  if (!shown) return true;
  if (shown.status === "done") return false;
  return next.status === "done" || next.bomb.turn > shown.bomb.turn;
}

/** L'état envoyé par l'autre, vu de mon côté (un message en direct ; la relecture du serveur confirme ensuite). */
export const mirror = d => ({
  ...d, challenger: !d.challenger, my_score: d.their_score, their_score: d.my_score,
  result: d.result === "win" ? "lose" : d.result === "lose" ? "win" : d.result,
  reward: d.reward ? { ...d.reward, mine: !d.reward.mine } : d.reward,
  bomb: { ...d.bomb, mine: !d.bomb.mine },
});
