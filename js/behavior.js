// ============================================================
//  La « vie » de l'animal dans sa pièce, sans 3D ni DOM (testée par node --test).
//  - où il peut marcher : carte des points plats du décor (sans les jouets posés)
//  - quoi faire ensuite : se balader, se coucher (ou dormir), s'asseoir, renifler, regarder autour, jouer,
//    se promener au fond (« roam »), selon son humeur, son énergie et l'heure
// ============================================================

const TAU = Math.PI * 2;

// Plus court écart d'angle de a vers b (dans ]-π, π])
export function shortestAngle(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

// Angle de cap (rotation autour de y) pour regarder de (x1, z1) vers (x2, z2), modèles tournés vers +z
export const headingTo = (x1, z1, x2, z2) => Math.atan2(x2 - x1, z2 - z1);

const key = (i, j) => `${i},${j}`;

/**
 * Carte des endroits où marcher : un point est praticable si le sol y est à la hauteur
 * du sol de référence (± tolerance) et plat tout autour (clearance), donc loin des obstacles.
 * heightAt(x, z) → hauteur du décor en ce point (rayon lancé vers le bas).
 * blocked(x, z) → true pour réserver une zone (ex. la place d'un jouet).
 */
export function buildWalkMap(heightAt, { radius = 1.9, step = 0.25, floor, tolerance = 0.12, clearance = 0.3, blocked = () => false }) {
  const cells = new Map();
  const n = Math.ceil(radius / step);
  const flat = (x, z) => Math.abs(heightAt(x, z) - floor) <= tolerance;
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const x = i * step, z = j * step;
      if (x * x + z * z > radius * radius || blocked(x, z)) continue;
      const y = heightAt(x, z);
      if (Math.abs(y - floor) > tolerance) continue;
      const around = [[clearance, 0], [-clearance, 0], [0, clearance], [0, -clearance]];
      if (!around.every(([dx, dz]) => flat(x + dx, z + dz))) continue;
      cells.set(key(i, j), { x, z, y });
    }
  }
  const cellAt = (x, z) => cells.get(key(Math.round(x / step), Math.round(z / step)));
  return {
    step, cellAt,
    points: [...cells.values()],
    walkable: (x, z) => Boolean(cellAt(x, z)),
    height: (x, z) => cellAt(x, z)?.y ?? floor,
  };
}

// Le trajet en ligne droite de a à b ne traverse que des points praticables
export function clearPath(map, a, b, step = 0.15) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(d / step));
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    if (!map.walkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

// Une destination au fond, encore visible à travers le cadre. Pour le rappel, viser le
// premier plan depuis la position réelle au moment de l'appel, même en plein trajet.
export function planExcursion(map, from, species, { returning = false, rnd = Math.random, visible = () => true } = {}) {
  const { cellAt, roomy = () => true } = map;
  const end = returning ? { x: 0, z: .6 } : {
    // À la lagune, la palme retombe du côté droit du cadre.
    x: species === "chat" ? (rnd() < .5 ? -2.1 : 2.1) : species === "capybara" ? rnd()*1.8 - 1.5 : (rnd() - .5) * 3,
    z: { capybara: -5.4, chat: -5.1, chien: -7.5 }[species],
  };
  const eligible = p => roomy(p.x, p.z) && (returning || (p.z <= end.z + 1.5 && visible(p)));
  const candidate = cellAt(end.x, end.z);
  const direct = candidate && eligible(candidate) ? candidate : null;
  if (direct && clearPath(map, from, direct)) return [direct];

  return findRoute(map, from, end, eligible);
}

// La case praticable la plus proche (l'animal peut être collé à un meuble, ou sortir de son panier)
function nearestCell(map, from, max = 2.5) {
  const here = map.cellAt(from.x, from.z);
  if (here) return here;
  let best = null, low = max;
  for (const p of map.cells ?? map.points) {
    const d = Math.hypot(p.x - from.x, p.z - from.z);
    if (d < low) { low = d; best = p; }
  }
  return best;
}

/**
 * Itinéraire de from vers end en contournant les obstacles : étapes joignables en ligne droite.
 * end inaccessible : il mène à la case reliée la plus proche. Vide si aucune n'est accessible.
 * eligible(p) : où l'on accepte de s'arrêter.
 */
export function findRoute(map, from, end, eligible = () => true) {
  const { step, cellAt } = map;
  // Chercher seulement parmi les cases reliées au départ. En cas d'obstacle sur
  // la destination elle-même, retenir l'endroit accessible le plus proche.
  const start = nearestCell(map, from);
  if (!start) return [];
  const goal = cellAt(end.x, end.z);
  const queue = [start], parent = new Map([[start, null]]);
  const distance = p => Math.hypot(p.x - end.x, p.z - end.z);
  let best = null;
  const directions = [[0, -step], [0, step], [-step, 0], [step, 0]];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (eligible(p) && (!best || distance(p) < distance(best))) best = p;
    if (p === goal && best === p) break;
    for (const [dx, dz] of directions) {
      const next = cellAt(p.x + dx, p.z + dz);
      if (!next || parent.has(next)) continue;
      parent.set(next, p);
      queue.push(next);
    }
  }
  // Raccourcir les détours de la grille sans rogner les coins des meubles.
  const path = [];
  for (let p = best; p; p = parent.get(p)) path.push(p);
  const route = [];
  let at = from;
  while (path.length) {
    let i = path.findIndex(p => clearPath(map, at, p));
    if (i < 0) i = path.length - 1; // départ hors des cases : rejoindre d'abord la plus proche
    at = path[i];
    route.push(at);
    path.length = i;
  }
  return route;
}

