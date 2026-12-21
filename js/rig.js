// ============================================================
//  Squelette des animaux, construit en code (les modèles générés sont d'un seul bloc).
//  On pose des os aux bons endroits (repérés sur la silhouette de chaque espèce) et on
//  répartit chaque point du modèle entre les os voisins, en douceur : l'animal peut alors
//  bouger ses pattes, sa tête et sa queue, s'asseoir, se coucher, dormir.
//
//  Os :  racine (milieu du corps) ─┬─ bassin ─┬─ patte arrière gauche / droite
//                                  │          └─ queue
//                                  └─ poitrine ┬─ patte avant gauche / droite
//                                              └─ tête (pivot au cou)
//  Repère du modèle : face vers +z, y vers le haut, x sur le côté.
//  API : rigAnimal(group, species) → { pose, lift, curled, head, legs, snout, headBox, cheek } ou null (modèle sans maillage)
//        legs = os des pattes [arrière G, arrière D, avant G, avant D] ; snout / headBox : repère de l'os de la tête
//        p = { lie, sit, sleep, walk, phase, headYaw, headPitch, headRoll, breath, tail }
// ============================================================
import * as THREE from "three";

// Après le rendu, les matrices incluent le panoramique, le zoom et la croissance.
// Tester le volume local de placeModel évite de reparcourir le maillage animé.
const clip = new THREE.Matrix4(), frustum = new THREE.Frustum();
export function petInFrame(model, camera) {
  clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(model.matrixWorld);
  return frustum.setFromProjectionMatrix(clip).intersectsBox(model.userData.box);
}

// Anatomie de chaque espèce, en fractions de la boîte englobante (0 = arrière / bas, 1 = avant / haut).
// legTop : haut des pattes ; backZ / frontZ : milieu des pattes arrière / avant ;
// neck : où la tête commence (z, y) ; tail : début de la queue (z en dessous, y au-dessus), null = pas de queue
export const ANATOMY = {
  chat:     { legTop: 0.15, backZ: 0.25, frontZ: 0.66, legX: 0.18, neck: [0.56, 0.5], tail: [0.2, 0.62] },
  chien:    { legTop: 0.18, backZ: 0.2, frontZ: 0.62, legX: 0.2, neck: [0.48, 0.5], tail: [0.16, 0.5] },
  capybara: { legTop: 0.13, backZ: 0.17, frontZ: 0.58, legX: 0.2, neck: [0.6, 0.46], tail: null },
};

// Couché sur le flanc (« faire le mort » : rotation du groupe autour de z, js/animals.js)
export const ROLL = 1.45;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Poids de chaque point (calculés une fois par géométrie : partagée entre toutes les scènes)
// Os : 0 racine, 1 bassin, 2 poitrine, 3 tête, 4 queue, 5 AG, 6 AD, 7 avant G, 8 avant D
function skinWeights(geometry, a) {
  if (geometry.userData.skinned) return;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const size = new THREE.Vector3().subVectors(max, min);
  const pos = geometry.attributes.position;
  const n = pos.count;
  const idx = new Uint16Array(n * 4), wts = new Float32Array(n * 4);
  const midZ = (a.backZ + a.frontZ) / 2;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), uy = (pos.getY(i) - min.y) / size.y, uz = (pos.getZ(i) - min.z) / size.z;
    // bas des pattes, et seulement près d'elles (d'avant en arrière) : le dessous du ventre, entre les
    // pattes, suit le corps (sinon il basculait avec les pattes repliées et passait sous le sol)
    const legZ = uz > (a.backZ + a.frontZ) / 2 ? a.frontZ : a.backZ;
    const leg = smooth(a.legTop + 0.05, a.legTop - 0.04, uy) * smooth(0.18, 0.1, Math.abs(uz - legZ));
    const head = smooth(a.neck[0] - 0.05, a.neck[0] + 0.07, uz) * smooth(a.neck[1] - 0.08, a.neck[1] + 0.05, uy);
    const tail = a.tail ? smooth(a.tail[0] + 0.04, a.tail[0] - 0.04, uz) * smooth(a.tail[1] - 0.06, a.tail[1] + 0.04, uy) : 0;
    const front = smooth(midZ - 0.12, midZ + 0.12, uz);                                // avant / arrière du corps
    const legBone = (uz > midZ ? 7 : 5) + (x < 0 ? 0 : 1);
    let rest = 1 - leg;
    const wHead = Math.min(rest, head); rest -= wHead;
    const wTail = Math.min(rest, tail); rest -= wTail;
    const list = [
      [legBone, leg], [3, wHead], [4, wTail],
      [2, rest * front], [1, rest * (1 - front)],
    ].sort((p, q) => q[1] - p[1]).slice(0, 4);
    const sum = list.reduce((s, [, w]) => s + w, 0) || 1;
    list.forEach(([b, w], k) => { idx[i * 4 + k] = b; wts[i * 4 + k] = w / sum; });
  }
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(idx, 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(wts, 4));
  geometry.userData.skinned = true;
}

