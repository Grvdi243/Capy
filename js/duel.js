// ============================================================
//  Logique pure du duel, sans DOM ni réseau (testée par node --test).
// ============================================================
import { visibleLessons, currentLesson, canTile, shuffle, tileWords } from "./course.js";

export const STAKES = [10, 15, 20];

// Mises possibles : couvertes par le plus petit des deux soldes (get_state → duel_max_stake)
export const allowedStakes = max => STAKES.filter(s => s <= max);

// Phrases du duel : leçons visibles déjà réussies, sinon la leçon en cours.
// Chaque entrée garde les phrases de sa leçon pour fabriquer les leurres (makeTiles).
export function duelPool(course, passed) {
  const done = visibleLessons(course).filter(l => passed.has(l.id));
  const lessons = done.length ? done : [currentLesson(course, passed)].filter(Boolean);
  return lessons.flatMap(l => l.items.filter(canTile).map(item => ({ item, items: l.items })));
}

// Paquet sans fin, de plus en plus long : à chaque tour, des phrases les plus courtes aux plus
// longues (mélangées à longueur égale) ; on recommence un tour quand il est vide, sans redonner
// la dernière phrase.
const lengthOf = p => tileWords(p.item.t).length;
export function createDeck(pool, rnd = Math.random) {
  let queue = [];
  let last = null;
  const round = () => {
    const byLength = new Map();
    for (const p of pool) byLength.set(lengthOf(p), [...(byLength.get(lengthOf(p)) ?? []), p]);
    return [...byLength.keys()].sort((a, b) => a - b).flatMap(n => shuffle(byLength.get(n), rnd));
  };
  return {
    next() {
      if (!pool.length) return null;
      if (!queue.length) {
        queue = round();
        if (queue.length > 1 && queue[0] === last) [queue[0], queue[1]] = [queue[1], queue[0]];
      }
      return (last = queue.shift());
    },
  };
}

// Barre « tir à la corde » : part (en %) de celui qui regarde. 50 = égalité.
export function tugPosition(mine, theirs) {
  const ratio = (mine - theirs) / Math.max(4, mine + theirs);
  return Math.round(50 + 45 * ratio);
}
