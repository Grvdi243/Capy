// ============================================================
//  Le capybara 3D (Three.js), modélisé en code avec des formes simples.
//  API : createCapybara(container, { onStroke }) → { setMood, setGrowth }
// ============================================================
import * as THREE from "three";

const FUR = 0xb07a45;
const FUR_DARK = 0x8a5a30;
const NOSE = 0x3a2618;

export function createCapybara(container, { onStroke } = {}) {
  // ---------- Scène ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 2.2, 7.5);
  camera.lookAt(0, 0.9, 0);

  scene.add(new THREE.HemisphereLight(0xfff3e0, 0x3b2a5c, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  // Dégradé "cartoon" à 3 tons
  const tones = new Uint8Array([110, 180, 255]);
  const gradient = new THREE.DataTexture(tones, 3, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  const toon = color => new THREE.MeshToonMaterial({ color, gradientMap: gradient });

  const sphere = (r, color, scale = [1, 1, 1], pos = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), toon(color));
    m.scale.set(...scale);
    m.position.set(...pos);
    return m;
  };

  // ---------- Le capybara ("un pain avec des pattes") ----------
  const capy = new THREE.Group();
  capy.rotation.y = -1.0; // de 3/4, la tête vers la caméra
  scene.add(capy);

  const body = sphere(1, FUR, [1.35, 0.95, 0.95], [0, 1.05, 0]);
  capy.add(body);

  // Pattes courtes
  for (const [x, z] of [[0.75, 0.45], [0.75, -0.45], [-0.75, 0.45], [-0.75, -0.45]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.5, 16), toon(FUR_DARK));
    leg.position.set(x, 0.25, z);
    capy.add(leg);
  }

  // Tête (groupe, pour pouvoir la baisser quand il est triste)
  const head = new THREE.Group();
  head.position.set(1.25, 1.4, 0);
  capy.add(head);
  head.add(sphere(0.62, FUR, [1.15, 0.95, 0.9]));
  head.add(sphere(0.42, FUR_DARK, [1.1, 0.8, 0.95], [0.5, -0.12, 0])); // museau
  for (const z of [0.1, -0.1]) head.add(sphere(0.045, NOSE, [1, 1, 1], [0.94, -0.02, z])); // narines
  for (const z of [0.32, -0.32]) head.add(sphere(0.12, FUR_DARK, [0.6, 1, 1], [-0.15, 0.52, z])); // oreilles

  // Yeux (avec reflet blanc)
  const eyes = [];
  for (const z of [0.45, -0.45]) {
    const eye = new THREE.Group();
    eye.position.set(0.34, 0.18, z);
    eye.add(sphere(0.09, 0x111111));
    eye.add(sphere(0.03, 0xffffff, [1, 1, 1], [0.06, 0.04, z > 0 ? 0.04 : -0.04]));
    head.add(eye);
    eyes.push(eye);
  }

  // La mandarine sur la tête : elle n'apparaît que quand il est très heureux
  const orange = new THREE.Group();
  orange.add(sphere(0.2, 0xff9a1f, [1, 0.88, 1]));
  orange.add(sphere(0.06, 0x3fae49, [1.6, 0.5, 1], [0.05, 0.18, 0]));
  orange.position.set(-0.05, 0.7, 0);
  orange.visible = false;
  head.add(orange);

  // Petit îlot d'herbe
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.3, 48), toon(0x4c9a52));
  ground.position.y = -0.15;
  scene.add(ground);

  // Ombre au sol
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.3, 0.8, 1);
  shadow.position.y = 0.01;
  scene.add(shadow);

  // ---------- État ----------
  let mood = { hunger: 70, love: 70 };
  let growth = 1;
  let pettingUntil = 0;
  let nextBlink = 2;
  let blinkEnd = 0;
  let bounceStart = -10;

  // ---------- Caresses (toucher + glisser sur le capybara) ----------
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
    return raycaster.intersectObject(capy, true).length > 0;
  };

  const el = renderer.domElement;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", e => {
    if (!hits(e)) return;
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
      onStroke?.(e.clientX, e.clientY);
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
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(container);
  resize();

  // ---------- Animation ----------
  const clock = new THREE.Clock();
  const lerp = (a, b, t) => a + (b - a) * t;

  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    const petting = t < pettingUntil;
    const sad = mood.hunger < 35 || mood.love < 35;
    const happy = mood.hunger > 75 && mood.love > 75;

    // Respiration : plus lente quand il est triste
    const breath = Math.sin(t * (sad ? 1.4 : 2.2)) * 0.025;
    body.scale.set(1.35, 0.95 * (1 + breath), 0.95 * (1 - breath * 0.5));

    // Tête : baissée si triste, se dandine si on le caresse
    const targetTilt = sad ? -0.28 : petting ? 0.12 : 0;
    head.rotation.z = lerp(head.rotation.z, targetTilt, 0.08);
    head.rotation.x = petting ? Math.sin(t * 9) * 0.08 : lerp(head.rotation.x, 0, 0.1);

    // Yeux : clignements ; mi-clos si triste ; fermés de plaisir si caressé
    if (t > nextBlink) { blinkEnd = t + 0.13; nextBlink = t + 2.5 + Math.random() * 3; }
    let eyeOpen = t < blinkEnd ? 0.1 : sad ? 0.45 : 1;
    if (petting) eyeOpen = 0.12;
    for (const e of eyes) e.scale.y = lerp(e.scale.y, eyeOpen, 0.35);

    // Petit saut quand on le touche
    const b = t - bounceStart;
    const jump = b < 0.4 ? Math.sin((b / 0.4) * Math.PI) * 0.25 : 0;

    capy.position.y = jump;
    const s = growth * (sad ? 0.96 : 1);
    capy.scale.setScalar(lerp(capy.scale.x, s, 0.05));
    shadow.scale.set(1.3 * growth, 0.8 * growth, 1);

    orange.visible = happy;
    renderer.render(scene, camera);
  });

  return {
    setMood(m) { mood = { ...mood, ...m }; },
    setGrowth(g) { growth = g; },
  };
}