// Une destination praticable, à une distance raisonnable, joignable en ligne droite
export function pickTarget(map, from, rnd = Math.random, { min = 0.7, max = 2.2, tries = 24 } = {}) {
  const pts = map.points;
  for (let k = 0; k < tries && pts.length; k++) {
    const p = pts[Math.floor(rnd() * pts.length)];
    const d = Math.hypot(p.x - from.x, p.z - from.z);
    if (d >= min && d <= max && clearPath(map, from, p)) return p;
  }
  return null;
}

// Pour jouer : un point praticable devant le jouet, à distance de museau
// (ok(p) : y va-t-il ? par défaut, en ligne droite)
export function spotNear(map, from, toy, reach = 0.75, ok = p => clearPath(map, from, p)) {
  for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
    const base = Math.atan2(from.x - toy.x, from.z - toy.z) + a;
    const p = { x: toy.x + Math.sin(base) * reach, z: toy.z + Math.cos(base) * reach };
    if (map.walkable(p.x, p.z) && ok(p)) return p;
  }
  return null;
}

/**
 * Ce que la scène montre de sa santé, d'après l'état du serveur (_pet_json, migration 024) : la sorte de
 * maladie en cours, ou celle dont il vient de guérir (convalescent : signes visibles, comportement normal).
 * Champs absents (base d'avant 024, où « sick » était déduit des jauges) : rien.
 * @param {{ illness?: { kind: string } | null, healed?: { kind: string } | null } | null | undefined} pet
 * @returns {{ illness: string | null, convalescent: boolean }}
 */
export function illnessView(pet) {
  if (pet?.illness) return { illness: pet.illness.kind, convalescent: false };
  if (pet?.healed) return { illness: pet.healed.kind, convalescent: true };
  return { illness: null, convalescent: false };
}

export const ACTIONS = ["walk", "lie", "sit", "sniff", "look", "play", "idle", "roam", "hunt", "zoom", "explore", "offer", "drink"];

