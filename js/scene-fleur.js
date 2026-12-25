// ============================================================
//  Les deux animaux de la leçon, dans la fleur (src/components/Fleur.tsx) : le mien au centre, celui de l'autre qui passe se
//  moquer. Un seul cadre 3D transparent, du premier exercice à la fin de la leçon. Mouvements : js/mouvement.js.
//  Chacun est dessiné dans son propre carré, avec la caméra de la démo validée par Glady : même image où qu'il soit à l'écran.
//  createSceneFleur(container, { moi, autre }) → { pret, coeur, moque, appelle, place, calme, dispose }
//  Modèle absent, carte graphique en panne : tout répond, rien ne s'affiche ; la leçon continue sans animal.
// ============================================================
import * as THREE from "three";
import { creerRendu } from "./rendu.js";
import { lookDe, COMPAGNONS } from "./compagnons.js";
import { penderie } from "./garderobe.js";
import { animalPath, disposeScene, placeModel, prepareProgrammes } from "./models3d.js";
import { attitude, melange, passage, PASSAGE } from "./mouvement.js";
import { rigAnimal } from "./rig.js";

const FONDU = .13;      // d'une attitude à l'autre (s)
const REPOS = 1 / 30;   // au repos, 30 images par seconde suffisent ; en mouvement, 60
const VIF = 1 / 60;
const doux = k => k * k * (3 - 2 * k);
const tourne = (o, sens) => ({ ...o, cap: (o.cap ?? 0) * sens, z: (o.z ?? 0) * sens, p: { ...o.p, headYaw: (o.p.headYaw ?? 0) * sens, headRoll: (o.p.headRoll ?? 0) * sens } });

/**
 * @typedef {{ species: string, look?: string | null, tenue?: string[], age?: number, malade?: boolean }} Animal
 * @param {HTMLElement} container  il donne sa taille au cadre
 * @param {{ moi?: Animal | null, autre?: Animal | null }} animaux
 */
