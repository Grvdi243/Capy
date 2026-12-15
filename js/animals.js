// ============================================================
//  Les animaux 3D (Three.js), modélisés en code avec des formes simples.
//  API : createAnimal(container, { species, onStroke, shiftUp }) → { setMood, setGrowth, setSpecies, setPaused, dispose }
//  MODELS et toon sont aussi utilisés par le terrain du duel (js/arena.js).
//  Espèces : "capybara", "chat", "chien"
// ============================================================
import * as THREE from "three";

export const SPECIES = {
  capybara: { emoji: "🦫", fr: "Capybara", es: "Capibara" },
  chat:     { emoji: "🐱", fr: "Chat",     es: "Gato" },
  chien:    { emoji: "🐶", fr: "Chien",    es: "Perro" },
};

// ---------- Matériaux partagés ----------
const tones = new Uint8Array([110, 180, 255]);
const gradient = new THREE.DataTexture(tones, 3, 1, THREE.RedFormat);
gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
gradient.needsUpdate = true;
// Demi-largeur (unités 3D) à garder visible autour de l'animal adulte
const FIT_HALF_WIDTH = 2.8;

export const toon = color => new THREE.MeshToonMaterial({ color, gradientMap: gradient });

const sphere = (r, color, scale = [1, 1, 1], pos = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), toon(color));
  m.scale.set(...scale);
  m.position.set(...pos);
  return m;
};

function legs(group, color, positions, radius, height) {
  for (const [x, z] of positions) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.1, height, 16), toon(color));
    leg.position.set(x, height / 2, z);
    group.add(leg);
  }
}

function eyesOn(head, pos, r = 0.09) {
  const eyes = [];
  for (const side of [1, -1]) {
    const eye = new THREE.Group();
    eye.position.set(pos[0], pos[1], pos[2] * side);
    eye.add(sphere(r, 0x111111));
    eye.add(sphere(r / 3, 0xffffff, [1, 1, 1], [r * 0.65, r * 0.45, side * r * 0.45]));
    head.add(eye);
    eyes.push(eye);
  }
  return eyes;
}