// Poids de chaque activité selon l'humeur : triste → se couche ; heureux → joue et se balade.
// canRoam : il peut s'éloigner (seulement son propre animal, qu'on peut rappeler)
// energy (0 à 1) : fatigué, il se couche (et s'endort) ; reposé, il joue et se balade.
// night : la nuit (heure de l'appareil, isNight), il dort beaucoup plus.
// sick : malade (migration 024), il ne fait que se coucher, s'asseoir, rester là et regarder autour :
// ni jeu, ni balade, ni promenade au loin, quelles que soient son humeur, son énergie et l'heure.
// envies : ses envies à lui (js/envies.js) sont permises ici : chasser ce qui vole (hunt, s'il y a une
// proie : prey), courir pour le plaisir (zoom), flâner (explore), nous apporter un jouet à lancer
// (offer : seulement son propre animal, mine, avec un jouet qui se lance, fetchToy).
// water : il a une gamelle d'eau et peut l'atteindre : il va y boire (drink).
// pep : on vient de s'occuper de lui, il a de l'entrain : plus de chasse, de course et de jeu.
export function actionWeights({ hunger, love, sick = false }, { hasToys = true, calm = false, canRoam = false, energy = 0.7, night = false,
  envies = false, prey = false, mine = false, fetchToy = false, pep = false, water = false, reste = false } = {}) {
  if (sick) return { walk: 0, lie: 8, sit: 2, sniff: 0, look: 1, play: 0, idle: 2, roam: 0, hunt: 0, zoom: 0, explore: 0, offer: 0, drink: 0 };
  const sad = hunger < 35 || love < 35;
  const happy = hunger > 75 && love > 75;
  const w = sad
    ? { walk: 1, lie: 6, sit: 1, sniff: 1, look: 1, play: 0, idle: 2, roam: 0.3, hunt: 0, zoom: 0, explore: 0, offer: 0 }
    : happy
      ? { walk: 4, lie: 1, sit: 1.5, sniff: 1, look: 1, play: 4, idle: 1, roam: 2.5, hunt: 4, zoom: 1.4, explore: 2.5, offer: 1.5 }
      : { walk: 4, lie: 2, sit: 2, sniff: 2, look: 2, play: 2, idle: 2, roam: 2, hunt: 2, zoom: 0.6, explore: 2, offer: 0.6 };
  w.drink = water && !calm ? (night ? 0.5 : 1.2) : 0;
  if (energy < 0.3) { w.lie *= 4; w.play *= 0.15; w.walk *= 0.4; w.roam *= 0.3; w.hunt = 0; w.zoom = 0; w.offer *= 0.2; } // fatigué
  else if (energy > 0.75) { w.lie *= 0.35; w.play *= 1.8; w.walk *= 1.4; w.roam *= 1.3; w.hunt *= 1.5; w.zoom *= 2; }   // plein d'énergie
  if (night) { w.lie *= 3; w.play *= 0.4; w.walk *= 0.5; w.roam *= 0.4; w.hunt = 0; w.zoom *= 0.2; w.offer *= 0.3; w.explore *= 0.5; }
  if (pep) { w.hunt *= 1.6; w.zoom *= 1.6; w.play *= 1.6; }
  if (!hasToys) w.play = 0;
  if (!canRoam) w.roam = 0;
  if (!prey) w.hunt = 0;
  if (!(mine && fetchToy)) w.offer = 0;
  if (calm) { w.walk = 0; w.play = 0; w.roam = 0; } // mouvements réduits demandés par le système
  if (calm || !envies) w.hunt = w.zoom = w.explore = w.offer = 0;
  if (reste) w.roam = w.lie = w.play = w.hunt = w.zoom = w.explore = w.offer = w.drink = 0; // il a quelque chose à nous dire : ni parti, ni endormi
  return w;
}

export function chooseAction(mood, opts, rnd = Math.random) {
  const w = actionWeights(mood, opts);
  const total = ACTIONS.reduce((s, a) => s + w[a], 0);
  let r = rnd() * total;
  for (const a of ACTIONS) { r -= w[a]; if (r < 0) return a; }
  return "idle";
}

// Vitesse de marche (unités/s). En promenade, le trajet est long : il trotte ; malade, il revient au pas,
// sans se traîner comme dans la pièce (il mettrait près d'une demi-minute à rentrer du sentier).
export function walkSpeed({ flee, trip, hurry, zoom }, { sad = false, ill = false } = {}) {
  if (zoom) return 3; // la course folle
  if (flee) return 2.6;
  if (trip) return ill ? (hurry ? 1.3 : 0.8) : hurry ? 2.2 : 1.05;
  return hurry ? 1.2 : sad || ill ? 0.32 : 0.6;
}

// Durée (s) d'une activité sur place ; nap = une vraie sieste
export function durationOf(action, rnd = Math.random) {
  const [min, max] = { lie: [8, 16], nap: [35, 90], sit: [4, 9], sniff: [1.6, 2.6], look: [2, 3.5], idle: [1.5, 3.5], away: [10, 22] }[action] ?? [2, 3];
  return min + rnd() * (max - min);
}

// La nuit (heure de l'appareil) : de 22 h à 7 h
export const isNight = (date = new Date()) => date.getHours() >= 22 || date.getHours() < 7;

// Énergie gagnée (+) ou dépensée (−) par seconde selon ce qu'il fait (0 à 1 au total)
export function energyRate(kind, asleep = false) {
  if (kind === "lie") return asleep ? 0.012 : 0.004;
  if (kind === "zoom") return -0.03; // la course folle l'épuise : jamais deux de suite
  if (kind === "play" || kind === "chase" || kind === "fetch" || kind === "hunt") return -0.009;
  if (kind === "walk") return -0.003;
  return 0.0005; // assis, renifler, regarder : il souffle un peu
}

