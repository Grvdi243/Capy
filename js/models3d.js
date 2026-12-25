// ============================================================
//  Modèles 3D (GLB) : animaux, jouets, déco et volumes des lieux (public/models/).
//  Chaque fichier est chargé une seule fois puis cloné : géométries et
//  textures sont partagées entre les scènes (accueil, carte de l'autre, duel).
//  Les clones portent userData.shared : ne jamais les « dispose » un par un.
// ============================================================
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneRigged } from "three/examples/jsm/utils/SkeletonUtils.js";
import { CATALOG } from "./catalog.js";
import { lookDe } from "./compagnons.js";
import "./lumiere.js"; // arrondit la lumière trop forte, avant la première matière

const BASE = `${import.meta.env.BASE_URL}models/`;

// Jouets de chaque espèce (public/models/jouets/<espèce>-<jouet>.glb)
export const TOYS = {
  capybara: ["bateau", "pasteque", "ballon-pagne", "balle"],
  chat: ["balle-grelot", "poisson", "ressort", "tunnel"],
  chien: ["mandarine", "ballon-pagne", "poulet", "baton"],
};

// Jouets qu'on peut lancer et que l'animal rapporte (les petits ; les gros restent à leur place)
export const FETCH = {
  capybara: ["balle", "ballon-pagne", "pasteque"],
  chat: ["balle-grelot", "poisson"],
  chien: ["baton", "ballon-pagne", "mandarine", "poulet"],
};

// look : un compagnon de js/compagnons.js  ; sans lui, celui qui habite le lieu
export const animalPath = (species, look) => `compagnons/${lookDe(species, look)}.glb`;
export const toyPath = (species, toy) => (CATALOG[toy]?.look ? robePath(toy) : `jouets/${species}-${toy}.glb`);
/** Ce jouet est-il de ce lieu ? Ceux d'un compagnon portent leur id entier (js/garde-robe.js). */
export const isToyOf = (species, toy) => TOYS[species].includes(toy) || (CATALOG[toy]?.kind === "toy" && CATALOG[toy].species === species);
export const canFetch = (species, toy) => FETCH[species].includes(toy) || CATALOG[toy]?.fetch === true;
// Les objets d'un compagnon (js/catalog.js look, tools/garderobe/) sont dans public/models/garde-robe/
export const decoPath = id => (CATALOG[id]?.look ? robePath(id) : `deco/${id}.glb`);
export const robePath = id => `garde-robe/${id}.glb`;

const loader = new GLTFLoader();
const cache = new Map();

// En ligne, les modèles des compagnons viennent d'un espace privé, brouillés (src/lib/modeles.ts) : lire(look) → octets du GLB
let lireProtege = null;
export const setModelesProteges = lire => { lireProtege = lire; };
function charger(path) {
  const look = lireProtege && path.match(/^compagnons\/(.+)\.glb$/)?.[1];
  return look ? lireProtege(look).then(octets => loader.parseAsync(octets, "")) : loader.loadAsync(BASE + path);
}

function load(path) {
  if (!cache.has(path)) cache.set(path, charger(path).then(g => g.scene, error => {
    cache.delete(path); // permettre un nouvel essai après une coupure réseau
    throw error;
  }));
  return cache.get(path);
}

/** Rend un modèle qui ne servira plus de sitôt (un invité reparti) : géométries, matières, images. Il sera rechargé au besoin. */
// Préparer les programmes sans bloquer l'image. Comme renderer.compileAsync, mais sans planter si la scène est libérée
// entre-temps (il lit alors un programme qui n'existe plus, dans une minuterie : impossible à rattraper).
export async function prepareProgrammes(renderer, objet, camera, scene = null) {
  const attend = [...renderer.compile(objet, camera, scene)];
  const pret = m => renderer.properties.get(m).currentProgram?.isReady() ?? true;
  for (const fin = performance.now() + 4000; performance.now() < fin && !attend.every(pret);) await new Promise(r => setTimeout(r, 10));
}
export async function decharger(path) {
  const source = await cache.get(path)?.catch(() => null);
  if (!source) return;
  cache.delete(path);
  source.traverse(o => {
    o.geometry?.dispose();
    for (const m of [o.material ?? []].flat()) { for (const v of Object.values(m)) if (v?.isTexture) { v.dispose(); v.source.data?.close?.(); } m.dispose(); }
  });
}

// Les volumes fixes des lieux ont déjà leur position et leur échelle dans Blender.
export async function cloneModel(path) {
  const source = await load(path);
  let rigged = false;
  source.traverse(o => { rigged ||= Boolean(o.isSkinnedMesh); });
  const model = rigged ? cloneRigged(source) : source.clone(true); // chaque clone garde ses propres os
  model.traverse(o => { o.userData.shared = true; });
  return model;
}

/**
 * Un clone du modèle, posé au sol (y = 0), centré en x/z, face vers +z.
 * size : { height } ou { width } (plus grande dimension horizontale), en unités 3D.
 * Renvoie un groupe ; userData.box = boîte englobante après mise à l'échelle.
 * @param {string} path
 * @param {{ height?: number, width?: number, max?: number }} size  max : la plus grande des trois dimensions
 */
export async function placeModel(path, size) {
  const model = await cloneModel(path);
  model.updateMatrixWorld(true); // les os sont à leur place avant de mesurer
  const box = new THREE.Box3().setFromObject(model);
  const dims = box.getSize(new THREE.Vector3());
  const scale = size.height ? size.height / dims.y : size.max ? size.max / Math.max(dims.x, dims.y, dims.z) : size.width / Math.max(dims.x, dims.z);
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  box.setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);
  const group = new THREE.Group();
  group.add(model);
  group.userData.box = new THREE.Box3().setFromObject(group);
  return group;
}

// Télécharger pendant l'ouverture de l'app ce que l'accueil va montrer : l'animal, son lieu, ses objets
export function precharger(species, look, objets = []) {
  const lieu = species === "chat" ? "chien" : species; // le salon donne sur la prairie
  const salon = species === "chat" ? ["paysages/chat.glb", "paysages/charpente.glb"] : [];
  if (lieu === "chien") salon.push("paysages/pre.glb");
  return Promise.allSettled([animalPath(species, look), `sols/${species}.glb`, `lieux/${species}.glb`, `paysages/${lieu}.glb`, ...salon, ...objets].map(load));
}

// Hauteur du sol d'une pièce en (x, z) : on lance un rayon vers le bas
const ray = new THREE.Raycaster();
const DOWN = new THREE.Vector3(0, -1, 0);
export function groundAt(habitat, x, z) {
  habitat.updateMatrixWorld(true);
  ray.set(new THREE.Vector3(x, 50, z), DOWN);
  const hit = ray.intersectObject(habitat, true)[0];
  return hit ? hit.point.y : 0;
}

// Libère une scène sans toucher aux ressources partagées du cache
export function disposeScene(scene) {
  scene.traverse(o => {
    if (o.userData.shared) return;
    o.userData.dispose?.();
    o.geometry?.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
  });
}