// ---------- Modèles : chacun renvoie { root, body, bodyScale, head, eyes, tail?, happyProp? } ----------
export const MODELS = {
  // "Un pain avec des pattes"
  capybara() {
    const FUR = 0xb07a45, DARK = 0x8a5a30, NOSE = 0x3a2618;
    const root = new THREE.Group();
    const bodyScale = [1.35, 0.95, 0.95];
    const body = sphere(1, FUR, bodyScale, [0, 1.05, 0]);
    root.add(body);
    legs(root, DARK, [[0.75, 0.45], [0.75, -0.45], [-0.75, 0.45], [-0.75, -0.45]], 0.2, 0.5);

    const head = new THREE.Group();
    head.position.set(1.25, 1.4, 0);
    root.add(head);
    head.add(sphere(0.62, FUR, [1.15, 0.95, 0.9]));
    head.add(sphere(0.42, DARK, [1.1, 0.8, 0.95], [0.5, -0.12, 0]));
    for (const z of [0.1, -0.1]) head.add(sphere(0.045, NOSE, [1, 1, 1], [0.94, -0.02, z]));
    for (const z of [0.32, -0.32]) head.add(sphere(0.12, DARK, [0.6, 1, 1], [-0.15, 0.52, z]));
    const eyes = eyesOn(head, [0.34, 0.18, 0.45]);

    // La mandarine : seulement quand il est très heureux
    const orange = new THREE.Group();
    orange.add(sphere(0.2, 0xff9a1f, [1, 0.88, 1]));
    orange.add(sphere(0.06, 0x3fae49, [1.6, 0.5, 1], [0.05, 0.18, 0]));
    orange.position.set(-0.05, 0.7, 0);
    head.add(orange);

    return { root, body, bodyScale, head, eyes, happyProp: orange };
  },

  // Chat roux, oreilles pointues, longue queue en arc
  chat() {
    const FUR = 0xf0a04b, DARK = 0xc9772a, CREAM = 0xffe2bd, PINK = 0xff8fa3;
    const root = new THREE.Group();
    const bodyScale = [1.1, 0.78, 0.72];
    const body = sphere(1, FUR, bodyScale, [0, 1.0, 0]);
    root.add(body);
    root.add(sphere(0.6, CREAM, [1.2, 0.8, 0.9], [0.35, 0.85, 0])); // ventre
    legs(root, FUR, [[0.6, 0.35], [0.6, -0.35], [-0.6, 0.35], [-0.6, -0.35]], 0.13, 0.55);

    const head = new THREE.Group();
    head.position.set(1.05, 1.6, 0);
    root.add(head);
    head.add(sphere(0.6, FUR, [1, 0.9, 1.05]));
    head.add(sphere(0.26, CREAM, [0.9, 0.75, 1.3], [0.45, -0.15, 0])); // museau
    head.add(sphere(0.06, PINK, [1, 0.8, 1.2], [0.69, -0.05, 0]));      // nez
    for (const side of [1, -1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 16), toon(DARK));
      ear.position.set(-0.05, 0.55, 0.32 * side);
      ear.rotation.x = -0.35 * side;
      head.add(ear);
    }
    const eyes = eyesOn(head, [0.42, 0.12, 0.3], 0.11);

    // Queue en arc, qui remue
    const tail = new THREE.Group();
    tail.position.set(-1.05, 1.1, 0);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 10, 24, Math.PI * 0.9), toon(FUR));
    arc.rotation.z = Math.PI * 0.05;
    arc.position.set(-0.05, 0.5, 0);
    tail.add(arc);
    root.add(tail);

    return { root, body, bodyScale, head, eyes, tail };
  },

  // Chien doré, oreilles tombantes, gros nez
  chien() {
    const FUR = 0xe2b46e, DARK = 0x9c6a3a, CREAM = 0xfff0d6, NOSE = 0x1d1410;
    const root = new THREE.Group();
    const bodyScale = [1.25, 0.85, 0.8];
    const body = sphere(1, FUR, bodyScale, [0, 1.05, 0]);
    root.add(body);
    legs(root, FUR, [[0.7, 0.4], [0.7, -0.4], [-0.7, 0.4], [-0.7, -0.4]], 0.16, 0.6);

    const head = new THREE.Group();
    head.position.set(1.15, 1.6, 0);
    root.add(head);
    head.add(sphere(0.6, FUR, [1.05, 1, 0.95]));
    head.add(sphere(0.34, CREAM, [1.25, 0.75, 0.95], [0.5, -0.18, 0])); // museau
    head.add(sphere(0.1, NOSE, [1, 0.85, 1.2], [0.92, -0.05, 0]));      // truffe
    for (const side of [1, -1]) {
      const ear = sphere(0.3, DARK, [0.45, 1, 0.55], [-0.08, 0.0, 0.58 * side]);
      ear.rotation.x = 0.25 * side;
      head.add(ear);
    }
    const eyes = eyesOn(head, [0.38, 0.18, 0.38], 0.1);

    // Queue qui remue
    const tail = new THREE.Group();
    tail.position.set(-1.2, 1.3, 0);
    const stick = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 6, 12), toon(FUR));
    stick.position.y = 0.3;
    stick.rotation.z = 0.5;
    tail.add(stick);
    root.add(tail);

    return { root, body, bodyScale, head, eyes, tail };
  },
};

// shiftUp : fraction de la hauteur dont on remonte l'image (place pour les jauges en bas du cadre)
/**
 * @param {HTMLElement} container
 * @param {{ species?: string, onStroke?: (x: number, y: number) => void, shiftUp?: number }} [options]
 */
