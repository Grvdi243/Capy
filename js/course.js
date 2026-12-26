// ============================================================
//  Logique des leçons, sans DOM ni réseau (testée par node --test).
// ============================================================
export const PASS_SCORE = 8;     // sur 10 : leçon réussie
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

/** Les leçons derrière nous : réussies, ou d'avant la leçon où l'inscription nous a fait commencer (`depart`, un id).
 * « Connues » ne veut pas dire réussies : ni jouet, ni pièces, ni phrases à réviser tant qu'on ne les a pas faites.
 * @param {Set<string>} passed  @param {string | null | undefined} depart  @returns {Set<string>} */
export function connues(course, passed, depart) {
  const v = visibleLessons(course), i = v.findIndex(l => l.id === depart);
  return new Set([...v.slice(0, Math.max(0, i)).map(l => l.id), ...passed]);
}

// Toutes les leçons visibles sont réussies : rien de nouveau à apprendre pour l'instant (accueil : « Tu es à jour »)
export function isUpToDate(course, passed) {
  const v = visibleLessons(course);
  return v.length > 0 && v.every(l => passed.has(l.id));
}

// Le chapitre d'une leçon (`chapter`, 1 si absent), son rang et le nombre de leçons visibles de ce chapitre
export const chapterOf = lesson => lesson.chapter ?? 1;
export function lessonPlace(course, lesson) {
  const same = visibleLessons(course).filter(l => chapterOf(l) === chapterOf(lesson));
  return { chapter: chapterOf(lesson), index: same.findIndex(l => l.id === lesson.id) + 1, total: same.length };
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

// La phrase que le mot à mot d'une leçon découpe (« Na » + « zali » + « malamu » → « Nazali malamu »),
// pour la faire écouter sur l'écran d'explication
const glued = s => normalize(s.normalize("NFC")).replace(/[\s-]/g, "");
export const breakdownItem = lesson => {
  const g = glued(lesson.breakdown.map(([w]) => w).join(""));
  return lesson.items.find(it => glued(it.t) === g);
};

// Ce qui a son fichier audio : une phrase à étiquettes, ou un seul mot (« Malamu / bien » n'en a pas)
export const hasVoice = it => canTile(it) || tileWords(it.t).length === 1;

// La vitrine de fin de leçon (« Tu sais maintenant dire ») : les phrases les plus longues (les plus fières à
// montrer), à égalité dans l'ordre de la leçon ; pas assez (compter) : complétées par les mots les plus longs
export const showcase = (lesson, n = 3) => {
  const voiced = lesson.items.filter(hasVoice);
  const phrases = voiced.filter(canTile).sort((a, b) => tileWords(b.t).length - tileWords(a.t).length);
  const words = voiced.filter(it => !canTile(it)).sort((a, b) => b.t.length - a.t.length);
  return [...phrases, ...words].slice(0, n);
};

// La scène Mbayo ↔ Abi d'une leçon (court dialogue en situation), seulement une fois relue (verified)
export const sceneOf = lesson => (lesson?.scene?.verified && lesson.scene.lines?.length ? lesson.scene : null);
// Celle d'une leçon visible, par son id (une étape de quiz ne garde que l'id) ; null si plus montrable
export const sceneFor = (course, id) => sceneOf(visibleLessons(course).find(l => l.id === id));

// ---------- Une leçon en deux moitiés (choix de Glady, 25/12/2026 ; spec 2026-12-25-lecon-deux-moities) ----------
// Moitié 1 : on découvre 3 phrases (cartes « Nouveau »), on les pratique (écouter, compléter, écrire), on découvre le reste de la
// première moitié des phrases, puis paires, écouter, parler, construire, retrouver : 7 exercices notés. La pause (kind « pause »,
// non notée, payée à part : acompte). Moitié 2 : le reste des phrases, la scène si elle est relue, puis compléter, écouter, paires,
// construire, traduire, écrire, grammaire, parler, construire : 8 notés. Jamais deux fois de suite la même sorte, écrire jamais à côté
// de construire ni de retrouver ; on ne pratique que ce qu'on a découvert ; la phrase la moins pratiquée d'abord, jamais la même que
// l'exercice d'avant s'il y a le choix. Une phrase qui ne convient pas à une sorte : une autre phrase, sinon une sorte de secours
// (SECOURS) qui ne répète pas une voisine. « Refaire la leçon » : exactement la même leçon (demande de
// Glady, 25/12/2026). Une révision : la même forme, sans cartes « Nouveau » (buildReview). Les erreurs reviennent à la fin de leur moitié (advance) ; la note ne compte que le premier essai.
export const GRADED = 15;        // exercices notés par leçon
export const REVIEW_COUNT = 0;   // plus de phrases d'anciennes leçons dans une leçon : la révision s'en charge
export const PAIRS_MAX = 5;
// Chaque exercice laisse 2 essais sur place (puis la correction) ; raté deux fois, il revient
// encore une fois à la fin de sa moitié.
export const MAX_RETRIES = 1;
export const SESSION_SIZE = GRADED; // ancien nom
export const BUILD_COUNT = 3;    // constructions dans la langue apprise par leçon (1 + 2)

// Étiquettes dans SA langue : pas de « ( » (précision), ni de « / » (deux façons), 2 à 6 mots
export const canTileTr = it => {
  if (/[()/]/.test(it.tr)) return false;
  const n = tileWords(it.tr).length;
  return n >= 2 && n <= MAX_TILES - 1;
};

// QCM : reverse = « comment dit-on » (on lit le sens, on choisit la phrase dans la langue apprise).
// Jamais de leurre qui aurait la même question (deux phrases de même sens rendraient le choix ambigu).
function qcmOf(item, pool, reverse, rnd) {
  const ask = reverse ? "tr" : "t", side = reverse ? "t" : "tr";
  const answer = item[side];
  const others = [...new Set(shuffle(pool.filter(i => i[ask] !== item[ask]).map(i => i[side]), rnd))].filter(x => x !== answer);
  const same = others.filter(x => isPhrase(x) === isPhrase(answer)); // leurres du même type d'abord
  const picked = [...new Set([...same, ...others])].slice(0, 3);
  return { kind: "qcm", reverse, prompt: item[ask], answer, choices: shuffle([answer, ...picked], rnd), item };
}

// Associer les paires : des phrases toutes différentes des deux côtés
function pairsOf(items, rnd) {
  const seenT = new Set(), seenTr = new Set(), chosen = [];
  for (const it of items) {
    if (chosen.length >= PAIRS_MAX || seenT.has(it.t) || seenTr.has(it.tr)) continue;
    seenT.add(it.t); seenTr.add(it.tr); chosen.push(it);
  }
  if (chosen.length < 2) return null;
  const pairs = chosen.map((it, id) => ({ id, t: it.t, tr: it.tr }));
  return { kind: "pairs", pairs, left: shuffle(pairs.map(p => p.id), rnd), right: shuffle(pairs.map(p => p.id), rnd), items: chosen };
}

const tilesTarget = (item, lessonItems, rnd) => ({ kind: "tiles", native: false, prompt: item.tr, item, tiles: makeTiles(item, lessonItems, rnd) });
// Dans sa langue : on lit la phrase apprise, on remet les mots de sa traduction (pas de voix)
function tilesNative(item, lessonItems, rnd) {
  const target = { t: item.tr };
  const decoys = lessonItems.filter(i => i.tr !== item.tr && !/[()/]/.test(i.tr)).map(i => ({ t: i.tr }));
  return { kind: "tiles", native: true, prompt: item.t, item: target, source: item, tiles: makeTiles(target, decoys, rnd) };
}
// Prononciation (carte « À toi de dire », non notée) : une phrase qui a sa voix, de 3 mots ou plus
// de préférence (Scribe est fragile sur le très court) ; null s'il n'y en a pas
export function sayItemOf(items, rnd = Math.random) {
  const voiced = items.filter(canTile);
  const long = voiced.filter(it => tileWords(it.t).length >= 3);
  const from = long.length ? long : voiced;
  return from.length ? from[Math.floor(rnd() * from.length)] : null;
}

const drillOf = (d, rnd) => ({ kind: "drill", prompt: d.q, answer: d.a, choices: shuffle([d.a, ...d.wrong], rnd), drill: d });

// ---------- Écouter, compléter, écrire (25/12/2026 : la leçon en deux moitiés) ----------
// Des mots anglais qu'on ne distingue pas à l'oreille d'un autre mot (to / two, for / four…) : jamais seuls à écouter ni à écrire
export const HOMOPHONES = new Set(["one", "two", "four", "eight"]);
export const peutEcouter = it => hasVoice(it) && !HOMOPHONES.has(normalize(it.t));
export const peutEcrire = it => peutEcouter(it) && !it.t.includes("/");
// Écouter : la phrase n'est pas écrite, on choisit son sens (mêmes leurres qu'un QCM)
export const ecouteOf = (item, pool, rnd = Math.random) => ({ kind: "ecoute", prompt: item.t, answer: item.tr, choices: qcmOf(item, pool, false, rnd).choices, item });
// Compléter : un mot manque (pos = son rang dans tileWords), trois mots au choix pris dans la leçon, jamais un qui donnerait une réponse
// acceptée ; même capitale que le mot quand c'est possible. null si aucun mot n'a deux voisins
export function trouOf(item, lessonItems, rnd = Math.random) {
  if (!canTile(item)) return null;
  const words = tileWords(item.t);
  const forbidden = new Set([item.t, ...(item.alt || [])].flatMap(s => normalize(s).split(" ")));
  const autres = [...new Set(lessonItems.filter(i => i !== item).flatMap(i => tileWords(i.t)))].filter(w => w !== "/" && !forbidden.has(normalize(w)));
  const majuscule = w => w[0] !== w[0].toLowerCase();
  for (const pos of shuffle(words.map((_, i) => i).filter(i => words[i].length >= 2), rnd)) {
    const mot = words[pos];
    const voisins = shuffle(autres, rnd)
      .filter(v => !isCorrectTiles(words.map((w, i) => (i === pos ? v : w)).join(" "), item))
      .sort((a, b) => (majuscule(b) === majuscule(mot)) - (majuscule(a) === majuscule(mot)))
      .slice(0, 2);
    if (voisins.length === 2) return { kind: "trou", item, mot, pos, choices: shuffle([mot, ...voisins], rnd), answer: mot };
  }
  return null;
}
// La phrase en morceaux, celui du trou marqué ; « ? ! : ; » et « ¿ » restent collés à leur mot (texte : la phrase, espaces insécables
// comprises). Sans condition sur ce qui précède (« lookbehind ») : Safari d'avant 16.4 refuserait tout le fichier, et l'app ne s'ouvrirait plus
export function morceauxTrou(texte, pos) {
  let rang = -1;
  return texte.replace(/([^¿¡])[ \u00a0](?![?!:;»])/g, "$1\n").split("\n").map(m => ({ m, trou: tileWords(m).length > 0 && ++rang === pos }));
}
export const peutCompleter = (it, lessonItems) => trouOf(it, lessonItems, () => 0) !== null;
// Écrire ce qu'on entend (js/dictee.js corrige, avec un demi-point pour une petite faute)
export const dicteeOf = item => ({ kind: "dictee", prompt: item.t, item });

// Le nom d'une sorte d'exercice (notes.js, coach.js, suivi d'usage) ; « parler » pour la carte à répéter, null pour une carte à regarder
export function sorteDe(step) {
  switch (step.kind) {
    case "tiles": return step.native ? "traduire" : "construire";
    case "qcm": return step.reverse ? "dire" : "sens";
    case "pairs": return "paires";
    case "drill": return "grammaire";
    case "ecoute": return "ecouter";
    case "trou": return "completer";
    case "dictee": return "ecrire";
    case "say": return "parler";
    default: return null;
  }
}
// Sans voix, sans clavier ou sans écoute possible : l'exercice qui prend la place (avant le premier essai seulement, Lesson.tsx) :
// écouter → que veut dire ; écrire → construire, ou comment dit-on pour un mot seul. id, root et retry sont gardés
export function remplacant(step, pool, lessonItems, rnd = Math.random) {
  const suite = step.kind === "ecoute" ? qcmOf(step.item, pool, false, rnd)
    : step.kind === "dictee" ? (canTile(step.item) ? tilesTarget(step.item, lessonItems, rnd) : qcmOf(step.item, pool, true, rnd)) : null;
  if (!suite) return step;
  const { id, root, retry } = step;
  return { ...suite, id, ...(root !== undefined && { root }), ...(retry !== undefined && { retry }) };
}

// Un exercice précis, à refaire (js/notes.js) : la même sorte sur la même phrase
export function exerciseOf(sorte, { items = [], lessonItems = [], drill }, pool, rnd = Math.random) {
  if (sorte === "grammaire") return drillOf(drill, rnd);
  if (sorte === "construire") return tilesTarget(items[0], lessonItems, rnd);
  if (sorte === "traduire") return tilesNative(items[0], lessonItems, rnd);
  if (sorte === "paires") return pairsOf(items, rnd);
  if (sorte === "ecouter") return ecouteOf(items[0], pool, rnd);
  if (sorte === "completer") return trouOf(items[0], lessonItems, rnd);
  if (sorte === "ecrire") return dicteeOf(items[0]);
  return qcmOf(items[0], pool, sorte === "dire" || sorte === "phrase", rnd);
}

// Toutes les phrases qui peuvent servir de leurres : la leçon et celles déjà réussies
export function sessionPool(course, lesson, passed) {
  const done = visibleLessons(course).filter(l => passed.has(l.id) && l.id !== lesson.id);
  return [...lesson.items, ...done.flatMap(l => l.items)];
}

const MOITIES = [
  { debut: ["ecouter", "completer", "ecrire"], suite: ["paires", "ecouter", "parler", "construire", "dire"] },
  { debut: ["completer", "ecouter"], suite: ["paires", "construire", "traduire", "ecrire", "grammaire", "parler", "construire"] },
];
// Quand aucune phrase découverte ne convient : dans cet ordre, la première sorte possible qui ne répète pas une voisine
const SECOURS = { ecouter: ["sens", "dire"], completer: ["dire", "sens"], ecrire: ["construire", "dire", "sens"], traduire: ["sens", "dire"],
  grammaire: ["dire", "sens"], paires: ["sens", "dire"], construire: ["dire", "sens"], dire: ["sens"], sens: ["dire"] };
const QUEUE = ["sens", "dire", "traduire", "grammaire"]; // tout au bout : de quoi toujours finir
// Les places qui demandent une phrase précise, dans l'ordre du déroulé (une révision choisit la sienne d'avance)
const AVEC_PHRASE = new Set(["ecouter", "completer", "ecrire", "construire", "dire", "traduire", "sens"]);
const PLACES = MOITIES.flatMap(m => [...m.debut, ...m.suite]).filter(x => AVEC_PHRASE.has(x));
const peutSorte = (sorte, it, lessonItems) => sorte === "ecouter" ? peutEcouter(it) : sorte === "completer" ? peutCompleter(it, lessonItems) : sorte === "ecrire" ? peutEcrire(it)
  : sorte === "construire" ? canTile(it) : sorte === "traduire" ? canTileTr(it) : true;
const GENE = (a, b) => a === b || (a === "ecrire" && (b === "construire" || b === "dire")) || (b === "ecrire" && (a === "construire" || a === "dire"));
const compatible = (s, prev, next) => !GENE(s, prev) && !GENE(s, next);

// Le déroulé commun à une leçon et à une révision (demande de Glady, 25/12/2026 : « la même chose que tout le monde »).
//   paquets : les phrases de chaque moitié, en deux temps ; siens(it) : les phrases de sa leçon ; pool : les leurres ;
//   nouveau : une carte « Nouveau » avant de pratiquer ; scene : l'id de la leçon dont on montre le dialogue ;
//   prevues : la phrase choisie d'avance pour une place (rang parmi PLACES) ; aPaires : des phrases en plus, pour associer.
function compose({ paquets, siens, pool, drills = [], nouveau = false, scene = null, prevues = [], aPaires = [] }, rnd) {
  const seen = new Map(paquets.flat(2).map(it => [it, 0]));
  const steps = [], connues = [], faits = new Set(); // faits : les exercices déjà posés (sorte et phrase)
  let prev = null, dernier = new Set(), place = 0, reserve = [...aPaires];
  const marque = chosen => { for (const it of chosen) if (seen.has(it)) seen.set(it, seen.get(it) + 1); };
  marque(prevues.filter(Boolean)); // elles ont déjà leur exercice : une place libre prend une autre phrase
  const fabrique = (sorte, it) => {
    const step = peutSorte(sorte, it, siens(it)) ? exerciseOf(sorte, { items: [it], lessonItems: siens(it) }, pool, rnd) : null;
    if (step) { faits.add(`${sorte} ${it.t}`); dernier = new Set([it]); }
    return step;
  };
  // Un exercice de cette sorte sur une phrase découverte, ou null
  const tente = sorte => {
    if (sorte === "paires") {
      const p = pairsOf([...reserve, ...shuffle(connues, rnd).sort((a, b) => seen.get(a) - seen.get(b))], rnd);
      if (p) { marque(p.items); reserve = reserve.filter(it => !p.items.includes(it)); }
      return p;
    }
    if (sorte === "grammaire") return drills.length ? drillOf(drills[0], rnd) : null;
    const peuvent = connues.filter(it => peutSorte(sorte, it, siens(it))), autres = peuvent.filter(it => !dernier.has(it));
    const cands = autres.length ? autres : peuvent;
    // La moins pratiquée d'abord ; jamais deux fois le même exercice sur la même phrase tant qu'une autre convient
    const deja = it => faits.has(`${sorte} ${it.t}`);
    const it = shuffle(cands, rnd).sort((a, b) => deja(a) - deja(b) || seen.get(a) - seen.get(b))[0];
    const step = it && fabrique(sorte, it);
    if (step) marque([it]);
    return step ?? null;
  };
  const pose = sortes => sortes.forEach((sorte, i) => {
    const next = sortes[i + 1] ?? null;
    if (sorte === "parler") { const it = sayItemOf(connues, rnd); if (it) { steps.push({ kind: "say", item: it }); prev = "parler"; } return; }
    const choisie = AVEC_PHRASE.has(sorte) ? prevues[place++] : null;
    let step = choisie && compatible(sorte, prev, null) ? fabrique(sorte, choisie) : null;
    const essais = [sorte, ...SECOURS[sorte], ...QUEUE].filter((x, k, l) => l.indexOf(x) === k);
    for (const s of essais) if (!step && compatible(s, prev, next)) step = tente(s);
    for (const s of essais) if (!step) step = tente(s); // dernier recours : tant pis pour la voisine
    if (!step) return;
    steps.push(step); prev = sorteDe(step);
  });
  const decouvre = pack => { for (const it of pack) { if (nouveau) steps.push({ kind: "new", item: it }); connues.push(it); } };
  MOITIES.forEach(({ debut, suite }, m) => {
    decouvre(paquets[m][0]); pose(debut);
    decouvre(paquets[m][1]);
    if (m === 1 && scene) steps.push({ kind: "scene", lesson: scene }); // toutes présentées : quand on les emploie
    pose(suite);
    if (m === 0) steps.push({ kind: "pause" });
  });
  return steps.map((s, id) => ({ ...s, id }));
}

// Une leçon : la même pour tout le monde, première fois ou « Refaire la leçon »
export function buildSession(course, lesson, passed, rnd = Math.random) {
  const items = lesson.items;
  // Les phrases : la première moitié (3 au moins, pour qu'une petite leçon puisse alterner), puis le reste
  const half = Math.min(items.length, Math.max(3, Math.ceil(items.length / 2))), debut = items.slice(0, half), fin = items.slice(half);
  const coupe = Math.min(3, debut.length), milieu = Math.ceil(fin.length / 2);
  return compose({ paquets: [[debut.slice(0, coupe), debut.slice(coupe)], [fin.slice(0, milieu), fin.slice(milieu)]], siens: () => items, pool: sessionPool(course, lesson, passed),
    drills: shuffle(lesson.drills || [], rnd), nouveau: true, scene: sceneOf(lesson) ? lesson.id : null }, rnd);
}

// ---------- Révision mélangée : toutes les leçons réussies à la fois ----------
// La même forme qu'une leçon (compose) : 7 exercices, la pause, 8 exercices, les mêmes sortes mêlées ; sans cartes « Nouveau » : on
// chercherait à retrouver une phrase qu'on vient de lire. Une phrase = un seul exercice, prise dans TOUTES les leçons réussies, les plus
// « urgentes » d'abord. lens = { urgency(item), level(item) } : ce que la mémoire des phrases sait d'elles (reviewLens de js/memoire.js).
export const REVIEW_PHRASES = 13;
// À partir de BUILD_LEVEL, une phrase demande à être construite ou écrite ; en dessous, la reconnaître suffit.
const BUILD_LEVEL = 2;
// Ce qu'une sorte demande : une phrase ratée en construisant n'est pas rattrapée par un exercice plus facile (js/notes.js)
export const FORCE = { phrase: 1, sens: 1, traduire: 1, ecouter: 1, dire: 2, completer: 2, construire: 3, ecrire: 3 };

export const reviewLessons = (course, passed) => visibleLessons(course).filter(l => passed.has(l.id));
export const reviewPool = (course, passed) => reviewLessons(course, passed).flatMap(l => l.items);

// Les n phrases à revoir en premier, chacune une seule fois
function mostUrgent(pool, n, lens, rnd) {
  const seenT = new Set();
  return shuffle(pool, rnd)
    .map(it => ({ it, u: lens.urgency(it) })) // une fois par phrase : la lentille ajoute du hasard
    .sort((a, b) => b.u - a.u)
    .map(x => x.it)
    .filter(it => !seenT.has(it.t) && seenT.add(it.t))
    .slice(0, n);
}

// Une révision des phrases choisies (les plus importantes d'abord) : chacune reçoit la place qui lui va le mieux.
// veut(it) = { sorte?, force } : l'exercice à refaire tel quel, sinon la force qu'il lui faut (FORCE). Une place
// qu'aucune ne peut prendre (trop de mots seuls à construire) va à une autre phrase réussie ; celles restées sans place vont dans les paires.
export function composeRevision(course, passed, { choisies, veut, lens, drills }, rnd = Math.random) {
  if (!choisies.length) return [];
  const lessons = reviewLessons(course, passed), pool = lessons.flatMap(l => l.items);
  const leconDe = new Map(lessons.flatMap(l => l.items.map(it => [it, l.items]))), siens = it => leconDe.get(it);
  const phrases = choisies.slice(0, PLACES.length), prevues = PLACES.map(() => null), prises = new Set();
  const prix = (sorte, it) => { const v = veut(it), d = FORCE[sorte] - v.force; return v.sorte === sorte ? 0 : d >= 0 ? 1 + d : 2 - 2 * d; };
  const offres = phrases.flatMap((it, rang) => PLACES.map((sorte, i) => ({ it, rang, i, sorte }))).filter(o => peutSorte(o.sorte, o.it, siens(o.it)))
    .map(o => ({ ...o, prix: prix(o.sorte, o.it) })).sort((a, b) => a.prix - b.prix || a.rang - b.rang || a.i - b.i);
  for (const o of offres) if (!prevues[o.i] && !prises.has(o.it)) { prevues[o.i] = o.it; prises.add(o.it); }
  const deja = new Set(choisies.map(it => it.t)), reste = mostUrgent(pool.filter(it => !deja.has(it.t)), pool.length, lens, rnd);
  PLACES.forEach((sorte, i) => { const it = prevues[i] ? null : reste.find(x => !prises.has(x) && peutSorte(sorte, x, siens(x))); if (it) { prevues[i] = it; prises.add(it); } });
  // Associer fait seulement reconnaître : pas les phrases à construire qui sont à revoir, sauf s'il ne reste qu'elles
  const aConstruire = it => (lens.level(it) >= BUILD_LEVEL ? 1 : 0), libres = l => l.filter(it => !prises.has(it));
  return compose({ paquets: [[[...prises], []], [[], []]], siens, pool, drills, prevues,
    aPaires: [...libres(choisies), ...libres(reste).sort((a, b) => aConstruire(a) - aConstruire(b))] }, rnd);
}

// Sans rien savoir de la personne : les phrases les plus urgentes. `now` : la lentille porte déjà l'heure ; gardé pour les appelants
export function buildReview(course, passed, lens, now = Date.now(), rnd = Math.random) {
  const choisies = mostUrgent(reviewPool(course, passed), REVIEW_PHRASES, lens, rnd);
  const drills = shuffle(reviewLessons(course, passed).flatMap(l => l.drills || []), rnd);
  return composeRevision(course, passed, { choisies, veut: it => ({ force: lens.level(it) >= BUILD_LEVEL ? 3 : 1 }), lens, drills }, rnd);
}

// Les phrases d'un exercice (pour la mémoire des phrases) ; une transformation n'en a pas
export function stepItems(step) {
  if (step.kind === "pairs") return step.items;
  if (step.kind === "tiles") return [step.native ? step.source : step.item];
  if (["qcm", "new", "ecoute", "trou", "dictee"].includes(step.kind)) return [step.item];
  return [];
}

// ---------- Déroulé d'une session : la file, les rattrapages, la note ----------
// Les cartes qu'on regarde sans répondre : ni notées, ni rattrapées
export const UNGRADED = new Set(["new", "scene", "say", "pause"]);
export const isGraded = step => !UNGRADED.has(step.kind);
export const createRun = steps => ({ queue: steps, pos: 0, first: {}, tries: {} });
export const runDone = run => run.pos >= run.queue.length;
export const currentStep = run => run.queue[run.pos] ?? null;

// Une erreur revient sous une forme nouvelle (choix remélangés), une construction ratée en QCM
export function retryOf(step, pool, rnd = Math.random) {
  if (step.kind === "tiles") return step.native ? qcmOf(step.source, pool, false, rnd) : qcmOf(step.item, pool, true, rnd);
  if (step.kind === "qcm") return qcmOf(step.item, pool, step.reverse, rnd);
  if (step.kind === "pairs") return pairsOf(shuffle(step.items, rnd), rnd);
  if (step.kind === "drill") return drillOf(step.drill, rnd);
  if (step.kind === "ecoute") return qcmOf(step.item, pool, false, rnd); // cette fois, on la lit
  if (step.kind === "trou") return { ...step, choices: shuffle(step.choices, rnd) };
  if (step.kind === "dictee") return qcmOf(step.item, pool, true, rnd);
  return step;
}

// Réponse à l'étape en cours (ok ignoré pour une carte « Nouveau ») → le déroulé suivant.
// demi : juste, mais avec une petite faute (dictée) : un demi-point, noté à part (run.demis), first reste vrai.
// Une erreur revient à la fin de sa moitié : juste avant la pause s'il y en a une devant, sinon à la fin de la file.
export function advance(run, ok, pool, rnd = Math.random, demi = false) {
  const step = currentStep(run);
  if (!step) return run;
  let { queue, demis } = run;
  const first = { ...run.first }, tries = { ...run.tries };
  if (isGraded(step)) {
    const root = step.root ?? step.id;
    if (!(root in first)) {
      first[root] = Boolean(ok);
      if (ok && demi) demis = [...(demis ?? []), root];
    }
    if (!ok && (tries[root] ?? 0) < MAX_RETRIES) {
      tries[root] = (tries[root] ?? 0) + 1;
      const retry = { ...retryOf(step, pool, rnd), id: queue.length, root, retry: true };
      const coupe = queue.findIndex((s, i) => i > run.pos && s.kind === "pause");
      queue = coupe < 0 ? [...queue, retry] : [...queue.slice(0, coupe), retry, ...queue.slice(coupe)];
    }
  }
  return { ...run, queue, pos: run.pos + 1, first, tries, ...(demis && { demis }) }; // ...run : garde run.speech (prononciation)
}

// Premier essai de l'étape en cours, noté tout de suite (un 1er essai raté compte même si on
// quitte la leçon avant le 2e : on ne peut pas « rejouer » une question en revenant)
export function noteFirst(run, ok) {
  const step = currentStep(run);
  if (!step || !isGraded(step)) return run;
  const root = step.root ?? step.id;
  if (root in run.first) return run;
  return { ...run, first: { ...run.first, [root]: Boolean(ok) } };
}

// ---------- Reprendre une leçon quittée en cours ----------
// « Question 6 sur 15 » : les cartes à regarder et les rattrapages ne comptent pas
export function runPlace(run) {
  const counted = s => isGraded(s) && !s.retry;
  const total = run.queue.filter(counted).length;
  return { n: Math.min(total, run.queue.slice(0, run.pos).filter(counted).length + 1), total };
}

// « Revoir mes erreurs » : les exercices ratés au premier essai, remélangés, une phrase une seule fois
export function errorSteps(run, pool, rnd = Math.random) {
  const seen = new Set();
  return run.queue
    .filter(s => isGraded(s) && !s.retry && run.first[s.id] === false)
    .filter(s => { const k = stepItems(s).map(it => it.t).join("|") || s.prompt; return !seen.has(k) && seen.add(k); })
    .map(s => (s.kind === "tiles" ? { ...s, tiles: shuffle(s.tiles, rnd) } : s.kind === "trou" ? { ...s, choices: shuffle(s.choices, rnd) } : s.kind === "dictee" ? s : retryOf(s, pool, rnd)))
    .map((s, id) => ({ ...s, id }));
}

export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString(); // jour de l'appareil
const RUN_DAYS = 7;
// Un déroulé gardé sert-il encore ? Une révision mélangée : le jour même seulement, le lendemain d'autres phrases sont à revoir ; une leçon,
// nouvelle ou refaite (« review:<leçon> ») : 7 jours
export const runFresh = (id, at, now) => (id === "review" ? sameDay(at, now) : now - at <= RUN_DAYS * 864e5);

// Un déroulé enregistré (JSON) ne sert que si toutes ses phrases et transformations existent
// encore dans les leçons visibles (le contenu a pu changer entre-temps) et s'il n'est pas fini.
export function runFits(run, course) {
  if (!run || !Array.isArray(run.queue) || typeof run.pos !== "number" || run.pos >= run.queue.length) return false;
  const lessons = visibleLessons(course);
  const texts = new Set(lessons.flatMap(l => l.items.map(it => it.t)));
  const drills = new Set(lessons.flatMap(l => (l.drills || []).map(d => d.q)));
  // Une scène repassée à non relue est sautée à l'affichage : la sauvegarde reste valable
  return run.queue.every(s =>
    s && (s.kind === "scene" ? typeof s.lesson === "string"
      : s.kind === "pause" ? true
      : s.kind === "say" ? texts.has(s.item?.t)
      : s.kind === "drill" ? drills.has(s.drill?.q)
      : ["new", "qcm", "tiles", "pairs", "ecoute", "trou", "dictee"].includes(s.kind) && stepItems(s).every(it => texts.has(it?.t))));
}

// ---------- La correction, après deux essais ratés ----------
// Les mots donnés face aux mots attendus (sans casse ni ponctuation) : ceux qui manquent,
// ceux en trop, ou les bons mots dans le mauvais ordre. Les mots rendus gardent leur écriture.
export function wordDiff(given, correct) {
  const left = tileWords(correct), extra = [];
  for (const w of tileWords(given)) {
    const i = left.findIndex(x => normalize(x) === normalize(w));
    if (i >= 0) left.splice(i, 1); else extra.push(w);
  }
  return { missing: left, extra, order: !left.length && !extra.length && normalize(given) !== normalize(correct) };
}

const lessonWith = (course, pred) => visibleLessons(course).find(pred) || null;

// De quoi expliquer l'erreur, à partir du contenu seulement (rien d'inventé) :
//   answer : la bonne réponse ; given : ce qu'on a répondu ;
//   means : [phrase apprise, son sens] ; other : le sens (ou la traduction) du mauvais choix ;
//   diff : mots manquants / en trop / ordre (étiquettes) ; rule : l'explication de la leçon.
export function explainMiss(step, given, course) {
  const all = visibleLessons(course).flatMap(l => l.items);
  const out = { answer: "", given: given || "", means: null, other: null, diff: null, rule: null };
  if (step.kind === "qcm" || step.kind === "ecoute") {
    out.answer = step.answer;
    out.means = [step.item.t, step.item.tr];
    // reverse : on a choisi une phrase de la langue apprise → ce qu'elle veut dire ; sinon un sens → comment il se dit
    const hit = all.find(it => (step.reverse ? it.t : it.tr) === given);
    if (hit) out.other = { says: hit.t, means: hit.tr };
  } else if (step.kind === "trou") {
    out.answer = step.item.t;
    out.means = [step.item.t, step.item.tr];
    out.rule = lessonWith(course, l => l.items.some(it => it.t === step.item.t))?.explain || null;
  } else if (step.kind === "tiles" || step.kind === "dictee") {
    const learned = step.kind === "tiles" && step.native ? step.source : step.item;
    const accepted = step.kind === "tiles" && step.native ? [step.item.t] : [step.item.t, ...(step.item.alt || [])];
    const cost = d => d.missing.length + d.extra.length;
    const best = accepted.map(a => ({ a, d: wordDiff(given || "", a) })).sort((x, y) => cost(x.d) - cost(y.d))[0];
    out.answer = best.a;
    out.diff = best.d;
    out.means = step.kind === "tiles" && step.native ? [learned.t, best.a] : [best.a, learned.tr];
    out.rule = lessonWith(course, l => l.items.some(it => it.t === learned.t))?.explain || null;
  } else if (step.kind === "drill") {
    out.answer = step.answer;
    out.rule = lessonWith(course, l => (l.drills || []).some(d => d.q === step.drill.q))?.explain || null;
  }
  return out;
}

// Les points du premier essai : 1 par bonne réponse, ½ pour une petite faute à l'écrit (run.demis) ; total = exercices notés
export function pointsDe(run) {
  const demis = new Set(run.demis ?? []);
  const points = Object.entries(run.first).reduce((s, [id, ok]) => s + (ok ? (demis.has(Number(id)) ? .5 : 1) : 0), 0);
  return { points, total: run.queue.filter(s => isGraded(s) && !s.retry).length };
}
// Arrondi en sa faveur (11,5 donne 12), mais le sans-faute reste le sans-faute (14,5 donne 14) : des entiers partout
export const arrondi = (points, total) => (points >= total ? total : Math.min(total - 1, Math.ceil(points)));
// Note sur la première tentative : { good, total }, entière (la seule que voient le serveur, la fleur et le carnet)
export function runScore(run) {
  const { points, total } = pointsDe(run);
  return { good: arrondi(points, total), total };
}
// La première moitié se paie à la pause : au plus ACOMPTE_MAX unités (10 pièces), sur la note qu'on aurait à ce moment ;
// la fin paie le reste, jamais négatif : 20 pièces au plus en tout, comme une leçon d'un seul tenant
export const ACOMPTE_MAX = 5;
export const acompte = run => Math.min(ACOMPTE_MAX, scoreOn10(runScore(run)));
export const resteDu = run => Math.max(0, scoreOn10(runScore(run)) - (run.acompte ?? 0));
// Ce qu'on a pratiqué jusqu'ici, par sorte (la pause le montre) : les exercices notés et les cartes à répéter, sans les rattrapages
export function pratique(run) {
  const out = {};
  for (const s of run.queue.slice(0, run.pos)) {
    if (!((isGraded(s) && !s.retry) || s.kind === "say")) continue;
    const sorte = sorteDe(s);
    out[sorte] = (out[sorte] ?? 0) + 1;
  }
  return out;
}
// Sur 10, comme le serveur (complete_lesson, feed) : l'économie ne dépend pas du nombre d'exercices
export const scoreOn10 = ({ good, total }) => (total ? Math.round((10 * good) / total) : 0);

// La leçon réussie aujourd'hui (jour de l'appareil), d'après ce que l'appareil a noté : { id, at }. L'accueil se calme
export const leconDuJour = (note, now) => (typeof note?.id === "string" && sameDay(note.at, now) ? note.id : null);

// Ce que paie une séance (feed, 2 pièces l'unité) : la note sur 10, ou, pour ses erreurs refaites,
// une unité par bonne réponse : sinon 3 erreurs rapporteraient autant qu'une leçon entière
export const payOf = (score, short = false) => (short ? Math.min(10, score.good) : scoreOn10(score));

// Mon animal vient féliciter toutes les 3 bonnes réponses d'affilée (demande de Glady, 24/12/2026), avec le carillon riche
export const cheerDue = streak => streak > 0 && streak % 3 === 0;

// L'animal de l'autre vient narguer (pur spectacle, js/scene-fleur.js) :
// wrong = erreurs de la leçon jusqu'ici, last = nombre d'erreurs à son dernier passage (0 = jamais).
// Toujours à la 2e erreur (qu'on découvre la blague), puis au plus toutes les 2 erreurs, 60 % de chance.
export function tauntDue(wrong, last, rnd = Math.random) {
  if (wrong < 2 || wrong - last < 2) return false;
  return last === 0 || rnd() < 0.6;
}

// Le son de sa moquerie (js/sfx.js) : le « fahhh » au premier passage de la leçon, puis une fois
// sur deux ; sinon un des rires. Jamais deux fois le même son de suite. prev = son précédent ('' = aucun).
export const TAUNT_LAUGHS = ["laugh_1", "laugh_2", "laugh_3", "laugh_4"];
export function tauntSound(prev, rnd = Math.random) {
  if (!prev || (prev !== "fahh" && rnd() < 0.5)) return "fahh";
  const pool = TAUNT_LAUGHS.filter(l => l !== prev);
  return pool[Math.floor(rnd() * pool.length)];
}
