// ============================================================
//  Un compagnon sur la scène d'un duel (La Bombe, tir à la corde) : modèle, squelette, tenue et ses propres matières.
//  monteActeur({ species, look, tenue, age }, hauteur, vivant) → { corps, pivot, rig, mats, haut } ; hauteur : fonction de la taille de l'espèce.
//  mats : matière → [couleur, lueur] d'origine, pour noircir, assombrir ou couvrir de boue .
//  moque(...) : les trois moqueries du gagnant, les mêmes dans les deux jeux.
// ============================================================
import * as THREE from "three";
import { animalPath, placeModel } from "./models3d.js";
import { lookDe, tailleDe } from "./compagnons.js";
import { penderie } from "./garderobe.js";
import { rigAnimal } from "./rig.js";

const { sin, abs, PI, min, max } = Math, mix = (a, b, k) => a + (b - a) * k, doux = k => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); };

export async function monteActeur({ species, look: choisi, tenue = [], age = 2 / 3 }, hauteur, vivant) {
  const look = lookDe(species, choisi), corps = await placeModel(animalPath(species, look), { height: hauteur(tailleDe(look)) });
  const pivot = new THREE.Group(), mats = new Map(), rig = rigAnimal(corps, species, look); pivot.add(corps);
  // Chacun ses matières : deux animaux de même apparence partagent les mêmes, ils changeraient de couleur ensemble
  const copies = new Map();
  const prends = () => corps.traverse(o => {
    const m = o.material;
    if (o.isSkinnedMesh && !o.userData.pelage) o.castShadow = true;
    if (!m?.color || /^Yeux/.test(m.name) || mats.has(m)) return;
    if (!copies.has(m)) {
      const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; // clone() les oublie (fourrure)
      copies.set(m, c); mats.set(c, [m.color.clone(), m.emissive?.clone()]);
    }
    o.material = copies.get(m);
  });
  prends();
  penderie(corps, rig, look).porte(tenue).then(() => { if (vivant()) prends(); }).catch(() => {});
  rig?.grandir(age); // après la penderie, qui mesure le modèle d'origine
  return { look, corps, pivot, rig, mats, haut: corps.userData.box.max.y };
}

/** Pose d'une moquerie, m secondes après son début (2,7 s) : remplit p (la pose du squelette), renvoie { dx, y, ry, rz }. ry : l'angle au repos, cote : -1 à gauche, 1 à droite. */
export function moque(sorte, m, p, { cote, ry, calme }) {
  const s0 = calme ? 0 : 1, va = doux(m / .3) * doux((2.7 - m) / .3); p.joie = .5;
  if (sorte === "rire") { p.sit = va; p.headPitch = (-.32 + s0 * sin(m * 17) * .15) * va; p.tail = sin(m * 20) * .6; return { dx: 0, y: s0 * abs(sin(m * 17)) * .08, ry: mix(ry * .4, -cote * 1.15, va), rz: s0 * sin(m * 8.5) * .09 }; }
  if (sorte === "derriere") { p.joie = 0; p.tail = s0 * sin(m * 22); p.headYaw = cote * 1.15 * va; return { dx: -cote * .25 * va, y: 0, ry: mix(ry * .4, cote * 2.15, va), rz: s0 * sin(m * 15) * .2 * va }; } // le derrière sous son nez
  p.joie = 1; p.tail = sin(m * 16) * .5; return { dx: 0, y: s0 * abs(sin(m * 5.2)) * .5, ry: -cote * .4 + s0 * doux(m / 1.5) * 4 * PI, rz: 0 };
}
