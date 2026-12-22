// ============================================================
//  L'animal de l'autre vient narguer pendant une leçon ratée (pur spectacle, rien côté serveur).
//  Un petit cadre 3D transparent posé dans un coin de l'écran (src/components/Taunt.tsx) :
//  il arrive en courant depuis le bord, se moque, puis repart.
//  Le même cadre sert à SON animal, qui réagit à la phrase folle d'une leçon (REACTIONS) : « quoi » (il nous fixe,
//  la tête qui penche, « ? »), « danse » (il sautille en tournant), « tombe » (raide, sur le flanc).
//  API : createTaunt(container, species, look) → { play(side, sorte?), dispose }
//  - side : -1 il arrive par la gauche, +1 par la droite (le bord de l'écran collé au cadre)
//  Deux moqueries tirées au hasard : « laugh » (assis, il se tord de rire, bulle HA HA) et
//  « wiggle » (il tourne le dos et remue le derrière en regardant par-dessus l'épaule).
//  La boucle de rendu ne tourne que pendant le passage (~3 s).
// ============================================================
import * as THREE from "three";
import { animalPath, placeModel, disposeScene } from "./models3d.js";
import { lookDe } from "./compagnons.js";
import { penderie } from "./garderobe.js";
import { rigAnimal, ROLL } from "./rig.js";
import { createEmotes } from "./emotes.js";

const HEIGHT = 1.3;    // taille de l'animal dans le cadre
const IN = 0.5;        // arrivée (s)
const STAY = 1.9;      // moquerie (s)
export const REACTIONS = { quoi: 3.2, danse: 2.6, tombe: 3 }; // réactions de son propre animal (s)
const OUT = 0.45;      // départ (s)
const FROM = 2.1;      // départ, hors du cadre (|x|)
const SPOT = 0.3;      // où il s'arrête, près du bord (|x|)
const ease = k => 1 - (1 - k) ** 3;
const smooth = k => k * k * (3 - 2 * k);

/**
 * @param {HTMLElement} container
 * @param {string} species
 * @param {string | null} [look]
 * @param {string[]} [tenue]  ce qu'il porte (js/garde-robe.js)
 */
