// ============================================================
//  Collisions de la pièce, sans 3D ni DOM (testées par node --test).
//  - un meuble : rectangle au sol, tourné { x, z, hx, hz, rot } (hx, hz : demi-tailles ;
//    rot : même sens que rotation.y de Three.js)
//  - l'animal : une rangée de cercles du museau à l'arrière ; - un jouet : un cercle
//  Pas de moteur physique : à chaque image, on ressort ce qui se chevauche par le plus court chemin.
// ============================================================

// Du monde au repère du meuble, et retour (vecteurs)
const toLocal = (s, dx, dz) => {
  const c = Math.cos(s.rot), n = Math.sin(s.rot);
  return { x: dx * c - dz * n, z: dx * n + dz * c };
};
const toWorld = (s, x, z) => {
  const c = Math.cos(s.rot), n = Math.sin(s.rot);
  return { x: x * c + z * n, z: z * c - x * n };
};

// Distance d'un point au bord du meuble (0 à l'intérieur)
export function distanceTo(s, x, z) {
  const p = toLocal(s, x - s.x, z - s.z);
  return Math.hypot(Math.max(0, Math.abs(p.x) - s.hx), Math.max(0, Math.abs(p.z) - s.hz));
}

// De combien déplacer un cercle pour qu'il ne touche plus le meuble (null : il ne le touche pas)
export function pushCircle(s, x, z, r) {
  const p = toLocal(s, x - s.x, z - s.z);
  const ox = Math.abs(p.x) - s.hx, oz = Math.abs(p.z) - s.hz;
  if (ox >= r || oz >= r) return null;
  const sx = p.x < 0 ? -1 : 1, sz = p.z < 0 ? -1 : 1;
  if (ox > 0 && oz > 0) { // devant un coin
    const d = Math.hypot(ox, oz);
    return d >= r ? null : toWorld(s, sx * ox / d * (r - d), sz * oz / d * (r - d));
  }
  return ox > oz ? toWorld(s, sx * (r - ox), 0) : toWorld(s, 0, sz * (r - oz));
}

// Deux meubles se chevauchent-ils de plus de `slack` ? (axes séparateurs des deux rectangles)
export function overlap(a, b, slack = 0) {
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const s of [a, b]) {
    for (const axis of [toWorld(s, 1, 0), toWorld(s, 0, 1)]) {
      const reach = o => {
        const p = toLocal(o, axis.x, axis.z);
        return Math.abs(p.x) * o.hx + Math.abs(p.z) * o.hz;
      };
      if (Math.abs(dx * axis.x + dz * axis.z) >= reach(a) + reach(b) - slack) return false;
    }
  }
  return true;
}

// Le corps, du museau (front) à l'arrière (back), en cercles de rayon r assez serrés pour ne rien laisser passer
export function bodyCircles({ front, back, r }, x, z, heading) {
  const from = Math.min(0, r - back), to = Math.max(0, front - r);
  const n = Math.max(1, Math.ceil((to - from) / (r * 0.8)));
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = from + (to - from) * i / n;
    return { x: x + Math.sin(heading) * k, z: z + Math.cos(heading) * k };
  });
}

// Un cercle du corps au cœur du meuble sort du même côté que le centre du corps : sinon le museau
// et l'arrière tireraient chacun vers le côté le plus proche d'eux, et il tremblerait sur place
function pushWith(s, mid, x, z, r) {
  if (distanceTo(s, x, z) > 0) return pushCircle(s, x, z, r);
  const m = toLocal(s, mid.x - s.x, mid.z - s.z), p = toLocal(s, x - s.x, z - s.z);
  return Math.abs(m.x) - s.hx > Math.abs(m.z) - s.hz
    ? toWorld(s, (m.x < 0 ? -1 : 1) * (s.hx + r) - p.x, 0)
    : toWorld(s, 0, (m.z < 0 ? -1 : 1) * (s.hz + r) - p.z);
}

// La place la plus proche où le corps ne touche aucun meuble (au mieux, si tout est encombré)
export function pushBody(solids, body, x, z, heading) {
  for (let turn = 0; turn < 12; turn++) {
    let worst = null, depth = 0.002;
    for (const c of bodyCircles(body, x, z, heading)) for (const s of solids) {
      const p = pushWith(s, { x, z }, c.x, c.z, body.r);
      const d = p ? Math.hypot(p.x, p.z) : 0;
      if (d > depth) { depth = d; worst = p; }
    }
    if (!worst) break;
    x += worst.x; z += worst.z;
  }
  return { x, z };
}

/**
 * Un jouet en vol { x, y, z, vx, vy, vz } contre un meuble (haut : s.top) : il rebondit sur le côté ;
 * tombé dessus, il rebondit et roule vers le bord le plus proche. Renvoie true s'il l'a touché.
 */
export function bounceOff(b, s, r, damp = 0.45) {
  if (b.y >= s.top) return false;
  const p = pushCircle(s, b.x, b.z, r);
  if (!p) return false;
  const d = Math.hypot(p.x, p.z) || 1, nx = p.x / d, nz = p.z / d;
  if (b.y > s.top - 0.2 && distanceTo(s, b.x, b.z) === 0) {
    b.y = s.top;
    b.vy = Math.max(1, -b.vy * 0.35);
    b.vx = b.vx * 0.5 + nx * 1.2; b.vz = b.vz * 0.5 + nz * 1.2;
    return true;
  }
  b.x += p.x; b.z += p.z;
  const v = b.vx * nx + b.vz * nz;
  if (v < 0) { b.vx -= (1 + damp) * v * nx; b.vz -= (1 + damp) * v * nz; }
  return true;
}

// La place voulue si elle est libre, sinon la plus proche en cercles de plus en plus larges.
// Sans hasard : les deux joueurs voient la même pièce. Pièce pleine : la place voulue.
export function freeSpot(want, free, { step = 0.25, max = 12 } = {}) {
  if (free(want)) return want;
  for (let r = step; r <= max; r += step) {
    const n = Math.ceil(TAU * r / step);
    for (let i = 0; i < n; i++) {
      const p = { x: want.x + Math.sin(i / n * TAU) * r, z: want.z + Math.cos(i / n * TAU) * r };
      if (free(p)) return p;
    }
  }
  return want;
}
const TAU = Math.PI * 2;
