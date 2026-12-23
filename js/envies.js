// ============================================================
//  Les envies de l'animal : ce qu'il décide de faire tout seul, pour le plaisir
//  (conception : docs/superpowers/specs/2026-12-23-animaux-libres-design.md)
//    chasser ce qui vole (createPrey), courir d'un bout à l'autre de son lieu (planZoom),
//    venir nous dire bonjour (greetKind), nous proposer un jouet (OFFER_WAIT).
//  Logique pure, testée (tests/envies.test.mjs) : js/animals.js la joue,
//  les poids de chaque envie sont dans actionWeights (js/behavior.js).
// ============================================================
import { findRoute } from "./behavior.js";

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
 * Il ne l'attrape jamais.
 * @param {{ bounds: { minX: number, maxX: number, minZ: number, maxZ: number }, floor: number }} o
 */
export function createPrey({ bounds, floor }) {
  const inside = p => ({ x: clamp(p.x, bounds.minX, bounds.maxX), z: clamp(p.z, bounds.minZ, bounds.maxZ) });
  let anchor = { x: 0, z: 0 }; // autour d'où elle volette
  let goal = null;             // où elle fuit
  let age = 0;
  const prey = {
    pos: null,
    mode: "libre",
    /** Une image : home = { x, y, z }, là où elle volerait seule. */
    tick(dt, home) {
      prey.pos ??= { x: home.x, y: home.y, z: home.z };
      age += dt;
      const pos = prey.pos;
      const to = prey.mode === "libre" ? home
        : prey.mode === "fuite" ? { x: goal.x, y: floor + 1.1, z: goal.z }
        : { ...inside({ x: anchor.x + 0.25 * Math.sin(1.7 * age), z: anchor.z + 0.2 * Math.cos(2.3 * age) }), y: floor + 0.45 + 0.12 * Math.sin(3.1 * age) };
      const dx = to.x - pos.x, dy = to.y - pos.y, dz = to.z - pos.z, d = Math.hypot(dx, dy, dz);
      const step = Math.min(d, PREY_SPEED * dt);
      if (d > 1e-9) { pos.x += dx / d * step; pos.y += dy / d * step; pos.z += dz / d * step; }
      if (prey.mode === "fuite" && d - step < 0.15) { prey.mode = "taquine"; anchor = goal; goal = null; }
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
