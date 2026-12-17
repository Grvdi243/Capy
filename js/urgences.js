// ============================================================
//  Urgences : mise en scène (migration 013, docs/superpowers/specs/2026-12-18-urgences-design.md).
//  createRain(scene, camera) → { set(on), tick(dt, cx, floorY), on }
//  createCushion() → THREE.Group (coussin à glisser sous le chat coincé en haut du rideau)
//    Averse (capybara) : gouttes qui tombent en biais autour de la caméra, ronds dans les flaques,
//    voile gris-bleu devant la caméra (le ciel s'assombrit) ; tout apparaît et disparaît en fondu.
//    Rien n'est alloué par image. Libéré avec la scène (disposeScene).
//  Les comportements (l'animal frissonne, court s'abriter sous le palmier, s'ébroue) sont dans js/animals.js.
// ============================================================
import * as THREE from "three";

const DROPS = 650;
const BOX = { w: 16, h: 7, zMin: -6.5, zMax: 4.5 }; // autour de la caméra, en x
const FALL = 9, SLANT = -1.4, LEN = 0.38;
const RIPPLES = 14;
const VEIL = "#3e5466"; // gris-bleu de pluie (sur le thème, pas une variable : la scène 3D ne lit pas le CSS)

export function createRain(scene, camera) {
  // ---------- Gouttes : segments, une position (x, y, z) de départ par goutte ----------
  const pos = new Float32Array(DROPS * 6);
  const drops = new Float32Array(DROPS * 3);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < DROPS; i++) {
    drops[i * 3] = (rnd() - 0.5) * BOX.w;
    drops[i * 3 + 1] = rnd() * BOX.h;
    drops[i * 3 + 2] = BOX.zMin + rnd() * (BOX.zMax - BOX.zMin);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xe4eef5, transparent: true, opacity: 0, depthWrite: false });
  const lines = new THREE.LineSegments(geo, lineMat);
  lines.frustumCulled = false;
  lines.renderOrder = 2;
  scene.add(lines);

  // ---------- Ronds dans l'eau du sable : un anneau qui s'élargit et s'efface ----------
  const ringGeo = new THREE.RingGeometry(0.8, 1, 24);
  const ripples = [];
  for (let i = 0; i < RIPPLES; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    scene.add(m);
    ripples.push({ m, age: rnd() * 0.8, x: 0, z: 0 });
  }

  // ---------- Voile devant la caméra : le jour baisse ----------
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({ color: VEIL, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  veil.position.z = -0.3;
  veil.renderOrder = 999;
  camera.add(veil);
  if (!camera.parent) scene.add(camera); // la caméra doit être dans la scène pour dessiner son voile

  let on = false, k = 0; // k : intensité (fondu)
  const show = v => { lines.visible = veil.visible = v; for (const r of ripples) r.m.visible = v; };
  show(false);

  return {
    get on() { return on; },
    set(v) { on = v; if (v) show(true); },
    /** @param {number} dt @param {number} cx centre de la vue (x) @param {number} floorY */
    tick(dt, cx, floorY) {
      k = Math.max(0, Math.min(1, k + (on ? dt / 1.5 : -dt / 2)));
      if (k === 0) { if (lines.visible) show(false); return; }
      lineMat.opacity = 0.55 * k;
      veil.material.opacity = 0.3 * k;
      for (let i = 0; i < DROPS; i++) {
        let y = drops[i * 3 + 1] - FALL * dt;
        let x = drops[i * 3] + SLANT * dt;
        if (y < 0) { y += BOX.h; x = (rnd() - 0.5) * BOX.w; }
        if (x < -BOX.w / 2) x += BOX.w;
        drops[i * 3] = x; drops[i * 3 + 1] = y;
        const o = i * 6, z = drops[i * 3 + 2], wx = x + cx, wy = y + floorY;
        pos[o] = wx; pos[o + 1] = wy; pos[o + 2] = z;
        pos[o + 3] = wx - SLANT * LEN / FALL; pos[o + 4] = wy + LEN; pos[o + 5] = z;
      }
      geo.attributes.position.needsUpdate = true;
      for (const r of ripples) {
        r.age += dt;
        if (r.age > 0.8) { r.age = 0; r.x = cx + (rnd() - 0.5) * 9; r.z = -3.8 + rnd() * 6.5; }
        const a = r.age / 0.8;
        r.m.position.set(r.x, floorY + 0.012, r.z);
        r.m.scale.set(0.05 + a * 0.22, 0.05 + a * 0.22 * 0.6, 1);
        r.m.material.opacity = 0.55 * (1 - a) * k;
      }
    },
  };
}

// ---------- Le coussin (urgence « rideau », chat) : fourni par la scène, on le glisse sous le chat ----------
// Galette moutarde bordée d'encre, bouton au milieu. Pivot au sol ; dessus à CUSHION_TOP.
export const CUSHION_TOP = 0.24;
export function createCushion() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.2, 28),
    new THREE.MeshLambertMaterial({ color: "#f2b53c" }));
  body.position.y = 0.1;
  body.scale.set(1, 1, 0.85);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.58, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: "#f2b53c" }));
  top.position.y = 0.2;
  top.scale.set(1, 0.12, 0.85);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 40),
    new THREE.MeshLambertMaterial({ color: "#1c2a22" }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.2;
  rim.scale.set(1, 0.85, 1);
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshLambertMaterial({ color: "#d9472f" }));
  button.position.y = 0.27;
  g.add(body, top, rim, button);
  return g;
}
