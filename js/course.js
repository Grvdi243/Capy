// ============================================================
//  Logique des leçons, sans DOM ni réseau (testée par node --test).
// ============================================================
export const PASS_SCORE = 8;     // sur 10 : leçon réussie
export const SESSION_SIZE = 10;
export const REVIEW_COUNT = 3;   // phrases des leçons déjà réussies par session
export const MAX_TILES = 7;

const PUNCT = /[¿?¡!.,;:]/g;
export const normalize = s => s.toLowerCase().replace(PUNCT, "").replace(/\s+/g, " ").trim();
export const tileWords = s => s.replace(PUNCT, "").split(/\s+/).filter(Boolean);
const isPhrase = s => s.trim().includes(" ");

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const visibleLessons = course => course.lessons.filter(l => l.verified);

// Première leçon visible pas encore réussie (sur l'ensemble des ids, pas un index :
// ajouter une leçon plus tard ne reverrouille rien). Tout réussi : la dernière.
export function currentLesson(course, passed) {
  const v = visibleLessons(course);
  return v.find(l => !passed.has(l.id)) || v[v.length - 1] || null;
}

export function isCorrectTiles(built, item) {
  const b = normalize(built);
  return [item.t, ...(item.alt || [])].some(x => normalize(x) === b);
}

// Étiquettes : les mots de la phrase + 1 ou 2 leurres pris dans la leçon,
// jamais un mot qui rendrait une variante acceptée (ex. « yo »).
export function makeTiles(item, lessonItems, rnd = Math.random) {
  const words = tileWords(item.t);
  const forbidden = new Set([item.t, ...(item.alt || [])].flatMap(s => normalize(s).split(" ")));
  const candidates = [...new Set(lessonItems.filter(i => i !== item).flatMap(i => tileWords(i.t)))]
    .filter(w => w !== "/" && !forbidden.has(normalize(w)));
  const room = Math.max(0, Math.min(2, MAX_TILES - words.length));
  return shuffle([...words, ...shuffle(candidates, rnd).slice(0, room)], rnd);
}

// Pas d'étiquettes pour « Malamu / bien » (deux façons de dire, pas une phrase)
export const canTile = it => { const n = tileWords(it.t).length; return !it.t.includes("/") && n >= 2 && n <= MAX_TILES - 1; };

function qcm(item, pool, rnd) {
  const reverse = rnd() < 0.5;            // une fois sur deux : « comment on dit… »
  const side = reverse ? "t" : "tr";
  const answer = item[side];
  const others = [...new Set(shuffle(pool.map(i => i[side]), rnd))].filter(x => x !== answer);
  const same = others.filter(x => isPhrase(x) === isPhrase(answer)); // leurres du même type
  const picked = [...new Set([...same, ...others])].slice(0, 3);
  return { kind: "qcm", reverse, prompt: reverse ? item.tr : item.t, answer, choices: shuffle([answer, ...picked], rnd) };
}
const tiles = (item, lessonItems, rnd) => ({ kind: "tiles", prompt: item.tr, item, tiles: makeTiles(item, lessonItems, rnd) });
const drill = (d, rnd) => ({ kind: "drill", prompt: d.q, answer: d.a, choices: shuffle([d.a, ...d.wrong], rnd) });

export function buildSession(course, lesson, passed, rnd = Math.random) {
  const done = visibleLessons(course).filter(l => passed.has(l.id) && l.id !== lesson.id);
  const reviews = shuffle(done.flatMap(l => l.items.map(it => ({ it, l }))), rnd).slice(0, REVIEW_COUNT);
  const drills = shuffle(lesson.drills || [], rnd).slice(0, 2);
  const items = shuffle(lesson.items, rnd).slice(0, SESSION_SIZE - reviews.length - drills.length);
  const pool = [...lesson.items, ...done.flatMap(l => l.items)];
  return shuffle([
    ...items.map((it, i) => (i % 2 && canTile(it) ? tiles(it, lesson.items, rnd) : qcm(it, pool, rnd))),
    ...drills.map(d => drill(d, rnd)),
    ...reviews.map(({ it, l }) => (canTile(it) && rnd() < 0.5 ? tiles(it, l.items, rnd) : qcm(it, pool, rnd))),
  ], rnd);
}
