// ============================================================
//  Un animal 3D dans son lieu de vie (construit en code, js/rooms.js : il remplit tout le cadre),
//  avec ses jouets (modèles GLB, js/models3d.js).
//  API : createAnimal(container, { species, onStroke, shiftUp, toys, zoom })
//        → { setMood, setAge, grandis, setSpecies, setToys, setDecor, eat, call, guetter, moteur, setUrgency, setIllness, setEditing, rotateSelected, setPaused, dispose }
//  Déco possédée (option decor, ids de js/catalog.js) : posée à sa place (choisie, sinon spot du catalogue), l'animal
//  en fait le tour ; il va dormir dans son panier (use: "bed") et manger à sa gamelle (use: "bowl").
//  Repas (eat) : à la gamelle s'il en a une, sinon une portion tombe par terre devant lui
//  (croquettes ; fruits et légumes pour le capybara, js/food.js) ; il mange tête baissée en mâchant.
//  Aménager (setEditing) : la vue recule sur toute la pièce ; on maintient un objet de déco et on le
//  glisse (rond vert : place libre, rouge : il chevauche un autre objet et revient à sa place) ;
//  rotateSelected le tourne d'un huitième de tour. Chaque pose est envoyée par onMove(id, x, z, rot).
//  Vue agrandie (zoom > 1) et Aménager : un doigt à côté de l'animal et des objets fait glisser la
//  pièce, deux doigts (ou la molette) rapprochent / reculent la caméra.
//  Option roam : onAway distingue la promenade (away) du rappel hors champ (canCall).
//  Jouets : seulement ceux qu'on possède (achetés à la boutique, js/catalog.js), au plus 4.
//  Le modèle est articulé en code (js/rig.js) : il bouge ses pattes en marchant, s'assoit,
//  se couche (aussi quand on le caresse longtemps), dort en boule, tourne la tête, remue la queue.
//  Il se balade dans sa pièce, se couche, renifle, regarde
//  autour de lui et va jouer avec ses jouets (choix dans js/behavior.js, selon son humeur).
//  Toucher l'animal : il se relève et se tourne vers nous. Toucher un jouet : il va jouer avec.
//  Tenir un petit jouet (FETCH), le glisser et le lâcher : il est lancé ; l'animal court le
//  chercher, le prend dans sa gueule et le rapporte devant nous (physique : js/fetch.js).
//  Expressions : bulles d'émotion au-dessus de la tête (js/emotes.js) et mouvements « dessin animé »
//  (se tasser avant de sauter, s'étirer en l'air, s'écraser à l'atterrissage, tête penchée).
//  Urgences (setUrgency, js/urgences.js, migration 013) : « rain » = averse sur la berge ; l'animal
//  frissonne sous la pluie (il revient s'il était parti) ; toucher le palmier (rond qui pulse au pied) :
//  il court s'abriter dessous et s'ébroue, puis onDone() prévient l'écran (qui règle l'urgence côté
//  serveur) ; il reste à l'abri tant que la pluie dure. « curtain » = le chat coincé en haut du rideau du
//  salon (PERCH) : on glisse le coussin (fourni) sous lui, il saute dessus, puis onDone().
//  « wasps » = des guêpes tournent autour du chien : on les tape une par une (js/urgences.js
//  createWasps) ; la dernière partie, il est soulagé, puis onDone().
//  Maladie (setIllness, js/illness.js, migration 024) : malade, il se couche, gémit quand on le caresse
//  (pas de cœurs), ne joue plus (il regarde le jouet), ne part plus se promener (déjà parti, il rentre), marche lentement ; les signes
//  (joues rouges de la fièvre) sont accrochés à sa tête. Avec onCure (son animal) : l'outil du soin attend
//  en bas du cadre ; glissé jusqu'au rond tomate sur sa tête, onCure(). Guéri : il s'ébroue et saute de joie.
//  Chez l'autre (stranger) : on regarde seulement, mais on peut lui lancer son jouet ; il le
//  rapporte… ou pas (strangerFetch de js/behavior.js : rapporter, garder, narguer, bouder).
//  Caméra cachée (options cachee, onCamera, onVise ; js/cameras.js) : on le voit d'en haut, depuis un coin ; un doigt posé
//  à côté de lui tourne la caméra. Espionner seulement.
//  Coups de folie (options folies : "chez" | "espion", onFolie(nom, phase) ; js/folies.js) : rares moments absurdes,
//  quelle que soit son humeur (endormi, il est réveillé) ; une fois lancé, rien ne l'arrête, pas même le toucher :
//  ce qu'on demande à la scène entre-temps attend la fin (plusTard). folie(nom) en lance un (aperçus).
//  Espèces : "capybara", "chat", "chien"
// ============================================================
import * as THREE from "three";
import { creerRendu } from "./rendu.js";
import { TOYS, animalPath, canFetch, decoPath, isToyOf, toyPath, placeModel, cloneModel, groundAt, disposeScene, prepareProgrammes } from "./models3d.js";
import { accorde, penderie } from "./garderobe.js";
import { PLATS, platPath } from "./plats.js";
import { CATALOG, DECOR_AREA, decorPosition } from "./catalog.js";
import { BACK_Z, backLimit, contactShadow, createRoom, lampGlow } from "./rooms.js";
import { stepThrown, throwVelocity, THROW_BOUNDS } from "./fetch.js";
import { createFoodPile, disposeFood } from "./food.js";
import { petInFrame, rigAnimal, ROLL } from "./rig.js";
import { auDessus, decalage, margesDe } from "./marges.js";
import { etapeDe, tailleA } from "./croissance.js";
import { COMPAGNONS, animalDe, lookDe, mangeFruits, tailleDe } from "./compagnons.js";
import { moodOf } from "./ambiances.js";
import { creerCameras, placeDe } from "./cameras.js";
import { cadre, creerFinesse, finesseRetenue, retenirFinesse } from "./finesse.js";
import { buildWalkMap, chooseAction, clearPath, durationOf, energyRate, findRoute, headingTo, isNight, pickTarget, planExcursion, planStroll, shortestAngle, sleepChance, spotNear, strangerFetch, strangerReaction, walkSpeed } from "./behavior.js";
import { bodyCircles, bounceOff, distanceTo, freeSpot, overlap, pushBody, pushCircle } from "./collisions.js";
import { PREMIER_PLAN, autour, coteDe } from "./objets.js";
import { createFootprints } from "./empreintes.js";
import { createBazar } from "./bazar.js";
import { createEmotes } from "./emotes.js";
import { playSfx } from "./sfx.js";
import { CUSHION_TOP, createCushion, createRain, createWasps } from "./urgences.js";
import { createCureTool, createIllnessLook } from "./illness.js";
import { cEstLHeure, dansCombien, creerFolies, dernier, note, ouvre, tireFolie } from "./folies.js";
import { createPrey, greetKind, huntBouts, OFFER_WAIT, PEP_SECONDS, planZoom } from "./envies.js";

export const SPECIES = {
  capybara: { fr: "Capybara", es: "Capibara" },
  chat:     { fr: "Chat",     es: "Gato" },
  chien:    { fr: "Chien",    es: "Perro" },
};

// Demi-largeur (unités 3D) à garder visible autour de l'animal (la pièce est plus grande :
// la caméra le suit doucement sur les côtés, jusqu'à CAM_FOLLOW)
const FIT_HALF_WIDTH = 3.68;
// Demi-hauteur à garder visible : dans un cadre bas (petit iPhone), on recule aussi
const FIT_HALF_HEIGHT = 3.18;
const CAM_FOLLOW = 7;      // écart maximal de la caméra par rapport au centre
const WALK_RADIUS = 9.7;     // zone de balade (bornée devant et au fond)
const WALK_FRONT = 4.2;
const ANIMAL_HEIGHT = 1.7;   // taille adulte (× croissance)
const CARRY_SCALE = 0.7;     // un jouet rapporté est un peu réduit dans la gueule

// Le bout du museau au repos (repère du modèle) : le point le plus en avant, parmi ceux du haut du
// corps (la tête), et sa hauteur. C'est là qu'il tient un jouet.
function snoutOf(model, tall) {
  model.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const v = new THREE.Vector3();
  let best = null;
  model.traverse(o => {
    if (!o.isMesh) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      if (v.y > tall * 0.3 && (!best || v.z > best.z)) best = { y: v.y, z: v.z };
    }
  });
  return best;
}

// ---------- Encombrements pour les collisions (js/collisions.js), mesurés sur les modèles ----------
const OVERHEAD = 2.15;       // au-dessus, l'animal passe dessous (toile du parasol, branches)
function eachVertex(group, visit) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  group.traverse(o => {
    if (!o.isMesh || o.userData.pelage) return; // la fourrure (js/pelage.js) n'est pas le corps
    m.multiplyMatrices(inv, o.matrixWorld);
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) visit(v.fromBufferAttribute(pos, i).applyMatrix4(m));
  });
}
// Le corps adulte : du centre au museau, du centre à l'arrière, demi-largeur du ventre et des pattes
function bodyOf(model, tall) {
  let r = 0;
  eachVertex(model, v => { if (v.y > tall * 0.15 && v.y < tall * 0.5) r = Math.max(r, Math.abs(v.x)); });
  const { min, max } = model.userData.box;
  return { front: max.z, back: -min.z, r };
}
// L'emprise d'un meuble (son repère) : low, ce qui gêne l'animal ; high, ce qui passe au-dessus de lui
const SHAPES = new Map();
function shapeOf(id, obj) {
  if (SHAPES.has(id)) return SHAPES.get(id);
  const low = new THREE.Box3(), high = new THREE.Box3();
  eachVertex(obj, v => (v.y < OVERHEAD ? low : high).expandByPoint(v));
  const shape = { low, high: high.isEmpty() ? null : high };
  SHAPES.set(id, shape);
  return shape;
}
// La même, posée dans la pièce : rectangle de js/collisions.js
function placed(box, x, z, rot) {
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, c = Math.cos(rot), n = Math.sin(rot);
  return { x: x + cx * c + cz * n, z: z + cz * c - cx * n, hx: (box.max.x - box.min.x) / 2, hz: (box.max.z - box.min.z) / 2, rot };
}

const TOY_HEIGHT = 0.55;
const toyBox = new THREE.Box3(); // le jouet en vol, pour qu'il ne passe pas sous le sol
const FACING = 0.45;         // l'animal regarde la caméra de trois quarts
const PET_Z = 0.45;
const PILE_SCALE = 1.5;      // portion posée par terre : bien visible          // un peu en avant du centre : l'animal au premier plan

// Place des jouets dans la pièce (x, z, rotation), devant et sur les côtés de l'animal, dans l'ordre d'achat
const TOY_SPOTS = [
  [-1.93, 1.3, 0.6], [1.98, 1.0, -0.5], [-0.9, -1.6, -0.2], [1.2, -1.9, 0.9],
  [-2.9, 2.3, 0.3], [2.9, 2.2, -0.4], [-3.3, 0.1, 0.8], [3.3, -0.3, -0.7], [0.4, 2.7, 0.2], // jouets du compagnon
];

const lerp = (a, b, t) => a + (b - a) * t;

// Mémoire de l'animal d'un cadre à l'autre (accueil ↔ agrandi, retour de la boutique ou d'une leçon) :
// option memory = clé ; au démontage on garde où il est et ce qu'il fait, le cadre suivant reprend là.
// Au-delà de MEMORY_FRESH secondes, il garde seulement sa place et son cap (l'activité est oubliée).
const MEMORY = new Map();
const MEMORY_FRESH = 5 * 60;
// Malade, il gémit en levant la tête à l'ouverture du cadre ; pas à chaque aller-retour accueil ↔ agrandi
const MOANED = new Map(); // clé de mémoire → dernière fois (s)
const GREETED = new Map(); // clé de mémoire → son dernier bonjour (s) : pas deux à moins de 5 min (js/envies.js)
const MOAN_AGAIN = 120;

// La scène de son propre animal survit au changement d'écran (accueil, agrandi, boutique, leçon) : la refaire
// prenait 1 à 5 s à chaque fois. Une seule est gardée, libérée si une autre scène en a besoin (Espionner, duel…).
let gardee = null; // { cle, animal, fin }
const GARDE = 10 * 60_000;
export function libererScene() {
  if (!gardee) return;
  clearTimeout(gardee.fin);
  const { animal } = gardee;
  gardee = null;
  animal.liberer();
}
/**
 * @param {HTMLElement} container
 * @param {{ species?: string, look?: string | null, salon?: string | null, onStroke?: (x: number, y: number) => void, shiftUp?: number, toys?: string[], zoom?: number,
 *           age?: number, tenue?: string[], decor?: { id: string, x?: number | null, z?: number | null, rot?: number | null }[],
 *           roam?: boolean | "manual", onAway?: (state: {away: boolean, canCall: boolean}) => void, stranger?: boolean, memory?: string, nightAt?: () => boolean,
 *           marges?: { haut: number, bas: number, cotes: number } | null, folies?: 'chez' | 'espion' | null, onFolie?: (nom: string, phase: string) => void,
 *           cachee?: boolean, onCamera?: (e: { type: 'prete' | 'coupe' | 'vue', nom?: string }) => void, onVise?: (v: { x: number, y: number, taille: number } | null) => void,
 *           plongee?: boolean }} [options]
 * plongee : l'arrivée dans l'app (Splash.tsx) : la caméra attend du ciel, puis plonge quand on appelle plonger().
 * age : de 0 (bébé) à 1 (adulte), js/croissance.js ; par défaut le modèle d'origine. Ensuite : grandis (sous nos yeux) ou setAge.
 * marges : la place que l'écran prend par-dessus la scène (js/marges.js) ; changée en direct par setMarges.
 * cachee : vu par la caméra cachée (js/cameras.js) ; onVise : où il est dans le cadre, à chaque image.
 * tenue : ce qu'il porte (ids de js/garde-robe.js) ; changée en direct par setTenue.
 * stranger : c'est l'animal de l'autre (Espionner) ; le toucher, c'est être un inconnu pour lui.
 * memory : clé de sa mémoire (MEMORY) : il reprend ce qu'il faisait dans le cadre précédent.
 */