export function createAnimal(container, { species = "capybara", onStroke, shiftUp = 0 } = {}) {
  // ---------- Scène ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  // Direction fixe ; la distance s'adapte à la largeur du cadre (voir resize)
  const target = new THREE.Vector3(0, 0.9, 0);
  const viewDir = new THREE.Vector3(0, 1.3, 7.5).normalize();

  scene.add(new THREE.HemisphereLight(0xfff3e0, 0x3b2a5c, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.3, 48), toon(0x4c9a52));
  ground.position.y = -0.15;
  scene.add(ground);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  scene.add(shadow);

  // ---------- Modèle courant ----------
  let model = null;
  function setSpecies(name) {
    if (model) scene.remove(model.root);
    model = (MODELS[name] || MODELS.capybara)();
    model.root.rotation.y = -1.0; // de 3/4, la tête vers la caméra
    scene.add(model.root);
  }
  setSpecies(species);

  // ---------- État ----------
  let mood = { hunger: 70, love: 70 };
  let growth = 1;
  let pettingUntil = 0;
  let nextBlink = 2;
  let blinkEnd = 0;
  let bounceStart = -10;
  const clock = new THREE.Clock();

  // ---------- Caresses (toucher + glisser sur l'animal) ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let stroking = false;
  let travelled = 0;
  let last = null;

  const hits = e => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(model.root, true).length > 0;
  };

  const el = renderer.domElement;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", e => {
    if (!onStroke || !hits(e)) return;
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
    if (travelled > 70 && hits(e)) {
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
    // Cadre étroit (portrait, carré) : on recule pour que l'animal tienne en largeur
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
  const lerp = (a, b, t) => a + (b - a) * t;

  const loop = () => {
    const t = clock.getElapsedTime();
    const m = model;
    const petting = t < pettingUntil;
    const sad = mood.hunger < 35 || mood.love < 35;
    const happy = mood.hunger > 75 && mood.love > 75;

    // Respiration : plus lente quand il est triste
    const breath = Math.sin(t * (sad ? 1.4 : 2.2)) * 0.025;
    const [bx, by, bz] = m.bodyScale;
    m.body.scale.set(bx, by * (1 + breath), bz * (1 - breath * 0.5));

    // Tête : baissée si triste, se dandine si on le caresse
    const targetTilt = sad ? -0.28 : petting ? 0.12 : 0;
    m.head.rotation.z = lerp(m.head.rotation.z, targetTilt, 0.08);
    m.head.rotation.x = petting ? Math.sin(t * 9) * 0.08 : lerp(m.head.rotation.x, 0, 0.1);

    // Yeux : clignements ; mi-clos si triste ; fermés de plaisir si caressé
    if (t > nextBlink) { blinkEnd = t + 0.13; nextBlink = t + 2.5 + Math.random() * 3; }
    let eyeOpen = t < blinkEnd ? 0.1 : sad ? 0.45 : 1;
    if (petting) eyeOpen = 0.12;
    for (const e of m.eyes) e.scale.y = lerp(e.scale.y, eyeOpen, 0.35);

    // Queue : remue vite si heureux ou caressé, pend si triste
    if (m.tail) {
      const wag = happy || petting ? Math.sin(t * 14) * 0.5 : Math.sin(t * 2) * 0.12;
      m.tail.rotation.x = wag;
      m.tail.rotation.z = lerp(m.tail.rotation.z, sad ? -0.9 : 0, 0.05);
    }
    if (m.happyProp) m.happyProp.visible = happy;

    // Petit saut quand on le touche
    const b = t - bounceStart;
    m.root.position.y = b < 0.4 ? Math.sin((b / 0.4) * Math.PI) * 0.25 : 0;
    const s = growth * (sad ? 0.96 : 1);
    m.root.scale.setScalar(lerp(m.root.scale.x, s, 0.05));
    shadow.scale.set(1.3 * growth, 0.8 * growth, 1);

    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(loop);

  return {
    setMood(next) { mood = { ...mood, ...next }; },
    setGrowth(g) { growth = g; },
    setSpecies,
    // Pause pendant le duel : une seule scène 3D animée à la fois (téléphones)
    setPaused(p) { renderer.setAnimationLoop(p ? null : loop); },
    // Libère tout quand l'écran disparaît (l'iPhone limite le nombre de contextes WebGL)
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