export function createTaunt(container, species, look = null, tenue = []) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.1, 3.6);
  camera.lookAt(0, 0.72, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x85898c, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  const emotes = createEmotes(scene);

  const pet = new THREE.Group();
  pet.visible = false;
  scene.add(pet);
  let rig = null, headY = HEIGHT, disposed = false;
  placeModel(animalPath(species, look), { height: HEIGHT }).then(body => {
    if (disposed) return;
    rig = rigAnimal(body, species, look);
    if (rig) penderie(body, rig, lookDe(species, look)).porte(tenue).catch(() => {});
    headY = body.userData.box.max.y;
    pet.add(body);
    renderer.compileAsync(scene, camera); // prêt avant la première moquerie
  });

  let loin = FROM;
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    loin = Math.max(FROM, 3.77 * Math.tan(Math.PI / 12) * camera.aspect + 1.1); // hors d'un cadre large aussi
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  let attente = null; // la bulle à montrer, et quand
  let avant = 0, start = 0, side = 1, kind = "laugh", stay = STAY, running = false;

  function frame() {
    const t = performance.now() / 1000, e = t - start;
    if (e > IN + stay + OUT) { stop(); return; }
    const spot = side * SPOT, from = side * loin;
    const facingIn = -side * Math.PI / 2;   // tourné vers le milieu du cadre (il court)
    const facingUs = -side * 0.35;          // face à nous, un peu vers le milieu de l'écran
    let x = spot, rotY = facingUs, rotZ = 0, y = 0;
    const p = { sit: 0, walk: 0, phase: e * 14, headYaw: 0, headPitch: 0, tail: 0 };

    if (e < IN) {                       // il arrive en courant
      const k = e / IN;
      x = calm ? spot : from + (spot - from) * ease(k);
      rotY = k < 0.7 ? facingIn : facingIn + (facingUs - facingIn) * smooth((k - 0.7) / 0.3);
      p.walk = calm ? 0 : 1 - k;
    } else if (e < IN + stay) {         // il se moque, ou il réagit
      const m = e - IN, s = calm ? 0 : 1;
      if (kind === "laugh") {
        p.sit = Math.min(1, m / 0.25);
        y = s * Math.abs(Math.sin(m * 17)) * 0.07;               // secoué de rire
        rotZ = s * Math.sin(m * 8.5) * 0.08;
        p.headPitch = -0.3 + s * Math.sin(m * 17) * 0.14;        // tête renversée en arrière
        p.tail = s * Math.sin(m * 20) * 0.6;
      } else if (kind === "quoi") {     // figé ; la tête penche d'un côté, puis de l'autre
        rotY = 0;
        p.headRoll = s * 0.42 * (smooth(Math.min(1, Math.max(0, (m - 0.9) / 0.4))) - 2 * smooth(Math.min(1, Math.max(0, (m - 1.9) / 0.4))));
      } else if (kind === "danse") {
        rotY = facingUs + s * m * 7;
        y = s * Math.abs(Math.sin(m * 9)) * 0.16;
        p.joie = 1;
      } else if (kind === "tombe") {    // un temps, puis raide sur le côté ; il se relève à la fin
        rotY = -side * 0.9;
        const k = Math.min(1, Math.max(0, (m - 0.55) / 0.22)) - smooth(Math.min(1, Math.max(0, (m - 2.5) / 0.35)));
        rotZ = ROLL * k * k;
      } else {
        const turn = smooth(Math.min(1, m / 0.3));
        rotY = facingUs + (Math.PI - facingUs) * turn;          // il nous tourne le dos
        rotZ = s * Math.sin(m * 15) * 0.17 * turn;               // et remue le derrière
        p.tail = s * Math.sin(m * 22) * 0.9;
        p.headYaw = side * 0.95 * turn;                           // un œil par-dessus l'épaule
      }
    } else {                            // il repart par où il est venu
      const k = (e - IN - stay) / OUT;
      x = calm ? spot : spot + (from - spot) * k * k;
      rotY = -facingIn;
      p.walk = calm ? 0 : 1;
    }
    p.vitesse = calm || e < .02 ? 0 : Math.abs(x - pet.position.x) / Math.max(1 / 240, e - avant); // le pas suit sa vraie vitesse
    avant = e;
    pet.position.set(x, y, 0);
    pet.rotation.set(0, rotY, rotZ);
    rig?.pose(p);
    if (kind === "tombe" && rig) pet.position.y += rig.lift(p, rotZ) * (pet.children[0]?.scale.y ?? 1); // sur le flanc, pas sous le sol
    // La bulle à côté de la tête, vers le milieu (le cadre est bas) ; emotes.js la décale de +0.4 en x
    if (attente && t >= attente.a) { emotes.show(attente.bulle, attente.duree, t); attente = null; }
    emotes.tick(t, x - side * 0.8 - 0.4, headY - 0.45, 0);
    renderer.render(scene, camera);
  }

  function stop() {
    running = false;
    renderer.setAnimationLoop(null);
    pet.visible = false;
    emotes.clear();
    emotes.tick(performance.now() / 1000, 0, 0, 0); // oublie la bulle : la prochaine refait son « pop »
    renderer.clear();
  }

  return {
    /** @param {number} [from] @param {string | null} [sorte]  une moquerie au hasard, ou une de REACTIONS */
    play(from = 1, sorte = null) {
      if (disposed || !pet.children.length) return false; // modèle pas encore chargé : on laisse passer
      side = from < 0 ? -1 : 1;
      kind = sorte ?? (Math.random() < 0.55 ? "laugh" : "wiggle");
      stay = REACTIONS[kind] ?? STAY;
      start = performance.now() / 1000;
      pet.visible = true;
      emotes.clear();
      const [bulle, quand, duree] = { laugh: ["haha", 0.8 * IN, STAY], quoi: ["question", IN + 1, 1.6], danse: ["note", IN, 2.2], tombe: [null] }[kind] ?? ["note", 0.8 * IN, STAY];
      attente = bulle && { bulle, a: start + quand, duree };
      if (!running) { running = true; renderer.setAnimationLoop(frame); }
      return true;
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      disposeScene(scene); // l'animal vient du cache partagé : il n'est pas libéré ici
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