export function createSceneFleur(container, { moi = null, autre = null }) {
  let rendu;
  try { rendu = creerRendu({ antialias: true, alpha: true }); }
  catch (e) { console.warn("fleur : pas de 3D", e); return { pret: Promise.resolve(false), coeur() {}, moque: () => null, appelle: () => Promise.resolve(false), place() {}, calme() {}, dispose() {} }; }
  rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  rendu.setClearColor(0x000000, 0);
  rendu.autoClear = false;
  rendu.debug.checkShaderErrors = import.meta.env.DEV;
  container.appendChild(rendu.domElement);
  const calme = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  let fini = false, h = 0, derniere = 0;
  let force = 0; // jusqu'à quand dessiner, mouvements réduits (les yeux et les oreilles finissent leur geste)

  function acteur(a) {
    const { species, tenue = [], age = 2 / 3 } = a, look = lookDe(species, a.look), H = COMPAGNONS[look].tall;
    const scene = new THREE.Scene(), groupe = new THREE.Group(), camera = new THREE.PerspectiveCamera(24, 1, .1, 50);
    const soleil = new THREE.DirectionalLight(0xffffff, 1.75); soleil.position.set(-3, 5, 5);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9bcc0, 1.55), soleil, groupe);
    const ici = { a, rig: null, visible: false, x: 0, y: 0, taille: 0, sens: 1, robe: null, scene };
    let haut = H;
    ici.pret = placeModel(animalPath(species, look), { height: H }).then(async corps => {
      if (fini) return false;
      const rig = rigAnimal(corps, species, look);
      haut = corps.userData.box.max.y;
      camera.position.set(0, haut * .8, haut * 3.35); camera.lookAt(0, haut * .6, 0);
      if (rig) { ici.robe = penderie(corps, rig, look); await ici.robe.porte(tenue).catch(() => {}); }
      if (fini) return false;
      rig?.grandir(age);
      groupe.add(corps);
      await prepareProgrammes(rendu, groupe, camera, scene).catch(() => {});
      if (fini) return false;
      ici.rig = rig; reveille();
      return Boolean(rig);
    }).catch(e => { console.warn("fleur : animal absent", e); return false; });
    /** Le pose, et le dessine dans son carré : pieds à (x, y), gros : il sort de la fleur quand il se vexe. */
    ici.dessine = o => {
      const e = o.e ?? 1, t = ici.taille, g = o.gros ?? 1;
      groupe.position.y = (o.y ?? 0) * haut; groupe.rotation.set(0, o.cap ?? 0, o.z ?? 0); groupe.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e));
      ici.rig.pose({ ...o.p, fache: o.fache ?? 0 });
      const bas = ici.y - descente - .015 * t + .04 * t * g; // grossit autour de ses pieds
      rendu.setViewport(ici.x - t * g / 2, h - bas, t * g, t * g);
      rendu.clearDepth(); rendu.render(scene, camera);
    };
    return ici;
  }
  const mien = moi && acteur(moi);
  let sien = null; // chargé après le premier exercice (appelle) : l'arrivée ne l'attend pas
  let siege = { y: 0, taille: 0 };
  let descente = 0, posee = 0; // le cadre 3D suit la fleur quand elle passe en bas (px) ; déplacé en dessinant, jamais avant

  // ----- Le mien : une attitude, qui se fond dans la suivante -----
  let action = attitude("repos"), nom = "", suite = "repos", debut = 0, fondu = -1, avant = null, pose = null;
  const ferme = moi && /^lemur/.test(lookDe(moi.species, moi.look)) ? .2 : .38; // les grands yeux du lémur se ferment moins
  function coeur(n, ensuite = "repos", sens = mien?.sens ?? 1) {
    if (!mien) return;
    if (moi.malade) n = ensuite = "couche";
    if (calme && attitude(n).duree !== Infinity) n = ensuite; // mouvements réduits : ni saut ni colère
    if (n === nom && attitude(n).duree === Infinity && sens === mien.sens) { suite = ensuite; return; }
    avant = pose; fondu = debut = performance.now() / 1000; nom = n; suite = ensuite; mien.sens = sens; action = attitude(n, { ferme });
    reveille();
  }

  // ----- L'autre : il entre, se moque, repart -----
  let passe = null; // { debut, cote, pose, x(t), fin() }
  /** Il vient se moquer du côté donné (-1 gauche, 1 droite) ; dos : il remue le derrière. null : il n'est pas là. */
  function moque(cote = 1, dos = false) {
    if (!sien?.rig || fini) return null;
    passe?.fin();
    const F = passage(dos), film = attitude(dos ? "dos" : "rire");
    sien.sens = -cote;
    return new Promise(ok => { passe = { debut: performance.now() / 1000, cote, x: t => (calme ? 0 : F(t).x), pose: t => film.pose(calme ? .8 : t), fin: ok }; reveille(); });
  }
  function dessineAutre(t) {
    const s = t - passe.debut, L = container.clientWidth;
    if (s >= PASSAGE) { const { fin } = passe; passe = null; fin(); return; }
    sien.y = siege.y; sien.taille = siege.taille;
    sien.x = L / 2 + passe.cote * (L * .335 + (L / 2 + siege.taille / 2 - L * .335) * passe.x(s));
    sien.dessine(tourne(passe.pose(s), sien.sens));
  }

  function reveille() { force = performance.now() / 1000 + 1; if (!fini && !document.hidden) rendu.setAnimationLoop(image); }
  function image() {
    const t = performance.now() / 1000, bouge = passe || t - fondu < .4 || action.duree !== Infinity;
    if (t - derniere < (bouge ? VIF : REPOS) - .004) return; // un écran à 120 images par seconde n'en demande pas plus
    derniere = t;
    if (!h) return;
    if (t - debut >= action.duree) coeur(suite, suite);
    if (descente !== posee) { posee = descente; container.style.translate = `0 ${posee}px`; }
    rendu.clear();
    if (mien?.rig && mien.taille) {
      const cible = tourne(action.pose(calme ? 0 : t - debut), mien.sens), k = (t - fondu) / FONDU;
      pose = avant && k < 1 ? melange(avant, cible, doux(Math.max(0, k))) : cible;
      mien.dessine(pose);
    }
    if (passe) dessineAutre(t);
    if (calme && !passe && t > force) rendu.setAnimationLoop(null);
  }

  coeur("repos");
  const mesure = () => { const l = container.clientWidth; h = container.clientHeight; if (l && h) { rendu.setSize(l, h, false); reveille(); } };
  const ro = new ResizeObserver(mesure); ro.observe(container); mesure();
  // En arrière-plan : plus une image, et l'horloge des attitudes ne saute pas au retour
  const visible = () => { if (document.hidden) rendu.setAnimationLoop(null); else { passe?.fin(); passe = null; reveille(); } };
  document.addEventListener("visibilitychange", visible);

  return {
    /** Vrai quand le mien est prêt ; faux s'il n'arrivera pas. */
    pret: mien?.pret ?? Promise.resolve(false),
    coeur, moque,
    /** Charge l'animal de l'autre. */
    appelle: () => (sien ??= autre && !fini ? acteur(autre) : null)?.pret ?? Promise.resolve(false),
    /** @param {{ x: number, y: number, taille: number, autre?: { y: number, taille: number }, bas?: number }} ou
     *  Pieds du mien (px, dans le cadre) et sa taille ; autre : où se pose celui qui passe ; bas : de combien le cadre descend. */
    place({ x, y, taille, autre: a, bas = 0 }) { descente = bas; if (mien) Object.assign(mien, { x, y, taille }); if (a) siege = a; reveille(); },
    /** Il oublie sa colère. */
    calme() { if (nom === "vexe") coeur("repos", "repos", 1); },
    dispose() {
      if (fini) return;
      fini = true; passe?.fin(); passe = null;
      document.removeEventListener("visibilitychange", visible); ro.disconnect(); rendu.setAnimationLoop(null);
      for (const x of [mien, sien]) if (x) { x.robe?.dispose(); disposeScene(x.scene); } // les modèles viennent du cache partagé
      rendu.fermer(); rendu.domElement.remove();
    },
  };
}
