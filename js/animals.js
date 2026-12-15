// ============================================================
//  Un animal 3D sur son lieu de vie, avec ses jouets (modèles GLB, js/models3d.js).
//  API : createAnimal(container, { species, onStroke, shiftUp, toys })
//        → { setMood, setGrowth, setSpecies, setPaused, dispose }
//  Le modèle est d'une seule pièce : les humeurs passent par la posture
//  (respiration, tête basse et corps tassé si triste, petits sauts si heureux,
//  frétillement quand on le caresse). Toucher un jouet le fait sauter.
//  Espèces : "capybara", "chat", "chien"
// ============================================================
import * as THREE from "three";
import { TOYS, animalPath, habitatPath, toyPath, placeModel, groundAt, disposeScene } from "./models3d.js";

export const SPECIES = {
  capybara: { fr: "Capybara", es: "Capibara" },
  chat:     { fr: "Chat",     es: "Gato" },
  chien:    { fr: "Chien",    es: "Perro" },
};

// Demi-largeur (unités 3D) à garder visible : le lieu de vie entier
const FIT_HALF_WIDTH = 2.8;
const HABITAT_WIDTH = 5.2;   // diamètre du diorama
const ANIMAL_HEIGHT = 1.7;   // taille adulte (× croissance)
const TOY_HEIGHT = 0.55;
const FACING = 0.45;         // l'animal regarde la caméra de trois quarts
const PET_Z = 0.45;          // un peu en avant du centre : l'animal au premier plan

// Place des jouets sur le diorama (x, z, rotation), devant et sur les côtés de l'animal
const TOY_SPOTS = [
  [-1.55, 0.95, 0.6], [1.6, 0.85, -0.5], [-0.85, 1.75, -0.2], [0.95, 1.7, 0.9],
];

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {HTMLElement} container
 * @param {{ species?: string, onStroke?: (x: number, y: number) => void, shiftUp?: number, toys?: boolean }} [options]
 */
