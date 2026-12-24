// ============================================================
//  Les envies de l'animal : ce qu'il décide de faire tout seul, pour le plaisir
//  (conception : docs/superpowers/specs/2026-12-23-animaux-libres-design.md)
//    chasser ce qui vole (createPrey), courir d'un bout à l'autre de son lieu (planZoom),
//    venir nous dire bonjour (greetKind), nous proposer un jouet (OFFER_WAIT).
//  Logique pure, testée (tests/envies.test.mjs) : js/animals.js la joue,
//  les poids de chaque envie sont dans actionWeights (js/behavior.js).
// ============================================================
import { findRoute } from "./behavior.js";
import { distanceTo, pushCircle } from "./collisions.js";

export const PEP_SECONDS = 180; // l'entrain que lui donne une caresse, un jouet lancé ou un repas
export const OFFER_WAIT = 8;    // il attend qu'on lance le jouet qu'il nous a apporté, puis joue seul
export const GREET_AGAIN = 300; // pas deux bonjours à moins de 5 min
export const PREY_SPEED = 4;    // vitesse la plus grande de la proie (unités/s) : elle ne se téléporte jamais

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * La course folle : 3 à 5 longues traversées, chacune à 2,2 à 5,5 unités de la précédente et joignable
 * (au besoin en contournant les meubles : il suit findRoute). Moins de 2 trouvées : [] (il renonce).
 * ok(p) : où il a le droit de courir (devant nous, pas au fond du décor).
 * @returns {{ x: number, z: number }[]}
 */
export function planZoom(map, from, rnd = Math.random, ok = () => true) {
  const want = 3 + Math.floor(rnd() * 3);
  const spots = map.points.filter(p => (map.roomy?.(p.x, p.z) ?? true) && ok(p));
  const route = [];
  let at = from;
  for (let k = 0; k < want; k++) {
    let next = null;
    for (let i = 0; i < 16 && spots.length && !next; i++) {
      const p = spots[Math.floor(rnd() * spots.length)];
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d >= 2.2 && d <= 5.5 && findRoute(map, at, p).at(-1) === p) next = p;
    }
    if (!next) break;
    route.push(next);
    at = next;
  }
  return route.length >= 2 ? route : [];
}

/** Nombre de bonds d'une chasse : 2 à 4. */
export const huntBouts = (rnd = Math.random) => 2 + Math.floor(rnd() * 3);

/**
 * Le bonjour à l'ouverture : "run" (il accourt), "walk" (affamé ou délaissé, il vient au pas montrer
 * ce qui ne va pas) ou null (déjà fait il y a moins de 5 min, endormi, malade, urgence, mouvements réduits).
 * @param {{ gap: number, asleep: boolean, sick: boolean, calm: boolean, urgent: boolean, hunger: number, love: number }} o  gap : secondes depuis le dernier bonjour
 */
export function greetKind({ gap, asleep, sick, calm, urgent, hunger, love }) {
  if (gap < GREET_AGAIN || asleep || sick || calm || urgent) return null;
  return hunger < 35 || love < 35 ? "walk" : "run";
}

/**
 * La proie d'un lieu (papillon, plume) : elle vole seule (« libre » : là où le lieu la met), vient voleter
 * bas autour d'un point quand l'animal la chasse (« taquine »), et file quand il bondit (« fuite »).
 * Il ne l'attrape jamais. Elle ne traverse pas les meubles (obstacles : ceux du moment, js/collisions.js, avec
 * leur hauteur top) : elle passe au-dessus, et contourne ce qui est trop haut (le tronc du palmier).
 * @param {{ bounds: { minX: number, maxX: number, minZ: number, maxZ: number }, floor: number, obstacles?: () => object[] }} o
 */
