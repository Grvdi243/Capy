// ============================================================
//  La portion posée par terre quand l'animal n'a pas de gamelle (formes Three.js simples).
//  Un petit tas de croquettes, ou pastèque et carotte (fruits : js/compagnons.js mangeFruits). API : createFoodPile(fruits) → THREE.Group (à libérer avec disposeFood).
//  Couleurs alignées avec le thème de l'app.
// ============================================================
import * as THREE from "three";

const mat = color => new THREE.MeshLambertMaterial({ color });

function kibble(g) {
  const tones = [0xb7793f, 0x9a6a3c, 0xc98a4f];
  const geo = new THREE.SphereGeometry(0.07, 10, 8);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 0.05 + (i % 6) * 0.04;
    const k = new THREE.Mesh(geo, mat(tones[i % 3]));
    k.scale.set(1, 0.7, 1);
    k.position.set(Math.cos(a) * r, 0.05 + (i > 10 ? 0.07 : 0), Math.sin(a) * r);
    g.add(k);
  }
}

function fruits(g) {
  // Tranches de pastèque posées à plat : chair tomate, écorce verte, quelques pépins
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Group();
    const rind = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 16, 1, false, 0, Math.PI / 2.2), mat(0x1f5a44));
    const flesh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 16, 1, false, 0, Math.PI / 2.2), mat(0xd9472f));
    flesh.position.y = 0.01;
    w.add(rind, flesh);
    for (let s = 0; s < 3; s++) {
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), mat(0x1c2a22));
      const a = 0.25 + s * 0.4;
      seed.position.set(Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
      w.add(seed);
    }
    w.position.set((i - 1) * 0.22, 0.04, (i % 2) * 0.12);
    w.rotation.y = i * 2.1;
    g.add(w);
  }
  // Une carotte, fanes comprises
  const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 10), mat(0xe8822e));
  carrot.rotation.z = Math.PI / 2;
  carrot.position.set(0.05, 0.06, -0.2);
  const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), mat(0x6f9e4f));
  leaves.rotation.z = -Math.PI / 2;
  leaves.position.set(0.28, 0.06, -0.2);
  g.add(carrot, leaves);
}

export function createFoodPile(withFruits) {
  const g = new THREE.Group();
  if (withFruits) fruits(g); else kibble(g);
  return g;
}

export function disposeFood(g) {
  g.traverse(o => { if (o.userData.shared) return; o.geometry?.dispose(); o.material?.dispose(); }); // un plat (js/plats.js) est un clone partagé
  g.removeFromParent();
}