function bone(parent, x, y, z) {
  const b = new THREE.Bone();
  b.position.set(x, y, z);
  if (parent) parent.add(b);
  return b;
}

/**
 * Remplace le maillage du modèle par un maillage articulé.
 * @param {THREE.Object3D} group  modèle posé par placeModel (clone ; géométrie et matériau partagés)
 * @param {string} species
 */
export function rigAnimal(group, species) {
  const a = ANATOMY[species];
  let mesh = null;
  group.traverse(o => { if (!mesh && o.isMesh) mesh = o; });
  if (!a || !mesh) return null;
  const geo = mesh.geometry;
  skinWeights(geo, a);
  const { min, max } = geo.boundingBox;
  const size = new THREE.Vector3().subVectors(max, min);
  const Z = u => min.z + u * size.z, Y = u => min.y + u * size.y, X = u => u * size.x / 2;

  // Os (positions absolues dans le repère du maillage, converties en relatif ci-dessous)
  const bodyY = Y(a.legTop + 0.2);
  const abs = {
    root: [0, bodyY, Z((a.backZ + a.frontZ) / 2)],
    hips: [0, bodyY, Z(a.backZ)],
    chest: [0, bodyY, Z(a.frontZ)],
    head: [0, Y(a.neck[1]), Z(a.neck[0])],
    tail: a.tail ? [0, Y(a.tail[1]), Z(a.tail[0])] : [0, bodyY, Z(0.05)],
    legBL: [-X(a.legX * 2), Y(a.legTop), Z(a.backZ)], legBR: [X(a.legX * 2), Y(a.legTop), Z(a.backZ)],
    legFL: [-X(a.legX * 2), Y(a.legTop), Z(a.frontZ)], legFR: [X(a.legX * 2), Y(a.legTop), Z(a.frontZ)],
  };
  const rel = (k, parent) => abs[k].map((v, i) => v - abs[parent][i]);
  const root = bone(null, ...abs.root);
  const hips = bone(root, ...rel("hips", "root"));
  const chest = bone(root, ...rel("chest", "root"));
  const head = bone(chest, ...rel("head", "chest"));
  const tail = bone(hips, ...rel("tail", "hips"));
  const legs = [
    bone(hips, ...rel("legBL", "hips")), bone(hips, ...rel("legBR", "hips")),
    bone(chest, ...rel("legFL", "chest")), bone(chest, ...rel("legFR", "chest")),
  ];
  const bones = [root, hips, chest, head, tail, ...legs];

  const skinned = new THREE.SkinnedMesh(geo, mesh.material);
  skinned.position.copy(mesh.position);
  skinned.quaternion.copy(mesh.quaternion);
  skinned.scale.copy(mesh.scale);
  skinned.userData.shared = true;   // géométrie et matériau appartiennent au cache des modèles
  skinned.frustumCulled = false;    // couché ou assis, il sort de sa boîte d'origine
  skinned.add(root);
  mesh.parent.add(skinned);
  mesh.parent.remove(mesh);
  skinned.updateMatrixWorld(true);
  skinned.bind(new THREE.Skeleton(bones));

  const legLen = Y(a.legTop) - min.y;
  const rootY = root.position.y;

  /**
   * Pose de 0 à 1 pour chaque attitude (les valeurs sont lissées par l'appelant).
   * lie : couché (pattes repliées, ventre au sol) ; sit : assis ; sleep : couché en boule, tête posée ;
   * walk : amplitude de la marche, phase : cycle des pattes ; headYaw / headPitch : regard (rad) ;
   * tail : battement de la queue (rad).
   */
  function pose({ lie = 0, sit = 0, sleep = 0, walk = 0, phase = 0, headYaw = 0, headPitch = 0, headRoll = 0, breath = 0, tail: wag = 0 }) {
    const down = Math.max(lie, sleep);
    // Corps : descend au sol couché ; assis, l'arrière descend et l'avant se redresse
    root.position.y = rootY - legLen * (0.9 * down + 0.45 * sit * (1 - down));
    root.rotation.x = -0.32 * sit * (1 - down);
    root.rotation.z = 0.12 * sleep;                         // en boule, un peu sur le côté
    const sway = Math.sin(phase) * walk * (1 - down) * .045;
    hips.rotation.y = 0.35 * sleep + sway;
    chest.rotation.y = -sway;
    chest.scale.x = 1 + breath;
    head.rotation.z = headRoll * (1 - down);
    // Pattes : la marche (diagonales opposées), repliées couché, arrière repliées assis
    const swing = Math.sin(phase) * 0.55 * walk;
    const foldBack = -1.25 * Math.max(down, sit), foldFront = -1.35 * down;
    legs[0].rotation.x = foldBack + swing * (1 - down);
    legs[3].rotation.x = foldFront + swing * (1 - down) + 0.32 * sit * (1 - down);
    legs[1].rotation.x = foldBack - swing * (1 - down);
    legs[2].rotation.x = foldFront - swing * (1 - down) + 0.32 * sit * (1 - down);
    // Assis, les pattes avant s'allongent un peu pour toucher le sol
    legs[2].scale.y = legs[3].scale.y = 1 + 0.9 * sit * (1 - down);
    // Tête : regard, posée au sol en dormant
    head.rotation.y = headYaw * (1 - sleep) - 0.5 * sleep;
    head.rotation.x = headPitch * (1 - sleep) + 0.45 * sleep - 0.12 * sit;
    // Queue : battement ; enroulée en dormant
    tail.rotation.y = wag * (1 - sleep) + 0.9 * sleep;
    tail.rotation.x = -0.3 * sleep;
  }

  // ----- Ne jamais passer sous le sol -----
  // Les pattes avant repliées (couché) ou allongées (assis) descendent sous le niveau des pieds, et
  // couché sur le flanc (« faire le mort »), la moitié du corps passait sous le sol (18/12/2026).
  // On mesure une fois, par géométrie, de combien chaque pose s'enfonce (point le plus bas après
  // déformation, dans le repère du groupe) ; lift() en déduit de combien relever l'animal.
  function lowest(roll = 0) {
    group.updateMatrixWorld(true);
    skinned.skeleton.update();
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const m = new THREE.Matrix4().multiplyMatrices(inv, skinned.matrixWorld);
    const rot = new THREE.Matrix4().makeRotationZ(roll).multiply(m);
    const pos = geo.attributes.position, v = new THREE.Vector3();
    let low = Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      skinned.applyBoneTransform(i, v);
      v.applyMatrix4(rot);
      if (v.y < low) low = v.y;
    }
    return low;
  }
  const key = `sink:${species}`;
  if (!geo.userData[key]) {
    const sink = p => { pose(p); return Math.max(0, -lowest()); };
    geo.userData[key] = {
      sit: sink({ sit: 1 }), lie: sink({ lie: 1 }), sleep: sink({ lie: 1, sleep: 1 }),
      roll: (pose({}), Math.max(0, -lowest(ROLL))),
    };
    pose({});
  }
  const sink = geo.userData[key];

  // Encombrement couché en boule (repère du groupe, avant son échelle) : pour savoir s'il tient dans sa maison
  const sizeKey = `curl:${species}`;
  if (!geo.userData[sizeKey]) {
    pose({ lie: 1, sleep: 1 });
    group.updateMatrixWorld(true);
    skinned.skeleton.update();
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const m = new THREE.Matrix4().multiplyMatrices(inv, skinned.matrixWorld);
    const pos = geo.attributes.position, v = new THREE.Vector3(), box = new THREE.Box3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      skinned.applyBoneTransform(i, v);
      box.expandByPoint(v.applyMatrix4(m));
    }
    const lift = Math.max(0, -box.min.y);
    geo.userData[sizeKey] = { w: box.max.x - box.min.x, h: box.max.y + lift, back: -box.min.z, front: box.max.z };
    pose({});
  }
  /** Couché en boule : largeur, hauteur (posé au sol), et longueur derrière / devant son centre. */
  const curled = geo.userData[sizeKey];

  /**
   * De combien relever l'animal (repère du groupe, avant son échelle) pour que la pose reste au-dessus
   * du sol : p = mêmes valeurs que pose ; roll = rotation du groupe autour de z (couché sur le flanc).
   */
  function lift({ lie = 0, sit = 0, sleep = 0 }, roll = 0) {
    const down = Math.max(lie, sleep);
    const lying = down > 0 ? sink.lie + (sink.sleep - sink.lie) * Math.min(1, sleep / down) : 0;
    const posed = down * lying + sit * (1 - down) * sink.sit;
    const side = sink.roll * Math.min(1, Math.abs(Math.sin(roll)) / Math.sin(ROLL));
    return Math.max(posed, side);
  }
  // ----- Pour y accrocher des objets (signes de maladie, js/illness.js) -----
  // La tête, dans le repère de son os (au repos, les os ne sont pas tournés : on soustrait sa place) :
  // headBox = boîte des points de la tête ; snout = bout du museau (point le plus en avant de la tête).
  const faceKey = `face:${species}`;
  if (!geo.userData[faceKey]) {
    const pos = geo.attributes.position, v = new THREE.Vector3(), box = new THREE.Box3();
    let tip = null;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const uy = (v.y - min.y) / size.y, uz = (v.z - min.z) / size.z;
      if (uz < a.neck[0] + 0.04 || uy < a.neck[1] - 0.05) continue;
      box.expandByPoint(v);
      if (!tip || v.z > tip.z) tip = v.clone();
    }
    const at = new THREE.Vector3(...abs.head);
    // La joue (côté droit ; la gauche est son reflet) : la surface du visage, à mi-chemin entre le
    // milieu de la tête et le museau, sous les yeux (mesurée sur les points : la boîte compte les oreilles)
    const cz = THREE.MathUtils.lerp((box.min.z + box.max.z) / 2, tip?.z ?? at.z, 0.55);
    const cy = THREE.MathUtils.lerp(box.min.y, box.max.y, 0.35);
    let cx = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (Math.abs(v.z - cz) < size.z * 0.03 && Math.abs(v.y - cy) < size.y * 0.03) cx = Math.max(cx, Math.abs(v.x));
    }
    geo.userData[faceKey] = { box: box.translate(at.clone().negate()), snout: (tip ?? at.clone()).sub(at), cheek: new THREE.Vector3(cx, cy, cz).sub(at) };
  }
  const face = geo.userData[faceKey];
  /** Bout du museau, boîte de la tête et surface de la joue droite, dans le repère de l'os de la tête (copies). */
  const snout = face.snout.clone(), headBox = face.box.clone(), cheek = face.cheek.clone();
  return { pose, lift, curled, head, legs, snout, headBox, cheek };
}