export function createAnimal(container, { species = "capybara", onStroke, shiftUp = 0, toys: withToys = true } = {}) {
  // ---------- Scène ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  // Direction fixe ; la distance s'adapte à la largeur du cadre (voir resize)
  // Vue plongeante de trois quarts (~25°) : on voit le dessus du diorama, comme sur les images de référence
  const target = new THREE.Vector3(0, 0.55, 0);
  const viewDir = new THREE.Vector3(0, 3.5, 7.5).normalize();

  scene.add(new THREE.HemisphereLight(0xfff3e0, 0x8a6a4e, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  // ---------- Contenu : lieu de vie, animal, jouets (chargés à part, affichés dès qu'ils sont prêts) ----------
  const world = new THREE.Group(); // tout ce qui dépend de l'espèce
  scene.add(world);
  let pet = null;        // groupe de l'animal (pivot aux pattes)
  let floorY = 0;        // hauteur du sol sous l'animal
  let toys = [];         // { obj, baseY, hopAt, spin }
  let loadId = 0;

  async function setSpecies(name) {
    const id = ++loadId;
    const sp = TOYS[name] ? name : "capybara";
    const [habitat, animal, ...toyObjs] = await Promise.all([
      placeModel(habitatPath(sp), { width: HABITAT_WIDTH }),
      placeModel(animalPath(sp), { height: ANIMAL_HEIGHT }),
      ...(withToys ? TOYS[sp].map(t => placeModel(toyPath(sp, t), { height: TOY_HEIGHT })) : []),
    ]);
    if (id !== loadId) return; // une autre espèce a été demandée entre-temps
    world.clear();
    world.add(habitat);
    floorY = groundAt(habitat, 0, PET_Z);
    pet = new THREE.Group();
    pet.add(animal);
    pet.position.set(0, floorY, PET_Z);
    pet.rotation.y = FACING;
    world.add(pet);
    shadow.position.set(0, floorY + 0.02, PET_Z);
    toys = toyObjs.map((obj, i) => {
      const [x, z, ry] = TOY_SPOTS[i];
      const baseY = groundAt(habitat, x, z);
      obj.position.set(x, baseY, z);
      obj.rotation.y = ry;
      world.add(obj);
      return { obj, baseY, hopAt: -10, spin: ry };
    });
  }
  setSpecies(species);

  // ---------- État ----------
  let mood = { hunger: 70, love: 70 };
  let growth = 1;
  let pettingUntil = 0;
  let bounceStart = -10;
  let lookAt = null;      // { x, z, until } : se tourner vers un jouet touché
  const clock = new THREE.Clock();

  // ---------- Toucher : un jouet saute, l'animal se caresse ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let stroking = false;
  let travelled = 0;
  let last = null;

  const aim = e => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  };
  const hitsPet = e => { aim(e); return Boolean(pet) && raycaster.intersectObject(pet, true).length > 0; };
  const hitToy = e => { aim(e); return toys.find(t => raycaster.intersectObject(t.obj, true).length > 0); };

  const el = renderer.domElement;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", e => {
    if (!onStroke) return; // scène décorative (animal de l'autre, choix de l'animal)
    const toy = hitToy(e);
    if (toy) {
      const t = clock.getElapsedTime();
      toy.hopAt = t;
      lookAt = { x: toy.obj.position.x, z: toy.obj.position.z, until: t + 2.2 };
      bounceStart = t + 0.15;
      return;
    }
    if (!hitsPet(e)) return;
    stroking = true;
    travelled = 0;
    last = { x: e.clientX, y: e.clientY };
    bounceStart = clock.getElapsedTime();
  });
  el.addEventListener("pointermove", e => {
    if (!stroking) return;
    travelled += Math.hypot(e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY };
    pettingUntil = clock.getElapsedTime() + 0.8;
    if (travelled > 70 && hitsPet(e)) {
      travelled = 0;
      onStroke(e.clientX, e.clientY);
    }
  });
  const stop = () => { stroking = false; };
  el.addEventListener("pointerup", stop);
  el.addEventListener("pointercancel", stop);
  el.addEventListener("pointerleave", stop);

  // ---------- Taille ----------
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Cadre étroit (portrait, carré) : on recule pour que le lieu de vie tienne en largeur
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(7.6, FIT_HALF_WIDTH / (halfH * camera.aspect));
    camera.position.copy(target).addScaledVector(viewDir, dist);
    camera.lookAt(target);
    if (shiftUp) camera.setViewOffset(w, h, 0, h * shiftUp, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  // ---------- Animation ----------
  let shownGrowth = growth;
  const loop = () => {
    const t = clock.getElapsedTime();
    if (pet) {
      const petting = t < pettingUntil;
      const sad = mood.hunger < 35 || mood.love < 35;
      const happy = mood.hunger > 75 && mood.love > 75;

      // Respiration : plus lente et plus faible quand il est triste ; grandit en douceur
      shownGrowth = lerp(shownGrowth, growth * (sad ? 0.95 : 1), 0.05);
      const breath = Math.sin(t * (sad ? 1.3 : 2.2)) * (sad ? 0.018 : 0.028);
      pet.scale.set(shownGrowth * (1 - breath * 0.5), shownGrowth * (1 + breath), shownGrowth * (1 - breath * 0.5));

      // Orientation : de trois quarts, ou vers le jouet qu'on vient de toucher ; se dandine s'il est heureux
      let yaw = FACING + (happy ? Math.sin(t * 1.6) * 0.18 : 0);
      if (lookAt && t < lookAt.until) yaw = Math.atan2(lookAt.x - pet.position.x, lookAt.z - pet.position.z);
      pet.rotation.y = lerp(pet.rotation.y, yaw, 0.08);

      // Posture : penché vers l'avant (tête basse) si triste, frétille si on le caresse
      pet.rotation.x = lerp(pet.rotation.x, sad ? 0.14 : 0, 0.06);
      pet.rotation.z = petting ? Math.sin(t * 10) * 0.07 : lerp(pet.rotation.z, 0, 0.15);

      // Sauts : quand on le touche, et de temps en temps s'il est heureux
      const b = t - bounceStart;
      let y = b >= 0 && b < 0.4 ? Math.sin((b / 0.4) * Math.PI) * 0.28 : 0;
      if (happy && !petting) { const p = t % 3.2; if (p < 0.35) y = Math.max(y, Math.sin((p / 0.35) * Math.PI) * 0.16); }
      pet.position.y = floorY + y;
      shadow.scale.setScalar(shownGrowth * (1 - y * 0.8));
    }
    // Jouets touchés : un saut en tournant
    for (const toy of toys) {
      const p = t - toy.hopAt;
      const on = p >= 0 && p < 0.6;
      toy.obj.position.y = toy.baseY + (on ? Math.sin((p / 0.6) * Math.PI) * 0.6 : 0);
      toy.obj.rotation.y = toy.spin + (on ? (p / 0.6) * Math.PI * 2 : 0);
    }
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(loop);

  return {
    setMood(next) { mood = { ...mood, ...next }; },
    setGrowth(g) { growth = g; },
    setSpecies,
    // Pause : une seule scène 3D animée à la fois sur téléphone
    setPaused(p) { renderer.setAnimationLoop(p ? null : loop); },
    // Libère tout quand l'écran disparaît (l'iPhone limite le nombre de contextes WebGL)
    dispose() {
      loadId++;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
