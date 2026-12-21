// ============================================================
//  Lancer un jouet et le rapporter : la physique, sans 3D ni DOM (testée par node --test).
//  - throwVelocity : la vitesse du lancer, d'après les derniers points du doigt (sur le sol)
//  - stepThrown : un pas de vol (gravité, rebonds amortis, roulé freiné, mur du fond)
// ============================================================

export const GRAVITY = 9.8;
export const THROW_BOUNDS = { maxX: 9, maxZ: 8 }; // mêmes limites en main et en vol
const MAX_SPEED = 7;    // un lancer trop fort part quand même, mais pas à l'autre bout du monde
const LIFT = 2.4;       // le jouet monte un peu avant de retomber

/**
 * @param {{ x: number, z: number, t: number }[]} samples  positions récentes du jouet tenu (t en s)
 * @returns {{ vx: number, vy: number, vz: number }}
 */
export function throwVelocity(samples) {
  if (samples.length < 2) return { vx: 0, vy: LIFT, vz: 0 };
  const a = samples[0], b = samples[samples.length - 1];
  const dt = Math.max(0.016, b.t - a.t);
  let vx = (b.x - a.x) / dt, vz = (b.z - a.z) / dt;
  const speed = Math.hypot(vx, vz);
  if (speed > MAX_SPEED) { vx *= MAX_SPEED / speed; vz *= MAX_SPEED / speed; }
  return { vx, vy: LIFT + Math.min(speed, MAX_SPEED) * 0.25, vz };
}

/**
 * Un pas de vol. Modifie b ({ x, y, z, vx, vy, vz, spin }) et renvoie true quand le jouet est arrêté.
 * floor : hauteur du sol ; minZ : devant le mur du fond (ou la rivière) ; maxX / maxZ : bords de la pièce.
 */
export function stepThrown(b, dt, { floor = 0, minZ = -2, maxX = THROW_BOUNDS.maxX, maxZ = THROW_BOUNDS.maxZ } = {}) {
  b.vy -= GRAVITY * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  b.spin += Math.hypot(b.vx, b.vz) * dt * 3;
  if (b.y <= floor) { // touche le sol : rebond amorti, puis il roule
    b.y = floor;
    if (b.vy < -1.2) { b.vy = -b.vy * 0.35; b.vx *= 0.75; b.vz *= 0.75; }
    else b.vy = 0;
  }
  if (b.y === floor && b.vy === 0) { const k = Math.max(0, 1 - 2.2 * dt); b.vx *= k; b.vz *= k; }
  if (b.z < minZ) { b.z = minZ; b.vz = Math.abs(b.vz) * 0.5; }   // rebondit sur le fond
  if (b.z > maxZ) { b.z = maxZ; b.vz = -Math.abs(b.vz) * 0.5; }
  if (Math.abs(b.x) > maxX) { b.x = Math.sign(b.x) * maxX; b.vx = -b.vx * 0.5; }
  return b.y === floor && b.vy === 0 && Math.hypot(b.vx, b.vz) < 0.05;
}