export function createAnimal(container, options = {}) {
  const cle = options.memory && `${options.memory}:${options.species}:${lookDe(options.species, options.look)}:${Boolean(options.stranger)}`;
  if (cle && gardee?.cle === cle) {
    const { animal, fin } = gardee;
    clearTimeout(fin);
    gardee = null;
    animal.reprendre(container, options);
    return animal;
  }
  libererScene();
  const animal = construire(container, options);
  if (import.meta.env.DEV) window.__scene.inspect = () => animal.inspect(); // essais : où est le flacon, le coussin…
  animal.dispose = () => {
    if (!cle || !animal.ranger()) { animal.liberer(); return; }
    libererScene();
    gardee = { cle, animal, fin: setTimeout(libererScene, GARDE) };
  };
  return animal;
}
function construire(container, { marges = null, species = "capybara", look = null, age = 2 / 3, salon = null, onStroke, shiftUp = 0, toys: toyNames = [], decor: decorList = [], tenue = [], zoom = 1, roam = false, onAway, stranger = false, memory = null, nightAt = isNight, folies = null, onFolie, cachee = false, onCamera, onVise, plongee = false } = {}) {
  // ---------- Scène ----------
  const renderer = creerRendu({ antialias: true, alpha: true });
  let place = cadre(container.clientWidth, container.clientHeight), finesse = creerFinesse(window.devicePixelRatio, finesseRetenue(place));
  renderer.setPixelRatio(finesse.valeur);
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // en ligne, cette vérification bloquait l'app ~1 s
  renderer.domElement.style.opacity = "0"; // montrée quand tout est prêt (montrer)
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const FOV = 32; // vue de face ; au coin, la caméra cachée ouvre plus large
  const camera = new THREE.PerspectiveCamera(FOV, 1, .9, 220);
  camera.userData.marges = marges;
  // Vue à hauteur de l'animal (15°), puis plongée progressive pour aménager.
  scene.fog = new THREE.Fog(0xd3e7ee, 20, 85);
  const target = new THREE.Vector3(0, 0.55, 0);
  const viewDir = new THREE.Vector3(0, 2.00, 7.5).normalize();

  const ambient = new THREE.HemisphereLight(0xffffff, 0xb9bcc0, 1.55);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffffff, 1.65);
  sun.position.set(-10, 12.5, 10);
  scene.add(sun);
  // Ombres portées de l'animal, des jouets et des meubles. Le sol, les galets et les murs les reçoivent
  // (receiveShadow dans js/rooms.js).
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 36 });
  sun.shadow.bias = -.0006;
  sun.shadow.normalBias = .025;
  renderer.shadowMap.autoUpdate = false; // refaites quand quelque chose bouge (ombrer), pas à chaque image
  const casts = obj => { obj.traverse(o => { if (o.isMesh && !o.userData.pelage && !o.material.transparent) o.castShadow = true; }); return obj; };
  const rim = new THREE.DirectionalLight(0xe6f1ff, 1.35);
  rim.position.set(2, 2, -5);
  scene.add(rim);

  let night = false, nextLightCheck = 0, haze = [7, 65];
  function lightRoom(dark) {
    night = dark;
    const mood = moodOf(shownSpecies, dark);
    ambient.color.setHex(mood.ambient);
    ambient.groundColor.setHex(mood.ground);
    sun.color.setHex(mood.sun);
    sun.intensity = mood.power;
    rim.color.setHex(mood.rim);
    scene.fog.color.setHex(mood.fog);
    haze = mood.haze;
    habitat.userData.setNight(dark);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 2.35),
    new THREE.MeshBasicMaterial({ map: contactShadow(), transparent: true, opacity: 0.39, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 3;
  scene.add(shadow);
  const glow = lampGlow();
  glow.visible = false;
  scene.add(glow);
  const emotes = createEmotes(scene);

  // ---------- Contenu : lieu de vie, animal, jouets (chargés à part, affichés dès qu'ils sont prêts) ----------
  const world = new THREE.Group(); // tout ce qui dépend de l'espèce
  scene.add(world);
  let pet = null;        // groupe de l'animal (pivot aux pattes)
  let floorY = 0;        // hauteur du sol sous l'animal
  let toys = [];         // { obj, baseY, hopAt, spin }
  let walkMap = null;    // où il peut marcher (js/behavior.js)
  let ready = false;     // attendre les obstacles avant de planifier une excursion
  let rig = null;        // squelette de l'animal (js/rig.js)
  let dressing = null;   // ce qu'il porte (js/garderobe.js)
  let footprints = null;
  let tall = ANIMAL_HEIGHT; // sa hauteur adulte (un phoque est bien plus bas qu'un chat)
  let petModel = null;   // le modèle articulé (son échelle sert à relever l'animal : rig.lift)
  const mouth = new THREE.Vector3(); // position du museau dans le repère de la tête
  let habitat = null;    // lieu de vie affiché
  let shownSpecies = null;
  let decor = [];        // { id, obj, box, use, solid } : la déco posée
  let solids = [];       // ce qui arrête l'animal et les jouets : rectangles { x, z, hx, hz, rot, top, d }
  let nooks = [];        // recoins derrière les meubles du fond, fermés aux jouets
  let adult = null;      // corps adulte (bodyOf)
  let inside = null;     // le couchage où il est : pas de collision avec lui tant qu'il n'en est pas sorti
  let mapStale = 0;      // un jouet poussé a changé de place : refaire la carte à ce moment-là
  const bodyAt = (g, e = rig?.emprise ?? { front: 1, back: 1, r: 1 }) => ({ front: adult.front * g * e.front, back: adult.back * g * e.back, r: adult.r * g * e.r });
  let loadId = 0, toyLoadId = 0, decorLoadId = 0;

  const voix = () => animalDe({ species: shownSpecies, look });
  // Il parle (setParle, src/components/Parole.tsx) : une seule voix, une seule bulle. Ses cris et ses bulles d'émotion se taisent
  let parle = false, criAt = -Infinity, toucheAt = -Infinity;
  const crie = (id, o) => { if (parle) return; if (playSfx(id, o)) criAt = clock.elapsedTime; };
  // La rencontre du premier jour (src/lib/useRencontre.ts) : il attend, dans cette pose, ce qu'on va faire. Rien ne le distrait :
  // ni promenade, ni envie, ni coup de folie, ni la vue qu'on déplace
  let rencontre = null; // "dort", "ecoute", "faim" (il regarde par terre, puis nous), "couche" ; null : sa vie normale
  const poseDe = t => ({ kind: rencontre === "dort" || rencontre === "couche" ? "lie" : "attention", sleep: rencontre === "dort", cherche: rencontre === "faim", start: t, until: Infinity, emoted: true, pose: true });
  let demande = null;
  async function setSpecies(name, wanted = look) {
    const sp = TOYS[name] ? name : "capybara";
    wanted = lookDe(sp, wanted);
    if (demande === `${sp}:${wanted}`) return; // déjà là, ou en route
    demande = `${sp}:${wanted}`;
    const id = ++loadId;
    ready = false;
    const height = tailleDe(wanted);
    const animal = await placeModel(animalPath(sp, wanted), { height }).catch(e => { if (id === loadId) demande = null; throw e; });
    const animalRig = rigAnimal(animal, sp, wanted);
    const armoire = animalRig ? penderie(animal, animalRig, wanted) : null;
    await armoire?.porte(tenue).catch(() => {}); // il arrive habillé ; un vêtement qui ne se charge pas ne le bloque pas
    if (id !== loadId) return; // une autre espèce a été demandée entre-temps
    clearBazar();
    pile = null;               // libérée avec le reste de la pièce
    disposeScene(world);       // l'ancienne pièce (géométries, matériaux) ; les textures sont partagées
    world.clear();
    const hab = createRoom(sp);
    hab.userData.setSalon(salon);
    toys = [];
    decor = [];
    inside = null;
    habitat = hab;
    shownSpecies = sp;
    connus = decouverte = null; // une autre pièce : rien n'y est « nouveau »
    away = false;
    hungryOnReturn = false;
    world.add(habitat);
    lightRoom(nightAt());
    floorY = groundAt(habitat, 0, PET_Z);
    prey = hab.userData.proie && !calm ? createPrey({ bounds: { minX: -3, maxX: 3, minZ: backLimit(sp) + 0.6, maxZ: 1 }, floor: floorY, obstacles: () => solids }) : null;
    if (prey) hab.userData.proie.pilote = true;
    pet = new THREE.Group();
    pet.add(animal);
    rig = animalRig;
    dressing = armoire;
    dressing?.porte(tenue).catch(() => {}); // changée pendant le chargement
    petModel = animal;
    look = wanted;
    tall = height;
    adult = bodyOf(animal, tall);
    footprints = sp === "capybara" && !calm && COMPAGNONS[wanted].corps === "oiseau" ? createFootprints(world, floorY, animal.userData.box, backLimit(sp)) : null;
    illLook = null;            // l'ancien est parti avec l'ancienne pièce
    attachLook();
    const tip = snoutOf(animal, tall);
    mouth.set(0, tip?.y ?? .5, tip?.z ?? .9);
    if (rig) rig.head.worldToLocal(animal.localToWorld(mouth));
    rig?.grandir(age); // après les mesures : elles sont prises sur le modèle d'origine, la tête les met à l'échelle
    pet.position.set(0, floorY, PET_Z);
    pet.rotation.y = FACING;
    pet.rotation.order = "YXZ"; // cap, puis inclinaison propre (accroché au rideau), puis roulis
    world.add(casts(pet));
    buildShelter(hab.userData.shelter);
    perch = hab.userData.perch ?? null;
    cushion = null; // libéré avec l'ancienne pièce
    syncCushion();
    shadow.position.set(0, floorY + 0.02, PET_Z);
    buildMap();
    act = rencontre ? poseDe(clock.getElapsedTime()) : { kind: "idle", until: clock.getElapsedTime() + 1.5 };
    if (rencontre === "dort") lying = sleeping = 1; // endormi avant qu'on arrive
    saved = false;
    await Promise.all([placeToys(), placeDecor()]);
    // Tout est chargé (jouets et déco compris) : il reprend ce qu'il faisait dans le cadre précédent
    if (id !== loadId) return;
    ready = true;
    if (pending) restore(pending);
    await hab.userData.prete;
    if (id === loadId) await montrer(id);
  }
  // Tout est chargé : la carte graphique prépare ses programmes et ses images sans bloquer l'app, puis la pièce
  // apparaît d'un seul coup (avant : morceau par morceau, un blocage à chaque fois).
  let montree = false;
  async function montrer(id) {
    if (!montree) {
      const dodo = () => new Promise(suite => setTimeout(suite));
      await prepareProgrammes(renderer, scene, camera);
      if (id !== loadId) return;
      const images = new Set();
      scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) for (const k in m) if (m[k]?.isTexture && m[k].image) images.add(m[k]); });
      let debut = performance.now();
      for (const image of images) {
        if (id !== loadId) return;
        renderer.initTexture(image);
        if (performance.now() - debut > 8) { await dodo(); debut = performance.now(); }
      }
      if (id !== loadId) return;
    }
    montree = true;
    ombres = 0;
    renderer.domElement.style.transition = "opacity .3s ease-out";
    renderer.domElement.style.opacity = "1";
    if (plongeeAttendue) { // l'arrivée : la caméra attend tout là-haut que l'ouverture s'efface (plonger) ; une seule
      dive = 1;            // image, puis la scène se fige : pendant que le mot fonce, l'ouverture a besoin de toutes les images
      loop(); renderer.setAnimationLoop(null); gele = true;
    }
    onCamera?.({ type: "prete" });
  }
  // L'ouverture s'est effacée avant que la pièce soit prête (limite de l'app) : pas de plongée, et jamais de scène figée
  let gele = false, plongeeAttendue = plongee;
  // L'arrivée (Splash.tsx, src/lib/arrivee.ts) : la plongée. dive = 1 : vue du ciel, très haut et loin ; 0 : le cadrage normal.
  const DIVE_S = 1.0, DIVE_ATTENTE = .05, DIVE_ELEV = 1.0, DIVE_LOIN = 3.6, DIVE_LOIN_SALON = 1.9; // DIVE_LOIN : la distance de départ (× la normale)
  let dive = 0, diveFrom = null;
  function plongeeTick(t) {
    if (diveFrom === null) return;
    const p = clamp((t - diveFrom) / DIVE_S, 0, 1);
    const q = p * p * (3 - 2 * p);              // un départ doux : la caméra se lance
    dive = Math.pow(1 - q, 1.9);                // puis un atterrissage de plus en plus lent
    if (p >= 1) { dive = 0; diveFrom = null; }
  }

  const massifs = () => PREMIER_PLAN[shownSpecies] ?? []; // le lieu n'est pas encore choisi : rien
  // Distance au meuble (ou au palmier) le plus proche
  const gapAt = (x, z, except = null) => solids.reduce((low, s) => s.d && s.d === except ? low : Math.min(low, distanceTo(s, x, z)), 99);
  // Carte des endroits où passer (sa largeur) et, parmi eux, de ceux où s'arrêter (roomy : il peut s'y
  // tourner dans tous les sens). Les jouets posés et la déco sont contournés.
  function buildMap() {
    if (!habitat || !adult) return;
    mapStale = 0;
    solids = decor.filter(d => d.use !== "floor").map(d => ({ ...d.solid, top: d.box.max.y, d }));
    if (shelter) solids.push({ x: shelter.x, z: shelter.z, hx: shelter.r * 0.8, hz: shelter.r * 0.8, rot: 0, top: 9 });
    solids.push(...massifs().map(m => ({ ...m, top: floorY + m.top })));
    const body = bodyAt(growth), half = Math.max(body.front, body.back), room = shownSpecies === "chat";
    const lying = toys.filter(o => !o.flying && !o.carried && held?.toy !== o).map(o => ({ x: o.obj.position.x, z: o.obj.position.z, r: o.r }));
    // Les trois sols de jeu sont plans. Éviter un lancer de rayon pour chaque case.
    const far = shownSpecies === "chien" ? -7.5 : BACK_Z + 1;
    walkMap = buildWalkMap(() => floorY, {
      floor: floorY, radius: WALK_RADIUS, step: 0.3, clearance: 0.25,
      blocked: (x, z) => Math.abs(x) > 8.2 || z > WALK_FRONT + (room ? 1.4 : 2.4) || z < far || gapAt(x, z) < body.r + 0.05 ||
        lying.some(o => Math.hypot(o.x - x, o.z - z) < o.r + body.r + 0.05),
    });
    // Derrière un meuble du fond, s'il n'y a pas la place de passer, un jouet n'y va pas non plus
    nooks = solids.flatMap(s => {
      const c = Math.abs(Math.cos(s.rot)), n = Math.abs(Math.sin(s.rot)), wide = s.hx * c + s.hz * n;
      return s.z - s.hx * n - s.hz * c - far < body.r + 0.3 ? [{ x: s.x, z: s.z - 5, hx: wide * 0.9, hz: 5, rot: 0, top: s.top }] : [];
    });
    const side = room ? Math.min(7.8, 9.05 - half) : 7.8, back = room ? BACK_Z + half + 0.1 : far;
    const stops = walkMap.points.filter(p => Math.abs(p.x) <= side && p.z <= WALK_FRONT && p.z >= back && gapAt(p.x, p.z) >= half + 0.03);
    walkMap.cells = walkMap.points;
    if (!stops.length) return;
    const free = new Set(stops);
    walkMap.points = stops;
    walkMap.roomy = (x, z) => free.has(walkMap.cellAt(x, z));
  }
  const here = () => ({ x: pet.position.x, z: pet.position.z });
  // Peut-il aller jusque-là, au besoin en contournant ?
  function reachable(p) {
    if (!walkMap?.walkable(p.x, p.z)) return false;
    const end = findRoute(walkMap, here(), p).at(-1);
    return Boolean(end) && Math.hypot(end.x - p.x, end.z - p.z) < 0.35;
  }

  // ---------- L'abri (palmier de la berge, js/rooms.js PALM) : à toucher pendant l'averse ----------
  let shelter = null;     // { x, z, r, spot } de la pièce, ou null
  let palmHit = null;     // volume invisible pour toucher le palmier (le décor ne reçoit pas les rayons)
  const hint = new THREE.Mesh( // rond tomate qui pulse au pied du palmier : « touche-moi »
    new THREE.RingGeometry(0.82, 1, 40),
    new THREE.MeshBasicMaterial({ color: 0xd9472f, transparent: true, opacity: 0.8, depthWrite: false }),
  );
  hint.rotation.x = -Math.PI / 2;
  hint.renderOrder = 2;
  hint.visible = false;
  scene.add(hint);
  function buildShelter(s) {
    shelter = s ?? null;
    palmHit = null;
    if (!shelter) return;
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    palmHit = new THREE.Group(); palmHit.name = "palmier";
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.2, 8), hidden);
    trunk.position.y = 1.6;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), hidden);
    crown.position.set(-0.8, 3, 0.2);
    palmHit.add(trunk, crown);
    palmHit.position.set(shelter.x, 0, shelter.z);
    world.add(palmHit);
  }
  const hitsPalm = e => { aim(e); return Boolean(palmHit) && raycaster.intersectObject(palmHit, true).length > 0; };

  // ---------- Le rideau du salon (js/rooms.js PERCH) et le coussin à glisser sous le chat ----------
  let perch = null;       // { x, y, z, cushion, spot } de la pièce, ou null
  let cushion = null;     // { obj, drag } pendant l'urgence « rideau » (drag : décalage au doigt, ou null)
  const hitsCushion = e => { aim(e); return Boolean(cushion) && raycaster.intersectObject(cushion.obj, true).length > 0; };
  // Le coussin est là pendant l'urgence (et tant qu'il est assis dessus) ; il part ensuite
  function syncCushion() {
    const want = Boolean(perch && urgency?.kind === "curtain");
    if (want && !cushion) {
      const obj = createCushion(); obj.name = "coussin";
      obj.position.set(perch.cushion.x, floorY, perch.cushion.z);
      world.add(casts(obj));
      cushion = { obj, drag: null };
    } else if (!want && cushion) {
      world.remove(cushion.obj);
      disposeScene(cushion.obj);
      cushion = null;
    }
  }

  // Déco possédée : chaque objet à sa place (choisie en aménageant, sinon sa place par défaut), à sa taille
  const myDecorList = sp => decorList.filter(d => CATALOG[d.id]?.kind === "decor" && CATALOG[d.id].species === sp);
  // Le tapis et le bassin affleurent juste au-dessus du sol, sous les ombres des pattes.
  const floorLift = d => d.use === "floor" ? 0.002 : 0;
  const fitDecor = (obj, x, z) => decorPosition(x, z, shownSpecies, backLimit(shownSpecies), obj.userData.box.max, obj.rotation.y);
  function setPlace(obj, item) {
    const c = CATALOG[item.id];
    const [dx, dz, drot] = c.spot;
    obj.rotation.y = item.rot ?? drot;
    const { x, z } = fitDecor(obj, item.x ?? dx, item.z ?? dz);
    obj.position.set(x, groundAt(habitat, x, z) + floorLift(c), z);
    obj.rotation.z = 0;
    obj.updateMatrixWorld(true);
  }
  // Les meubles ne se chevauchent pas : ceux dont la place a été choisie d'abord, puis les autres dans
  // les plus grands ; pris, il va à la place libre la plus proche (affichage seulement, et le même
  // calcul chez l'autre). Sans place choisie, il laisse aussi libres le milieu, l'abri et les portes.
  const bulk = id => { const { low } = SHAPES.get(id); return (low.max.x - low.min.x) * (low.max.z - low.min.z); };
  const rectsAt = (id, obj, x, z) => {
    const { low, high } = shapeOf(id, obj), rot = obj.rotation.y;
    return { low: placed(low, x, z, rot), high: high && placed(high, x, z, rot) };
  };
  const crossing = (a, b, slack) => overlap(a.low, b.low, slack) || Boolean(a.high && b.high && overlap(a.high, b.high, slack));
  const spotRect = (p, r) => ({ x: p.x, z: p.z, hx: r, hz: r, rot: 0 });
  // Ce qui est déjà là, dans le lieu : le palmier, les massifs du premier plan
  const trunk = () => [...(shelter ? [spotRect(shelter, shelter.r * 0.8)] : []), ...massifs()].map(low => ({ low, high: null }));
  // Devant une maison : la place d'entrer
  const doorway = ({ low }) => {
    const k = low.hz + 1.3;
    return { x: low.x + Math.sin(low.rot) * k, z: low.z + Math.cos(low.rot) * k, hx: 0.8, hz: 1.3, rot: low.rot };
  };
  function arrange(list) {
    const done = trunk(), doors = [];
    const quiet = [spotRect({ x: 0, z: PET_Z }, 1.4)];
    if (shelter) quiet.push(spotRect(shelter.spot, 0.8));
    if (perch) quiet.push(spotRect(perch.spot, 0.6), spotRect(perch.cushion, 0.5));
    const chosen = ({ item }) => item.x != null;
    for (const { item, obj } of list) shapeOf(item.id, obj);
    // Posé dans un massif avant qu'il compte : il passera après les autres, pour ne pas prendre leur place
    const aCote = ({ item, obj }) => massifs().some(m => overlap(rectsAt(item.id, obj, obj.position.x, obj.position.z).low, m, 0.1));
    const order = list.filter(({ item }) => CATALOG[item.id].use !== "floor")
      .sort((a, b) => chosen(b) - chosen(a) || aCote(a) - aCote(b) || bulk(b.item.id) - bulk(a.item.id) || a.item.id.localeCompare(b.item.id));
    for (const entry of order) {
      const { obj, item } = entry, house = CATALOG[item.id].use === "house", mine = chosen(entry);
      const free = p => {
        const fit = fitDecor(obj, p.x, p.z);
        if (Math.hypot(fit.x - p.x, fit.z - p.z) > 0.001) return false;
        const r = rectsAt(item.id, obj, p.x, p.z);
        if (done.some(o => crossing(r, o, mine ? 0.1 : -0.06))) return false;
        return mine || (![...quiet, ...doors].some(q => overlap(r.low, q)) &&
          !(house && done.some(o => overlap(doorway(r), o.low))));
      };
      const { x, z } = freeSpot({ x: obj.position.x, z: obj.position.z }, free);
      obj.position.x = x; obj.position.z = z;
      obj.updateMatrixWorld(true);
      const r = rectsAt(item.id, obj, x, z);
      done.push(r);
      if (house) doors.push(doorway(r));
    }
  }
  // Après un déplacement : boîte, emprise au sol et ombre
  function settle(d) {
    d.box.setFromObject(d.obj);
    d.solid = rectsAt(d.id, d.obj, d.obj.position.x, d.obj.position.z).low;
    alignShade(d);
  }
  function alignShade({ shade, box }) {
    if (!shade) return;
    box.getCenter(shade.position);
    shade.position.y = floorY + .018;
    shade.scale.set((box.max.x-box.min.x)*.76, (box.max.z-box.min.z)*.76, 1);
  }
  async function placeDecor() {
    const id = ++decorLoadId;
    const sp = shownSpecies;
    if (!sp) return;
    const items = myDecorList(sp);
    const objs = await Promise.all(items.map(d => placeModel(decoPath(d.id), CATALOG[d.id].size)));
    if (id !== decorLoadId || sp !== shownSpecies) return;
    for (const d of decor) {
      world.remove(d.obj);
      if (d.shade) world.remove(d.shade);
    }
    selectDecor(null);
    objs.forEach((obj, i) => { if (CATALOG[items[i].id].look) accorde(obj, sp); world.add(obj); setPlace(obj, items[i]); });
    arrange(objs.map((obj, i) => ({ obj, item: items[i] })));
    const lair = inside?.id;
    decor = objs.map((obj, i) => {
      casts(obj);
      const use = CATALOG[items[i].id].use;
      // Garder l'ombre hors du maillage mesuré pour les collisions et le toucher.
      const shade = use === "floor" ? null : shadow.clone();
      if (shade) {
        shade.visible = true;
        shade.userData.shared = true;
        shade.renderOrder = 2;
        world.add(shade);
      }
      const d = { id: items[i].id, obj, box: new THREE.Box3(), use, shade };
      settle(d);
      return d;
    });
    inside = decor.find(d => d.id === lair) ?? null;
    if (connus) decouverte = decor.findLast(d => !connus.has(d.id))?.id ?? decouverte; // un nouvel objet : il ira le voir
    connus = new Set(decor.map(d => d.id));
    applyMess();
    buildMap();
    if (pile?.bowl) pile.bowl = decor.find(d => d.id === pile.bowl.id) ?? null; // la même gamelle, reposée
    if (act.bed || act.bowl || (act.kind === "walk" && !act.trip)) act = { kind: "idle", until: clock.getElapsedTime() + 1 };
  }
  // Le serveur désigne l'objet inutilisable. Les autres dégâts sont visuels.
  let mess = null, bazar = null;
  // La farce vient d'être arrêtée : sa scène de fin se joue (js/bazar.js), puis finishMess prévient l'écran.
  let ending = null; // { onEnd, waited, fadeUntil }
  function clearBazar() {
    bazar?.dispose();
    bazar = null;
  }
  function finishMess(t, party) {
    const { onEnd } = ending;
    ending = null;
    clearBazar();
    if (calm) el.style.opacity = "1";
    if (party && pet && !calm && !sick() && act.kind === "idle") { // ouf : il s'ébroue, puis saute de joie
      act = { kind: "heal", start: t, until: t + 2.8, emoted: true };
      emotes.clear();
      playSfx("shake", { volume: stranger ? 0.5 : 1 });
    }
    onEnd?.();
  }
  // À chaque image pendant la fin. playing : la farce est bien à l'écran (ni soin, ni urgence, ni jeu).
  function tickEnding(t, dt, playing) {
    ending.waited = playing ? 0 : ending.waited + dt;
    if (!bazar || urgency || editing || ending.waited > 2.5) finishMess(t, false);
    else if (calm) { // mouvements réduits : un fondu
      if (!ending.fadeUntil) { ending.fadeUntil = t + 0.4; el.style.transition = "opacity .35s ease-in-out"; el.style.opacity = "0"; }
      else if (t > ending.fadeUntil) finishMess(t, false);
    } else if (bazar.done) finishMess(t, playing);
  }
  function applyMess() {
    const item = CATALOG[mess?.item]?.use === "floor"
      ? decor.find(d => d.use !== "floor")?.id
      : mess?.item;
    for (const d of decor) d.tipped = item === d.id;
  }

  // Un point accessible devant un objet de déco, le museau contre lui (pour s'y rendre)
  function frontOf(d) {
    if (!walkMap) return null;
    const { x, z } = d.solid, reach = bodyAt(growth).front + 0.08, first = Math.atan2(pet.position.x - x, pet.position.z - z);
    for (let i = 0; i < 16; i++) {
      const a = first + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
      let k = 0;
      while (distanceTo(d.solid, x + Math.sin(a) * k, z + Math.cos(a) * k) < reach) k += 0.05;
      const p = { x: x + Math.sin(a) * k, z: z + Math.cos(a) * k };
      if (reachable(p)) return p;
    }
    return null;
  }
  // Hauteur du couchage (panier, coussin, hamac…) : un peu au-dessus du bas de l'objet ;
  // dans une maison, le sol intérieur (coussin, natte)
  const bedTop = d => isTree(d) ? (treeTop(d)?.y ?? floorY) : isHouse(d) ? houseFloor(d) : d.box.min.y + (d.box.max.y - d.box.min.y) * (CATALOG[d.id].assise ?? 0.3);

  // ---------- Maisons (huttes, niches : use "house") ----------
  // Ouvertes devant (le +z du modèle, tourné avec lui) : il entre par la porte, se couche sur le sol
  // intérieur, la tête vers la sortie, et ressort par la porte.
  const isHouse = d => d.use === "house";
  const sleepSpots = () => decor.filter(d => (d.use === "bed" || isHouse(d) || (isTree(d) && treeTop(d))) && !d.tipped);
  const downRay = new THREE.Raycaster();
  // Sol intérieur : un rayon vers le bas depuis sous le toit, au milieu (mémorisé tant qu'elle ne bouge pas)
  function houseFloor(d) {
    const o = d.obj.position, key = `${o.x},${o.z},${d.obj.rotation.y}`;
    if (d.floor?.key === key) return d.floor.y;
    const h = d.box.max.y - d.box.min.y;
    downRay.set(new THREE.Vector3(o.x, d.box.min.y + h * 0.4, o.z), new THREE.Vector3(0, -1, 0));
    const hit = downRay.intersectObject(d.obj, true)[0];
    const y = hit ? hit.point.y : d.box.min.y;
    d.floor = { key, y };
    return y;
  }
  // L'intérieur, mesuré par des rayons depuis le milieu, au-dessus du sol : demi-largeur, hauteur sous
  // le toit, distance du fond (repère de la maison : out = vers la porte)
  function houseInside(d) {
    const o = d.obj.position, r = d.obj.rotation.y, key = `${o.x},${o.z},${r}`;
    if (d.inside?.key === key) return d.inside;
    const y0 = houseFloor(d) + 0.35, from = new THREE.Vector3(o.x, y0, o.z);
    const ray = dir => { downRay.set(from, dir); return downRay.intersectObject(d.obj, true)[0]?.distance ?? 9; };
    const side = new THREE.Vector3(Math.cos(r), 0, -Math.sin(r)), out = new THREE.Vector3(Math.sin(r), 0, Math.cos(r));
    d.inside = {
      key,
      half: Math.min(ray(side), ray(side.clone().negate())),
      roof: ray(new THREE.Vector3(0, 1, 0)) + 0.35,
      back: ray(out.clone().negate()),
    };
    return d.inside;
  }
  // Ce qu'il doit se tasser pour tenir dans sa maison (1 : il tient ; un grand adulte se fait un peu petit)
  function houseTuck(d) {
    const c = rig?.curled, ins = houseInside(d);
    if (!c) return 1;
    const g = shownGrowth;
    return Math.max(0.7, Math.min(1, (ins.half * 2 - 0.12) / (c.w * g), (ins.roof - 0.08) / (c.h * g)));
  }
  // Où il se couche dans sa maison : la tête vers la porte, l'arrière au plus contre le fond
  function houseSpot(d) {
    const o = d.obj.position, r = d.obj.rotation.y, ins = houseInside(d);
    const back = (rig?.curled?.back ?? 1) * shownGrowth * houseTuck(d);
    // décalage vers la porte depuis le milieu ; jamais plus au fond que le milieu (dans une grande hutte,
    // collé au fond, on ne le voyait plus)
    const k = Math.max(0, back + 0.06 - ins.back);
    return { x: o.x + Math.sin(r) * k, z: o.z + Math.cos(r) * k };
  }
  // Juste devant la porte, même encombré : pour ressortir (il pousse les jouets)
  const doorstep = d => {
    const o = d.obj.position, out = d.obj.rotation.y, k = d.solid.hz + bodyAt(growth).back + 0.05;
    return { x: o.x + Math.sin(out) * k, z: o.z + Math.cos(out) * k };
  };
  // Devant la porte : en face, sinon un peu de biais (le palmier de la berge, un objet…) ; null si bouché
  // (leaving : il est à l'intérieur, le chemin part de la maison elle-même)
  function doorOf(d, leaving = false) {
    const o = d.obj.position, out = d.obj.rotation.y;
    const body = bodyAt(growth), reach = d.solid.hz + Math.max(body.front, body.back) + 0.1;
    for (const turn of [0, 0.45, -0.45, 0.8, -0.8]) {
      for (const extra of [0, 0.5]) {
        const r = reach + extra, p = { x: o.x + Math.sin(out + turn) * r, z: o.z + Math.cos(out + turn) * r };
        if (leaving ? walkMap?.walkable(p.x, p.z) : reachable(p)) return p;
      }
    }
    return null;
  }
  // ---------- Arbres à chat (use "tree") : il saute sur un plateau pour y dormir ----------
  const isTree = d => d.use === "tree";
  // Le plateau du haut (rien au-dessus : couché, il n'a pas la place entre deux plateaux) : rayons vers
  // le bas sur une grille, on garde les plus hauts et on se met au milieu d'eux
  function treeTop(d) {
    const o = d.obj.position, key = `${o.x},${o.z},${d.obj.rotation.y}`;
    if (d.top?.key === key) return d.top.spot;
    const b = d.box, h = b.max.y - b.min.y, hits = [];
    for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) {
      const x = b.min.x + (b.max.x - b.min.x) * i / 10, z = b.min.z + (b.max.z - b.min.z) * j / 10;
      downRay.set(new THREE.Vector3(x, b.max.y + 1, z), new THREE.Vector3(0, -1, 0));
      const hit = downRay.intersectObject(d.obj, true)[0];
      if (hit && hit.point.y > b.min.y + h * 0.5) hits.push(hit.point);
    }
    const top = Math.max(...hits.map(p => p.y));
    const on = hits.filter(p => p.y > top - 0.12);
    const spot = on.length ? { x: on.reduce((s, p) => s + p.x, 0) / on.length, z: on.reduce((s, p) => s + p.z, 0) / on.length, y: top } : null;
    d.top = { key, spot };
    return spot;
  }
  // Combien de temps il y reste : une sieste, ou un repos les yeux ouverts
  const auLit = ({ sleep }) => sleep === false ? 18 + Math.random() * 18 : durationOf("nap");
  // Où il se couche dans son couchage : au milieu du panier, au fond de la maison, sur le plateau
  function restSpot(d) {
    if (isTree(d)) return treeTop(d);
    if (isHouse(d)) return houseSpot(d);
    return d.box.getCenter(new THREE.Vector3());
  }
  // Un saut en arc (monter sur l'arbre, en redescendre), puis then
  const leap = (t, to, then) => ({ kind: "leap", start: t, until: t + 30, from: { x: pet.position.x, y: pet.position.y, z: pet.position.z }, to, then });

  // Où il va dormir : son panier, son coussin, sa maison ou son arbre (au hasard s'il en a plusieurs)
  // (celui-là est inaccessible : le suivant)
  function sleepPlace(all = sleepSpots()) {
    const first = Math.floor(Math.random() * all.length);
    for (let i = 0; i < all.length; i++) {
      const d = all[(first + i) % all.length], exit = isHouse(d) ? doorOf(d) : frontOf(d);
      if (exit) return { bed: d, exit };
    }
    return null;
  }

  // Sortir de son couchage : à pied par la porte d'une maison, sinon d'un bond ; then : la suite
  function getOut(t, then) {
    const d = inside, to = isHouse(d) ? doorOf(d) ?? doorstep(d) : frontOf(d);
    if (!to || calm) { inside = null; return then; } // bouché : la correction de position le sort en douceur
    return isHouse(d) ? { kind: "walk", to, then: null, next: then, emoted: true } : leap(t, { x: to.x, y: floorY, z: to.z }, then);
  }

  // Le Bazar coupe la sieste sans passer par le trajet de réveil.
  function leaveBed(exit) {
    inside = null;
    groundY = walkMap?.height(exit.x, exit.z) ?? floorY;
    pet.position.set(exit.x, groundY, exit.z);
    lying = sleeping = 0;
  }

  // ---------- Repas ----------
  // Bruitages du repas : la portion qui tombe (croquettes versées, ou fruit posé), puis la mastication
  // (le capybara ne mange pas de croquettes : pastèque et carotte)
  function mealSound(delay) {
    const fruit = mangeFruits(shownSpecies, look);
    playSfx(fruit ? "bounce" : "pour", { delay });
    playSfx(fruit ? "eat_fruit" : "eat_kibble", { delay: delay + 0.6 });
  }
  function removePile() { if (pile) { disposeFood(pile.obj); pile = null; } }

  // ---------- La gamelle (use "bowl") : il y mange ; il y boit si elle a de l'eau (eau, js/objets.js) ----------
  // Où se placer pour avoir le museau au-dessus de ce point : derrière elle si possible, on voit sa tête
  function devantBol(d, face) {
    if (!walkMap) return null;
    const reach = bodyAt(growth).front + 0.08;
    const { eau } = CATALOG[d.id], haute = d.box.max.y - d.box.min.y > 0.45 * tall * growth && !eau;
    for (const a of autour(Math.atan2(camera.position.x - face.x, camera.position.z - face.z), haute)) {
      let k = 0;
      while (distanceTo(d.solid, face.x + Math.sin(a) * k, face.z + Math.cos(a) * k) < reach) k += 0.05;
      const p = { x: face.x + Math.sin(a) * k, z: face.z + Math.cos(a) * k };
      if (k < reach + (eau ? 0.7 : 1.3) && reachable(p)) return p; // plus loin : l'autre bol serait entre lui et celui-là
    }
    return null;
  }
  /** Aller à une gamelle, pour "manger" ou "boire" (renversée ou inaccessible : la suivante ; aucune : null). */
  function versBol(pour, bols = decor) {
    for (const d of bols) {
      if (d.use !== "bowl" || d.tipped) continue;
      let face = coteDe(CATALOG[d.id], d.solid, pour);
      const to = face && devantBol(d, face);
      if (to && !CATALOG[d.id].eau) { // une mangeoire : juste de son côté, pas au milieu
        const dx = face.x - to.x, dz = face.z - to.z, l = Math.hypot(dx, dz);
        let k = 0;
        while (k < l && distanceTo(d.solid, to.x + dx / l * k, to.z + dz / l * k) > 0) k += 0.05;
        k = Math.min(l, k + 0.4);
        face = { x: to.x + dx / l * k, z: to.z + dz / l * k };
      }
      if (to) return { kind: "walk", to, then: null, bowl: d, face, drink: pour === "boire", hurry: pour === "manger" };
    }
    return null;
  }
  // La hauteur de ce qu'il y a dans la gamelle, à cet endroit
  function fondDe(d, p) {
    downRay.set(new THREE.Vector3(p.x, d.box.max.y + 1, p.z), new THREE.Vector3(0, -1, 0));
    return downRay.intersectObject(d.obj, true)[0]?.point.y ?? d.box.max.y;
  }
  // Dérangé en plein repas, il y retourne (plus moyen d'aller à sa gamelle : le plat est posé devant lui)
  function reprendsRepas(t) {
    const o = pile.obj.position;
    pile.essais = (pile.essais ?? 0) + 1;
    if (pile.bowl && pile.essais < 3) {
      const y = versBol("manger", [pile.bowl]);
      if (y) return { ...y, emoted: true };
    }
    if (pile.bowl || (pile.essais < 3 && Math.hypot(o.x - pet.position.x, o.z - pet.position.z) > 2)) { // devant lui, par terre
      const k = 1.05 * shownGrowth + 0.25;
      Object.assign(pile, { bowl: null, scale: 1, t0: t, y0: floorY + 0.8, sol: floorY });
      o.x = pet.position.x + Math.sin(heading) * k; o.z = pet.position.z + Math.cos(heading) * k;
    }
    if (pile.essais > 6) { removePile(); return null; }
    return { kind: "eat", face: { x: o.x, z: o.z }, pile: true, start: t + 0.4, until: t + 3.4, emoted: true };
  }

  // À la gamelle s'il en a une ; sinon la portion tombe par terre juste devant lui
  function serveMeal(t) {
    const plat = served; served = null;
    if (!stranger) pepUntil = t + PEP_SECONDS; // nourri : il a de l'entrain
    if (inside) { act = getOut(t, { kind: "idle", until: t, serve: true }); if (inside) return; }
    removePile();
    const repas = !calm && versBol("manger"); // aucune, renversée, inaccessible : par terre
    if (repas) {
      const { bowl, face } = repas;
      if (plat) { // le plat tombe dans la gamelle, à la taille du bol
        const { size, eau } = CATALOG[bowl.id], obj = accorde(plat, shownSpecies), fond = fondDe(bowl, face);
        const scale = Math.min(1, (eau ? size.width * 0.4 : bowl.solid.hz * 1.7) / (obj.userData.box.max.x * 2));
        obj.scale.setScalar(scale);
        obj.rotation.y = Math.atan2(camera.position.x - face.x, camera.position.z - face.z);
        obj.position.set(face.x, fond + 1.2, face.z);
        world.add(casts(obj));
        pile = { obj, scale, t0: t, y0: fond + 1.2, sol: fond, bowl };
      }
      act = repas;
      emotes.show("bang", 1, t);
      return;
    }
    const dx = camera.position.x - pet.position.x, dz = camera.position.z - pet.position.z;
    const d = Math.hypot(dx, dz) || 1, reach = 1.05 * shownGrowth + (plat ? 0.25 : 0);
    // Vers nous, ou un peu de côté si un meuble est là
    const around = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI].map(a => {
      const c = Math.cos(a) / d, n = Math.sin(a) / d;
      return { x: pet.position.x + (dx * c + dz * n) * reach, z: Math.min(WALK_FRONT + 0.4, pet.position.z + (dz * c - dx * n) * reach) };
    });
    const p = around.find(q => gapAt(q.x, q.z) > 0.4) ?? around[0];
    const obj = plat ? accorde(plat, shownSpecies) : createFoodPile(mangeFruits(shownSpecies, look));
    const scale = plat ? 1 : PILE_SCALE;
    obj.scale.setScalar(scale);
    if (plat) obj.rotation.y = Math.atan2(dx, dz); // sa face vers nous
    obj.position.set(p.x, floorY + 1.4, p.z);
    world.add(casts(obj));
    pile = { obj, scale, t0: t, y0: floorY + 1.4, sol: floorY };
    act = { kind: "eat", face: p, pile: true, start: t + 0.7, until: t + 4.5, emoted: true };
    mealSound(0.25);
    emotes.show("bang", 0.8, t);
  }

  // Jouets possédés (noms de js/models3d.js TOYS), posés dans l'ordre sur TOY_SPOTS
  async function placeToys() {
    const id = ++toyLoadId;
    const sp = shownSpecies;
    if (!sp) return;
    const names = toyNames.filter(t => isToyOf(sp, t)).slice(0, TOY_SPOTS.length);
    // Ceux du compagnon : les petits tiennent dans sa gueule, les autres (djembé, quilles…) sont plus grands
    const objs = await Promise.all(names.map(t => placeModel(toyPath(sp, t), CATALOG[t]?.look ? { max: canFetch(sp, t) ? 0.72 : 1.05 } : { height: TOY_HEIGHT })));
    if (id !== toyLoadId || sp !== shownSpecies) return;
    for (const t of toys) world.remove(t.obj); // clones : ressources partagées, rien à libérer
    toys = objs.map((obj, i) => {
      const [x, z, ry] = TOY_SPOTS[i];
      const baseY = groundAt(habitat, x, z);
      obj.position.set(x, baseY, z);
      obj.rotation.y = ry;
      // Pivot au milieu du jouet : en vol il tourne sur lui-même, pas autour de sa base (qui le plantait dans le sol)
      const pivot = new THREE.Group();
      const mid = obj.userData.box.max.y / 2;
      pivot.position.y = mid;
      const model = obj.children[0];
      model.position.y -= mid;
      pivot.add(model);
      obj.add(pivot);
      world.add(casts(accorde(obj, sp)));
      const { max } = obj.userData.box; // clone posé au centre : demi-tailles
      return { name: names[i], r: Math.max(max.x, max.z) + 0.04, obj, pivot, baseY, hopAt: -10, spin: ry, fetch: canFetch(sp, names[i]) };
    });
    buildMap();
    // Il allait vers un jouet qui n'est plus là, ou marchait sur une place désormais prise (sauf en excursion)
    if ((act.kind === "walk" && !act.trip) || ["play", "fetch", "watch"].includes(act.kind)) act = { kind: "idle", until: clock.getElapsedTime() + 1 };
    held = null;
  }
  setSpecies(species);

  // ---------- État ----------
  let mood = { hunger: 70, love: 70 };
  // ----- L'âge (js/croissance.js) : age, celui qu'on voit ; ageVoulu, celui qu'on nous a donné ; pousse, il est en train de grandir -----
  let growth = tailleA(age), ageVoulu = age, pousse = null;
  function vieillit(a) { age = a; rig?.grandir(a); growth = shownGrowth = tailleA(a); }
  function tickPousse(t) {
    const p = pousse;
    if (p.t0 === null) {
      p.fete = p.onEtape && (p.fete || etapeDe(p.vers) > etapeDe(p.de));
      if (!montree || !ready || pending || act.kind === "folie") return;
      if (p.fete && !(p.demande && act.kind === "heal")) { // il vient vers nous comme quand il est guéri (tickHeal), puis il grandit
        if (urgency || sick() || mess || ending || editing || held || stroking || pile || greeting || act.bowl || act.greet || t < pettingUntil ||
          ["eat", "leap", "fetch", "cling", "drop", "guet"].includes(act.kind)) return;
        if (!healDue) { healDue = t; p.demande = true; }
        return;
      }
      p.t0 = t;
      if (p.fete) playSfx("lesson_win", { delay: 1.2 });
    }
    const k = Math.min(1, (t - p.t0) / 1.8);
    vieillit(p.de + (p.vers - p.de) * k * k * (3 - 2 * k));
    if (k < 1) return;
    pousse = null;
    buildMap();
    if (p.fete) p.onEtape(etapeDe(p.vers));
  }
  let pettingUntil = 0;
  let bounceStart = -10;
  let act = { kind: "idle", until: 1.5 }; // activité en cours
  let heading = FACING;   // cap de l'animal
  let lying = 0;          // 0 debout → 1 couché
  let sitting = 0;        // 0 debout → 1 assis
  let sleeping = 0;       // 0 → 1 endormi en boule
  let walking = 0;        // amplitude des pas
  let headYaw = 0, headPitch = 0, headRoll = 0, breathPhase = 0;
  let strokeStart = 0;    // début de la caresse en cours : au bout d'un moment, il se couche
  let gait = 0;           // phase de la démarche
  const trace = { x: 0, z: 0, cap: 0 };       // place et cap à l'image d'avant : vitesse réelle, pour le pas des compagnons
  let elan = 0;           // 0 -> 1 : il démarre et s'arrête en douceur
  let groundY = 0;        // sol sous les pattes (lissé)
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const cachees = cachee ? creerCameras({ lieu: species, calm, prevenir: e => onCamera?.(e) }) : null;
  const clock = new THREE.Clock();
  let moodEmoteAt = 4;    // prochaine bulle d'humeur (faim, tristesse, joie)
  let heartAt = 0;        // prochain cœur pendant une caresse
  let pile = null;        // portion posée par terre ou dans sa gamelle : { obj, scale, t0, y0, sol, bowl? }
  let soif = false;       // il vient de manger : il ira boire
  let connus = null, decouverte = null; // ses objets, et le nouveau (ou déplacé) qu'il n'a pas encore vu
  let away = false;       // en promenade, même si on le voit encore
  let reported = { away: false, canCall: false };
  let served = null;          // le plat choisi, chargé, prêt à être posé
  let hungryOnReturn = false; // on l'a nourri pendant son absence : il mange en arrivant
  let energy = 0.7;       // 0 épuisé → 1 plein d'énergie : remonte en dormant, baisse en jouant (js/behavior.js)
  // Instantané du cadre précédent, lu tout de suite (en dev, React monte, démonte et remonte :
  // tant qu'il n'est pas restauré, on n'en enregistre pas d'autre par-dessus)
  let pending = memory ? MEMORY.get(memory) ?? null : null;
  // Ses envies (js/envies.js) : la proie de son lieu, l'entrain qu'on lui donne, le bonjour de l'ouverture
  let prey = null;            // ce qui vole ici et qu'il chasse, piloté dès que la pièce est là
  let pepUntil = 0;           // caressé, nourri ou un jouet lancé : il a de l'entrain jusque-là
  let lastExplore = null;     // sa dernière façon de flâner (jamais deux fois la même de suite)
  let greetDue = roam === true && !stranger; // seulement son propre animal
  let greeting = null;        // le bonjour décidé, qui part quand la pièce apparaît

  // ---------- Urgence en cours (setUrgency) ----------
  let urgency = null;     // null, ou { kind, onDone }
  let saved = false;  // averse : il est à l'abri sous le palmier
  let rain = null;        // l'averse (js/urgences.js), créée à la première
  let rainSound = null;   // la pluie en boucle
  let urgentEmoteAt = 0;
  // Pendant l'averse : à l'abri, il reste assis sous les palmes ; sinon il frissonne sur place
  const rainy = () => urgency?.kind === "rain";
  const curtainy = () => urgency?.kind === "curtain";
  const waspy = () => urgency?.kind === "wasps";
  let wasps = null;       // les guêpes (js/urgences.js), créées à la première
  let buzzSound = null;   // leur bourdonnement, en boucle tant qu'il en reste
  const pinned = () => curtainy() && !saved && Boolean(perch); // accroché au rideau : il ne bouge plus
  function urgentAct(t) {
    if (pinned()) { // en haut du rideau (il y était déjà quand on arrive : même revenu de promenade)
      away = false;
      pet.position.set(perch.x, perch.y, perch.z);
      return { kind: "cling", urgent: true, until: t + 4, start: t };
    }
    if (saved) return { kind: "sit", urgent: true, until: t + 4 + Math.random() * 3, start: t, from: heading };
    if (waspy()) { // il se retourne d'un coup, claque des mâchoires, saute après elles
      if (!calm && Math.random() < 0.5) bounceStart = t + 0.1;
      return { kind: "swat", urgent: true, until: t + 0.8 + Math.random() * 0.8, start: t, to: heading + (Math.random() - 0.5) * 2.6 };
    }
    return { kind: "shiver", urgent: true, until: t + 3, start: t };
  }
  // Ce qu'il peut faire pendant une urgence sans y être ramené : revenir, manger, se faire caresser
  // (rien de tout ça tant qu'il est accroché au rideau)
  const urgentOk = a => a.urgent || (!pinned() && (a.trip === "back" || (a.bowl && !a.drink) || a.kind === "eat" || a.kind === "attention"));
  // Toucher le palmier : il court s'abriter (sur place si les mouvements sont réduits)
  function goShelter(t) {
    if (!shelter || saved) return;
    emotes.show("bang", 1, t);
    crie(`hello_${voix()}`);
    if (calm) { pet.position.x = shelter.spot.x; pet.position.z = shelter.spot.z; arriveShelter(t); return; }
    act = { kind: "walk", to: shelter.spot, then: null, hurry: true, shelter: true, urgent: true, emoted: true };
  }
  function arriveShelter(t) {
    saved = true;
    act = { kind: "shake", urgent: true, start: t, until: t + 1.3, emoted: true }; // il s'ébroue
    playSfx("shake");
    emotes.show("heart", 1.6, t + 1.2);
    urgency?.onDone?.();
  }
  // Rideau : le coussin glisse sur le sol, soulevé ; lâché sous lui, il saute dessus
  function dragCushion(e) {
    const hit = floorHit(e);
    if (!hit) return;
    cushion.obj.position.set(
      clamp(hit.x + cushion.drag.dx, -5, 5), floorY + 0.25, clamp(hit.z + cushion.drag.dz, BACK_Z + 0.9, 2.6));
  }
  function dropCushion() {
    const o = cushion.obj.position, t = clock.getElapsedTime();
    cushion.drag = null;
    o.y = floorY;
    if (Math.hypot(o.x - perch.spot.x, o.z - perch.spot.z) > 1.1 || !pinned()) return; // pas sous lui : il attend
    o.x = perch.spot.x; o.z = perch.spot.z;
    act = { kind: "drop", urgent: true, start: t, until: t + 30, from: pet.position.clone(), emoted: true };
    emotes.show("bang", 0.8, t);
    crie("hello_chat");
  }
  // Guêpes : la dernière est partie, il est soulagé
  function waspsGone(t) {
    saved = true;
    buzzSound?.stop();
    buzzSound = null;
    act = { kind: "attention", urgent: true, until: t + 2.5, emoted: true };
    bounceStart = t;
    emotes.show("heart", 1.6, t);
    crie(`hello_${voix()}`);
    urgency?.onDone?.();
  }
  function landOnCushion(t) {
    saved = true;
    groundY = floorY + CUSHION_TOP;
    bounceStart = t;
    act = { kind: "shake", urgent: true, start: t, until: t + 1, emoted: true };
    playSfx("bounce");
    emotes.show("heart", 1.6, t + 0.6);
    urgency?.onDone?.();
  }

  // ---------- Maladie (setIllness, js/illness.js, migration 024) ----------
  // illness : null, ou { kind, onCure, convalescent }. Malade (pas encore soigné) : il se couche surtout
  // (actionWeights), gémit, ne joue plus, ne part pas se promener, marche lentement. Convalescent (soigné
  // il y a moins de 20 min) : les signes restent visibles, il se comporte normalement.
  let illness = null;
  let illLook = null;     // les signes (joues rouges…), accrochés à l'os de la tête
  let moanDue = false;    // il vient d'apparaître malade : il lève la tête vers nous et gémit
  let refuseAt = -Infinity; // on lui a proposé à manger, malade : il détourne la tête (refuse)
  const REFUSE = 1.8;     // durée (s)
  let refuseOnReturn = false; // proposé pendant sa promenade : il revient, puis détourne la tête
  let refuseSide = 1;     // de quel côté, choisi une fois (sinon la tête changerait de côté en route)
  let healDue = 0;        // guéri à cet instant : il fête ça dès qu'il le peut (voir tickHeal)
  const falling = [];     // signes qui tombent à la fin de la convalescence : { look, t0, y0, s0 }
  const sick = () => Boolean(illness && !illness.convalescent);
  // Ce qu'un malade ne fait pas (hors urgence) : jouer, rapporter (ni rester en promenade : voir loop)
  const unfitWhenSick = a => ["play", "chase", "fetch", "hunt", "explore", "offer"].includes(a.kind) || (a.kind === "walk" && (Boolean(a.then) || Boolean(a.zoom)));
  const SICK_FAR = -3;    // malade plus loin que ça, au fond du décor : il revient près de nous (nextAction)
  // Installé dans son couchage, ou dans sa maison (même en train d'en sortir) : changer d'activité le ferait
  // se retourner sur place, à travers les murs
  const inHouse = () => decor.find(d => isHouse(d) && !d.tipped &&
    pet.position.x > d.box.min.x && pet.position.x < d.box.max.x && pet.position.z > d.box.min.z && pet.position.z < d.box.max.z);
  const settled = () => (act.kind === "lie" && Boolean(act.bed)) || Boolean(inHouse());
  // Il gémit : bulle et son ; il lève la tête vers nous (next), sauf installé, en plein saut ou sur le chemin
  // du retour : il continue
  function moan(t, next, { emote = 1.6, volume = 0.6, delay = 0, every = 0 } = {}) {
    emotes.show("sick", emote, t + delay);
    crie(`whimper_${voix()}`, { volume, delay, every });
    if (act.kind !== "leap" && !act.trip && !settled()) act = { start: t, emoted: true, ...next };
  }
  function attachLook() {
    if (illLook || !illness || !rig) return;
    illLook = createIllnessLook(illness.kind, rig, shownSpecies);
  }
  // Fin de convalescence : le signe se détache, tombe et rétrécit (disparaît tout de suite en mouvements réduits)
  function dropLook(look, t) {
    if (calm || !look.group.parent) { look.dispose(); return; }
    world.attach(look.group);
    falling.push({ look, t0: t, y0: look.group.position.y, s0: look.group.scale.clone() });
  }
  // L'outil du soin (son animal seulement, onCure donné) : il attend en bas du cadre ; on le glisse jusqu'au
  // rond tomate qui pulse sur sa tête. Lâché à moins de CURE_REACH de la tête (écart entre la tête et la
  // ligne de visée du doigt : ce qu'on voit à l'écran), onCure() ; ailleurs, il revient à sa place.
  let cure = null;        // { obj, base, drag, from, dist, sent, placed, hopAt } (base : sa place sans le sautillement ; from : où le doigt l'a pris)
  const CURE_REACH = 0.6;
  const CURE_BOTTOM = 14; // sa place : son pied à 14 px au-dessus de ce que l'écran couvre en bas (js/marges.js), au milieu ;
                          // cadre couché : un peu à gauche, sinon il serait sur ses pattes
  const cureRest = new THREE.Vector2(0, -0.8); // la même en coordonnées écran, selon le cadre (resize)
  const cureRing = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40),
    new THREE.MeshBasicMaterial({ color: 0xd9472f, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false }));
  cureRing.renderOrder = 11;
  cureRing.visible = false;
  scene.add(cureRing);
  const toolRay = new THREE.Raycaster(), toolPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const headAt = new THREE.Vector3(), restAt = new THREE.Vector3(), aimRay = new THREE.Ray();
  function syncCure() {
    const want = sick() && Boolean(illness.onCure) && !stranger;
    if (want && !cure) {
      const obj = createCureTool(illness.kind);
      // volume invisible, plus large que le flacon : facile à prendre au doigt
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.28;
      obj.add(hit);
      obj.visible = false; // posé à sa place à la première image
      scene.add(obj);
      cure = { obj, base: new THREE.Vector3(), drag: false, dist: 0, sent: 0, placed: false, hopAt: -1 };
    } else if (!want && cure) {
      scene.remove(cure.obj);
      disposeScene(cure.obj);
      cure = null;
    }
  }
  // Le point visé sur sa tête (entre le milieu de la tête et le museau), dans le monde
  function headPoint(v) {
    if (rig) return rig.head.localToWorld(rig.headBox.getCenter(v).lerp(rig.snout, 0.35));
    return v.set(pet.position.x, pet.position.y + tall * shownGrowth * 0.8, pet.position.z);
  }
  const toScreen = v => {
    const r = renderer.domElement.getBoundingClientRect(), p = v.clone().project(camera);
    return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height };
  };
  // l'outil et le rond : pas pendant l'aménagement ni une urgence, et seulement quand on voit l'animal
  const enVue = () => petInFrame(petModel, camera, camera.userData.marges, container.clientHeight);
  const cureReady = () => Boolean(cure) && !cure.sent && Boolean(pet) && !editing && !urgency && enVue();
  const hitsTool = e => { aim(e); return cure.obj.visible && raycaster.intersectObject(cure.obj, true).length > 0; };
  const hitsCureRing = e => { const p = toScreen(headPoint(headAt)); return Math.hypot(p.x - e.clientX, p.y - e.clientY) < 48; };
  function grabTool(e) {
    cure.drag = true;
    cure.from = { x: e.clientX, y: e.clientY, moved: false };
    cure.dist = camera.position.distanceTo(cure.obj.position);
    el.setPointerCapture?.(e.pointerId);
  }
  function dragTool(e) { // il suit le doigt, à la même distance de nous : il passe devant l'animal
    if (!cure.from.moved && Math.hypot(e.clientX - cure.from.x, e.clientY - cure.from.y) < 12) return;
    cure.from.moved = true;
    aim(e);
    raycaster.ray.at(cure.dist, cure.obj.position);
  }
  // Geste interrompu par le système (appel, geste d'iOS…) : l'outil revient à sa place, rien n'est soigné
  function cancelTool() {
    cure.drag = false;
    cure.base.copy(cure.obj.position);
  }
  function dropTool() {
    cure.drag = false;
    cure.base.copy(cure.obj.position); // il repart de là où on l'a lâché
    if (!cureReady() || !cure.from.moved) return; // simple toucher : il faut le glisser jusqu'à lui
    aimRay.set(camera.position, cure.obj.position.clone().sub(camera.position).normalize());
    if (aimRay.distanceToPoint(headPoint(headAt)) < CURE_REACH) giveCure(); // sinon il revient à sa place (loop)
  }
  // Le soin est posé : petit gémissement, puis l'écran soigne (côté serveur) ; l'écran retire
  // onCure pendant la demande et le redonne si elle échoue : l'outil revient aussitôt (syncCure). Sinon, 8 s
  function giveCure() {
    const t = clock.getElapsedTime();
    cure.sent = t;
    cure.obj.visible = false;
    moan(t, { kind: "attention", until: t + 2.5 }, { emote: 1.2 });
    illness.onCure?.();
  }
  // À chaque image (caméra placée) : l'outil à sa place en bas du cadre (il sautille : « prends-moi »),
  // le rond qui pulse sur sa tête, les signes qui tombent
  function tickCure(t, dt) {
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i], k = Math.min(1, (t - f.t0) / 0.7);
      f.look.group.position.y = f.y0 - (f.y0 - floorY) * k * k;
      f.look.group.scale.copy(f.s0).multiplyScalar(1 - 0.7 * k);
      if (k >= 1) { f.look.dispose(); falling.splice(i, 1); }
    }
    if (cure?.sent && sick() && t - cure.sent > 8) cure.sent = 0; // pas guéri (réseau ?) : l'outil revient
    const ready = cureReady();
    cureRing.visible = ready;
    if (!cure) return;
    cure.obj.visible = ready;
    if (!ready || cure.drag) return;
    camera.updateMatrixWorld();
    toolRay.setFromCamera(cureRest, camera);
    toolPlane.constant = -(floorY + 0.05);
    if (toolRay.ray.intersectPlane(toolPlane, restAt)) {
      if (!cure.placed) { cure.base.copy(restAt); cure.placed = true; }
      cure.base.lerp(restAt, Math.min(1, dt * 6));                          // revient à sa place s'il a été lâché ailleurs
      cure.base.y = Math.max(cure.base.y, restAt.y);
      cure.obj.position.copy(cure.base);
      if (!calm) cure.obj.position.y += Math.abs(Math.sin(t * 3)) * 0.05;   // ajouté à la base, jamais cumulé d'une image à l'autre
      const p = (t - cure.hopAt) / 0.9;
      if (!calm && p > 0 && p < 1) cure.obj.position.y += Math.abs(Math.sin(p * Math.PI * 2)) * 0.3 * (1 - p * 0.5); // « c'est moi » (showCure)
    }
    cure.obj.rotation.y = calm ? 0 : Math.sin(t * 1.3) * 0.3;
    const p = (t * 1.2) % 1;
    headPoint(cureRing.position);
    cureRing.quaternion.copy(camera.quaternion);                              // face à nous
    cureRing.scale.setScalar((calm ? 0.45 : 0.32 + p * 0.25) * shownGrowth);
    cureRing.material.opacity = calm ? 0.85 : 0.9 * (1 - p * 0.7);
  }
  // Guéri : il se relève, s'ébroue, puis saute de joie (cœurs). D'abord il finit son saut, revient de promenade
  // (hors champ sans être en promenade : la vue le retrouve), ou sort de son couchage par le chemin habituel ;
  // dans sa maison, toujours par la porte (10 s au plus : ensuite il fête ça où il est)
  function tickHeal(t) {
    if (urgency || sick()) { healDue = 0; return; }
    if (act.kind === "leap") return;
    if (t - healDue < 10) {
      if (away) { comeBack(t, true); return; }
      if (act.trip) { act.hurry = true; return; } // il revenait à son pas de malade : il accélère
      if (!enVue()) { lastPanAt = -Infinity; return; }
      if (act.kind === "lie" && act.bed) { act = afterActivity(t); return; }
      const home = inHouse();
      if (home) {
        stroking = false; // caressé, il resterait à l'intérieur
        const to = act.kind !== "walk" && doorOf(home, true);
        if (to) act = { kind: "walk", to, then: null, emoted: true };
        if (act.kind === "walk") { act.hurry = true; return; }
      }
    }
    healDue = 0;
    stroking = false;
    act = { kind: "heal", start: t, until: t + 2.8, emoted: true };
    emotes.clear();
    playSfx("shake");
    playSfx("heal", { delay: 0.9 });
  }

  // ---------- Excursions à la rive, aux fenêtres et au sentier ----------
  function reportVisibility() {
    const canCall = ready && !editing && !urgency && !stranger && act.trip !== "back" && !enVue();
    if (away === reported.away && canCall === reported.canCall) return;
    reported = { away, canCall };
    onAway?.(reported);
  }
  // Ne pas faire la pause juste derrière une bibliothèque, une niche ou un arbre.
  const visibleFromFront = p => !decor.some(({ box, use }) =>
    use !== "floor" && box.max.z > p.z && box.max.y > floorY + .75 + .2 * (box.min.z - p.z) &&
    p.x > box.min.x - .45 && p.x < box.max.x + .45);
  function excursion() {
    if (!ready || calm || stranger || urgency || sick() || healDue || editing || held || stroking || away) return null;
    const path = planExcursion(walkMap, pet.position, shownSpecies, { visible: visibleFromFront });
    if (!path.length) return null;
    away = true;
    lastPanAt = -Infinity;
    return { ...stroll(path), trip: "out" };
  }

  function comeBack(t, hurry = false) {
    away = false;
    lastPanAt = -Infinity;
    const path = planExcursion(walkMap, pet.position, shownSpecies, { returning: true });
    if (!path.length || calm) { arriveBack(t); return; }
    act = { ...stroll(path), trip: "back", hurry };
    if (hurry) emotes.show("bang", 1.3, t);
  }
  // Revenu devant nous : il mange ce qu'on lui a donné, ou (malade) détourne la tête de ce qu'on lui a proposé
  function arriveBack(t) {
    act = { kind: "attention", until: t + 2.5 };
    if (hungryOnReturn) serveMeal(t);
    else if (refuseOnReturn && sick()) turnAway(t);
    hungryOnReturn = refuseOnReturn = false;
  }
  function turnAway(t) {
    refuseAt = t;
    refuseSide = shortestAngle(heading, camHeading()) > 0 ? -1 : 1;
  }

  // Saut en trois temps : se tasser, s'étirer en l'air, s'écraser à l'atterrissage → { y, sy }
  function jump(b, height = 0.3) {
    if (b < 0 || b > 0.55) return { y: 0, sy: 1 };
    const power = height / 0.3;
    if (b < 0.09) return { y: 0, sy: 1 - power * 0.15 * Math.sin(Math.PI * b / 0.09) ** 2 };
    if (b < 0.43) {
      const p = (b - 0.09) / 0.34;
      return { y: 4 * p * (1 - p) * height, sy: 1 + power * 0.095 * Math.sin(2 * Math.PI * p) };
    }
    return { y: 0, sy: 1 - power * 0.12 * Math.sin(((b - 0.43) / 0.12) * Math.PI) ** 2 };
  }

  // Où se trouve la caméra, vue de dessus : pour se tourner vers nous
  const camHeading = () => headingTo(pet.position.x, pet.position.z, camera.position.x, camera.position.z);

  // Devant un jouet, à distance de museau
  const besideToy = toy => walkMap && spotNear(walkMap, here(), { x: toy.obj.position.x, z: toy.obj.position.z }, bodyAt(growth).front + toy.r + 0.05, reachable);

  // ---------- Aller quelque part : contourner les obstacles, et renoncer si c'est bouché ----------
  let trail = { act: null };
  function headFor(goal, t) {
    if (trail.act !== act || trail.phase !== act.phase || trail.to !== act.to) trail = { act, phase: act.phase, to: act.to, path: null, at: 0, x: pet.position.x, z: pet.position.z, since: t, begin: t };
    // Moins de 15 cm en 1,4 s : il n'avance plus
    if (Math.hypot(pet.position.x - trail.x, pet.position.z - trail.z) > 0.15) { trail.x = pet.position.x; trail.z = pet.position.z; trail.since = t; }
    if (!walkMap || clearPath(walkMap, pet.position, goal)) { trail.path = null; return goal; }
    if (!trail.path || t > trail.at) { trail.path = findRoute(walkMap, here(), goal); trail.at = t + 0.6; }
    while (trail.path.length > 1 && Math.hypot(trail.path[0].x - pet.position.x, trail.path[0].z - pet.position.z) < 0.1) trail.path.shift();
    return trail.path[0] ?? goal;
  }
  // Un jouet hors d'atteinte revient en cloche, plus haut que tous les meubles, près de l'animal
  function springBack(toy) {
    const o = toy.obj.position, to = pickTarget(walkMap, here(), Math.random, { min: 1.8, max: 3.5 }) ?? giveSpot();
    const vy = Math.sqrt(2 * 9.8 * (Math.max(1, ...solids.filter(s => s.d).map(s => s.top)) + 0.6)), time = 2 * vy / 9.8;
    toy.flying = { x: o.x, y: floorY, z: o.z, spin: toy.obj.rotation.y, vx: (to.x - o.x) / time, vy, vz: (to.z - o.z) / time, over: true };
    playSfx("boing", { volume: stranger ? 0.3 : 0.5 });
    trail = { act: null };
  }
  const stuck = t => trail.act === act && t - trail.since > 1.4;

  // Activité suivante, tirée selon l'humeur, son énergie et l'heure (la nuit, il dort beaucoup)
  function nextAction(t) {
    if (urgency) return urgentAct(t);
    if (rencontre) return poseDe(t);
    if (mess || ending) return { kind: "idle", until: t + 2 };
    // Dans l'aperçu interactif, laisser le compagnon et la balle à portée du geste.
    if (roam === "manual") return { kind: "idle", until: t + 4, start: t, glance: Math.random() < .5 };
    const from = { x: pet.position.x, z: pet.position.z };
    const night = nightAt();
    // Malade au fond du décor (arrêté sur le chemin du retour, ou tombé malade là-bas) : il revient près de nous
    if (sick() && !inside && walkMap && !calm && pet.position.z < SICK_FAR) {
      const path = planExcursion(walkMap, from, shownSpecies, { returning: true });
      if (path.at(-1)?.z > SICK_FAR) return { ...stroll(path), trip: "back" }; // sinon (bloqué par un meuble) : il reste là
    }
    if (pile) { const repas = reprendsRepas(t); if (repas) return repas; }
    if (soif) { soif = false; const boire = !calm && versBol("boire"); if (boire) return boire; }
    if (decouverte && !sick() && !editing) {
      const d = decor.find(o => o.id === decouverte && !o.tipped);
      decouverte = null;
      const essai = d && !calm && walkMap && essaie(d);
      if (essai) return essai;
    }
    const eau = walkMap && versBol("boire");
    const kind = walkMap ? chooseAction({ ...mood, sick: sick() }, { water: Boolean(eau), hasToys: toys.length > 0, calm, canRoam: roam, energy, night,
      envies: enviesOk(), prey: Boolean(prey && habitat.userData.proie.la), mine: roam === true && !stranger && Boolean(onStroke),
      fetchToy: toys.some(o => o.fetch && !o.flying && !o.carried), pep: t < pepUntil, reste }) : "idle";
    if (kind === "drink") return eau;
    if (kind === "roam") return excursion() ?? { kind: "idle", until: t + 2 };
    if (ENVIES.includes(kind)) { // une envie à lui ; pas possible ici (lieu encombré, proie partie) : il se balade
      const envie = startEnvie(kind, t);
      if (envie) return envie;
      const route = planStroll(walkMap, from);
      return route.length ? stroll(route) : { kind: "idle", until: t + 2, start: t };
    }
    if (kind === "walk") { // une balade en plusieurs étapes, avec des arrêts pour renifler
      const route = planStroll(walkMap, from);
      if (route.length) return stroll(route);
    }
    if (kind === "play") {
      const first = Math.floor(Math.random() * toys.length);
      for (let i = 0; i < toys.length; i++) {
        const toy = toys[(first + i) % toys.length], to = besideToy(toy);
        if (to) return { kind: "walk", to, then: toy };
      }
      const route = planStroll(walkMap, from); // aucun à portée : il se balade
      if (route.length) return stroll(route);
    }
    const still = ["lie", "sit", "sniff", "look"].includes(kind) ? kind : "idle";
    // Couché, il s'endort souvent s'il va bien (presque toujours s'il est fatigué ou la nuit)
    const sleep = still === "lie" && Math.random() < sleepChance(mood, energy, night);
    // Pour se coucher, endormi ou non, il va dans son panier (son coussin, sa maison…) : par terre seulement s'il n'en a pas
    const dedans = inside && sleepSpots().includes(inside) && (isHouse(inside) || Math.hypot(restSpot(inside).x - from.x, restSpot(inside).z - from.z) < 0.6);
    if (dedans && (still === "lie" || sick())) return { kind: "lie", sleep, bed: inside, exit: (isHouse(inside) ? doorOf(inside, true) : frontOf(inside)) ?? from, until: t + auLit({ sleep }), start: t }; // il y est déjà
    const place = still === "lie" && !calm && sleepPlace();
    if (place) return { kind: "walk", to: place.exit, then: null, bed: place.bed, exit: place.exit, sleep };
    // Sur place, il regarde autour de lui ; de temps en temps seulement, il nous jette un coup d'œil
    if (still === "idle") return { kind: "idle", until: t + durationOf("idle"), start: t, glance: Math.random() < 0.25 };
    return { kind: still, until: t + durationOf(sleep ? "nap" : still), from: heading, start: t, sleep };
  }

  // Un objet qu'on vient de poser : il s'en sert tout de suite ; sans usage pour lui, il va le renifler
  function essaie(d) {
    emotes.show("bang", 1.3, clock.getElapsedTime());
    if (sleepSpots().includes(d)) {
      const place = sleepPlace([d]);
      if (place) return { kind: "walk", to: place.exit, then: null, bed: d, exit: place.exit, sleep: false, hurry: true, emoted: true };
    }
    const boire = versBol("boire", [d]);
    if (boire) return { ...boire, hurry: true, emoted: true };
    if (d.use === "floor") { // un tapis : il s'assoit dessus
      const c = { x: d.obj.position.x, z: d.obj.position.z };
      return reachable(c) ? { kind: "walk", to: c, then: null, hurry: true, emoted: true, next: { kind: "sit", duree: 6 } } : null;
    }
    const to = frontOf(d);
    return to && { kind: "walk", to, then: null, hurry: true, emoted: true, next: { kind: "sniff", duree: 3 } };
  }

  // Balade : l'étape suivante de son itinéraire
  const stroll = route => ({ kind: "walk", to: route[0], route: route.slice(1), then: null });

  // ---------- Ses envies : ce qu'il fait tout seul, pour le plaisir (js/envies.js) ----------
  // Chasser ce qui vole (hunt), courir d'un bout à l'autre (zoom), flâner (explore), nous apporter un jouet (offer),
  // venir nous dire bonjour (greet). Jamais malade, triste, affamé, ni pendant qu'on s'occupe de lui.
  const ENVIES = ["hunt", "zoom", "explore", "offer"];
  const enviesOk = () => ready && Boolean(walkMap) && !calm && !urgency && !mess && !ending && !sick() && !healDue && !editing && !held && !stroking &&
    !away && !inside && !pile && mood.hunger >= 35 && mood.love >= 35 && groundY < floorY + 0.3;
  function startEnvie(kind, t) {
    if (kind === "hunt") { // la proie vient voleter près de lui : il la guette, bondit, la rate, lui court après
      const proie = prey && habitat.userData.proie;
      const to = proie?.la && pickTarget(walkMap, here(), Math.random, { min: 1.2, max: 2.6 });
      if (!to) return null;
      prey.lure(to);
      emotes.show("bang", 1.2, t);
      return { kind: "hunt", phase: "stalk", bouts: huntBouts(), start: t, ready: t + 0.9 + Math.random() * 0.5, until: t + 40, emoted: true };
    }
    if (kind === "zoom") { // la course folle : de longues traversées à fond
      const route = planZoom(walkMap, here(), Math.random, p => p.z >= -4.5 && Math.abs(p.x) <= 3.6); // devant nous : on le voit courir
      if (!route.length) return null;
      emotes.show("star", 1.4, t);
      playSfx("zip", { volume: stranger ? 0.3 : 0.5 });
      return { ...stroll(route), zoom: true, emoted: true };
    }
    if (kind === "explore") { // un moment à lui : se rouler sur le dos, suivre les oiseaux du regard, s'étirer
      const hows = ["roll", "stretch", ...(night ? [] : ["birds"])].filter(h => h !== lastExplore);
      const how = lastExplore = hows[Math.floor(Math.random() * hows.length)];
      const seconds = how === "roll" ? 3 + Math.random() * 2 : how === "birds" ? 5 + Math.random() * 3 : 2.2;
      emotes.show(how === "birds" ? "question" : "note", 1.5, t);
      return { kind: "explore", how, start: t, until: t + seconds, emoted: true };
    }
    if (kind === "offer") { // il va chercher un jouet et le pose devant nous : « tu me le lances ? »
      const mine = toys.filter(o => o.fetch && !o.flying && !o.carried && besideToy(o));
      const toy = mine[Math.floor(Math.random() * mine.length)];
      if (!toy) return null;
      emotes.show("bang", 1.2, t);
      return { kind: "fetch", toy, phase: "chase", offer: true };
    }
    return null;
  }
  // La chasse est finie : la proie reprend son vol, il la regarde partir
  function endHunt(t) {
    prey?.release();
    emotes.show("note", 1.6, t);
    return { kind: "look", until: t + 2.5, from: heading, start: t };
  }
  // Le bonjour : il vient devant nous ("run" : il accourt ; "walk" : affamé ou délaissé, au pas)
  function greet(how, t) {
    const to = giveSpot();
    if (Math.hypot(to.x - pet.position.x, to.z - pet.position.z) < 0.3) return { kind: "attention", greet: how, until: t + 2.5 };
    return { kind: "walk", to, then: null, greet: how, emoted: true, next: { kind: "attention", greet: how } };
  }
  /** Aperçus, tests et fenêtre de triche : cette envie tout de suite (false : pas possible ici, ou pas le moment). */
  function envieMaintenant(nom) {
    if (!pet || !enviesOk() || act.trip || act.bed) return false;
    const t = clock.getElapsedTime();
    const a = nom === "greet" ? greet("run", t) : ENVIES.includes(nom) ? startEnvie(nom, t) : null;
    if (a) { lying = sleeping = 0; act = a; }
    return Boolean(a);
  }
  const envieOf = a => a.kind === "hunt" ? "hunt" : a.zoom ? "zoom" : a.kind === "explore" ? "explore" : a.greet ? "greet" : a.offer || a.kind === "offer" ? "offer" : null;

  // ---------- Il guette : quelque chose arrive chez lui (une lettre en avion), il le suit des yeux ----------
  // Libre de ses mouvements, il s'arrête, se tourne et s'assoit face à la chose (activité « guet »). Dans son couchage,
  // sur son arbre ou en promenade, il reste où il est : seule la tête suit.
  const PAS_LIBRE = ["folie", "eat", "leap", "cling", "drop", "swat", "shiver", "shake", "heal", "moan", "dodge", "playdead"];
  let guet = null; // { ou : une position qui bouge, fin : quand il s'en désintéresse }
  function commenceGuet(ou, t) {
    if (!pet || calm || !montree || !ready || urgency || mess || ending || editing || held || stroking || pile || healDue || act.bowl || act.stranger || PAS_LIBRE.includes(act.kind)) return false;
    const deja = Boolean(guet);
    guet = { ou, fin: Infinity };
    if (inside || away || act.trip || groundY > floorY + 0.3) { if (act.kind === "lie") Object.assign(act, { sleep: false, until: Math.max(act.until, t + 8) }); }
    else if (act.kind !== "guet") act = { kind: "guet", start: t, until: Infinity, emoted: true };
    else act.until = Infinity;
    if (!deja) {
      emotes.show("bang", 1.3, t);
      moodEmoteAt = t + 9;
      if (!stranger) crie(`hello_${voix()}`, { every: 6, volume: 0.55 });
    }
    return true;
  }

  // ---------- La parole : ce que src/components/Parole.tsx demande à chaque image ----------
  // De quoi parler calmement : pas en pleine course, en plein jeu, endormi, dans les airs ou loin de nous
  const POSE = ["idle", "look", "sit", "sniff", "attention", "walk", "lie", "eat", "drink", "moan"];
  const peutParler = t => montree && ready && Boolean(rig) && !editing && !urgency && !mess && !ending && !away && !act.trip && !act.zoom && !healDue && !(pousse && !sick()) && !held && // malade, grandir attend le soin : il parle en attendant
    !(guet && t <= guet.fin) && POSE.includes(act.kind) && !(act.kind === "walk" && (act.then || act.bed)) && !(act.kind === "lie" && (act.sleep || sleeping > .4)) && !(cure?.drag);
  const pointTete = new THREE.Vector3();
  /** Sa tête dans le cadre, en pixels : son milieu, son sommet (haut), sa demi-largeur (r). */
  function teteVue() {
    if (!rig || !montree) return null;
    const { min, max } = rig.headBox, { max: { y: sommet } } = rig.coiffe ?? rig.headBox; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    rig.head.updateWorldMatrix(true, false);
    for (let i = 0; i < 8; i++) {
      rig.head.localToWorld(pointTete.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)).project(camera);
      if (pointTete.z > 1) return null; // derrière nous
      const x = (pointTete.x + 1) / 2 * el.clientWidth, y = (1 - pointTete.y) / 2 * el.clientHeight;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const y = (y0 + y1) / 2;
    pointTete.set((min.x + max.x) / 2, sommet, (min.z + max.z) / 2); // le bout des oreilles
    y0 = Math.min(y0, (1 - rig.head.localToWorld(pointTete).project(camera).y) / 2 * el.clientHeight);
    return { x: (x0 + x1) / 2, y, haut: y0, r: (x1 - x0) / 2 };
  }
  // Il s'arrête et nous regarde le temps de sa phrase ; assis, couché ou en train de venir, il continue
  let reste = false; // il a quelque chose à dire (src/lib/useParole.ts) : il ne part pas, ne s'endort pas avant
  function setParle(on) {
    if (on === parle) return;
    const t = clock.elapsedTime;
    parle = on;
    emotes.muet = on;
    if (rencontre) return; // il a déjà sa pose
    if (on) {
      if (["idle", "look", "sniff"].includes(act.kind) || (act.kind === "walk" && !act.next && !act.bowl && !inside)) act = { kind: "attention", start: t, until: t + 30, emoted: true, parole: true };
      else if (["sit", "lie", "attention"].includes(act.kind)) act.until = Math.max(act.until, t + 7);
    } else if (act.parole) act.until = Math.min(act.until, t + 1.2);
  }
  // Il vient devant nous pour le dire (la phrase secrète). false : il le dira de là où il est
  function viens() {
    const t = clock.elapsedTime;
    if (!pet || !walkMap || calm || !peutParler(t) || inside || act.kind === "eat" || act.kind === "drink" || sick()) return false;
    const to = giveSpot();
    if (Math.hypot(to.x - pet.position.x, to.z - pet.position.z) < 0.3) return false;
    act = { kind: "walk", to, then: null, emoted: true, vient: true, next: { kind: "attention", emoted: true, duree: 8 } };
    return true;
  }

  // Une activité est finie : la suite
  function afterActivity(t) {
    if (rencontre) return poseDe(t);
    if (act.after === "snub") { // il a regardé le jouet voler… et n'ira pas le chercher
      emotes.show("huff", 1.5, t);
      playSfx("huff");
      return { kind: "snub", stranger: true, start: t, until: t + 3, emoted: true };
    }
    if (act.kind === "lie" && act.bed && !healDue && (sick() || Math.random() < (mood.hunger < 35 || mood.love < 35 ? 0.65 : 0.15))) return { ...act, until: t + 20 }; // malade, il garde le lit jusqu'au soin ; triste, il y reste souvent
    if (act.kind === "lie" && act.bed) { // réveillé dans son couchage : il en sort, puis regarde autour
      inside = act.bed;
      return getOut(t, { kind: "look", until: t + 3.8, from: heading, start: t + 0.8 });
    }
    if (act.kind === "lie" && act.sleep) return { kind: "look", until: t + 2.5, from: heading, start: t }; // il se réveille, regarde autour
    if (act.kind === "play" && act.bouts > 0) return playOn(t);
    if (act.kind === "hunt") return endHunt(t);
    if (act.kind === "offer") { // personne ne le lance : « pfff », il joue avec, tout seul
      emotes.show("huff", 1.5, t);
      playSfx("huff", { volume: 0.5 });
      const toy = act.toy, to = besideToy(toy);
      if (to) return { kind: "walk", to, then: toy, bouts: 2, emoted: true };
      toy.hopAt = t + 0.25;
      return { kind: "play", toy, until: t + 1.6, start: t, bouts: 1, emoted: true };
    }
    if (act.route?.length) return stroll(act.route);
    if (act.kind === "folie") return { kind: "look", until: t + 2.5, from: heading, start: t }; // comme si de rien n'était
    return nextAction(t);
  }

  // Il joue tout seul : il pousse le petit jouet et lui court après ; un gros jouet, il le retape sur place
  function playOn(t) {
    const toy = act.toy, bouts = act.bouts - 1;
    if (!toy.fetch || calm || toy.carried || held?.toy === toy) {
      toy.hopAt = t + 0.25;
      bounceStart = t + 0.12;
      return { kind: "play", toy, until: t + 1.6, start: t, bouts };
    }
    const o = toy.obj.position;
    const d = Math.hypot(o.x - pet.position.x, o.z - pet.position.z) || 1;
    // Poussé devant lui, un peu vers le milieu de la pièce (il ne l'envoie pas au bout du monde)
    const dx = (o.x - pet.position.x) / d - o.x * 0.25, dz = (o.z - pet.position.z) / d - (o.z - PET_Z) * 0.25;
    const a = (Math.random() - 0.5) * 1.2, speed = 1.6 + Math.random() * 1.2, n = Math.hypot(dx, dz) || 1;
    const vx = ((dx * Math.cos(a) + dz * Math.sin(a)) / n) * speed, vz = ((dz * Math.cos(a) - dx * Math.sin(a)) / n) * speed;
    toy.flying = { x: o.x, y: o.y, z: o.z, spin: toy.obj.rotation.y, vx, vy: 1.4, vz };
    if (!stranger) playSfx("throw", { volume: 0.5 });
    return { kind: "chase", toy, bouts, until: t + 8, emoted: true };
  }

  // Aller jouer avec un jouet (touché, ou choisi par l'animal)
  function goPlay(toy, t) {
    if (sick()) { act = { kind: "watch", toy, until: t + 2.5 }; return; } // malade : il le regarde, sans bouger
    const to = besideToy(toy);
    act = to ? { kind: "walk", to, then: toy, bouts: 1 } : { kind: "play", toy, until: t + 1.4, start: t, bouts: 0 };
  }

  // ---------- Toucher : l'animal se tourne vers nous, un jouet l'attire ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let stroking = false;
  let travelled = 0;
  let last = null;
  let held = null;        // jouet tenu au doigt : { toy, x, y, moved, samples }
  const throwLimit = () => shownSpecies === "chien" ? -8.3 : backLimit(shownSpecies);
  function grabToy(toy, e) {
    const { x, z } = toy.obj.position;
    held = { toy, x: e.clientX, y: e.clientY, moved: false,
      samples: [{ x, z, t: performance.now() / 1000 }] };
    buildMap(); // sa place se libère
    el.setPointerCapture?.(e.pointerId);
  }
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const dragHit = new THREE.Vector3();

  const aim = e => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  };
  const hitsPet = e => { aim(e); return Boolean(pet) && !bazar?.covered && raycaster.intersectObject(pet, true).length > 0; };
  const nearPet = (e, px) => { const p = toScreen(tmpV.set(pet.position.x, pet.position.y + tall * shownGrowth * 0.5, pet.position.z)); return Math.hypot(p.x - e.clientX, p.y - e.clientY) < px; };
  const hitToy = e => { aim(e); return toys.find(t => raycaster.intersectObject(t.obj, true).length > 0); };

  // ---------- Un inconnu le touche (Espionner) : il ne se laisse pas faire ----------
  // Réaction tirée par strangerReaction (js/behavior.js) ; re-touché pendant qu'il réagit, il s'enfuit.
  let lastReaction = null;
  let trustUntil = 0; // il a accepté les câlins de l'inconnu jusqu'à ce moment-là
  function poked(t, e) {
    const busy = act.stranger && (act.flee || t < act.until);
    if (busy && act.flee) return; // déjà en train de filer
    const kind = strangerReaction({ last: lastReaction, calm, poked: busy, mood });
    if (busy && kind !== "flee") return; // mouvements réduits : on le laisse finir
    lastReaction = kind;
    const from = { x: pet.position.x, z: pet.position.z };
    emotes.clear();
    if (kind === "dodge") { // un bond de côté, vers le milieu de la pièce
      let side = from.x > 0.4 ? -1 : from.x < -0.4 ? 1 : Math.random() < 0.5 ? -1 : 1;
      let to = { x: from.x + side * 1.1, z: from.z + 0.15 };
      const open = p => !walkMap || (walkMap.walkable(p.x, p.z) && clearPath(walkMap, from, p));
      if (!open(to)) { side = -side; to = { x: from.x + side * 1.1, z: from.z + 0.15 }; }
      if (inside || !open(to)) to = from;
      act = { kind: "dodge", stranger: true, from, to, start: t, until: t + 0.6, emoted: true };
      bounceStart = t;
      emotes.show("bang", 1, t);
      playSfx("throw");
    } else if (kind === "flee") { // il file à l'autre bout de la pièce
      const to = (walkMap && pickTarget(walkMap, from, Math.random, { min: 2.2, max: 4 })) || { x: -from.x || 1.5, z: from.z };
      act = { kind: "walk", to, then: null, flee: true, hurry: true, stranger: true, emoted: true };
      emotes.show("bang", 1.2, t);
      playSfx("zip");
      playSfx(`stranger_${voix()}`, { volume: 0.6, delay: 0.15 });
    } else if (kind === "hiss") { // il se gonfle et crache (le chat), grogne (le chien), souffle (le capybara)
      act = { kind: "hiss", stranger: true, start: t, until: t + 1.7, emoted: true };
      emotes.show("angry", 1.7, t);
      playSfx(`stranger_${voix()}`);
    } else if (kind === "snub") { // il nous tourne le dos, s'assoit, puis jette un œil par-dessus l'épaule
      act = { kind: "snub", stranger: true, start: t, until: t + 3.2, emoted: true };
      emotes.show("huff", 1.5, t);
      playSfx("huff");
    } else if (kind === "playdead") { // il tombe raide sur le côté… puis se relève d'un bond
      act = { kind: "playdead", stranger: true, start: t, until: t + 2.8, emoted: true };
      playSfx("playdead");
    } else if (kind === "spin") { // il tourne sur lui-même, tout étourdi
      act = { kind: "spin", stranger: true, start: t, until: t + 1.4, emoted: true };
      emotes.show("dizzy", 2.2, t);
      playSfx("boing");
    } else { // il accepte les câlins… pour un moment (6 à 10 s), puis « bon, ça suffit »
      trustUntil = t + 6 + Math.random() * 4;
      startStroke(t, e);
      bounceStart = t;
      emotes.show("heart", 1.2, t);
      crie(`hello_${voix()}`);
    }
  }

  const el = renderer.domElement;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", e => {
    if (act.kind === "folie") return; // rien ne l'arrête (demande de Glady, 23/12/2026) : il va jusqu'au bout
    if (fingers.size && startPan(e)) return; // deuxième doigt pendant qu'on se déplace : pincer
    if (ending && bazar && !calm) { bazar.hurry(); return; } // la fin d'une farce passe en accéléré
    if (editing) { peekUntil = 0; grabDecor(e); return; } // un geste ramène le plan
    if (stranger) { // l'animal de l'autre : il réagit, ou se laisse caresser s'il a accepté
      if (!pet) return;
      if (urgency) { startPan(e); return; } // pendant son urgence, on regarde seulement
      const toy = hitToy(e);
      if (toy && toy.fetch && !toy.flying && !toy.carried && act.kind !== "fetch") { // son jouet : on peut le lui lancer
        grabToy(toy, e);
        return;
      }
      if (!hitsPet(e)) { startPan(e); return; } // à côté de lui : on tourne la caméra
      const t = clock.getElapsedTime();
      if (sick()) { // malade : trop mal pour réagir, il gémit
        moan(t, { kind: "moan", until: t + 1.6 }, { every: 2 });
        return;
      }
      if (t < trustUntil) startStroke(t, e); else poked(t, e);
      return;
    }
    if (cureReady()) { // malade : l'outil du soin d'abord, s'il est là (mouvements réduits : toucher le rond suffit)
      if (hitsTool(e)) { grabTool(e); return; }
      if (calm && hitsCureRing(e)) { giveCure(); return; }
    }
    if (!onStroke || !pet) { startPan(e); return; } // scène décorative
    const t = clock.getElapsedTime();
    if (rainy() && !saved && hitsPalm(e)) { goShelter(t); return; }
    if (waspy() && !saved && wasps?.left && wasps.hit(e.clientX, e.clientY, camera, el.getBoundingClientRect())) {
      playSfx("swat");
      if (wasps.left === 0) waspsGone(t);
      return;
    }
    if (pinned() && act.kind === "cling") {
      if (cushion && hitsCushion(e)) { // on prend le coussin
        const hit = floorHit(e);
        cushion.drag = { dx: hit ? cushion.obj.position.x - hit.x : 0, dz: hit ? cushion.obj.position.z - hit.z : 0 };
        el.setPointerCapture?.(e.pointerId);
        return;
      }
      if (hitsPet(e)) { emotes.show("bang", 1, t); crie("hello_chat", { every: 1.5 }); return; } // trop haut pour le caresser
      startPan(e);
      return;
    }
    const toy = hitToy(e);
    if (toy && away) { away = false; act = { kind: "idle", until: t + 2 }; }
    if (toy && toy.fetch && !toy.flying && !toy.carried) { // on le prend : lancer ou simple toucher, on verra au lâcher
      grabToy(toy, e);
      return;
    }
    if (toy) {
      toy.hopAt = t;
      playSfx("bounce");
      goPlay(toy, t);
      return;
    }
    // En pleine course ou en pleine chasse, il file trop vite pour le doigt : toucher près de lui suffit à l'arrêter
    const lance = (act.zoom || act.kind === "hunt") && nearPet(e, 90);
    if (!lance && !hitsPet(e)) { startPan(e); return; } // à côté de lui : on se déplace dans la pièce
    if (away) { comeBack(t, true); return; }
    toucheAt = t;
    crie(sick() ? `whimper_${voix()}` : `hello_${voix()}`, { every: 3 });
    startStroke(t, e);
    bounceStart = t;
  });
  // ---------- Coups de folie (js/folies.js) ----------
  let folie = null; // la mise en scène, créée au premier
  const spectacle = () => {
    if (!folie) {
      folie = creerFolies(scene, { emotes: { show: (k, s) => emotes.show(k, s, clock.elapsedTime), clear: emotes.clear, coeur: () => emotes.heart(clock.elapsedTime) },
        son: (id, o = {}) => playSfx(id, stranger ? { ...o, volume: (o.volume ?? 1) * .7 } : o), prevenir: (nom, phase) => onFolie?.(nom, phase) });
      for (const o of folie.objets) prepareProgrammes(renderer, o, camera, scene); // prêts avant de se montrer
    }
    return folie;
  };
  const pourFolie = () => ({ pet, rig, camera, floorY, heading, cible: target, ombre: shadow, solides: solids, corps: bodyAt(shownGrowth), fond: backLimit(shownSpecies) + .6,
    haut: tall * shownGrowth, voix: voix(), nuit: night, capCamera: camHeading, sauter: () => { bounceStart = clock.elapsedTime; }, libre: (a, b) => Boolean(walkMap) && clearPath(walkMap, a, b) });
  // Une fois lancé, rien ne l'arrête (demande de Glady, 23/12/2026) : ni le toucher, ni un repas, une urgence, une farce
  // ou une maladie qui arrivent entre-temps. Ce qu'on demande à la scène pendant ce temps attend sa fin (plusTard).
  // Seul l'écran qui s'en va y met fin : il n'y a plus d'image où le jouer. Agrandir ou réduire le cadre ne compte pas :
  // la même scène change de cadre (ranger, puis reprendre aussitôt), le spectacle continue et la vue se recale.
  const SUSPENS = 1500; // ms sans nouveau cadre : l'écran est vraiment parti
  let suspens = null, recadreJusqua = 0, faceJusqua = 0; // faceJusqua : caméra cachée, vue de face demandée jusque-là
  const attente = [];
  const plusTard = faire => act.kind === "folie" && Boolean(attente.push(faire)); // vrai : mis en attente
  const rattrape = () => { for (const faire of attente.splice(0)) faire(); };
  function arreteFolie() {
    if (act.kind === "folie") act = { kind: "idle", until: clock.elapsedTime + 1, start: clock.elapsedTime };
    folie?.fin(camera);
    clearTimeout(suspens); suspens = null;
    rattrape();
  }
  // Rien d'autre en cours : ni soin, ni urgence, ni farce, ni repas, ni geste de notre part. Son humeur ne compte pas :
  // affamé ou triste, les invités viennent quand même ; endormi, il est réveillé pour l'occasion (reveille)
  const tranquille = t => montree && ready && Boolean(rig) && !parle && !urgency && !mess && !ending && !sick() && !healDue && !editing && !held && !stroking && !away && !pile &&
    !act.trip && !act.stranger && !act.then && !act.bowl && !act.zoom && !act.greet && !(act.kind === "walk" && (act.bed || act.next)) &&
    t > pettingUntil + 3 && t > trustUntil && !fingers.size && t - lastPanAt > PAN_RETURN && enVue() &&
    !toys.some(o => o.flying || o.carried);
  const libreDeRire = t => tranquille(t) && !inside && ["idle", "look", "sit", "sniff", "walk"].includes(act.kind) && groundY < floorY + .3; // en route vers son couchage aussi : il n'y entre pas pour en ressortir
  // C'est l'heure et il est couché : il se lève (il sort de son couchage, de sa maison ou de son arbre), le spectacle suit
  function reveille(t) {
    if (calm || act.kind !== "lie" || !tranquille(t)) return;
    const suite = { kind: "look", until: t + 1.6, from: heading, start: t };
    if (act.bed) { inside = act.bed; act = getOut(t, { ...suite, until: t + 2.4, start: t + .8 }); }
    else act = suite;
  }
  // Le prochain est tiré d'avance : ses invités (js/invites.js) se téléchargent pendant que rien ne se passe
  let aVenir = null, prevoirA = 0;
  const presente = async g => { // à la carte graphique avant de se montrer, sinon l'image se fige à son arrivée
    g.traverse(o => { if (o.material?.map) renderer.initTexture(o.material.map); });
    renderer.compile(g, camera, scene); // sans attendre par compileAsync : il plante si on change d'écran entre-temps
    await new Promise(r => setTimeout(r, 400));
  };
  function prevois(t) {
    prevoirA = t + 60;
    aVenir = tireFolie({ ou: folies, last: dernier(folies), calm });
    if (aVenir) spectacle().charge(aVenir, presente);
  }
  function folieMaintenant(nom) { // aperçus et fenêtre de triche
    spectacle().charge(nom, presente);
    if (act.kind === "lie" && !act.bed && !inside) act = { kind: "idle", until: clock.elapsedTime + 1 }; // réveillé tout de suite
    if (cachees?.auCoin) { faceJusqua = clock.elapsedTime + 3; return false; } // la vue de face d'abord : à redemander
    return Boolean(pet) && libreDeRire(clock.getElapsedTime()) && lanceFolie(clock.elapsedTime, nom);
  }
  function lanceFolie(t, voulue = null) {
    const sauf = [], last = folies && dernier(folies);
    for (let nom; (nom = voulue ?? (aVenir && !sauf.includes(aVenir) ? aVenir : tireFolie({ ou: folies, last, calm, sauf })));) {
      const a = spectacle().commence(nom, t, pourFolie());
      if (a) { act = a; if (!voulue) { note(folies, nom); aVenir = null; prevoirA = t + 25; } return true; }
      if (voulue) return false;
      sauf.push(nom);
    }
    note(folies, null); // aucun possible ici : on réessaiera plus tard
    return false;
  }
  // Une caresse commence (son animal, ou celui de l'autre quand il a accepté)
  function startStroke(t, e) {
    stroking = true;
    strokeStart = t;
    travelled = 0;
    last = { x: e.clientX, y: e.clientY };
    act = { kind: "attention", until: t + 2.5, ...(stranger && { stranger: true, accepted: true, emoted: true }) };
  }
  el.addEventListener("pointermove", e => {
    if (movePan(e)) return;
    if (editing) { dragDecor(e); return; }
    if (cushion?.drag) { dragCushion(e); return; }
    if (cure?.drag) { dragTool(e); return; }
    if (held) { dragToy(e); return; }
    if (!stroking) return;
    travelled += Math.hypot(e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY };
    const t = clock.getElapsedTime();
    pettingUntil = t + 0.8;
    act = { kind: "attention", until: t + 2.5, emoted: true, ...(stranger && { stranger: true, accepted: true }) }; // reste avec nous tant qu'on le caresse
    if (travelled > 70 && hitsPet(e)) {
      travelled = 0;
      if (sick()) { // malade : pas de ronronnement ni de cœurs, un petit gémissement (la caresse compte quand même)
        crie(`whimper_${voix()}`, { every: 2.2, volume: 0.7 });
        emotes.show("sick", 1.6, t);
      } else {
        if (!stranger && !calm && emotes.kind === "heart") emotes.clear() // le cœur de l'accueil prend le relais
        crie(`pet_${voix()}`, { every: 2.2 });
      }
      if (!stranger) pepUntil = t + PEP_SECONDS; // on s'occupe de lui : il a de l'entrain
      onStroke?.(e.clientX, e.clientY); // rien côté serveur pour l'animal de l'autre
    }
  });
  // Le jouet tenu suit le doigt, un peu au-dessus du sol ; l'animal le regarde, tout excité
  function dragToy(e) {
    const t = clock.getElapsedTime();
    if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 12) return;
    if (!held.moved) {
      held.moved = true;
      if (act.kind !== "fetch") { act = { kind: "watch", toy: held.toy, until: t + 30 }; emotes.show("bang", 1.2, t); }
    }
    aim(e);
    dragPlane.constant = -(floorY + 0.6);
    const ray = raycaster.ray;
    const back = throwLimit();
    // Près de l'horizon, le rayon rencontre le mur avant le plan du jouet.
    // Mesurer aussi x à cette profondeur pour le garder sous le doigt.
    if (!ray.intersectPlane(dragPlane, dragHit) || dragHit.z < back) {
      ray.at((back - ray.origin.z) / ray.direction.z, dragHit);
    }
    const o = held.toy.obj.position;
    const { maxX, maxZ } = THROW_BOUNDS;
    o.set(clamp(dragHit.x, -maxX, maxX), floorY + 0.6, clamp(dragHit.z, back, maxZ));
    const now = performance.now() / 1000;
    held.samples.push({ x: o.x, z: o.z, t: now }); // le geste du doigt, avant de contourner les meubles
    for (let turn = 0; turn < 3; turn++) for (const s of [...nooks, ...solids]) {
      const p = pushCircle(s, o.x, o.z, held.toy.r);
      if (p) { o.x += p.x; o.z += p.z; }
    }
    held.samples = held.samples.filter(p => now - p.t < 0.12);
  }
  // Lâché : lancé s'il a bougé, sinon un simple toucher (il saute, l'animal vient jouer)
  function releaseToy() {
    const { toy, moved, samples } = held;
    held = null;
    const t = clock.getElapsedTime();
    if (!moved) { toy.hopAt = t; playSfx("bounce"); goPlay(toy, t); return; }
    playSfx("throw");
    if (!stranger) pepUntil = t + PEP_SECONDS;
    const o = toy.obj.position;
    const recent = samples.filter(p => performance.now() / 1000 - p.t < .12);
    toy.flying = { x: o.x, y: o.y, z: o.z, spin: toy.obj.rotation.y, ...throwVelocity(recent) };
    if (sick()) { act = { kind: "watch", toy, until: t + 3, emoted: true }; return; } // malade : il le regarde voler, sans bouger
    if (!stranger) { act = { kind: "fetch", toy, phase: "chase" }; return; }
    // Lancé par un inconnu : il le rapporte… s'il en a envie
    const kind = strangerFetch({ last: lastFetch, calm, mood });
    lastFetch = kind;
    emotes.clear();
    if (kind === "ignore") { // il le regarde voler, puis nous tourne le dos
      act = { kind: "watch", toy, until: t + 1.3, stranger: true, emoted: true, after: "snub" };
      return;
    }
    act = { kind: "fetch", toy, phase: "chase", stranger: true, keep: kind === "keep", tease: kind === "tease" };
  }
  let lastFetch = null;
  // Un endroit loin de nous où il part garder le jouet
  const farSpot = () => {
    const from = { x: pet.position.x, z: pet.position.z };
    return (walkMap && pickTarget(walkMap, from, Math.random, { min: 2.2, max: 4 })) || { x: from.x > 0 ? -1.5 : 1.5, z: from.z - 1 };
  };
  // À portée de museau d'un jouet ; et là où il nous le rend (devant nous, ou au plus près si c'est pris)
  const grabReach = toy => bodyAt(shownGrowth).front + toy.r + 0.06;
  const giveSpot = () => {
    const front = { x: 0, z: PET_Z + 0.6 };
    return (walkMap && findRoute(walkMap, here(), front, p => walkMap.roomy?.(p.x, p.z) ?? true).at(-1)) ?? front;
  };
  const stop = () => { stroking = false; if (held) releaseToy(); if (sel?.dragging) dropDecor(); if (cushion?.drag) dropCushion(); if (cure?.drag) dropTool(); };

  // ---------- Aménager : déplacer et tourner la déco ----------
  let editing = false;
  let peekUntil = 0;     // Aménager : montrer les fenêtres de près jusque-là (nouvelle couleur)
  /** @type {{ onSelect?: (id: string | null) => void, onMove?: (id: string, x: number, z: number, rot: number) => void } | null} */
  let editCb = null;
  let sel = null;         // objet choisi : { d, start: { x, z, rot }, dragging, ok, dx, dz }
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0x1f5a44, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);
  const tmpBox = new THREE.Box3(), tmpV = new THREE.Vector3();
  function decorAt(e) {
    aim(e);
    let floor;
    for (const d of decor) {
      if (!raycaster.intersectObject(d.obj, true).length) continue;
      if (d.use !== "floor") return d; // Le meuble posé sur un tapis reste saisissable.
      floor = d;
    }
    return floor;
  }
  // Il chevauche un autre objet, ou le palmier de la berge ? (emprises tournées, avec un peu de tolérance)
  function overlaps(d) {
    if (d.use === "floor") return false;
    const at = o => rectsAt(o.id, o.obj, o.obj.position.x, o.obj.position.z), mine = at(d);
    return [...trunk(), ...decor.filter(o => o !== d && o.use !== "floor").map(at)].some(o => crossing(mine, o, 0.08));
  }
  function showRing(ok = true) {
    if (!sel) { ring.visible = false; return; }
    tmpBox.setFromObject(sel.d.obj);
    const size = tmpBox.getSize(tmpV);
    const r = Math.max(size.x, size.z) / 2 + 0.2;
    tmpBox.getCenter(tmpV);
    ring.scale.setScalar(r);
    ring.position.set(tmpV.x, floorY + 0.03, tmpV.z);
    ring.material.color.set(ok ? 0x1f5a44 : 0xd9472f);
    ring.visible = true;
  }
  function selectDecor(d) {
    sel = d ? { d, start: { x: d.obj.position.x, z: d.obj.position.z, rot: d.obj.rotation.y }, dragging: false, ok: true } : null;
    showRing();
    editCb?.onSelect?.(d ? d.id : null);
  }
  const floorHit = e => {
    aim(e);
    dragPlane.constant = -floorY;
    return raycaster.ray.intersectPlane(dragPlane, dragHit);
  };
  function grabDecor(e) {
    const d = decorAt(e);
    if (!d) { selectDecor(null); startPan(e); return; } // à côté : on se déplace dans la pièce
    if (sel?.d !== d) selectDecor(d);
    const hit = floorHit(e);
    if (!hit) return;
    sel.dragging = true;
    sel.dx = d.obj.position.x - hit.x;
    sel.dz = d.obj.position.z - hit.z;
    el.setPointerCapture?.(e.pointerId);
  }
  function dragDecor(e) {
    if (!sel?.dragging) return;
    const hit = floorHit(e);
    if (!hit) return;
    const o = sel.d.obj;
    const { x, z } = fitDecor(o, hit.x + sel.dx, hit.z + sel.dz);
    o.position.set(x, floorY + (sel.d.use === "floor" ? floorLift(sel.d) : .25), z);
    o.updateMatrixWorld(true);
    sel.ok = !overlaps(sel.d);
    if (sel.d.shade) sel.d.shade.position.set(o.position.x, floorY+.018, o.position.z);
    showRing(sel.ok);
  }
  // Posé : à sa nouvelle place si elle est libre, sinon il revient où il était
  function commitDecor() {
    const { d } = sel;
    settle(d);
    sel.start = { x: d.obj.position.x, z: d.obj.position.z, rot: d.obj.rotation.y };
    buildMap();
    decouverte = d.id;
    editCb?.onMove?.(d.id, d.obj.position.x, d.obj.position.z, d.obj.rotation.y);
  }
  function dropDecor() {
    const o = sel.d.obj;
    sel.dragging = false;
    o.position.y = floorY + floorLift(sel.d);
    if (!sel.ok) { o.position.x = sel.start.x; o.position.z = sel.start.z; }
    o.updateMatrixWorld(true);
    if (sel.ok) commitDecor();
    else alignShade(sel.d);
    sel.ok = true;
    showRing();
  }
  function rotateSelected() {
    if (!sel) return;
    const o = sel.d.obj;
    o.rotation.y += Math.PI / 4;
    Object.assign(o.position, fitDecor(o, o.position.x, o.position.z));
    o.updateMatrixWorld(true);
    if (overlaps(sel.d)) {
      o.rotation.y = sel.start.rot;
      o.position.set(sel.start.x, floorY + floorLift(sel.d), sel.start.z);
      o.updateMatrixWorld(true);
      showRing(false);
      return;
    }
    commitDecor();
    showRing();
  }
  el.addEventListener("pointerup", stop);
  el.addEventListener("pointercancel", () => { if (cure?.drag) cancelTool(); stop(); });
  el.addEventListener("pointerleave", stop);

  // ---------- Se déplacer dans la pièce (accueil et Aménager) ----------
  // Un doigt posé à côté de l'animal et des objets : on fait glisser la pièce (le sol reste sous le
  // doigt) ; deux doigts, ou la molette : on s'approche / on recule. Hors Aménager, la caméra revient
  // suivre l'animal PAN_RETURN s après le dernier geste ; en entrant dans Aménager ou en en sortant,
  // elle repart de la vue de départ.
  const canExplore = () => editing || zoom > 1 || Boolean(cachees);
  const { side: PAN_X, back: PAN_Z_MIN, front: PAN_Z_MAX } = DECOR_AREA;
  const PAN_RETURN = 6;
  const ZOOM_MIN = 0.6, ZOOM_MAX = 1.5;
  const ELEV = Math.asin(viewDir.y);
  let elevation = ELEV;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pan = { x: 0, z: 0, k: 1 };   // décalage de la caméra, facteur de distance
  const fingers = new Map();          // doigts du geste : pointerId → dernière position
  let pinchFrom = 0, pinchK = 1, panHome = false, lastPanAt = -Infinity;
  const fingerGap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  function startPan(e) {
    if (rencontre || !canExplore() || fingers.size >= 2) return false;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture?.(e.pointerId);
    panHome = false;
    lastPanAt = clock.getElapsedTime();
    if (fingers.size === 2) { pinchFrom = fingerGap(); pinchK = pan.k; }
    return true;
  }
  function movePan(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return false;
    lastPanAt = clock.getElapsedTime();
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    if (cachees?.auCoin) { if (fingers.size === 1) cachees.tourne(dx, dy, el.clientHeight, lastPanAt); return true; }
    if (fingers.size === 2) { // pincer : écarter les doigts rapproche
      const gap = fingerGap();
      if (pinchFrom > 0 && gap > 0) pan.k = clamp(pinchK * pinchFrom / gap, ZOOM_MIN, ZOOM_MAX);
      return true;
    }
    // Unités 3D par pixel à la distance du point visé ; en profondeur, le sol est vu en biais
    const perPx = 2 * camera.position.distanceTo(target) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (el.clientHeight || 1);
    pan.x -= dx * perPx;
    pan.z -= dy * perPx / Math.sin(elevation);
    return true;
  }
  const endPan = e => {
    if (!fingers.delete(e.pointerId)) return;
    pinchFrom = 0;
    lastPanAt = clock.getElapsedTime();
  };
  el.addEventListener("pointerup", endPan);
  el.addEventListener("pointercancel", endPan);
  el.addEventListener("wheel", e => {
    if (!canExplore()) return;
    e.preventDefault();
    pan.k = clamp(pan.k * Math.exp(e.deltaY * 0.001), ZOOM_MIN, ZOOM_MAX);
    panHome = false;
    lastPanAt = clock.getElapsedTime();
  }, { passive: false });

  // ---------- Taille ----------
  let camDist = 8.6, fullDist = 14; // vue normale ; vue d'ensemble pour aménager
  let followX = 0, followY = 0, followZ = 0, editK = 0, extraDist = 0;
  let focus = 0, liftView = 0, chaseView = 0, chaseX = 0, chaseZ = 0;
  let tuck = 1;           // tassé dans sa maison (houseTuck)
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    if (cadre(w, h) !== place) {
      place = cadre(w, h);
      finesse = creerFinesse(window.devicePixelRatio, finesseRetenue(place));
      renderer.setPixelRatio(finesse.valeur);
    }
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    cureRest.set(camera.aspect > 1.2 ? -0.3 : 0, auDessus(margesDe(camera), CURE_BOTTOM, h));
    // Cadre étroit (portrait, carré) : on recule pour que le lieu de vie tienne en largeur ;
    // cadre bas : pour qu'il tienne en hauteur
    const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    // zoom > 1 (accueil) : on s'approche de l'animal
    camDist = Math.max(8.6, FIT_HALF_WIDTH / (halfH * camera.aspect), FIT_HALF_HEIGHT / halfH) / zoom;
    // Inclure les deux coins les plus proches et les grands meubles du dernier rang.
    fullDist = Math.max(3.75 + 9.35 / (halfH * camera.aspect), 6.7 / halfH);
    camera.position.copy(target).addScaledVector(viewDir, camDist);
    camera.lookAt(target);
    glisse = camera.userData.marges ? decalage(h, camera.userData.marges) : shiftUp;
    if (!montree || calm || !camera.userData.marges) decale = glisse; // sinon la vue y va en douceur (loop)
    decaleVue();
    camera.updateProjectionMatrix();
  };
  // L'image remontée ou descendue, pour que l'animal soit au milieu de ce que l'écran laisse voir
  let decale = shiftUp, glisse = shiftUp;
  // Accroché au rideau, sous un écran qui couvre le haut et le bas (accueil) : la vue recule et se relève juste assez pour
  // que le chat reste sous les jauges et le coussin au-dessus du bandeau. Mesuré sur l'image précédente, corrigé en douceur
  const rideau = { k: 1, y: 0 }, coin = new THREE.Vector3();
  const cadreRideau = (dt, distance) => {
    const m = camera.userData.marges, vite = Math.min(1, dt * 3);
    if (!m || !pinned() || !cushion) { rideau.k = lerp(rideau.k, 1, vite); rideau.y = lerp(rideau.y, 0, vite); return; }
    const h = container.clientHeight, px = (x, y, z) => (1 - coin.set(x, y, z).project(camera).y) / 2 * h;
    camera.updateMatrixWorld();
    const haut = px(perch.x, perch.y + 1.05 * tall * shownGrowth, perch.z), bas = px(perch.cushion.x, floorY, perch.cushion.z + .5);
    const debut = m.haut + 8, fin = h - m.bas - 8, k = clamp((bas - haut) / Math.max(80, fin - debut) * rideau.k, 1, 1.9);
    const glisse = haut < debut ? debut - haut : bas > fin ? fin - bas : 0; // px vers le bas (chat trop haut) ou vers le haut
    rideau.k = lerp(rideau.k, k, vite);
    rideau.y = clamp(rideau.y + glisse * 2 * distance * Math.tan(FOV * Math.PI / 360) / h * vite, -1.5, 1.5);
  };
  const decaleVue = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (decale) camera.setViewOffset(w, h, 0, h * decale, w, h);
    else camera.clearViewOffset();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  // ---------- Jouets : ni dans l'animal, ni dans un meuble, ni l'un dans l'autre ----------
  function pushFromPet(x, z, r) {
    const out = { x: 0, z: 0 };
    if (!pet || !adult || inside || act.kind === "cling" || act.kind === "drop") return out;
    const body = bodyAt(shownGrowth), reach = body.r + r;
    for (const c of bodyCircles(body, pet.position.x, pet.position.z, heading)) {
      const dx = x + out.x - c.x, dz = z + out.z - c.z, d = Math.hypot(dx, dz);
      if (d < reach) { out.x += (d ? dx / d : 1) * (reach - d); out.z += (d ? dz / d : 0) * (reach - d); }
    }
    return out;
  }
  // Un jouet posé : poussé par l'animal qui passe, écarté des autres jouets et des meubles
  function nudge(toy, t) {
    const o = toy.obj.position;
    let { x, z } = o;
    for (let turn = 0; turn < 3; turn++) {
      if (act.kind !== "leap") { const p = pushFromPet(x, z, toy.r); x += p.x; z += p.z; }
      for (const other of toys) {
        if (other === toy || other.carried || held?.toy === other || other.obj.position.y > floorY + 0.4) continue;
        const dx = x - other.obj.position.x, dz = z - other.obj.position.z, d = Math.hypot(dx, dz);
        const apart = toy.r + other.r;
        if (d < apart) { x += (d ? dx / d : 1) * (apart - d); z += (d ? dz / d : 0) * (apart - d); }
      }
      if (cushion) { // le coussin de l'urgence « rideau »
        const c = cushion.obj.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), apart = toy.r + 0.75;
        if (d < apart) { x += (d ? dx / d : 1) * (apart - d); z += (d ? dz / d : 0) * (apart - d); }
      }
      for (const s of [...nooks, ...solids]) { const p = pushCircle(s, x, z, toy.r); if (p) { x += p.x; z += p.z; } }
    }
    x = clamp(x, -THROW_BOUNDS.maxX, THROW_BOUNDS.maxX);
    z = clamp(z, throwLimit(), THROW_BOUNDS.maxZ);
    const moved = Math.hypot(x - o.x, z - o.z);
    if (moved < 0.001) return;
    if (toy.fetch) toy.spin += moved * 2; // il roule un peu
    o.x = x; o.z = z;
    mapStale ||= t + 0.5;
  }

  // ---------- La caméra cachée (Espionner, js/cameras.js) ----------
  const oeil = new THREE.Vector3(), vers = new THREE.Vector3(), regard = new THREE.Raycaster(), touches = [], suivi = new THREE.Vector3();
  let palmier = null, palmierDe = null; // celui de la berge (de cette pièce) : ses palmes peuvent le cacher
  // La part de lui (0 à 1) qu'on voit d'une caméra : trois points de son corps, les meubles et le palmier entre nous
  function voitDe(nom) {
    if (mess || ending || act.kind === "folie") return 1; // la mise en scène s'en charge
    if (nom === "face") oeil.copy(camera.position); else { const p = placeDe(shownSpecies, nom); oeil.set(p.x, p.y, p.z); }
    if (palmierDe !== habitat) { palmierDe = habitat; palmier = null; habitat.traverse(o => { if (o.userData.breeze) palmier = o; }); }
    const haut = tall * shownGrowth, avant = bodyAt(shownGrowth).front * .6;
    let vus = 0;
    for (const [h, d] of [[.25, 0], [.85, 0], [.55, avant]]) {
      vers.set(pet.position.x + Math.sin(heading) * d, pet.position.y + haut * h, pet.position.z + Math.cos(heading) * d).sub(oeil);
      regard.far = vers.length() - .3;
      regard.set(oeil, vers.normalize());
      touches.length = 0;
      for (const m of decor) if (m.use !== "floor" && !touches.length) regard.intersectObject(m.obj, true, touches);
      if (!touches.length) palmier?.traverse(m => { if (m.isMesh && !touches.length) THREE.Mesh.prototype.raycast.call(m, regard, touches); }); // le décor ne répond pas au toucher
      if (!touches.length) vus++;
    }
    return vus / 3;
  }
  /** Après la vue de face, qui reste la référence (brume, pluie) : la caméra du coin prend sa place. */
  function placeCachee(t, dt, panic, track) {
    if (act.kind === "folie") faceJusqua = t + 1.2;
    cachees.demenage(shownSpecies);
    if (pet) {
      const milieu = panic ? bazar.center : 0;
      suivi.set(lerp(pet.position.x, 0, milieu), pet.position.y + .6 + 1.2 * liftView, lerp(pet.position.z, PET_Z, milieu));
      if (track) { suivi.x = lerp(suivi.x, chaseX, chaseView); suivi.z = lerp(suivi.z, chaseZ, chaseView); }
    }
    const vue = cachees.image(t, dt, { cible: ready && pet ? suivi : null, format: camera.aspect, ampleur: panic ? bazar.center : Math.min(0, 1.6 * (shownGrowth - 1)), face: t < faceJusqua, voit: voitDe,
      occupe: Boolean(held) || stroking || fingers.size > 0 || (!cachees.auCoin && t - lastPanAt < PAN_RETURN) });
    const fov = vue ? vue.fov : FOV;
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (!vue) return;
    camera.position.set(vue.place.x, vue.place.y, vue.place.z);
    camera.lookAt(oeil.copy(camera.position).add(vue.dir));
  }
  /** Où il est dans l'image, pour les repères : onVise(x, y en pixels, taille), ou rien s'il n'est pas à voir. */
  function viseAnimal() {
    if (!pet || !montree || mess || ending || act.kind === "folie") { onVise(null); return; }
    const haut = tall * shownGrowth;
    vers.set(pet.position.x, pet.position.y + haut * .5, pet.position.z);
    const taille = haut / (2 * camera.position.distanceTo(vers) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * el.clientHeight;
    vers.project(camera);
    onVise(Math.abs(vers.x) > 1.05 || Math.abs(vers.y) > 1.05 ? null : { x: (vers.x + 1) / 2 * el.clientWidth, y: (1 - vers.y) / 2 * el.clientHeight, taille });
  }

  // ---------- Animation ----------
  let shownGrowth = growth, drift = 0;
  let pres = 0; // la rencontre : 1, la vue est tout près de lui
  // Aussi grand que l'écran le permet, en gardant la place de sa bulle (comprise dans les marges de l'accueil)
  const distanceIntime = () => {
    const w = container.clientWidth, h = container.clientHeight, { haut, bas } = margesDe(camera);
    return tall * shownGrowth * h / (2 * Math.tan(FOV * Math.PI / 360) * Math.max(60, Math.min(.46 * (h - haut - bas), .36 * w)));
  };
  // Les ombres : à chaque image sur deux quand ça bouge, sinon dix fois par seconde (il respire, la queue bat)
  let ombres = 0;
  const vu = new THREE.Vector3();
  function ombrer() {
    const bouge = pet && (vu.distanceToSquared(pet.position) > 1e-6 || held || mess || ending || editing || toys.some(o => o.flying || o.carried));
    if (pet) vu.copy(pet.position);
    if (--ombres > 0) return;
    ombres = bouge ? 2 : 6;
    renderer.shadowMap.needsUpdate = true;
  }
  const loop = () => {
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
    const net = montree ? finesse.image(raw) : null;
    if (net) { renderer.setPixelRatio(net); retenirFinesse(place, net); }
    const t = clock.elapsedTime;
    if (decale !== glisse) { // le bandeau arrive ou s'en va
      decale = Math.abs(glisse - decale) < .0008 ? glisse : decale + (glisse - decale) * Math.min(1, dt * 7);
      decaleVue();
    }
    if (habitat && t >= nextLightCheck) {
      nextLightCheck = t + 15;
      const dark = nightAt();
      if (dark !== night) lightRoom(dark);
    }
    if (!calm) habitat?.userData.tick?.(t);
    // Ce qui vole ici (papillon, plume) : seul, il suit son vol ; chassé, il taquine l'animal puis lui échappe
    const proie = prey && habitat?.userData.proie;
    if (proie) {
      if (act.kind !== "hunt" && prey.mode !== "libre") prey.release();
      proie.chasse = act.kind === "hunt";
      if (!proie.la && !proie.chasse) prey.pos = null; // partie : elle réapparaîtra là où le lieu la met
      prey.tick(dt, proie.maison);
      proie.obj.position.set(prey.pos.x, prey.pos.y, prey.pos.z);
    }
    rain?.tick(dt, target.x, floorY);
    if (pet && wasps) wasps.tick(dt, t, pet.position.x, floorY, pet.position.z);
    if (waspy() && !saved && !buzzSound) buzzSound = playSfx("buzz", { volume: stranger ? 0.4 : 0.6, loop: true });
    // La pluie s'entend dès que les bruitages sont prêts (premier toucher sur iPhone)
    if (rainy() && !rainSound) rainSound = playSfx("rain", { volume: stranger ? 0.5 : 0.8, loop: true });
    // Urgence : il laisse tout tomber (s'il est parti se promener, il revient en vitesse)
    if (pet && urgency && !urgentOk(act)) {
      if ((act.kind === "away" || act.trip === "out") && !pinned()) comeBack(t, true);
      else { act = urgentAct(t); stroking = false; }
    }
    // Un nouvel objet dans sa pièce : dès qu'il ne fait rien d'important, il va le voir
    if (decouverte && !parle && !rencontre && pet && ready && !pending && !greeting && !urgency && !mess && !ending && !sick() && !healDue && !editing && !held && !stroking && !away && !inside && !pile &&
        (["idle", "look", "sit", "sniff", "explore"].includes(act.kind) || (act.kind === "walk" && act.route !== undefined && !act.trip && !act.zoom))) act = nextAction(t);
    // Un Bazar interrompt les activités spontanées, jamais les soins ou les jeux.
    if ((mess || ending) && ready && !urgency && !editing && !held && !stroking) {
      if (away || act.trip === "out") comeBack(t, true);
      else if (["lie", "look", "sniff", "sit", "hunt", "explore", "offer", "drink"].includes(act.kind) ||
          (act.kind === "walk" && !act.then && (!act.bowl || act.drink) && !act.trip && !act.stranger && !act.flee)) {
        if (act.kind === "lie" && act.exit) leaveBed(act.exit);
        act = { kind: "idle", until: t + 2 };
      }
    }
    const playing = (mess || ending) && ready && !urgency && !editing && !held && !stroking && act.kind === "idle" && t >= pettingUntil;
    if (playing && mess) bazar ??= createBazar(scene, shownSpecies, mess.level, calm, cloneModel, habitat.userData.foliage, shadow, stranger ? .8 : 1, voix());
    if (ending) tickEnding(t, dt, playing);
    const panic = playing && bazar;
    // Malade (hors urgence) : il ne joue pas, ne rapporte pas, et revient s'il était en promenade
    if (pet && sick() && !urgency) {
      if (away) comeBack(t);
      else if (unfitWhenSick(act)) act = nextAction(t);
    }
    // Il vient d'apparaître malade (une fois la mémoire du cadre précédent reprise) : il lève la tête et gémit
    if (pet && moanDue && !pending && sick() && !urgency && act.kind !== "leap" && !act.trip) {
      moanDue = false;
      const key = memory ?? `${shownSpecies}:${stranger}`, now = performance.now() / 1000;
      if (!(now - (MOANED.get(key) ?? -Infinity) < MOAN_AGAIN)) {
        MOANED.set(key, now);
        moan(t, { kind: "moan", until: t + 2.4 }, { emote: 2, volume: stranger ? 0.5 : 0.8, delay: 0.3 });
      }
    }
    if (pet && healDue && !pending) tickHeal(t);
    if (pet && pousse) tickPousse(t);
    // Le bonjour de l'ouverture : décidé une fois la mémoire reprise ; s'il est juste devant nous et qu'on ne le
    // voit pas encore, il part de plus loin (il accourt) ; il démarre quand la pièce apparaît.
    if (greetDue && pet && ready && !pending) {
      greetDue = false;
      const key = memory ?? shownSpecies, now = performance.now() / 1000;
      const how = greetKind({ gap: now - (GREETED.get(key) ?? -Infinity), asleep: act.kind === "lie" && Boolean(act.sleep), sick: sick(), calm,
        urgent: Boolean(urgency || mess || ending || editing), ...mood });
      if (how && walkMap && !away && !act.trip && !inside && !act.bed) {
        GREETED.set(key, now);
        greeting = how;
        const to = giveSpot();
        const far = !montree && how === "run" && Math.hypot(to.x - pet.position.x, to.z - pet.position.z) < 1.5 && pickTarget(walkMap, to, Math.random, { min: 2, max: 3.5 });
        if (far) { pet.position.x = far.x; pet.position.z = far.z; heading = headingTo(far.x, far.z, to.x, to.z); }
      }
    }
    if (greeting && montree) {
      if (!rencontre && !hungryOnReturn && (enviesOk() || (greeting === "walk" && !urgency && !mess && !ending && !sick() && !stroking && !held && !inside && !away && !pile))) act = greet(greeting, t);
      greeting = null;
    }
    if (folies && !rencontre && montree && !aVenir && t > prevoirA && dansCombien(folies) < 25) { if (prevoirA) prevois(t); else prevoirA = t + 2.5; } // la pièce d'abord
    if (folies && !rencontre && cEstLHeure(folies) && pet) {
      if (!libreDeRire(t)) reveille(t);
      else if (cachees?.auCoin) faceJusqua = t + 1.5; // mis en scène de face : on change d'abord de caméra
      else lanceFolie(t);
    }
    if (folie?.act && folie.act !== act) folie.fin(camera); // fini à l'image d'avant
    if (attente.length && act.kind !== "folie") rattrape();
    // Rond qui pulse là où agir : au pied du palmier (averse), là où poser le coussin (rideau)
    const hintAt = stranger || act.kind === "away" ? null
      : rainy() && shelter && !saved && !act.shelter ? shelter
      : pinned() && act.kind === "cling" ? perch.spot : null;
    hint.visible = Boolean(hintAt);
    if (cushion && !cushion.drag) cushion.obj.position.y = floorY + (pinned() && !stranger ? Math.abs(Math.sin(t * 3)) * 0.06 : 0); // « prends-moi »
    if (hint.visible) {
      const p = (t * 1.2) % 1;
      hint.position.set(hintAt.x, floorY + 0.02, hintAt.z);
      hint.scale.setScalar(0.7 + p * 0.6);
      hint.material.opacity = 0.85 * (1 - p);
    }
    if (pet && act.kind === "away" && t > act.until) comeBack(t);
    if (pet) {
      const petting = t < pettingUntil;
      const sad = mood.hunger < 35 || mood.love < 35;
      const happy = mood.hunger > 75 && mood.love > 75;
      const ill = sick();
      if (trustUntil && t > trustUntil) {
        trustUntil = 0;
        if (act.accepted || t < pettingUntil + 0.5) { // « bon, ça suffit » : pfff, et il s'en va
          stroking = false;
          pettingUntil = 0;
          emotes.show("huff", 1.5, t);
          playSfx("huff");
          const to = walkMap && pickTarget(walkMap, { x: pet.position.x, z: pet.position.z }, Math.random, { min: 1.5, max: 3 });
          act = to && !calm ? { kind: "walk", to, then: null, stranger: true, emoted: true }
            : { kind: "snub", stranger: true, start: t, until: t + 2.5, emoted: true };
        }
      }
      if (act.until !== undefined && t > act.until && !(parle && ["sit", "lie", "attention"].includes(act.kind))) { // il finit d'abord sa phrase
        const serve = act.serve;
        // Réveillé dans son panier : il en sort par l'avant avant de faire autre chose
        if (act.kind === "eat") { // repas fini : la portion a disparu, il est content
          removePile();
          emotes.show("heart", 1.4, t);
          crie(`hello_${voix()}`);
          bounceStart = t;
          moodEmoteAt = t + 6;
          soif = Math.random() < 0.7;
          act = { kind: "idle", until: t + 1.5 };
        } else {
          if (act.kind === "playdead") { bounceStart = t; emotes.show("bang", 0.9, t); }
          if (serve) serveMeal(t);
          else act = parle ? { kind: "attention", start: t, until: t + 30, emoted: true, parole: true } : afterActivity(t); // en pleine phrase : il reste avec nous
        }
      }
      // Il part de son panier ou de son arbre : d'un bond ; de sa maison : par la porte
      if (inside && act.kind !== "lie" && (["fetch", "chase"].includes(act.kind) || (act.kind === "walk" && !("next" in act)))) act = getOut(t, act);

      // ----- Expressions : une bulle au début de certaines activités, et selon l'humeur -----
      if (!act.emoted) {
        act.emoted = true;
        if (act.kind === "sniff") emotes.show("question", 1.6, t);
        else if (act.kind === "walk" && act.then) emotes.show("bang", 1.3, t);
        else if (act.kind === "attention" && act.greet === "walk") emotes.show(mood.hunger < 35 ? "hungry" : "sad", 2.2, t); // ce qui ne va pas
        else if (act.kind === "attention" && act.greet) { // bonjour ! un petit saut, sa voix
          emotes.show("heart", 1.6, t);
          crie(`hello_${voix()}`, { every: 3 });
          bounceStart = t;
        }
        else if (act.kind === "attention") emotes.show(ill ? "sick" : "heart", 1.6, t);
        else if (act.kind === "play") emotes.show("star", 1.4, t);
      }
      // La sieste (Zzz) seulement s'il va bien : triste, affamé ou malade, couché, il montre ce qui ne va pas
      if (act.kind === "lie" && act.sleep && sleeping > 0.8 && !emotes.kind && !ill) emotes.show("zzz", 2.4, t);
      if (!panic && t > moodEmoteAt && ["idle", "walk", "look", "lie"].includes(act.kind) && !emotes.kind) {
        if (ill) emotes.show("sick", 2.2, t);
        else if (mood.hunger < 35) emotes.show("hungry", 2.2, t);
        else if (sad) emotes.show("sad", 2.2, t);
        else if (happy) emotes.show("note", 2, t);
        moodEmoteAt = t + (sad || ill ? 5 : 8) + Math.random() * 5;
      }
      // Chez soi, le seul cœur rejoint la jauge. En visite, la scène répond elle-même.
      if (stranger && petting && !ill && !calm && t > heartAt) { emotes.heart(t); heartAt = t + 0.35; }

      // ----- Ce que fait l'animal -----
      let want = heading;     // cap visé
      let moving = false;
      let pitch = sad || ill ? 0.15 : 0;   // tête : basse s'il est triste ou malade
      let yaw = 0;
      let lieTarget = 0, sitTarget = 0, sleepTarget = 0;
      let lift = null;        // accroché ou en saut : hauteur imposée (pas le sol)
      let dropK = 0;          // avancée du saut du rideau
      const jeu = act.kind === "folie" ? folie.jeu(t, pourFolie()) : null;
      // Caressé longtemps : il se couche, tout content, la tête vers nous
      const cuddled = petting && stroking && t - strokeStart > 0.9;
      if (act.kind === "walk") {
        const detour = headFor(act.to, t);
        if (inside && stuck(t)) inside = null; // sa porte est bouchée par un meuble : il en est écarté en douceur
        const via = inside ? act.to : detour; // de sa maison : tout droit par la porte
        const dx = via.x - pet.position.x, dz = via.z - pet.position.z;
        const leg = Math.hypot(dx, dz);
        let dist = Math.hypot(act.to.x - pet.position.x, act.to.z - pet.position.z);
        want = headingTo(pet.position.x, pet.position.z, via.x, via.z);
        if (Math.abs(shortestAngle(heading, want)) < (act.zoom ? 1.2 : 0.4)) { // il se tourne d'abord, puis avance (en pleine course, il dérape)
          const speed = act.greet === "run" ? 2.2 : walkSpeed(act, { sad, ill });
          elan = lerp(elan, 1, Math.min(1, dt * 5));
          const freine = act.route?.length || act.bed || act.bowl || act.then ? 1 : Math.min(1, .25 + dist * 2.5);
          const step = Math.min(leg, speed * dt * Math.max(.2, elan) * freine);
          pet.position.x += (dx / (leg || 1)) * step;
          pet.position.z += (dz / (leg || 1)) * step;
          moving = step > 0;
          gait += step * 11;
        }
        // Bouché : presque arrivé, c'est bon (toujours pour l'abri) ; sinon il renonce
        if (dist >= 0.04 && !inside && stuck(t)) {
          if (act.shelter || act.trip || act.next || dist < 0.8) dist = 0;
          else act = { kind: "idle", until: t + 1, start: t };
        }
        if (act.kind !== "walk") { /* il a renoncé */ }
        else if (dist < 0.04 && act.next) act = { ...act.next, ...(act.next.kind === "look" && { from: heading, start: t }), ...(act.next.greet && { until: t + 2.5 }), ...(act.next.duree && { start: t, until: t + act.next.duree }) };
        else if (dist < 0.04 && act.trip && act.route.length) {
          act = { ...stroll(act.route), trip: act.trip, hurry: act.hurry };
        } else if (dist < 0.04 && act.trip === "out") {
          act = { kind: "away", start: t, until: t + durationOf("away") };
        } else if (dist < 0.04 && act.shelter) {  // sous les palmes : il s'ébroue
          arriveShelter(t);
        } else if (dist < 0.04 && act.trip === "back") {
          arriveBack(t);
        } else if (dist < 0.04 && act.bed && isTree(act.bed)) { // au pied de son arbre : il saute sur le plateau
          const top = treeTop(act.bed);
          const nap = { kind: "lie", sleep: act.sleep !== false, bed: act.bed, exit: act.exit, until: t + 0.9 + auLit(act), start: t + 0.9 };
          act = top && !calm ? leap(t, top, nap) : nap;
          playSfx("boing", { volume: 0.5 });
        } else if (dist < 0.04 && act.bed) {     // devant son panier : il s'y installe pour dormir
          const nap = { kind: "lie", sleep: act.sleep !== false, bed: act.bed, exit: act.exit, until: t + 0.9 + auLit(act), start: t };
          if (isHouse(act.bed) || calm) act = nap;
          else { // il saute par-dessus le bord
            const c = restSpot(act.bed);
            act = leap(t, { x: c.x, y: bedTop(act.bed), z: c.z }, nap);
          }
        } else if (dist < 0.04 && act.bowl) {    // devant sa gamelle : il mange, ou il boit
          const { bowl, face, drink } = act;
          act = { kind: drink ? "drink" : "eat", face, bowl, drink, pile: !drink && Boolean(pile), start: t + 0.3, until: t + (drink ? 3.5 + Math.random() * 2 : 4.3), emoted: true };
          if (!drink) mealSound(0);
        } else if (dist < 0.04) {
          const { then, route, bouts, zoom: zooming } = act;
          if (then) { // au jouet : une partie de 2 à 4 manches (une seule s'il est venu parce qu'on l'a touché)
            act = { kind: "play", toy: then, until: t + 1.6, start: t, bouts: bouts ?? 2 + Math.floor(Math.random() * 3) };
            then.hopAt = t + 0.25;
            bounceStart = t + 0.12;
          } else if (route?.length && zooming) { // course folle : il repart aussitôt dans l'autre sens
            act = { ...stroll(route), zoom: true, emoted: true };
          } else if (route?.length) { // en balade : il renifle parfois avant l'étape suivante
            act = Math.random() < 0.45 ? { kind: "sniff", until: t + durationOf("sniff"), start: t, route } : stroll(route);
          } else if (zooming) act = { kind: "sit", pant: true, until: t + 4, start: t, emoted: true }; // essoufflé, content
          else act = { kind: "idle", until: t + 1 + Math.random() * 1.5, start: t };
        }
      } else if (jeu) {
        want = jeu.want;
        yaw = jeu.yaw ?? 0;
        pitch = jeu.pitch ?? 0;
        moving = Boolean(jeu.marche);
        sitTarget = jeu.assis ?? 0;
      } else if (act.kind === "fetch") {
        // Il poursuit le jouet même en vol, le prend, puis le rapporte devant nous.
        const o = act.toy.obj.position;
        const back = act.phase === "return" || act.phase === "away";
        const to = act.phase === "away" ? act.away // il part le garder pour lui
          : back ? act.home ??= giveSpot() : { x: o.x, z: o.z }; // cible fixe, indépendante du suivi
        const via = headFor(to, t);
        const dx = via.x - pet.position.x, dz = via.z - pet.position.z, leg = Math.hypot(dx, dz);
        let dist = Math.hypot(to.x - pet.position.x, to.z - pet.position.z);
        const reach = back ? 0.05 : grabReach(act.toy);
        want = headingTo(pet.position.x, pet.position.z, via.x, via.z);
        if (act.toy.flying) trail.since = trail.begin = t; // il attend que le jouet retombe : pas bloqué
        const blocked = dist > reach && (stuck(t) || t - trail.begin > 9);
        if (blocked && back) dist = 0; // presque rendu : il le pose là
        if (blocked && !back && !act.toy.flying) {
          if (dist < reach + 0.5) dist = reach;
          else { // coincé dans un recoin : « ? », et le jouet rebondit par-dessus les meubles jusqu'à lui
            emotes.show("question", 1.6, t);
            springBack(act.toy);
          }
        }
        if (dist > reach && leg > 0.001 && Math.abs(shortestAngle(heading, want)) < 0.6) {
          const step = Math.min(via === to ? dist - reach * 0.9 : leg, (act.phase === "away" ? 1.4 : back ? 2 : 2.6) * dt);
          pet.position.x += (dx / leg) * step;
          pet.position.z += (dz / leg) * step;
          moving = step > 0;
          gait += step * 11;
        }
        if (!back && dist <= reach && !act.toy.flying) { // attrapé
          act.toy.carried = true;
          buildMap();
          act.phase = act.keep ? "away" : "return";
          if (act.keep) { act.away = farSpot(); emotes.show("note", 1.4, t); } // « c'est à moi »
          else emotes.show("star", 1.2, t);
        } else if (act.phase === "return" && act.tease && dist <= 1.3) { // presque rendu… et non !
          act.phase = "away";
          act.away = farSpot();
          emotes.show("haha", 1.6, t);
          playSfx(`stranger_${voix()}`, { volume: 0.5 });
          bounceStart = t;
        } else if (act.phase === "away" && dist <= 0.06) { // gardé pour lui : il le pose et joue tout seul
          const toy = act.toy;
          toy.carried = false;
          toy.obj.scale.setScalar(1);
          toy.obj.position.y = toy.baseY = floorY;
          toy.spin = toy.obj.rotation.y;
          buildMap();
          act = { kind: "play", toy, until: t + 1.6, start: t, bouts: calm ? 0 : 1, stranger: true };
          toy.hopAt = t + 0.25;
          bounceStart = t + 0.12;
        } else if (back && dist <= 0.06) {               // rapporté : il le pose devant nous
          const toy = act.toy;
          toy.carried = false;
          toy.obj.scale.setScalar(1);
          toy.obj.position.y = toy.baseY = floorY;
          toy.spin = toy.obj.rotation.y;
          buildMap();
          if (act.offer) { // apporté de lui-même : il attend qu'on le lance
            act = { kind: "offer", toy, start: t, until: t + OFFER_WAIT, emoted: true };
            emotes.show("bang", 1.4, t);
            toy.hopAt = t + 0.3;
          } else {
            act = { kind: "attention", until: t + 2.5, emoted: true };
            emotes.show("heart", 1.6, t);
            crie(`hello_${voix()}`);
            bounceStart = t + 0.1;
          }
        }
      } else if (act.kind === "chase") { // il court après le jouet qu'il vient de pousser
        const o = act.toy.obj.position;
        const goal = { x: o.x, z: o.z }, via = headFor(goal, t);
        const dx = via.x - pet.position.x, dz = via.z - pet.position.z, leg = Math.hypot(dx, dz);
        const dist = Math.hypot(o.x - pet.position.x, o.z - pet.position.z);
        const reach = grabReach(act.toy);
        want = headingTo(pet.position.x, pet.position.z, via.x, via.z);
        if (dist > reach && leg > 0.001 && Math.abs(shortestAngle(heading, want)) < 0.6) {
          const step = Math.min(via === goal ? dist - reach * 0.9 : leg, 1.3 * dt);
          pet.position.x += (dx / leg) * step;
          pet.position.z += (dz / leg) * step;
          moving = step > 0;
          gait += step * 11;
        }
        if (dist <= reach && !act.toy.flying) { // rattrapé : il bondit dessus, manche suivante
          act = { kind: "play", toy: act.toy, until: t + 1.6, start: t, bouts: act.bouts };
          act.toy.hopAt = t + 0.25;
          bounceStart = t + 0.12;
        }
      } else if (act.kind === "hunt") { // il guette ce qui vole, bondit, le rate, lui court après (il ne l'attrape jamais)
        const g = prey.ground();
        const dist = Math.hypot(g.x - pet.position.x, g.z - pet.position.z);
        want = headingTo(pet.position.x, pet.position.z, g.x, g.z);
        if (!habitat.userData.proie.la || !enviesOk()) act = endHunt(t); // elle est partie (la nuit tombe, la plume se pose)
        else if (act.phase === "stalk") { // tassé, tête basse, l'arrière qui remue
          sitTarget = 0.5;
          pitch = 0.2;
          if ((t > act.ready && prey.mode === "taquine" && dist < 3.2) || t > act.start + 4) { act.phase = "pounce"; act.start = t; act.dodged = false; bounceStart = t; }
        } else {
          const pounce = act.phase === "pounce";
          const via = headFor(g, t);
          const dx = via.x - pet.position.x, dz = via.z - pet.position.z, leg = Math.hypot(dx, dz);
          want = headingTo(pet.position.x, pet.position.z, via.x, via.z);
          if (dist > 0.5 && leg > 0.001 && Math.abs(shortestAngle(heading, want)) < 0.6) {
            const step = Math.min(via === g ? dist - 0.45 : leg, (pounce ? 2.6 : 2.2) * dt);
            pet.position.x += (dx / leg) * step;
            pet.position.z += (dz / leg) * step;
            moving = step > 0;
            gait += step * 11;
          }
          pitch = -0.2; // le nez en l'air, vers elle
          if (pounce && !act.dodged && t - act.start > 0.22) { act.dodged = true; prey.dodge(here()); }
          if (pounce && t - act.start > 0.45) { act.phase = "chase"; act.start = t; }
          else if (!pounce && ((dist <= 0.5 && prey.mode === "taquine") || t - act.start > 2.5 || stuck(t))) {
            if (--act.bouts > 0 && !stuck(t)) { act.phase = "stalk"; act.start = t; act.ready = t + 0.6 + Math.random() * 0.5; }
            else act = endHunt(t);
          }
        }
      } else if (act.kind === "explore") { // un moment à lui
        if (act.how === "roll") lieTarget = 1;                   // sur le dos, il se roule (roulis plus bas)
        else if (act.how === "birds") {                          // assis, il suit les oiseaux du regard
          sitTarget = 1;
          pitch = -0.35;
          yaw = 0.5 * Math.sin((t - act.start) * 1);
        } else pitch = 0.35 * Math.sin(Math.PI * clamp((t - act.start) / 2.2, 0, 1)); // il s'étire, tête basse
      } else if (act.kind === "offer") { // assis devant le jouet qu'il nous a apporté : il le regarde, nous regarde
        sitTarget = 1;
        want = camHeading();
        if (Math.floor((t - act.start) / 1.5) % 2) {
          const o = act.toy.obj.position;
          yaw = clamp(shortestAngle(heading, Math.atan2(o.x - pet.position.x, o.z - pet.position.z)), -0.6, 0.6);
          pitch = 0.3;
        }
      } else if (act.kind === "watch") {
        want = headingTo(pet.position.x, pet.position.z, act.toy.obj.position.x, act.toy.obj.position.z);
      } else if (act.kind === "play") {
        want = headingTo(pet.position.x, pet.position.z, act.toy.obj.position.x, act.toy.obj.position.z);
      } else if (act.kind === "lie") {
        lieTarget = 1;
        if (act.sleep) sleepTarget = 1;
        if (act.pose) want = camHeading() + (act.sleep ? .7 : .3);
        if (act.bed) inside = act.bed;
        if (act.bed && isHouse(act.bed)) { // il se retourne devant la porte, puis recule dedans en rampant
          // (se retourner à l'intérieur lui faisait traverser les murs)
          want = act.bed.obj.rotation.y;
          if (Math.abs(shortestAngle(heading, want)) < 0.3) {
            const o = houseSpot(act.bed);
            pet.position.x = lerp(pet.position.x, o.x, Math.min(1, dt * 1.2));
            pet.position.z = lerp(pet.position.z, o.z, Math.min(1, dt * 1.2));
          }
        } else if (act.bed) { // il grimpe au milieu de son panier (ou reste sur son plateau)
          const c = restSpot(act.bed) ?? pet.position;
          pet.position.x = lerp(pet.position.x, c.x, Math.min(1, dt * 2));
          pet.position.z = lerp(pet.position.z, c.z, Math.min(1, dt * 2));
        }
      } else if (act.kind === "away") {
        // De trois quarts, il observe la rive ou le paysage, puis renifle le sol.
        const age = t - act.start;
        want = (pet.position.x < 0 ? 1 : -1) * (1.7 + .26 * Math.sin(age * .7));
        yaw = .48 * Math.sin(age * 1.4);
        pitch = .44 * Math.max(0, Math.sin(age * 1.2)) ** 4;
      } else if (act.kind === "sit") {
        sitTarget = 1;
        yaw = Math.sin((t - act.start) * 0.9) * 0.5; // assis, il regarde autour de lui
      } else if (act.kind === "sniff") {
        pitch = 0.4 + Math.sin(t * 9) * 0.06;
      } else if (act.kind === "look") {
        yaw = Math.sin((t - act.start) * 1.4) * 0.6;
        want = act.from + Math.sin((t - act.start) * 1.4) * 0.3;
      } else if (act.kind === "eat" || act.kind === "drink") {   // tête dans la gamelle (ou au sol), il mâche, ou lape à petits coups
        want = headingTo(pet.position.x, pet.position.z, act.face.x, act.face.z);
        const bord = act.bowl ? (act.bowl.box.max.y - act.bowl.box.min.y) / (tall * shownGrowth) : 0.35; // sa gamelle lui arrive à quelle hauteur ?
        const baisse = clamp(1.05 - 1.15 * bord, 0.08, 0.75);
        pitch = t > act.start ? baisse + (act.drink ? Math.sin(t * 17) * 0.04 : Math.sin(t * 12) * 0.09) : 0.25;
        if (act.bowl && bord < 0.4) lieTarget = 0.4; // gamelle basse : il se tasse
        if (act.bowl && !calm) { // le museau au-dessus de la gamelle
          const { solid } = act.bowl;
          const rest = distanceTo(solid, pet.position.x, pet.position.z) - bodyAt(shownGrowth).front + (bord > 0.5 ? 0.18 : bord < 0.3 ? 0.5 : 0.38); // haute : au bord seulement
          if (rest > 0) {
            const dx = act.face.x - pet.position.x, dz = act.face.z - pet.position.z, d = Math.hypot(dx, dz) || 1;
            pet.position.x += dx / d * rest * Math.min(1, dt * 4);
            pet.position.z += dz / d * rest * Math.min(1, dt * 4);
          }
        }
        if (pile && act.pile) {
          const k = Math.min(1, Math.max(0, (t - act.start) / (act.until - act.start)));
          pile.reste = Math.min(pile.reste ?? 1, Math.max(0.05, 1 - k * 0.95));
          pile.obj.scale.setScalar(pile.scale * pile.reste); // la portion diminue bouchée après bouchée
        }
      } else if (act.kind === "shiver") { // sous la pluie : tassé, tête basse, il grelotte
        sitTarget = 0.7;
        pitch = 0.3;
        yaw = Math.sin(t * 1.1) * 0.25;
        if (!emotes.kind && t > urgentEmoteAt) { emotes.show("sad", 2, t); urgentEmoteAt = t + 4 + Math.random() * 2; }
      } else if (act.kind === "cling") { // accroché au rideau, de dos ; il gigote et jette un œil vers nous
        want = Math.PI - 0.55;
        yaw = 0.6;
        pitch = -0.2;
        moving = !calm;
        gait += dt * 5;
        lift = perch.y + Math.sin(t * 2.3) * 0.03;
        if (!emotes.kind && t > urgentEmoteAt) { emotes.show(Math.random() < 0.5 ? "bang" : "sad", 1.6, t); urgentEmoteAt = t + 3 + Math.random() * 2; }
        if (!stranger) crie(`hello_${voix()}`, { every: 7, volume: 0.6 });
      } else if (act.kind === "swat") { // il se retourne vers une guêpe, tête levée, et claque des mâchoires
        want = act.to;
        pitch = -0.35 + Math.abs(Math.sin((t - act.start) * 14)) * 0.2;
        yaw = Math.sin((t - act.start) * 9) * 0.4;
        if (!emotes.kind && t > urgentEmoteAt) { emotes.show(Math.random() < 0.6 ? "angry" : "bang", 1.2, t); urgentEmoteAt = t + 2 + Math.random() * 2; }
      } else if (act.kind === "leap") { // saut en arc : sur l'arbre à chat, ou en bas
        const k = Math.min(1, (t - act.start) / 0.8);
        pet.position.x = lerp(act.from.x, act.to.x, k);
        pet.position.z = lerp(act.from.z, act.to.z, k);
        lift = lerp(act.from.y, act.to.y, k) + Math.sin(k * Math.PI) * 0.9;
        want = headingTo(act.from.x, act.from.z, act.to.x, act.to.z);
        if (k >= 1) { groundY = act.to.y; inside = act.then.bed ?? null; act = act.then; }
      } else if (act.kind === "drop") { // il saute du rideau sur le coussin
        const k = calm ? 1 : Math.min(1, (t - act.start) / 0.8);
        const to = cushion ? cushion.obj.position : perch.spot;
        pet.position.x = lerp(act.from.x, to.x, k);
        pet.position.z = lerp(act.from.z, to.z, k);
        lift = lerp(act.from.y, floorY + CUSHION_TOP, k) + Math.sin(k * Math.PI) * 0.7;
        want = camHeading();
        dropK = k;
        if (k >= 1) landOnCushion(t);
      } else if (act.kind === "shake") { // il s'ébroue pour sécher
        want = camHeading();
      } else if (act.kind === "moan") { // malade : couché, il lève la tête vers nous et gémit
        lieTarget = 1;
        want = camHeading();
        pitch = -0.3;
      } else if (act.kind === "heal") { // guéri : debout, il s'ébroue, puis saute de joie (cœurs)
        want = camHeading();
        if (!act.hopped && t - act.start > 1.1) { act.hopped = true; bounceStart = t; emotes.show("heart", 1.6, t); }
        if (act.hopped && t - act.start < 2.4 && t > heartAt) { emotes.heart(t); heartAt = t + 0.25; }
      } else if (act.kind === "attention") {
        want = act.face ? headingTo(pet.position.x, pet.position.z, act.face.x, act.face.z) : camHeading();
        if (cuddled) lieTarget = 1;
        if (act.cherche) pitch = .62 * Math.min(1, Math.max(0, 1.6 * Math.sin((t - act.start) * 1.15 + .4))); // il cherche par terre, puis nous regarde
      } else if (act.kind === "dodge") {  // bond de côté, sans nous quitter des yeux
        const k = Math.min(1, (t - act.start) / 0.45), e = 1 - (1 - k) * (1 - k);
        pet.position.x = lerp(act.from.x, act.to.x, e);
        pet.position.z = lerp(act.from.z, act.to.z, e);
        want = camHeading();
        pitch = -0.15;
      } else if (act.kind === "hiss") {
        want = camHeading();
        pitch = -0.2;
      } else if (act.kind === "snub") {
        want = camHeading() + Math.PI;
        sitTarget = 1;
        yaw = t - act.start > 2 ? 1 : 0; // un coup d'œil vexé par-dessus l'épaule
      } else if (act.kind === "playdead") {
        want = camHeading() + Math.PI / 2;
      } else if (act.kind === "spin") {
        heading += dt * 13;
        want = heading;
      } else if (act.glance) { // idle : un coup d'œil vers nous (se tourne à moitié, la tête fait le reste)
        want = heading + shortestAngle(heading, camHeading()) * 0.4;
        yaw = Math.max(-0.6, Math.min(0.6, shortestAngle(heading, camHeading()) * 0.6));
      } else { // idle : il regarde autour de lui, dans sa vie, sans se tourner vers nous
        yaw = Math.sin(t * 0.8) * 0.4;
      }
      // Un détail dans son champ de vision attire son regard, sans détourner ses pas.
      const interest = habitat.userData.interest;
      if (guet && t > guet.fin) guet = null;
      if (guet && !petting && ["guet", "lie", "away", "walk"].includes(act.kind)) {
        const dx = guet.ou.x - pet.position.x, dz = guet.ou.z - pet.position.z, vers = Math.atan2(dx, dz);
        if (act.kind === "guet") { // derrière lui, il se tourne de profil et la tête fait le reste : on voit toujours son visage
          const face = camHeading();
          let tour = shortestAngle(face, vers);
          if (act.cote && Math.abs(tour) > 2.3) tour = act.cote * Math.abs(tour); // pile dans son dos : il garde le même côté
          act.cote = Math.sign(tour);
          want = face + clamp(tour, -1.9, 1.9);
          const ecart = Math.abs(shortestAngle(heading, want));
          act.assis = ecart < (act.assis ? 1.1 : 0.45);
          if (ill) lieTarget = 1; else sitTarget = act.assis ? 1 : 0;
        }
        if (act.kind !== "walk" || Math.abs(shortestAngle(heading, vers)) < 1.9) {
          yaw = clamp(shortestAngle(heading, vers), -0.95, 0.95);
          pitch = clamp(Math.atan2(pet.position.y + tall * shownGrowth * .77 - guet.ou.y, Math.hypot(dx, dz)), -0.5, 0.42);
        }
        sleepTarget = 0;
      } else if (interest && !calm && !sad && !ill && !petting && !urgency && !act.glance && (act.kind === "idle" || act.kind === "sit")) {
        const dx = interest.x - pet.position.x, dz = interest.z - pet.position.z;
        const angle = shortestAngle(heading, Math.atan2(dx, dz));
        if (Math.abs(angle) < 1.75) {
          yaw = clamp(angle, -.64, .64);
          const eyeY = pet.position.y + tall * shownGrowth * .77;
          pitch = clamp(Math.atan2(eyeY - interest.y, Math.hypot(dx, dz)), -.4, .34);
        }
      }
      // Dans sa maison, il reste tourné vers la porte : pivoter lui ferait traverser les murs
      if (inside && isHouse(inside) && act.kind !== "walk") want = inside.obj.rotation.y;
      // Il refuse de manger : la tête se détourne de nous (réveillé s'il dormait), le corps continue ce qu'il faisait
      if (t - refuseAt < REFUSE && act.kind !== "leap" && !urgency) {
        yaw = refuseSide * 0.95;
        if (act.kind === "look") want = heading; // il ne se balance plus
        pitch = -0.1;
        sleepTarget = 0;
      }
      heading += shortestAngle(heading, want) * Math.min(1, dt * (jeu?.vif ?? 5));
      // Jamais dans un meuble : ce qui dépasse (il pivote, on pose un meuble sur lui) le fait s'écarter
      if (lift === null && !["leap", "cling", "drop"].includes(act.kind)) {
        const body = bodyAt(shownGrowth), except = act.kind === "eat" || act.kind === "drink" ? act.bowl : null;
        if (inside && act.kind !== "lie" && !bodyCircles(body, pet.position.x, pet.position.z, heading).some(c => distanceTo(inside.solid, c.x, c.z) < body.r)) inside = null;
        const near = solids.filter(s => !s.d || (s.d !== inside && s.d !== except));
        const p = pushBody(near, body, pet.position.x, pet.position.z, heading);
        const dx = p.x - pet.position.x, dz = p.z - pet.position.z, d = Math.hypot(dx, dz);
        if (d > 0.001) {
          const step = calm ? d : Math.min(d, 3.4 * dt);
          pet.position.x += dx / d * step;
          pet.position.z += dz / d * step;
          if (step > 0.4 * dt && !moving) { moving = true; gait += step * 11; }
        }
      }
      energy = Math.min(1, Math.max(0, energy + energyRate(act.zoom ? "zoom" : act.kind, Boolean(act.sleep) && sleeping > 0.5) * dt));
      lying = lerp(lying, lieTarget, Math.min(1, dt * (lieTarget ? 2 : 4)));
      sitting = lerp(sitting, sitTarget, Math.min(1, dt * (sitTarget ? 2.5 : 4)));
      sleeping = lerp(sleeping, sleepTarget, Math.min(1, dt * (sleepTarget ? 0.8 : 4)));
      if (!moving) elan = 0;
      const pivot = Math.abs(shortestAngle(trace.cap, heading)) / Math.max(dt, 1e-3);  // il se tourne : il piétine, il ne glisse pas
      const pace = lift === null ? Math.hypot(pet.position.x - trace.x, pet.position.z - trace.z) / Math.max(dt, 1e-3) : 0;
      Object.assign(trace, { x: pet.position.x, z: pet.position.z, cap: heading });
      walking = lerp(walking, moving ? 1 : rig?.foulees && pivot > .35 && act.kind !== "spin" ? .7 : 0, Math.min(1, dt * 8));
      headYaw = lerp(headYaw, yaw, Math.min(1, dt * (jeu?.vif ?? 4)));
      headPitch = lerp(headPitch, pitch, Math.min(1, dt * (jeu?.vif ?? 4)));

      // ----- Posture -----
      shownGrowth = lerp(shownGrowth, growth * (sad || ill ? 0.95 : 1), 0.05);
      const slow = sad || ill || lying > 0.5;
      const dog = shownSpecies === "chien", cat = shownSpecies === "chat";
      breathPhase += dt * (slow ? 1.2 : dog ? 2.9 : cat ? 2.25 : 1.85) * (act.pant ? 2.5 : 1); // essoufflé après sa course
      const breath = calm ? 0 : Math.sin(breathPhase) * (slow ? 0.014 : 0.02);
      // Sauts : quand on le touche, en jouant, et de temps en temps s'il est heureux
      const hop = jump(calm || ill ? -1 : t - bounceStart); // malade : pas de petits sauts
      const step = rig?.foulees ? 0 : walking * Math.sin(gait) ** 2; // les compagnons ont leur propre rebond (js/squelette.js)
      const stretch = hop.sy * (1 + step * (dog ? 0.032 : 0.016));
      const sy = shownGrowth * (1 + breath * 0.35) * stretch;
      const sxz = shownGrowth * (1 - breath * 0.5) / Math.sqrt(stretch);
      const puff = act.kind === "hiss" ? 1 + 0.14 * Math.min(1, (t - act.start) * 6) : 1 + (jeu?.gonfle ?? 0);
      // dans sa maison, il se fait petit s'il ne tient pas (houseTuck) ; il reprend sa taille en sortant
      tuck = lerp(tuck, inside && isHouse(inside) && act.kind !== "walk" ? houseTuck(inside) : 1, Math.min(1, dt * 2));
      // il s'étire : plus long, plus bas
      const etire = act.kind === "explore" && act.how === "stretch" ? Math.sin(Math.PI * clamp((t - act.start) / 2.2, 0, 1)) : 0;
      pet.scale.set(sxz * puff * tuck, sy * (1 + (puff - 1) * 0.5) * tuck * (1 - 0.07 * etire), sxz * puff * tuck * (1 + 0.1 * etire));
      pet.rotation.y = heading;
      // Squelette : pattes, tête, queue (la queue bat s'il est heureux ou qu'on le caresse)
      const excited = ["watch", "fetch", "chase", "play", "hunt", "offer"].includes(act.kind) || Boolean(act.zoom);
      const eager = (happy || petting || excited) && !ill;
      const wag = calm || jeu ? 0 : cat ? Math.sin(t * 2.3 + Math.sin(t * 1.6)) * (eager ? .44 : .22)
        : eager ? Math.sin(t * 9) * (.44 + .13 * Math.sin(t * 3)) : Math.sin(t * 1.6) * .15;
      // Tête penchée, comme un chiot curieux, quand il nous regarde
      const curious = act.kind === "attention" || (act.kind === "idle" && Math.sin(t * 0.7) > 0.55);
      const listen = dog ? .32 : cat ? -.21 : .14;
      const inclination = petting ? .12 * Math.sin(t * 5) : curious ? listen : jeu?.penche ?? 0;
      headRoll = lerp(headRoll, calm ? 0 : inclination, 1 - Math.exp(-dt * 6));
      const nod = calm || rig?.foulees ? 0 : walking * Math.sin(2 * gait - .7) * (dog ? .06 : .032);
      rig?.pose({ vitesse: Math.min(3, jeu?.allure ?? pace) / pet.scale.x, lie: lying, sit: sitting, sleep: sleeping, walk: walking, phase: gait,
        headYaw, headPitch: headPitch + nod - breath, headRoll, breath, tail: wag, joie: (petting || cuddled) && !ill ? 1 : 0, triste: sad || ill ? 1 : 0, choc: jeu?.choc ?? 0, cligne: jeu?.cligne ?? 0 });
      // fièvre : de petites salves de frissons (js/illness.js) ; guéri : il s'ébroue
      const signes = illLook?.tick(t);
      const shiver = ill && !calm ? signes?.shiver ?? 0 : 0;
      const roll = act.kind === "heal" && !calm && t - act.start < 1.1 ? Math.sin(t * 40) * 0.2 * Math.min(1, (1.1 - (t - act.start)) * 3)
        : act.kind === "playdead" ? (t - act.start > 0.35 ? ROLL : 0) : act.kind === "hiss" ? Math.sin(t * 45) * 0.05 :
        act.kind === "explore" && act.how === "roll" ? ROLL * 0.85 * Math.sin((t - act.start) * 2.2) * Math.min(1, (t - act.start) * 2, (act.until - t) * 2) :
        act.kind === "hunt" && act.phase === "stalk" ? Math.sin(t * 14) * 0.06 :
        act.kind === "shake" ? Math.sin(t * 40) * 0.2 * Math.min(1, (act.until - t) * 2) : act.kind === "shiver" && !calm ? Math.sin(t * 55) * 0.025 : lying > 0.5 || calm || rig?.foulees ? 0 : walking * Math.sin(gait) * (cat ? .018 : .04);
      pet.rotation.z = lerp(pet.rotation.z, roll + Math.sin(t * 55) * 0.03 * shiver, petting || moving || shiver > 0 || ["hiss", "shake", "shiver", "heal", "hunt"].includes(act.kind) ? 1 : act.kind === "playdead" || act.kind === "explore" ? 0.25 : 0.08);
      // Accroché au rideau : debout contre lui, le nez en l'air ; il se redresse pendant le saut
      const upright = -1.2;
      const tilt = act.kind === "cling" ? upright : act.kind === "drop" ? upright * (1 - dropK) : 0;
      pet.rotation.x = lerp(pet.rotation.x, tilt, act.kind === "cling" || act.kind === "drop" ? 1 : 0.2);

      // ----- Hauteur : sol sous les pattes, démarche, sauts -----
      if (lift !== null) { // accroché ou en l'air : l'ombre reste au sol, petite
        pet.position.y = lift;
        emotes.tick(t, pet.position.x, lift + tall * shownGrowth * 1.05, pet.position.z + 0.3);
        shadow.position.set(pet.position.x, floorY + 0.02, act.kind === "leap" || !perch ? pet.position.z : perch.spot.z - 0.6);
        shadow.scale.setScalar(shownGrowth * 0.6);
      } else {
        const onCushion = Boolean(cushion) && saved && Math.hypot(pet.position.x - cushion.obj.position.x, pet.position.z - cushion.obj.position.z) < 0.5;
        // perché sur son arbre à chat (touché, il se relève là-haut) : il reste sur le plateau tant qu'il n'en part pas
        const perchedOn = groundY > floorY + 0.5 && decor.find(d => isTree(d) && treeTop(d) &&
          Math.hypot(pet.position.x - treeTop(d).x, pet.position.z - treeTop(d).z) < 0.6);
        const under = onCushion ? floorY + CUSHION_TOP : inside && !(isTree(inside)) ? bedTop(inside) : act.kind === "lie" && act.bed ? bedTop(act.bed)
          : perchedOn ? treeTop(perchedOn).y : walkMap ? walkMap.height(pet.position.x, pet.position.z) : floorY;
        groundY = lerp(groundY || floorY, under, 0.2);
        const y = Math.max(step * (dog ? .055 : cat ? .018 : .03), hop.y);
        // relevé de ce que la pose (pattes repliées, sur le flanc) ferait passer sous le sol
        const raise = rig && petModel ? rig.lift({ lie: lying, sit: sitting, sleep: sleeping }, pet.rotation.z) * pet.scale.y * petModel.scale.y : 0;
        pet.position.y = groundY + y + raise;
        if (!panic) emotes.tick(t, pet.position.x, groundY + y + tall * shownGrowth * (1 - 0.3 * Math.max(lying, sleeping) - 0.1 * sitting), pet.position.z);
        shadow.position.set(pet.position.x, groundY + 0.02, pet.position.z);
        shadow.scale.setScalar(shownGrowth * (1 + 0.15 * lying) * (1 - y * 0.8));
      }
      footprints?.tick(t, pet, rig?.foulees?.() ?? gait, moving && lift === null && hop.y === 0 && !editing && !panic, decor, night);
    }
    // Portion qui tombe par terre (petit rebond)
    if (pile) {
      const e = t - pile.t0;
      const y = pile.y0 - 4.9 * e * e;
      pile.obj.position.y = y > pile.sol ? y : pile.sol + Math.max(0, Math.sin(Math.min(1, (e - Math.sqrt((pile.y0 - pile.sol) / 4.9)) * 6) * Math.PI) * 0.08);
    }
    // Jouets : un saut en tournant quand on les touche ou quand l'animal joue
    for (const toy of toys) {
      if (held?.toy === toy) continue; // il suit le doigt
      if (toy.flying) {                // en vol, puis il roule et s'arrête
        const f = toy.flying;
        const falling = f.vy;
        if (f.over && f.vy < 0 && f.y < floorY + 0.5) f.over = false;
        stepThrown(f, dt, { floor: floorY, minZ: throwLimit() });
        if (!f.over) {
          for (const s of solids) bounceOff(f, s, toy.r);
          for (const s of nooks) bounceOff(f, s, toy.r, 0); // rien de visible ici : il s'arrête, sans rebond
        }
        if (pet && f.y < pet.position.y + tall * shownGrowth * 0.8) { // il rebondit sur l'animal
          const p = pushFromPet(f.x, f.z, toy.r), d = Math.hypot(p.x, p.z);
          if (d > 0) {
            f.x += p.x; f.z += p.z;
            const v = (f.vx * p.x + f.vz * p.z) / d;
            if (v < 0) { f.vx -= 1.3 * v * p.x / d; f.vz -= 1.3 * v * p.z / d; }
          }
        }
        // Arrêté : au sol et sans vitesse, même appuyé contre un meuble ; 8 s au plus
        f.age = (f.age ?? 0) + dt;
        const rest = f.y <= floorY && ((f.vy === 0 && Math.hypot(f.vx, f.vz) < 0.05) || f.age > 8);
        toy.obj.position.set(f.x, f.y, f.z);
        toy.obj.rotation.set(0, toy.spin, 0);
        toy.pivot.rotation.x = f.spin;
        // Jamais dans le sol : son point le plus bas reste au-dessus ; au sol, il y touche (il roule dessus)
        toyBox.setFromObject(toy.obj, true);
        if (toyBox.min.y < floorY || f.y <= floorY) toy.obj.position.y += floorY - toyBox.min.y;
        if (falling < -1.2 && f.vy > 0) playSfx("bounce", { volume: Math.min(1, -falling / 6) });
        if (rest) { toy.flying = null; toy.pivot.rotation.x = 0; toy.obj.position.y = floorY; toy.baseY = floorY; buildMap(); } // sa nouvelle place est réservée
        continue;
      }
      if (toy.carried && (act.kind !== "fetch" || act.toy !== toy)) { // interrompu : il le lâche là
        toy.carried = false;
        toy.obj.scale.setScalar(1);
        toy.obj.position.y = toy.baseY = floorY;
        toy.spin = toy.obj.rotation.y;
        buildMap();
      }
      if (toy.carried && pet) {        // dans la gueule de l'animal, au bout du museau (pas dans sa tête)
        // le jouet (posé par sa base) est centré à hauteur de gueule, à moitié devant le museau
        const sz = toy.size ?? (toy.size = new THREE.Box3().setFromObject(toy.obj).getSize(new THREE.Vector3()));
        const ahead = Math.max(sz.x, sz.z) * CARRY_SCALE * 0.35;
        const anchor = rig?.head ?? petModel;
        const pos = toy.obj.position.copy(mouth);
        world.worldToLocal(anchor.localToWorld(pos));
        pos.x += Math.sin(heading) * ahead;
        pos.y -= sz.y * CARRY_SCALE * 0.5;
        pos.z += Math.cos(heading) * ahead;
        toy.obj.rotation.set(0, heading, 0);
        toy.pivot.rotation.x = 0;
        toy.obj.scale.setScalar(CARRY_SCALE);
        continue;
      }
      nudge(toy, t);
      const p = t - toy.hopAt;
      const on = p >= 0 && p < 0.6;
      toy.obj.position.y = toy.baseY + (on ? Math.sin((p / 0.6) * Math.PI) * 0.6 : 0);
      toy.obj.rotation.y = toy.spin + (on ? (p / 0.6) * Math.PI * 2 : 0);
    }
    if (mapStale && t > mapStale) buildMap();
    // Garder le suivi latéral en promenade. La caméra reste en retrait pour qu'on
    // voie le compagnon s'éloigner puis grandir à mesure qu'il revient vers nous.
    if (pet) {
      // Pendant l'averse, la vue se cale entre lui et le palmier : on voit l'abri à toucher
      // Accroché au rideau : entre lui et le coussin, pour voir les deux
      const rain = rainy() && shelter && !saved;
      const cling = pinned() && cushion;
      const center = panic ? bazar.center : 0;
      const x = lerp(pet.position.x, 0, center), z = lerp(pet.position.z, PET_Z, center);
      const chase = act.kind === "fetch" && act.phase === "chase" && act.toy.obj.position;
      const strolling = away || act.trip;
      const distant = strolling || act.kind === "fetch" || Boolean(act.zoom);
      const goal = rencontre ? x // tout près : lui, au milieu
        : rain ? (x + shelter.x) / 2
        : chase ? (x + chase.x) / 2
        : cling ? (perch.x + cushion.obj.position.x) * .3
        : act.kind === "folie" ? act.vue ??= followX // la caméra ne le suit pas : on voit qu'il recule, ou qu'il n'est plus là
        : strolling ? x - clamp(x, -2.3, 2.3) : x - clamp(.3*x, -1, 1);
      const depth = rencontre ? z : rain ? (z+shelter.z)/2 : cling ? -1 : z - clamp(z, distant ? -8 : -1.8, .9);
      const width = rain || chase ? Math.abs(x-goal) + 1.45 : 0;
      const dist = width / (camera.aspect * Math.tan(FOV*Math.PI/360));
      const near = chase ? Math.max(z, chase.z) - depth : Math.abs(z-depth);
      extraDist = lerp(extraDist, Math.max(0, dist + near - camDist), Math.min(1, dt * 3));
      followZ = lerp(followZ, depth, Math.min(1, dt * 1.5));
      followX = lerp(followX, Math.max(-CAM_FOLLOW, Math.min(CAM_FOLLOW, goal)), Math.min(1, dt * 1.2));
      // perché (en haut de son arbre à chat) : la vue monte avec lui, sinon il sort du cadre par le haut
      followY = lerp(followY, Math.max(0, groundY - floorY - 0.3) * 0.8, Math.min(1, dt * 1.5));
    }
    // Une nouvelle couleur : la vue descend un instant vers les fenêtres, puis revient au plan
    editK = lerp(editK, editing && t > peekUntil ? 1 : 0, Math.min(1, dt * 3));
    // Déplacement au doigt (voir « Se déplacer dans la pièce ») : borné à la pièce, puis retour en douceur
    const baseX = lerp(followX, 0, editK), baseZ = lerp(followZ, -.75, editK);
    if (!fingers.size && (editing ? panHome : t - lastPanAt > PAN_RETURN)) {
      const k = Math.min(1, dt * 2);
      pan.x = lerp(pan.x, 0, k); pan.z = lerp(pan.z, 0, k); pan.k = lerp(pan.k, 1, k);
    }
    // Approcher avant l'impact, puis suivre la montée des coussins ou de la tornade.
    // Un retour amorti évite une coupe au rangement ou pendant un soin.
    const ease = calm ? 1 : 1 - Math.exp(-dt*5);
    focus = lerp(focus, panic ? bazar.focus : 0, ease);
    liftView = lerp(liftView, panic ? bazar.lift : 0, ease);
    const track = panic && bazar.track;
    chaseView = lerp(chaseView, track ? track.weight : 0, ease);
    if (track) {
      const catchUp = calm ? 1 : 1 - Math.exp(-dt*12);
      chaseX = lerp(chaseX, track.x, catchUp);
      chaseZ = lerp(chaseZ, track.z, catchUp);
    }
    const aim = .55 + followY * (1 - editK);
    const centerX = lerp(baseX, chaseX, chaseView), centerZ = lerp(baseZ, chaseZ, chaseView);
    pan.x = clamp(pan.x, -PAN_X - centerX, PAN_X - centerX);
    pan.z = clamp(pan.z, PAN_Z_MIN - centerZ, PAN_Z_MAX - centerZ);
    target.set(centerX + pan.x, lerp(aim, 1.02, focus) + .98*liftView, centerZ + pan.z);
    // La vue plongeante sépare les deux silhouettes quand elles courent vers le fond.
    elevation = lerp(ELEV - .066*focus + .32*chaseView, clamp(1.13 / camera.aspect, .68, 1.24), editK);
    const closeUp = clamp(6.32/camera.aspect, 8.65, 13.45);
    const chaseDist = clamp(12.1/camera.aspect, 11.6, 25.8);
    const distanceToPet = lerp(lerp(camDist + extraDist, closeUp, focus) + 1.8*liftView, chaseDist, chaseView);
    // En portrait la caméra recule jusque sous la charpente du salon.
    // Garder son objectif sous les poutres pendant les poursuites.
    let distanceToRoom = lerp(distanceToPet * rideau.k, fullDist, editK) * pan.k;
    // La rencontre : tout près de lui, un peu plus à sa hauteur ; à la fin, la vue recule et découvre la pièce
    pres = calm || !montree ? Number(Boolean(rencontre)) : lerp(pres, rencontre ? 1 : 0, Math.min(1, dt * 1.7));
    if (pres > .001) {
      distanceToRoom *= Math.pow(clamp(distanceIntime() / distanceToRoom, .3, 1), pres);
      elevation *= lerp(1, .8, pres);
    }
    target.y += rideau.y * (1 - editK);
    if (shownSpecies === "chat" && chaseView > .001 && editK < .01) {
      elevation = Math.min(elevation, Math.asin(Math.min(1, 8.25/distanceToRoom)));
    }
    if (rideau.k > 1.001 && editK < .01) elevation = Math.min(elevation, Math.asin(clamp((7.4 - target.y) / distanceToRoom, 0, 1))); // même règle pour le rideau
    // L'arrivée : la plongée, du ciel jusqu'au cadrage normal ; au salon, jamais au-dessus de la charpente
    plongeeTick(t);
    let distancePlongee = distanceToRoom;
    if (dive > 0) {
      elevation = lerp(elevation, DIVE_ELEV, dive);
      // géométrique : la taille apparente suit la courbe, pas la distance. Au salon, la caméra reste sous la charpente et dans la pièce
      distancePlongee = distanceToRoom * Math.pow(shownSpecies === "chat" ? DIVE_LOIN_SALON : DIVE_LOIN, dive);
      if (shownSpecies === "chat") elevation = Math.min(elevation, Math.asin(Math.min(1, 8.25 / distancePlongee)));
    }
    viewDir.set(0, Math.sin(elevation), Math.cos(elevation));
    camera.position.copy(target).addScaledVector(viewDir, distancePlongee);
    // Léger travelling autour du point visé. Figer la phase pendant le geste
    // évite le petit saut de cadrage qu'un retour immédiat au centre produirait.
    if (!calm && !editing && !urgency && !held && !cure?.drag && !stroking && !fingers.size && t-lastPanAt > PAN_RETURN && dive === 0) drift += dt;
    camera.position.x += (1-editK) * (.28*Math.sin(drift*.47) + .09*Math.sin(drift*.82));
    camera.position.y += (1-editK) * .075*Math.sin(drift*.63);
    camera.lookAt(target);
    cadreRideau(dt, distanceToRoom);
    const distance = camera.position.distanceTo(target);
    if (cachees) placeCachee(t, dt, panic, track);
    scene.fog.near = distance + haze[0];
    scene.fog.far = distance + haze[1];
    habitat?.userData.cutaway(editK > .16);
    const lamp = night && decor.find(d => d.id === "chat-lampe" && !d.tipped);
    glow.visible = Boolean(lamp);
    if (lamp) glow.position.copy(lamp.obj.position).add(tmpV.set(0, .48, .34));
    if (panic) {
      if (bazar.center > 0) glow.visible = false;
      bazar.tick(dt, { pet, shadow, decor, floorY, rig, mouth, camera, night, height: tall * shownGrowth,
        emote: (kind, seconds) => emotes.show(kind, seconds, t) });
      emotes.tick(t, pet.position.x, pet.position.y + tall * shownGrowth, pet.position.z);
    } else bazar?.hide();
    tickCure(t, dt);
    if (pet && folie?.act && t < recadreJusqua) folie.recadre(pourFolie()); // nouveau cadre : la vue s'y fait
    if (pet && folie?.actif) folie.avant(t, pourFolie());
    if (montree) { ombrer(); renderer.render(scene, camera); }
    folie?.apres();
    if (cachees && onVise) viseAnimal();
    // Les matrices du dernier rendu restent disponibles pour le toucher.
    bazar?.restore();
    if (roam) reportVisibility();
  };
  renderer.setAnimationLoop(loop);
  if (folies) ouvre(folies);
  if (import.meta.env.DEV) window.__scene = { renderer, scene, camera, sun, animal: () => pet, eclaire: () => { nextLightCheck = 0; }, folie: folieMaintenant, envie: envieMaintenant, voir: () => ({ act: act.kind, envie: envieOf(act), mood, energy, night }) }; // mesures, essais

  // ---------- Mémoire : reprendre là où il en était (voir MEMORY) ----------
  // Temps enregistrés en durées restantes (l'horloge du cadre suivant repart de 0) ;
  // déco et jouets par leur id / nom (les objets 3D sont recréés). Repas, lancer, réactions : oubliés.
  function snapshot() {
    const t = clock.getElapsedTime(), a = act;
    const left = a.until !== undefined ? a.until - t : 0;
    let s = null;
    if (a.kind === "away") s = { kind: "away", left };
    else if (a.kind === "walk" && !a.bowl && !a.stranger && !a.flee) s = { kind: "walk", to: a.to, route: a.route, trip: a.trip, hurry: a.hurry, hungryOnReturn, toy: a.then?.name ?? null, bouts: a.bouts, bed: a.bed?.id ?? null, exit: a.exit, sleep: a.sleep };
    else if (a.kind === "lie" && !a.stranger) s = { kind: "lie", left, sleep: a.sleep, bed: a.bed?.id ?? null, exit: a.exit };
    else if (["sit", "sniff", "look", "idle"].includes(a.kind)) s = { kind: a.kind, left, route: a.route, glance: a.glance };
    else if (a.kind === "play") s = { kind: "play", left, toy: a.toy?.name, bouts: a.bouts };
    return {
      inside: inside?.id ?? null, species: shownSpecies, savedAt: performance.now() / 1000, x: pet.position.x, z: pet.position.z,
      heading, lying, sitting, sleeping, followX, followZ, energy, pep: Math.max(0, pepUntil - t), act: s,
      toys: toys.filter(o => !o.flying && !o.carried).map(o => ({ name: o.name, x: o.obj.position.x, z: o.obj.position.z, spin: o.spin })),
    };
  }
  function restore(m) {
    pending = null;
    if (rencontre || !pet || m.species !== shownSpecies) return;
    const t = clock.getElapsedTime();
    const gap = performance.now() / 1000 - m.savedAt;
    const fresh = gap < MEMORY_FRESH;
    energy = fresh ? m.energy : lerp(m.energy, 0.75, Math.min(1, gap / 1800)); // longtemps après : il s'est reposé
    pepUntil = t + Math.max(0, (m.pep ?? 0) - gap); // l'entrain qu'il lui restait
    for (const s of m.toys) { // les jouets restent où il les a poussés
      const toy = toys.find(o => o.name === s.name);
      if (!toy) continue;
      toy.obj.position.set(s.x, floorY, s.z);
      toy.baseY = floorY;
      toy.spin = s.spin;
      toy.obj.rotation.set(0, s.spin, 0);
    }
    buildMap();
    pet.position.x = m.x;
    pet.position.z = m.z;
    inside = decor.find(d => d.id === m.inside && !d.tipped) ?? null;
    heading = m.heading;
    followZ = m.followZ ?? 0;
    followX = m.followX; // la caméra ne glisse pas depuis le centre
    const a = m.act;
    // La sortie reste valable même si la sieste a expiré ou le couchage est renversé.
    const napExit = mess && a?.kind === "lie" && a.exit;
    if (napExit || !fresh || !a || (calm && (a.trip || a.kind === "away"))) {
      if (napExit) leaveBed(napExit);
      act = { kind: "idle", until: t + 0.5, start: t };
      return;
    }
    lying = m.lying; sitting = m.sitting; sleeping = m.sleeping; // posture telle quelle : pas de « debout puis recouché »
    const left = (a.left ?? 0) - gap;
    const toy = a.toy ? toys.find(o => o.name === a.toy) : null;
    const bed = a.bed ? decor.find(d => d.id === a.bed && !d.tipped) : null;
    if (a.kind === "away") {
      if (left > 0) { act = { kind: "away", start: t, until: t + left }; away = true; }
      else comeBack(t);
    } else if (a.kind === "walk") {
      if (a.trip === "out") {
        away = true;
        act = { kind: "walk", to: a.to, route: a.route, trip: "out" };
      } else if (a.trip === "back") {
        hungryOnReturn = a.hungryOnReturn;
        comeBack(t, a.hurry);
      } else if (a.bed) act = bed ? { kind: "walk", to: a.exit, then: null, bed, exit: a.exit, sleep: a.sleep } : nextAction(t);
      else if (a.toy) act = toy ? { kind: "walk", to: a.to, then: toy, bouts: a.bouts } : nextAction(t);
      else act = { kind: "walk", to: a.to, then: null, route: a.route };
    } else if (a.kind === "lie") {
      if (a.bed && !bed) { lying = sleeping = 0; act = nextAction(t); }
      else if (left > 0) act = { kind: "lie", sleep: a.sleep, bed, exit: a.exit, until: t + left, start: t, from: heading };
      else act = bed ? { kind: "walk", to: a.exit, then: null } : { kind: "look", until: t + 2.5, from: heading, start: t };
    } else if (a.kind === "play") {
      act = toy && left > -3 ? { kind: "play", toy, until: t + Math.max(0.5, left), start: t, bouts: a.bouts ?? 0 } : nextAction(t);
    } else { // assis, renifle, regarde, sur place
      act = left > 0 ? { kind: a.kind, until: t + left, start: t, from: heading, route: a.route, glance: a.glance }
        : a.route?.length ? stroll(a.route) : nextAction(t);
    }
  }

  return {
    /** Pour les aperçus et les tests : ce que fait l'animal, et où est chaque jouet dans le cadre (px). */
    inspect() {
      const r = renderer.domElement.getBoundingClientRect(), v = new THREE.Vector3();
      return {
        bed: act.bed?.id ?? null, bowl: act.bowl?.id ?? null, act: act.kind, toy: act.toy?.name ?? null, phase: act.phase ?? null, after: act.after ?? null,
        // son envie du moment (js/envies.js), sa façon de flâner, et où vole sa proie
        envie: envieOf(act), how: act.how ?? null, proie: prey?.pos ? { ...prey.pos, mode: prey.mode, la: habitat.userData.proie.la } : null,
        solides: solids.map(s => ({ ...s, d: undefined })),
        bazarTime: bazar?.time ?? null,
        bazarEnd: ending ? bazar?.ended ?? 0 : null,
        // où il est, son cap, où regarde sa tête, et s'il est dans sa maison
        at: pet && { x: pet.position.x, z: pet.position.z, heading, headYaw, inHouse: Boolean(inHouse()) },
        // malade : l'outil du soin et le rond sur sa tête, dans la page (px), pour viser dans un test
        sick: sick(), cure: cureReady() ? { tool: toScreen(cure.obj.position.clone().setY(cure.obj.position.y + 0.25)), ring: toScreen(headPoint(new THREE.Vector3())) } : null,
        x: ready ? pet.position.x : null, z: ready ? pet.position.z : null, away, canCall: reported.canCall, trip: act.trip ?? null,
        toys: toys.map(o => {
          v.copy(o.obj.position).project(camera);
          return { name: o.name, x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, carried: Boolean(o.carried), flying: Boolean(o.flying) };
        }),
      };
    },
    /** Déclencher la même promenade qu'en jeu, sans attendre le tirage aléatoire. */
    walkAway() {
      if (act.trip || act.bed || act.bowl || ["fetch", "eat", "leap"].includes(act.kind)) return false;
      const walk = excursion();
      if (walk) act = walk;
      return Boolean(walk);
    },
    /** Pour les aperçus : ce coup de folie tout de suite (false : impossible ici, ou pas le moment). */
    folie: folieMaintenant,
    /** Pour les aperçus : cette envie tout de suite ("hunt", "zoom", "explore", "greet", "offer"). */
    envie: envieMaintenant,
    /** Pour les tests : la proie du lieu s'en va (comme quand la nuit tombe). */
    cacheProie() { if (habitat?.userData.proie) habitat.userData.proie.cachee = true; },
    /** Attendre que ses invités soient téléchargés (aperçus). */
    prepareFolie: nom => spectacle().charge(nom, presente),
    /** Pour les aperçus : il va dormir tout de suite (dans sa maison ou son panier s'il en a un). */
    nap() {
      const place = pet && sleepPlace();
      if (place) act = { kind: "walk", to: place.exit, then: null, bed: place.bed, exit: place.exit };
      return Boolean(place);
    },
    setMood(next) { mood = { ...mood, ...next }; },
    /** Son âge, de 0 à 1 (js/croissance.js), tout de suite. */
    setAge(a) { pousse = null; ageVoulu = a; vieillit(a); if (pet) buildMap(); },
    /**
     * Il a pris de l'âge : il grandit sous nos yeux dès qu'on le voit. Une étape de plus (etapeDe) et onEtape donné : il attend
     * d'être libre, s'ébroue, grandit et saute de joie, puis onEtape(étape).
     * @param {number} a @param {{ onEtape?: (etape: number) => void, fete?: boolean }} [cb]  fete : même sans étape de plus (un animal d'avant la croissance)
     */
    grandis(a, { onEtape, fete = false } = {}) {
      if (a === ageVoulu && (pousse || !fete)) { if (pousse) pousse.onEtape = onEtape; return; }
      if (calm || a < age) { const avant = etapeDe(age); this.setAge(a); if (fete || etapeDe(a) > avant) onEtape?.(etapeDe(a)); return; }
      ageVoulu = a;
      pousse = { de: age, vers: a, t0: null, onEtape, fete };
    },
    /**
     * null : la farce s'arrête, par une vraie scène de fin si elle est en cours ; puis onEnd().
     * @param {{ item: string | null, level?: number } | null} m @param {{ onEnd?: () => void }} [cb]
     */
    setMess(m, { onEnd } = {}) {
      if (plusTard(() => this.setMess(m, { onEnd }))) return;
      if (!m) {
        if (!mess) return;
        mess = null;
        applyMess();
        ending = { onEnd, waited: 0, fadeUntil: 0 };
        bazar?.stop();
        return;
      }
      if (ending) finishMess(clock.elapsedTime, false); // une nouvelle farce arrive pendant la fin
      clearBazar();
      mess = m ? { item: m.item ?? null, level: [2,3].includes(m.level) ? m.level : 1 } : null;
      applyMess();
    },
    setSpecies,
    /** Pour sa bulle (js/parole.js placeBulle) : sa tête dans le cadre, en pixels ; null : pas prête. */
    tete: teteVue,
    /** Peut-il parler maintenant ? vient : il marche vers nous ; touche, cri : secondes depuis qu'on l'a touché, depuis son dernier cri. */
    etat() {
      const t = clock.elapsedTime;
      return { libre: peutParler(t), vient: act.kind === "walk" && Boolean(act.greet || act.vient), mange: act.kind === "eat" || Boolean(pile), soigne: act.kind === "heal" || Boolean(healDue), touche: t - toucheAt, cri: t - criAt };
    },
    setParle, viens,
    setReste(on) { reste = on; },
    /** La rencontre : sa pose ("dort", "ecoute", "faim", "couche"), ou null. Il finit ce qu'il fait (manger, une caresse) avant. */
    setRencontre(pose) {
      if (pose === rencontre) return;
      rencontre = pose;
      const t = clock.getElapsedTime();
      if (pose === "couche") stroking = false; // assez caressé, même si le doigt est encore là
      if (act.pose || (pose && !["eat", "heal"].includes(act.kind) && !stroking)) act = pose ? poseDe(t) : { kind: "idle", until: t + 2 };
      if (pose === "dort" && !montree) lying = sleeping = 1;
    },
    /** Une émotion d'un instant : "joie" (il s'ébroue et saute), "saut", ou "doute" (il penche la tête). */
    emeut(quoi) {
      const t = clock.getElapsedTime();
      if (quoi === "joie" && !calm) { act = { kind: "heal", start: t, until: t + 2.8, emoted: true }; emotes.clear(); playSfx("shake"); }
      else if (quoi === "doute") emotes.show("question", 1.6, t);
      else { bounceStart = t; emotes.show("heart", 1.4, t); }
    },
    /**
     * Urgence en cours : null, ou "rain" (averse : pluie, il frissonne ; toucher le palmier l'abrite,
     * puis onDone()). Rien ne change si c'est la même ; quand elle se termine, la pluie s'arrête en fondu.
     * @param {string | null} kind @param {{ onDone?: () => void }} [cb]
     */
    setUrgency(kind, cb = {}) {
      if (plusTard(() => this.setUrgency(kind, cb))) return;
      if ((urgency?.kind ?? null) === (kind ?? null)) { if (urgency) urgency.onDone = cb.onDone; return; }
      const t = clock.getElapsedTime();
      urgency = kind ? { kind, onDone: cb.onDone } : null;
      saved = false;
      syncCushion();
      rain?.set(kind === "rain");
      rainSound?.stop();
      rainSound = null;
      buzzSound?.stop();
      buzzSound = null;
      if (kind !== "wasps") wasps?.clear();
      if (kind === "rain") {
        rain ??= createRain(scene, camera);
        rain.set(true);
        rainSound = playSfx("rain", { volume: stranger ? 0.5 : 0.8, loop: true });
        emotes.clear();
        emotes.show("bang", 1.2, t);
      } else if (kind === "curtain") {
        emotes.clear();
        if (pet) act = urgentAct(t);
      } else if (kind === "wasps") {
        wasps ??= createWasps(scene, { calm });
        wasps.start();
        emotes.clear();
        emotes.show("bang", 1, t);
        if (pet && !away && !act.trip) act = urgentAct(t);
      } else if (pet && act.urgent) act = { kind: "idle", until: t + 1, start: t };
    },
    /**
     * Maladie : null, ou sa sorte (fever…). onCure : l'outil du soin est proposé (son animal seulement) ;
     * convalescent : soigné il y a moins de 20 min, les signes restent mais il se comporte normalement.
     * Malade → guéri (null ou convalescent) : il s'ébroue et saute de joie ; convalescent → null : le signe tombe.
     * @param {string | null} kind @param {{ onCure?: () => void, convalescent?: boolean }} [opts]
     */
    setIllness(kind, { onCure, convalescent = false } = {}) {
      if (plusTard(() => this.setIllness(kind, { onCure, convalescent }))) return;
      const t = clock.getElapsedTime();
      const was = illness, wasSick = sick();
      illness = kind ? { kind, onCure, convalescent: Boolean(convalescent) } : null;
      if ((was?.kind ?? null) !== (kind ?? null)) { // autre maladie, ou plus rien : les signes changent
        if (illLook) { if (!kind && was?.convalescent) dropLook(illLook, t); else illLook.dispose(); }
        illLook = null;
        attachLook();
      }
      syncCure();
      if (wasSick && !sick()) { moanDue = false; healDue = t || 1e-3; }
      else if (!wasSick && sick()) { moanDue = true; healDue = 0; }
    },
    /** Bouton « Soigner » : l'outil saute sur place pour se montrer. */
    showCure() { if (cure) cure.hopAt = clock.getElapsedTime(); },
    setToys(list) { toyNames = list; placeToys(); },
    /** Ce qu'il porte : change sans recharger l'animal. */
    setTenue(list) { tenue = list; dressing?.porte(tenue).catch(() => {}); },
    setDecor(list) {
      decorList = list;
      const items = myDecorList(shownSpecies);
      // Mêmes objets : on ne fait que les replacer (pas de rechargement), sauf celui qu'on tient
      if (items.length === decor.length && items.every((d, i) => d.id === decor[i].id)) {
        items.forEach((item, i) => {
          // En aménageant, rien ne bouge sous les yeux du joueur : un meuble montré à côté de sa place (arrange) y reste
          if (editing) return;
          setPlace(decor[i].obj, item);
        });
        if (!editing) arrange(items.map((item, i) => ({ item, obj: decor[i].obj })));
        for (const d of decor) if (sel?.d !== d) settle(d);
        applyMess();
        buildMap();
      } else placeDecor();
    },
    /** Les couleurs du salon (AMBIANCES_SALON de js/matieres.js), changées en direct. */
    setSalon(id) {
      if (editing && id !== salon) peekUntil = clock.elapsedTime + 2.6;
      salon = id;
      habitat?.userData.setSalon(id);
    },
    /** @param {boolean} on @param {{ onSelect?: (id: string | null) => void, onMove?: (id: string, x: number, z: number, rot: number) => void } | null} [callbacks] */
    setEditing(on, callbacks = null) {
      if (plusTard(() => this.setEditing(on, callbacks))) return;
      if (on !== editing) { panHome = true; lastPanAt = -Infinity; } // on repart de la vue de départ
      if (on) footprints?.clear();
      editing = on; editCb = callbacks; peekUntil = 0;
      if (!on) selectDecor(null);
    },
    rotateSelected() { rotateSelected(); },
    // On vient de lui donner à manger : il se tourne vers nous, mange (gamelle), puis saute de joie
    /** @param {string} [plat]  un plat de js/plats.js ; sans lui, la portion ordinaire */
    async eat(plat) {
      served = null;
      if (PLATS[plat]) served = await placeModel(platPath(plat), { width: PLATS[plat].width }).catch(() => null);
      if (!pet || plusTard(() => this.eat(plat))) return;
      const t = clock.getElapsedTime();
      if (away || act.trip) { hungryOnReturn = true; comeBack(t, true); return; } // il revient manger
      serveMeal(t);
    },
    /** Malade, on lui propose à manger : il détourne la tête, sans bouger de sa place (en promenade, il revient d'abord). */
    refuse() {
      if (!pet || plusTard(() => this.refuse())) return;
      const t = clock.getElapsedTime();
      if (away || act.trip) { refuseOnReturn = true; comeBack(t, true); return; }
      if (t - refuseAt >= REFUSE) turnAway(t); // sinon il le fait déjà
    },
    // Hors promenade, retrouver le compagnon sans interrompre son repas ou son jeu.
    call() {
      if (!pet || editing || urgency) return;
      playSfx("call");
      lastPanAt = -Infinity;
      if (away || act.trip) comeBack(clock.getElapsedTime(), true);
    },
    /** Quelque chose arrive chez lui (une lettre) : il la suit des yeux. ou : sa position, qui bouge ; null : elle est posée,
     *  il la regarde encore un peu. false : pas le moment (il mange, on le caresse, une urgence…). */
    guetter(ou) {
      const t = clock.elapsedTime;
      if (ou) return commenceGuet(ou, t);
      if (!guet) return false;
      guet.fin = t + 2.6;
      if (act.kind === "guet") act.until = guet.fin;
      emotes.show("question", 1.6, t);
      return true;
    },
    /** Pour les lettres en avion (js/lettres.js) : de quoi faire voler, poser et toucher quelque chose dans son lieu. null : pas prêt. */
    moteur() {
      if (!montree || !ready || !pet) return null;
      return { scene, camera, renderer, species: shownSpecies, animal: () => pet, guetter: this.guetter,
        milieu: () => target.x, // le milieu de la vue de face, même vu du coin
        panne: () => clock.elapsedTime - lastPanAt < PAN_RETURN || editing || Boolean(cachees), // on déplace la vue nous-mêmes, ou elle tourne
        libre: () => !editing && !urgency && !mess && !ending && act.kind !== "folie" && !pile, // rien d'autre ne se joue : une lettre peut arriver
        touchable: () => !editing && !urgency }; // même pendant un coup de folie, on peut ouvrir sa lettre
    },
    /** Caméra cachée : l'image s'allume, elle cherche l'animal. */
    cherche() { cachees?.cherche(); },
    /** La place prise par l'écran, en pixels (js/marges.js) ; null : un cadre simple. */
    setMarges(m) {
      const avant = camera.userData.marges;
      if (avant === m || (m && avant && avant.haut === m.haut && avant.bas === m.bas && avant.cotes === m.cotes)) return;
      camera.userData.marges = m;
      resize();
    },
    /** L'arrivée : l'ouverture s'efface, la caméra plonge du ciel vers le cadrage normal (option plongee). */
    plonger() {
      plongeeAttendue = false;
      if (gele) { gele = false; clock.getDelta(); renderer.setAnimationLoop(loop); }
      if (dive > 0 && diveFrom === null) diveFrom = clock.getElapsedTime() + DIVE_ATTENTE;
    },
    // Pause : une seule scène 3D animée à la fois sur téléphone
    setPaused(p) {
      if (p) { bazar?.hide(); arreteFolie(); }
      renderer.setAnimationLoop(p ? null : loop);
    },
    /** L'écran disparaît : la scène attend, sans rien dessiner. false : pas encore prête, à libérer. */
    ranger() {
      if (!montree || !ready) return false;
      stop();
      setParle(false); reste = false;
      if (act.kind === "folie") suspens = setTimeout(arreteFolie, SUSPENS); // peut-être seulement un autre cadre
      else arreteFolie();
      if (editing) this.setEditing(false);
      if (ending) { ending.onEnd = null; finishMess(clock.elapsedTime, false); } // l'écran est parti
      rainSound?.stop(); buzzSound?.stop();
      rainSound = buzzSound = null;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      el.remove();
      return true;
    },
    /** Un autre écran la montre : même pièce, autre cadre. */
    reprendre(cadre, o) {
      container = cadre;
      ({ zoom = 1, shiftUp = 0, roam = false, onStroke, onAway, folies = null, onFolie } = o);
      camera.userData.marges = o.marges ?? null;
      if (folies) ouvre(folies);
      if (suspens) { // en plein coup de folie : il continue dans le nouveau cadre
        clearTimeout(suspens); suspens = null;
        if (folies) recadreJusqua = clock.elapsedTime + .8; else arreteFolie();
      }
      lastPanAt = -Infinity;
      container.appendChild(el);
      observer.observe(container);
      resize();
      clock.getDelta();
      loop();
      renderer.setAnimationLoop(loop);
      reported = { away: null, canCall: null }; // le nouvel écran veut savoir
    },
    // Libère tout pour de bon (l'iPhone limite le nombre de contextes WebGL)
    liberer() {
      clearBazar();
      arreteFolie();
      rainSound?.stop();
      buzzSound?.stop();
      if (memory && pet && !pending) MEMORY.set(memory, snapshot()); // pas encore restauré : on garde l'ancien
      loadId++;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      folie?.rendsTout();
      disposeScene(scene);
      sun.dispose(); // la carte des ombres
      renderer.fermer();
      el.remove();
    },
  };
}