export function createPrey({ bounds, floor, obstacles = () => [] }) {
  const PRES = 0.15, DESSUS = 0.25, HAUT = 4; // marge sur les côtés, au-dessus ; plus haut que HAUT : on contourne
  // La hauteur où voler pour aller de pos vers to : au-dessus de ce qui est dessous ou juste devant
  function survol(pos, to) {
    const dx = to.x - pos.x, dz = to.z - pos.z, d = Math.hypot(dx, dz), loin = Math.min(d, 1.4);
    let y = to.y;
    for (const s of obstacles()) {
      if (s.top - floor > HAUT || s.top + DESSUS <= y) continue;
      for (let k = 0; k <= loin; k += 0.2) if (distanceTo(s, pos.x + (d ? dx / d * k : 0), pos.z + (d ? dz / d * k : 0)) < PRES) { y = s.top + DESSUS; break; }
    }
    return y;
  }
  // Elle arrive là où le lieu la met ; un meuble y est posé : au-dessus de lui, ou à côté du tronc
  function apparait(home) {
    const p = { x: home.x, y: home.y, z: home.z };
    for (const s of obstacles()) {
      if (p.y >= s.top || distanceTo(s, p.x, p.z) > 0) continue;
      if (s.top - floor <= HAUT) { p.y = s.top + DESSUS; continue; }
      const n = pushCircle(s, p.x, p.z, PRES);
      p.x += n.x; p.z += n.z;
    }
    return p;
  }
  // Ce pas entrerait-il dans un meuble ? Alors elle monte, ou glisse le long du tronc
  function pasLibre(pos, pas, to, step) {
    const entre = (s, p) => {
      const x = pos.x + p.x, z = pos.z + p.z, d = distanceTo(s, x, z);
      return pos.y + p.y < s.top + 0.02 && d < PRES && (d === 0 || d < distanceTo(s, pos.x, pos.z) - 1e-9);
    };
    const bute = obstacles().find(s => entre(s, pas));
    if (!bute) return pas;
    const monte = { x: 0, y: step, z: 0 };
    if (bute.top - floor <= HAUT) return monte;
    const n = pushCircle(bute, pos.x + pas.x, pos.z + pas.z, PRES + 0.05), l = n && Math.hypot(n.x, n.z);
    if (!l) return monte;
    const cote = (to.x - pos.x) * -n.z + (to.z - pos.z) * n.x < 0 ? -1 : 1;
    const longe = { x: -n.z / l * cote * step, y: 0, z: n.x / l * cote * step };
    return obstacles().some(s => entre(s, longe)) ? monte : longe;
  }
  const inside = p => ({ x: clamp(p.x, bounds.minX, bounds.maxX), z: clamp(p.z, bounds.minZ, bounds.maxZ) });
  let anchor = { x: 0, z: 0 }; // autour d'où elle volette
  let goal = null;             // où elle fuit
  let fuit = 0;                // depuis quand (s)
  let age = 0;
  const prey = {
    pos: null,
    mode: "libre",
    /** Une image : home = { x, y, z }, là où elle volerait seule. */
    tick(dt, home) {
      prey.pos ??= apparait(home);
      age += dt;
      const pos = prey.pos;
      const to = prey.mode === "libre" ? home
        : prey.mode === "fuite" ? { x: goal.x, y: floor + 1.1, z: goal.z }
        : { ...inside({ x: anchor.x + 0.25 * Math.sin(1.7 * age), z: anchor.z + 0.2 * Math.cos(2.3 * age) }), y: floor + 0.45 + 0.12 * Math.sin(3.1 * age) };
      const dx = to.x - pos.x, dy = survol(pos, to) - pos.y, dz = to.z - pos.z, d = Math.hypot(dx, dy, dz);
      const step = Math.min(d, PREY_SPEED * dt);
      if (d > 1e-9) {
        const pas = pasLibre(pos, { x: dx / d * step, y: dy / d * step, z: dz / d * step }, to, step);
        pos.x += pas.x; pos.y += pas.y; pos.z += pas.z;
      }
      // Arrivée (ou gênée trop longtemps par un meuble) : elle le nargue de là
      if (prey.mode === "fuite" && (d - step < 0.15 || age - fuit > 2.5)) { prey.mode = "taquine"; anchor = d - step < 0.15 ? goal : inside(pos); goal = null; }
    },
    /** L'animal la guette : elle vient voleter bas autour de ce point. */
    lure(point) { prey.mode = "taquine"; anchor = inside(point); goal = null; },
    /** Il bondit : elle file du côté opposé, à 1,4 à 2,2 unités de lui. Renvoie où. */
    dodge(hunter, rnd = Math.random) {
      const from = prey.pos ?? { x: anchor.x, z: anchor.z };
      const away = Math.atan2(from.x - hunter.x, from.z - hunter.z);
      let best = null, far = -1;
      // d'abord à l'opposé de lui (± 1 rad) ; acculée contre un bord, de plus en plus de côté
      for (let k = 0; k < 12; k++) {
        const a = away + (rnd() * 2 - 1) * (1 + k * 0.4), r = 1.4 + rnd() * 0.8;
        const p = inside({ x: hunter.x + Math.sin(a) * r, z: hunter.z + Math.cos(a) * r });
        const d = Math.hypot(p.x - hunter.x, p.z - hunter.z);
        if (obstacles().some(s => distanceTo(s, p.x, p.z) < 0.35)) continue; // pas dans un meuble
        if (d > far) { far = d; best = p; }
        if (d >= 1.4) break;
      }
      if (far < 1.4) { // rien d'assez loin au hasard : le coin du lieu le plus loin de lui
        for (const x of [bounds.minX, bounds.maxX]) for (const z of [bounds.minZ, bounds.maxZ]) {
          const d = Math.hypot(x - hunter.x, z - hunter.z);
          if (d > far) { far = d; best = { x, z }; }
        }
      }
      goal = best;
      fuit = age;
      prey.mode = "fuite";
      return goal;
    },
    /** La chasse est finie : elle reprend son vol. */
    release() { prey.mode = "libre"; goal = null; },
    /** Le point du sol sous elle. */
    ground: () => ({ x: prey.pos?.x ?? anchor.x, z: prey.pos?.z ?? anchor.z }),
  };
  return prey;
}
