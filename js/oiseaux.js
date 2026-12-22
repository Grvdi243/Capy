// Hirondelles vues de loin. +x vers le bec, +y vers le dos, ailes le long de z.
import * as THREE from "three";

const ink = 0x203343, blue = 0x385d70, ivory = 0xffefcd;

function plumage(points, triangles) {
  const geometry = new THREE.BufferGeometry();
  const positions = [], colors = [];
  for (const [x, y, z, tint] of points) {
    positions.push(x, y, z);
    const color = new THREE.Color(tint);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true }));
}

function swallow() {
  const points = [], triangles = [];
  // Sections du croupion au bec. Le ventre remonte vers la gorge rousse.
  for (const [x, y, r, belly] of [
    [-.24, .01, .033, ink], [-.07, 0, .079, ivory], [.09, 0, .095, ivory],
    [.19, .034, .078, 0xd98252], [.25, .038, .034, ink], [.33, .023, .002, ink],
  ]) {
    const base = points.length;
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6;
      const back = r > .04 && (j < 2 || j > 10) ? blue : ink;
      points.push([x, y + r * Math.cos(a), r * Math.sin(a), j > 3 && j < 9 ? belly : back]);
      if (base) {
        const p = base + j, q = base + (j + 1) % 12;
        triangles.push(p - 12, q - 12, p, q - 12, q, p);
      }
    }
  }
  for (const s of [-1, 1]) {
    const i = points.length;
    points.push([-.17, 0, 0, ink], [-.19, .02, s*.047, blue], [-.51, .045, s*.148, ink], [-.33, .02, 0, ink]);
    triangles.push(i, i+1, i+2, i, i+2, i+3);
  }
  const bird = plumage(points, triangles);
  const wings = [-1, 1].map(s => {
    const arm = plumage([
      [.11, .025, 0, blue], [-.12, .02, 0, ink],
      [.165, .055, .31, blue], [-.108, .018, .31, ink],
    ], [0, 1, 2, 1, 3, 2]);
    const tip = plumage([
      [.165, 0, 0, blue], [-.108, -.037, 0, ink],
      [.078, -.018, .20, blue], [-.13, -.032, .20, ink], [-.21, -.09, .42, ink],
    ], [0, 1, 2, 1, 3, 2, 2, 3, 4]);
    tip.position.set(0, .055, .31);
    arm.scale.z = s;
    arm.add(tip);
    bird.add(arm);
    return { arm, tip, s };
  });
  return { bird, wings };
}

export function createFlock(species) {
  const flock = new THREE.Group();
  const pair = [swallow(), swallow()];
  const behindGlass = species === "chat";
  const depth = behindGlass ? .9 : 1.85;
  const speed = behindGlass ? 3.3 : 4.1;
  flock.visible = false;
  for (let i = 0; i < pair.length; i++) {
    pair[i].bird.scale.setScalar((behindGlass ? .85 : 1) - .12*i);
    flock.add(pair[i].bird);
  }
  flock.userData.tick = t => {
    // Changer de sens hors champ. Le second oiseau suit à une autre hauteur.
    const time = t + (behindGlass ? 10.1 : species === "chien" ? 9.2 : 8.5);
    const pass = Math.floor(time / 24);
    const dir = pass % 2 ? -1 : 1;
    const u = time % 24 - 12;
    flock.visible = Math.abs(u) < 10;
    if (!flock.visible) return;
    for (let i = 0; i < pair.length; i++) {
      const { bird, wings } = pair[i];
      const p = u - i*.48;
      const arc = p * 1.24 + pass + i*.8;
      const beat = t * (21 + i*1.6) + i*2;
      const effort = Math.max(0, Math.sin(p*2.7 + i + pass));
      bird.position.set(dir*speed*p,
        (behindGlass ? 2.69 : 3.56) - .4*i + .29*Math.sin(arc) + .032*effort*Math.cos(beat),
        (behindGlass ? -9 : -15) - .7*i + depth*Math.sin(arc));
      bird.rotation.set(.36*Math.sin(arc), Math.atan2(-depth*1.24*Math.cos(arc), dir*speed),
        .08*Math.cos(arc), "YZX");
      for (let j = 0; j < wings.length; j++) {
        const { arm, tip, s } = wings[j];
        arm.rotation.x = -s * (.18 + .93*effort*Math.sin(beat));
        tip.rotation.x = .18 + .55*effort*Math.cos(beat);
      }
    }
  };
  flock.name = "oiseaux";
  return flock;
}
