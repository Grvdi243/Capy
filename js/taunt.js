// ============================================================
//  L'animal de l'autre vient narguer pendant une leçon ratée, le mien féliciter toutes les 3 bonnes réponses
//  (pur spectacle, rien côté serveur). Un seul cadre 3D pour les deux.
//  Un petit cadre 3D transparent posé dans un coin de l'écran (src/components/Taunt.tsx) :
//  il arrive en courant depuis le bord, se moque, puis repart.
//  API : createTaunt(container, { autre, moi }) → { play(side, fete), dispose }
//  - side : -1 il arrive par la gauche, +1 par la droite (le bord de l'écran collé au cadre)
//  Deux moqueries tirées au hasard : « laugh » (assis, il se tord de rire, bulle HA HA) et
//  « wiggle » (il tourne le dos et remue le derrière en regardant par-dessus l'épaule).
//  La boucle de rendu ne tourne que pendant le passage (~3 s).
// ============================================================
import * as THREE from "three";
import { creerRendu } from "./rendu.js";
import { animalPath, placeModel, disposeScene, prepareProgrammes } from "./models3d.js";
import { lookDe } from "./compagnons.js";
import { penderie } from "./garderobe.js";
import { rigAnimal } from "./rig.js";
import { createEmotes } from "./emotes.js";

const HEIGHT = 1.3;    // taille de l'animal dans le cadre
const IN = 0.26;       // arrivée (s) : vive, la moquerie colle à l'erreur (Glady, 24/12/2026 : « il vient un peu trop tard »)
const STAY = 1.9;      // moquerie (s)
const FETE = 1.35;     // la fête de mon animal, plus courte : l'exercice suivant attend (s)
const OUT = 0.45;      // départ (s)
const FROM = 2.1;      // départ, hors du cadre (|x|)
const SPOT = 0.3;      // où il s'arrête, près du bord (|x|)
const ease = k => 1 - (1 - k) ** 3;
const smooth = k => k * k * (3 - 2 * k);

/**
 * @param {HTMLElement} container
 * @typedef {{ species: string, look?: string | null, tenue?: string[], age?: number }} Animal  tenue : ce qu'il porte (js/garde-robe.js) ; age : de 0 à 1 (js/croissance.js)
 * @param {{ autre?: Animal | null, moi?: Animal | null }} animaux  l'un ou l'autre peut manquer (seul, malade)
 */
export function createTaunt(container, { autre = null, moi = null }) {
  const renderer = creerRendu({ antialias: true, alpha: true });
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

  let disposed = false;
  const acteur = a => {
    if (!a) return null;
    const { species, look = null, tenue = [], age = 2 / 3 } = a;
    const ici = { pet: new THREE.Group(), rig: null, headY: HEIGHT };
    ici.pet.visible = false;
    scene.add(ici.pet);
    placeModel(animalPath(species, look), { height: HEIGHT }).then(body => {
      if (disposed) return;
      ici.rig = rigAnimal(body, species, look);
      if (ici.rig) penderie(body, ici.rig, lookDe(species, look)).porte(tenue).catch(() => {});
      ici.rig?.grandir(age);
      ici.headY = body.userData.box.max.y;
      ici.pet.add(body);
      // Prêt avant son premier passage : programmes, puis une image dessinée et effacée aussitôt (jamais affichée), qui
      // envoie ses textures à la carte graphique. Sinon il arrivait un tiers de seconde après l'erreur
      prepareProgrammes(renderer, ici.pet, camera, scene).then(() => {
        if (disposed || running) return;
        ici.pet.visible = true;
        renderer.render(scene, camera);
        ici.pet.visible = false;
        renderer.clear();
      }, () => {});
    });
    return ici;
  };
  const acteurs = { autre: acteur(autre), moi: acteur(moi) };
  let enScene = null; // celui qui passe

  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  let avant = 0, start = 0, side = 1, kind = "laugh", stay = STAY, running = false;

  function frame() {
    const { pet, rig, headY } = enScene;
    const t = performance.now() / 1000, e = t - start;
    if (e > IN + stay + OUT) { stop(); return; }
    const spot = side * SPOT, from = side * FROM;
    const facingIn = -side * Math.PI / 2;   // tourné vers le milieu du cadre (il court)
    const facingUs = -side * 0.35;          // face à nous, un peu vers le milieu de l'écran
    let x = spot, rotY = facingUs, rotZ = 0, y = 0;
    const p = { sit: 0, walk: 0, phase: e * 14, headYaw: 0, headPitch: 0, tail: 0, joie: 0 };

    if (e < IN) {                       // il arrive en courant
      const k = e / IN;
      x = calm ? spot : from + (spot - from) * ease(k);
      rotY = k < 0.7 ? facingIn : facingIn + (facingUs - facingIn) * smooth((k - 0.7) / 0.3);
      p.walk = calm ? 0 : 1 - k;
    } else if (e < IN + stay) {         // il se moque, ou fait la fête
      const m = e - IN, s = calm ? 0 : 1;
      if (kind === "fete") {
        y = s * Math.abs(Math.sin(m * 9.3)) * 0.2;               // trois bonds de joie, les yeux fermés
        rotZ = s * Math.sin(m * 9.3) * 0.09;
        p.joie = 1;
        p.headPitch = -0.16;
        p.tail = s * Math.sin(m * 20) * 0.8;
      } else if (kind === "laugh") {
        p.sit = Math.min(1, m / 0.25);
        y = s * Math.abs(Math.sin(m * 17)) * 0.07;               // secoué de rire
        rotZ = s * Math.sin(m * 8.5) * 0.08;
        p.headPitch = -0.3 + s * Math.sin(m * 17) * 0.14;        // tête renversée en arrière
        p.tail = s * Math.sin(m * 20) * 0.6;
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
    // La bulle à côté de la tête, vers le milieu (le cadre est bas) ; emotes.js la décale de +0.4 en x
    emotes.tick(t, x - side * 0.8 - 0.4, headY - 0.45, 0);
    renderer.render(scene, camera);
  }

  function stop() {
    running = false;
    renderer.setAnimationLoop(null);
    enScene.pet.visible = false;
    emotes.clear();
    emotes.tick(performance.now() / 1000, 0, 0, 0); // oublie la bulle : la prochaine refait son « pop »
    renderer.clear();
  }

  return {
    /** @param {number} [from]  le bord d'où il vient  @param {boolean} [fete]  le mien vient féliciter ; sinon l'autre se moque */
    play(from = 1, fete = false) {
      const qui = fete ? acteurs.moi : acteurs.autre;
      if (disposed || !qui?.pet.children.length) return false; // absent, ou modèle pas encore chargé : on laisse passer
      if (enScene) enScene.pet.visible = false;
      enScene = qui;
      side = from < 0 ? -1 : 1;
      kind = fete ? "fete" : Math.random() < 0.55 ? "laugh" : "wiggle";
      stay = fete ? FETE : STAY;
      start = performance.now() / 1000;
      qui.pet.visible = true;
      emotes.show(fete ? "star" : kind === "laugh" ? "haha" : "note", stay + IN * 0.4, start + IN * 0.8);
      if (!running) { running = true; renderer.setAnimationLoop(frame); }
      return true;
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      disposeScene(scene); // l'animal vient du cache partagé : il n'est pas libéré ici
      renderer.fermer();
      renderer.domElement.remove();
    },
  };
}
