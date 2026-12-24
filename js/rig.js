// ============================================================
//  L'animal articulé et sa présence dans le cadre.
//  Les compagnons arrivent avec leur squelette (Blender) ; leurs mouvements sont dans js/squelette.js.
//  API : rigAnimal(group, species, look) → { pose, lift, curled, head, snout, headBox, cheek } (les trois derniers : repère de l'os de la tête, js/illness.js)
//        p = { lie, sit, sleep, walk, phase, headYaw, headPitch, headRoll, breath, tail, joie, triste }
// ============================================================
import * as THREE from "three";
import { lookDe } from "./compagnons.js";
import { squelette } from "./squelette.js";

// Après le rendu, les matrices incluent le panoramique, le zoom et la croissance.
// Tester le volume local de placeModel évite de reparcourir le maillage animé.
// Avec des marges (js/marges.js) et la hauteur h de l'image : seulement la partie que l'écran ne couvre pas.
const clip = new THREE.Matrix4(), partie = new THREE.Matrix4(), frustum = new THREE.Frustum();
export function petInFrame(model, camera, marges = null, h = 0) {
  clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(model.matrixWorld);
  if (marges && h > marges.haut + marges.bas) { // la partie libre, étirée à tout le cadre
    const k = h / (h - marges.haut - marges.bas), milieu = (marges.bas - marges.haut) / h;
    clip.premultiply(partie.set(1, 0, 0, 0, 0, k, 0, -milieu * k, 0, 0, 1, 0, 0, 0, 0, 1));
  }
  return frustum.setFromProjectionMatrix(clip).intersectsBox(model.userData.box);
}

// Couché sur le flanc (« faire le mort » : rotation du groupe autour de z, js/animals.js)
export const ROLL = 1.45;

/** @param {THREE.Object3D} group  modèle posé par placeModel (clone) ; species : le lieu, look : le compagnon */
export const rigAnimal = (group, species, look) => squelette(group, lookDe(species, look));