// Couché, s'endort-il ? Bien portant : souvent ; fatigué ou la nuit : presque toujours ;
// triste ou affamé : jamais (il reste couché les yeux ouverts, il montre ce qui ne va pas)
export function sleepChance({ hunger, love }, energy = 0.7, night = false) {
  if (hunger < 35 || love < 35) return 0;
  return energy < 0.3 || night ? 0.95 : 0.6;
}

// Une balade : 2 à 4 étapes praticables, chacune joignable en ligne droite depuis la précédente
// (peut être plus courte si la pièce est encombrée ; vide si aucun point n'est joignable)
export function planStroll(map, from, rnd = Math.random, { min = 1, max = 3.5 } = {}) {
  const want = 2 + Math.floor(rnd() * 3);
  const route = [];
  let at = from;
  for (let k = 0; k < want; k++) {
    const p = pickTarget(map, at, rnd, { min, max });
    if (!p) break;
    route.push(p);
    at = p;
  }
  return route;
}

// ---------- Un inconnu le touche (Espionner : ce n'est pas son maître) ----------
// Souvent il ne se laisse pas faire : il esquive, s'enfuit, crache (ou grogne), nous tourne le dos,
// fait le mort ou tourne sur lui-même. Mais parfois il ACCEPTE les câlins (pour un moment) : plus
// souvent s'il va bien, presque jamais s'il a faim ou se sent délaissé (alors il est plutôt grognon).
// Jamais deux fois la même chose de suite. Mouvements réduits (calm) : seulement ce qui ne le déplace pas.
export const STRANGER = { dodge: 22, flee: 15, hiss: 18, snub: 14, playdead: 7, spin: 6, accept: 18 };
const STILL_REACTIONS = ["hiss", "snub", "accept"];

export function strangerWeights({ hunger = 70, love = 70 } = {}) {
  const w = { ...STRANGER };
  if (hunger > 75 && love > 75) { w.accept *= 2.2; w.hiss *= 0.5; }      // heureux : plus câlin
  else if (hunger < 35 || love < 35) { w.accept *= 0.25; w.hiss *= 1.6; } // malheureux : grognon
  return w;
}

export function strangerReaction({ last = null, calm = false, poked = false, mood } = {}, rnd = Math.random) {
  if (poked && !calm) return "flee"; // re-touché pendant qu'il réagit : il en a assez, il file
  const w = strangerWeights(mood);
  const kinds = Object.keys(w).filter(k => k !== last && (!calm || STILL_REACTIONS.includes(k)));
  const total = kinds.reduce((s, k) => s + w[k], 0);
  let r = rnd() * total;
  for (const k of kinds) { r -= w[k]; if (r < 0) return k; }
  return kinds[kinds.length - 1];
}

// ---------- Un inconnu lui lance son jouet (Espionner) : il le rapporte… s'il en a envie ----------
// bring : il court le chercher et le rapporte, comme à son maître · keep : il le prend et part le
// garder à l'autre bout de la pièce · tease : il revient presque jusqu'à nous, se moque, et repart
// avec · ignore : il le regarde voler, puis nous tourne le dos. Heureux : il le rapporte plus
// souvent ; malheureux : il boude. Jamais deux fois la même chose de suite. Mouvements réduits
// (calm) : il ne se déplace pas, il boude seulement.
export const STRANGER_FETCH = { bring: 30, keep: 25, tease: 20, ignore: 25 };

export function strangerFetchWeights({ hunger = 70, love = 70 } = {}) {
  const w = { ...STRANGER_FETCH };
  if (hunger > 75 && love > 75) { w.bring *= 2.2; w.ignore *= 0.5; }      // heureux : joueur
  else if (hunger < 35 || love < 35) { w.bring *= 0.3; w.ignore *= 1.8; } // malheureux : boudeur
  return w;
}

export function strangerFetch({ last = null, calm = false, mood } = {}, rnd = Math.random) {
  if (calm) return "ignore";
  const w = strangerFetchWeights(mood);
  const kinds = Object.keys(w).filter(k => k !== last);
  const total = kinds.reduce((s, k) => s + w[k], 0);
  let r = rnd() * total;
  for (const k of kinds) { r -= w[k]; if (r < 0) return k; }
  return kinds[kinds.length - 1];
}
