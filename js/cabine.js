// ============================================================
//  La cabine d'essayage de la boutique : son compagnon seul, en gros plan, qui essaie vêtements et bijoux.
//  createCabine(container, look, âge) → { porte(ids, slot), dispose }
//   - porte : la tenue à montrer ; slot : ce qu'on vient d'essayer, la vue s'en approche et il se tourne du bon côté ;
//   - glisser : le faire tourner. Un seul contexte WebGL (l'accueil est démonté pendant la boutique).
// ============================================================
import * as THREE from "three";
import { COMPAGNONS, tailleDe } from "./compagnons.js";
import { penderie } from "./garderobe.js";
import { animalPath, placeModel, disposeScene } from "./models3d.js";
import { rigAnimal } from "./rig.js";

// Où regarder selon l'emplacement : cap de l'animal, hauteur visée et part de l'animal dans le cadre (en hauteurs)
const VUES = {
  tete: [.4, .72, .78], yeux: [.25, .68, .74], oreilles: [.75, .72, .72], cou: [.35, .5, .82], corps: [.5, .45, 1], dos: [1.3, .5, 1.05],
  broche: [.45, .46, .74], pattes: [.55, .28, .84], queue: [1.9, .45, 1.05], tout: [.5, .5, 1.12],
};
const approche = (a, b, k) => a + (b - a) * k;

export function createCabine(container, look, age = 2 / 3) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // bloque ~1 s en ligne
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 3));
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9bcc0, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.75); sun.position.set(-3, 5, 5); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xe6f1ff, 1.2); rim.position.set(2, 2, -4); scene.add(rim);
  const pet = new THREE.Group(); scene.add(pet);
  const calme = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const H = tailleDe(look), species = COMPAGNONS[look].species;
  let rig = null, armoire = null, tenue = [], vue = VUES.tout, fini = false, content = 0;
  const etat = { cap: vue[0], h: vue[1], part: vue[2], main: 0 };

  const pret = placeModel(animalPath(species, look), { height: H }).then(async corps => {
    if (fini) return;
    rig = rigAnimal(corps, species, look);
    armoire = penderie(corps, rig, look);
    rig?.grandir(age);
    await armoire.porte(tenue).catch(() => {});
    if (!fini) pet.add(corps);
  });

  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  let doigt = null;
  const el = renderer.domElement; el.style.touchAction = "pan-y"; el.style.cursor = "grab";
  const pose = e => { doigt = e.clientX; el.setPointerCapture(e.pointerId); };
  const glisse = e => { if (doigt === null) return; etat.main += (e.clientX - doigt) * .012; doigt = e.clientX; };
  const leve = () => { doigt = null; };
  el.addEventListener("pointerdown", pose); el.addEventListener("pointermove", glisse); el.addEventListener("pointerup", leve); el.addEventListener("pointercancel", leve);

  let avant = performance.now();
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.1, (now - avant) / 1000), k = calme ? 1 : 1 - Math.exp(-5 * dt), t = now / 1000; avant = now;
    [etat.cap, etat.h, etat.part] = [approche(etat.cap, vue[0], k), approche(etat.h, vue[1], k), approche(etat.part, vue[2], k)];
    content = Math.max(0, content - dt);
    pet.rotation.y = etat.cap + etat.main;
    // Le cadre est large : c'est la hauteur qui décide du recul
    const d = etat.part * (vue === VUES.tout ? 1 : Math.max(1, rig?.emprise.tete ?? 1)) * H / 2 / Math.tan(camera.fov * Math.PI / 360) * Math.max(1, 1.05 / camera.aspect);
    camera.position.set(0, etat.h * H + d * .12, d + .3 * H); camera.lookAt(0, etat.h * H, 0);
    rig?.pose({ breath: calme ? 0 : .012 * Math.sin(t * 2), headYaw: calme ? 0 : .12 * Math.sin(t * .7), tail: calme ? 0 : .4 * Math.sin(t * 2.2), joie: content > 0 && !calme ? .55 : 0, headPitch: 0 });
    renderer.render(scene, camera);
  });

  return {
    /** Résolue quand l'animal porte la tenue demandée (utile aux captures). */
    /** @param {string[]} ids @param {string | null} [slot] */
    async porte(ids, slot = null) {
      tenue = ids; vue = VUES[slot] ?? VUES.tout; if (slot) { etat.main = 0; content = .9; }
      await pret; await armoire?.porte(ids);
    },
    dispose() {
      fini = true; ro.disconnect(); renderer.setAnimationLoop(null); armoire?.dispose();
      disposeScene(scene); renderer.dispose(); renderer.forceContextLoss(); el.remove();
    },
  };
}
