// ============================================================
//  Un animal 3D dans son lieu de vie (construit en code, js/rooms.js : il remplit tout le cadre),
//  avec ses jouets (modèles GLB, js/models3d.js).
//  API : createAnimal(container, { species, onStroke, shiftUp, toys, zoom })
//        → { setMood, setGrowth, setSpecies, setToys, setDecor, eat, call, setUrgency, setIllness, setEditing, rotateSelected, setPaused, dispose }
//  Déco possédée (option decor, ids de js/catalog.js) : posée à sa place (DECOR_SPOTS), l'animal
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
//  Espèces : "capybara", "chat", "chien"
// ============================================================
import * as THREE from "three";
import { FETCH, TOYS, animalPath, decoPath, toyPath, placeModel, groundAt, disposeScene } from "./models3d.js";
import { CATALOG, DECOR_SPOTS, DECOR_AREA, decorPosition } from "./catalog.js";
import { BACK_Z, backLimit, contactShadow, createRoom, lampGlow } from "./rooms.js";
import { stepThrown, throwVelocity, THROW_BOUNDS } from "./fetch.js";
import { createFoodPile, disposeFood } from "./food.js";
import { petInFrame, rigAnimal, ROLL } from "./rig.js";
import { buildWalkMap, chooseAction, clearPath, durationOf, energyRate, headingTo, isNight, pickTarget, planExcursion, planStroll, shortestAngle, sleepChance, spotNear, strangerFetch, strangerReaction, walkSpeed } from "./behavior.js";
import { createEmotes } from "./emotes.js";
import { playSfx } from "./sfx.js";
import { CUSHION_TOP, createCushion, createRain, createWasps } from "./urgences.js";
import { createCureTool, createIllnessLook } from "./illness.js";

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
function snoutOf(model) {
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
      if (v.y > ANIMAL_HEIGHT * 0.3 && (!best || v.z > best.z)) best = { y: v.y, z: v.z };
    }
  });
  return best;
}
const TOY_HEIGHT = 0.55;
const toyBox = new THREE.Box3(); // le jouet en vol, pour qu'il ne passe pas sous le sol
const FACING = 0.45;         // l'animal regarde la caméra de trois quarts
const PET_Z = 0.45;
const PILE_SCALE = 1.5;      // portion posée par terre : bien visible          // un peu en avant du centre : l'animal au premier plan

// Place des jouets dans la pièce (x, z, rotation), devant et sur les côtés de l'animal, dans l'ordre d'achat
const TOY_SPOTS = [
  [-1.93, 1.3, 0.6], [1.98, 1.0, -0.5], [-0.9, -1.6, -0.2], [1.2, -1.9, 0.9],
];

const lerp = (a, b, t) => a + (b - a) * t;

// Mémoire de l'animal d'un cadre à l'autre (accueil ↔ agrandi, retour de la boutique ou d'une leçon) :
// option memory = clé ; au démontage on garde où il est et ce qu'il fait, le cadre suivant reprend là.
// Au-delà de MEMORY_FRESH secondes, il garde seulement sa place et son cap (l'activité est oubliée).
const MEMORY = new Map();
const MEMORY_FRESH = 5 * 60;
// Malade, il gémit en levant la tête à l'ouverture du cadre ; pas à chaque aller-retour accueil ↔ agrandi
const MOANED = new Map(); // clé de mémoire → dernière fois (s)
const MOAN_AGAIN = 120;

// ---------- Le bazar (farce de l'autre, migration 010) : boue et traces de pattes au sol ----------
const MUD = "#6e4f33"; // --mud de global.css
let mudTexture = null; // dessinée une fois (hasard à graine : toujours la même), jamais libérée
function mudMap() {
  if (mudTexture) return mudTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 512;
  const c = canvas.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const blob = (x, y, r) => { // flaque irrégulière, avec des éclaboussures autour
    c.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 10) {
      const k = r * (0.75 + rnd() * 0.45);
      c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k * 0.55);
    }
    c.fill();
    for (let i = 0; i < 7; i++) {
      const a = rnd() * Math.PI * 2, d = r * (1.1 + rnd() * 0.6);
      c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55, 4 + rnd() * 9, 0, Math.PI * 2); c.fill();
    }
  };
  const paw = (x, y, s, a) => { // une empreinte : coussinet + quatre doigts
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s * 0.6);
    c.beginPath(); c.ellipse(0, 6, 11, 9, 0, 0, Math.PI * 2); c.fill();
    for (const [dx, dy] of [[-12, -8], [-4, -14], [4, -14], [12, -8]]) { c.beginPath(); c.ellipse(dx, dy, 4.5, 5.5, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  };
  c.fillStyle = MUD;
  c.globalAlpha = 0.85;
  for (const [x, y, r] of [[250, 300, 95], [700, 220, 120], [520, 400, 70], [860, 380, 60], [140, 160, 55]]) blob(x, y, r);
  c.globalAlpha = 0.75;
  for (let i = 0; i < 9; i++) paw(330 + i * 42, 290 - i * 12 + (i % 2 ? 16 : -16), 1.1, Math.PI / 2 - 0.25);
  mudTexture = new THREE.CanvasTexture(canvas);
  mudTexture.colorSpace = THREE.SRGBColorSpace;
  return mudTexture;
}

/**
 * @param {HTMLElement} container
 * @param {{ species?: string, onStroke?: (x: number, y: number) => void, shiftUp?: number, toys?: string[], zoom?: number,
 *           decor?: { id: string, x?: number | null, z?: number | null, rot?: number | null }[],
 *           roam?: boolean | "manual", onAway?: (state: {away: boolean, canCall: boolean}) => void, stranger?: boolean, memory?: string, nightAt?: () => boolean }} [options]
 * stranger : c'est l'animal de l'autre (Espionner) ; le toucher, c'est être un inconnu pour lui.
 * memory : clé de sa mémoire (MEMORY) : il reprend ce qu'il faisait dans le cadre précédent.
 */
export function createAnimal(container, { species = "capybara", onStroke, shiftUp = 0, toys: toyNames = [], decor: decorList = [], zoom = 1, roam = false, onAway, stranger = false, memory = null, nightAt = isNight } = {}) {
  // ---------- Scène ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .9, 220);
  // Vue à hauteur de l'animal (15°), puis plongée progressive pour aménager.
  scene.fog = new THREE.Fog(0xffedc4, 20, 85);
  const target = new THREE.Vector3(0, 0.55, 0);
  const viewDir = new THREE.Vector3(0, 2.00, 7.5).normalize();

  const ambient = new THREE.HemisphereLight(0xfff8ec, 0xc89271, 1.55);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff4df, 1.65);
  sun.position.set(-4, 5, 4);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffdc9a, 1.35);
  rim.position.set(2, 2, -5);
  scene.add(rim);

  let night = false, nextLightCheck = 0;
  function lightRoom(dark) {
    night = dark;
    const outside = dark && shownSpecies !== "chat";
    ambient.color.setHex(outside ? 0x99bffa : dark ? 0xdec8eb : 0xfffaeb);
    ambient.groundColor.setHex(outside ? 0x83678e : dark ? 0xad7971 : 0xe7b391);
    sun.color.setHex(outside ? 0xf2d6ae : dark ? 0xffdbac : 0xfff4df);
    sun.intensity = outside ? 1.12 : dark ? 1.38 : 1.83;
    rim.color.setHex(dark ? 0x94dfff : 0xffda97);
    scene.fog.color.setHex(dark ? 0x485579 : shownSpecies === "capybara" ? 0xffdcaf : 0xc3e6ee);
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
  let petModel = null;   // le modèle articulé (son échelle sert à relever l'animal : rig.lift)
  const mouth = new THREE.Vector3(); // position du museau dans le repère de la tête
  let habitat = null;    // lieu de vie affiché
  let shownSpecies = null;
  let decor = [];        // { id, obj, box, use } : la déco posée
  let loadId = 0, toyLoadId = 0, decorLoadId = 0;

  async function setSpecies(name) {
    const id = ++loadId;
    ready = false;
    const sp = TOYS[name] ? name : "capybara";
    const animal = await placeModel(animalPath(sp), { height: ANIMAL_HEIGHT });
    const animalRig = rigAnimal(animal, sp);
    if (id !== loadId) return; // une autre espèce a été demandée entre-temps
    pile = null;               // libérée avec le reste de la pièce
    disposeScene(world);       // l'ancienne pièce (géométries, matériaux) ; les textures sont partagées
    world.clear();
    const hab = createRoom(sp);
    toys = [];
    decor = [];
    habitat = hab;
    shownSpecies = sp;
    away = false;
    hungryOnReturn = false;
    world.add(habitat);
    lightRoom(nightAt());
    floorY = groundAt(habitat, 0, PET_Z);
    pet = new THREE.Group();
    pet.add(animal);
    rig = animalRig;
    petModel = animal;
    illLook = null;            // l'ancien est parti avec l'ancienne pièce
    attachLook();
    const tip = snoutOf(animal);
    mouth.set(0, tip?.y ?? .5, tip?.z ?? .9);
    if (rig) rig.head.worldToLocal(animal.localToWorld(mouth));
    pet.position.set(0, floorY, PET_Z);
    pet.rotation.y = FACING;
    pet.rotation.order = "YXZ"; // cap, puis inclinaison propre (accroché au rideau), puis roulis
    world.add(pet);
    buildShelter(hab.userData.shelter);
    perch = hab.userData.perch ?? null;
    cushion = null; // libéré avec l'ancienne pièce
    syncCushion();
    shadow.position.set(0, floorY + 0.02, PET_Z);
    buildMap();
    act = { kind: "idle", until: clock.getElapsedTime() + 1.5 };
    saved = false;
    await Promise.all([placeToys(), placeDecor()]);
    // Tout est chargé (jouets et déco compris) : il reprend ce qu'il faisait dans le cadre précédent
    if (id !== loadId) return;
    ready = true;
    if (pending) restore(pending);
  }

  // Carte des endroits plats : les jouets et la déco posés sont réservés
  const inDecor = (x, z, margin = 0.35) => decor.some(({ box: b, use }) => use !== "floor" &&
    x > b.min.x - margin && x < b.max.x + margin && z > b.min.z - margin && z < b.max.z + margin);
  function buildMap() {
    if (!habitat) return;
    // Les trois sols de jeu sont plans. Éviter un lancer de rayon pour chaque case.
    const far = shownSpecies === "chien" ? -7.5 : BACK_Z + 1;
    walkMap = buildWalkMap(() => floorY, {
      floor: floorY, radius: WALK_RADIUS, step: 0.3, clearance: 0.25,
      blocked: (x, z) => Math.abs(x) > 7.8 || z > WALK_FRONT || z < far || inDecor(x, z) || nearTrunk(x, z) ||
        toys.some(t => Math.hypot(t.obj.position.x - x, t.obj.position.z - z) < 0.45),
    });
  }

  // ---------- L'abri (palmier de la berge, js/rooms.js PALM) : à toucher pendant l'averse ----------
  let shelter = null;     // { x, z, r, spot } de la pièce, ou null
  let palmHit = null;     // volume invisible pour toucher le palmier (le décor ne reçoit pas les rayons)
  const nearTrunk = (x, z) => Boolean(shelter) && Math.hypot(x - shelter.x, z - shelter.z) < shelter.r + 0.25;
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
    palmHit = new THREE.Group();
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
      const obj = createCushion();
      obj.position.set(perch.cushion.x, floorY, perch.cushion.z);
      world.add(obj);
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
    const [dx, dz, drot] = DECOR_SPOTS[c.spot];
    obj.rotation.y = item.rot ?? drot;
    const { x, z } = fitDecor(obj, item.x ?? dx, item.z ?? dz);
    obj.position.set(x, groundAt(habitat, x, z) + floorLift(c), z);
    obj.rotation.z = 0; // redressé (le bazar le renverse à nouveau : applyMess)
    obj.updateMatrixWorld(true);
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
    decor = objs.map((obj, i) => {
      world.add(obj);
      setPlace(obj, items[i]);
      const use = CATALOG[items[i].id].use;
      // Garder l'ombre hors du maillage mesuré pour les collisions et le toucher.
      const shade = use === "floor" ? null : shadow.clone();
      if (shade) {
        shade.visible = true;
        shade.userData.shared = true;
        shade.renderOrder = 2;
        world.add(shade);
      }
      const d = { id: items[i].id, obj, box: new THREE.Box3().setFromObject(obj), use, shade };
      alignShade(d);
      return d;
    });
    applyMess();
    buildMap();
    if (act.bed || act.bowl || (act.kind === "walk" && !act.trip)) act = { kind: "idle", until: clock.getElapsedTime() + 1 };
  }
  // ---------- Le bazar : boue au sol, une déco renversée (inutilisable : gamelle, panier…) ----------
  let mess = null; // null, ou { item } : id de la déco renversée (ou null : seulement la boue)
  const mud = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 3.5),
    new THREE.MeshBasicMaterial({ map: mudMap(), transparent: true, depthWrite: false }),
  );
  mud.rotation.x = -Math.PI / 2;
  mud.position.set(0, 0.015, PET_Z + 0.2);
  mud.renderOrder = 1;
  mud.visible = false;
  scene.add(mud);
  function applyMess() {
    mud.visible = Boolean(mess);
    mud.position.y = floorY + 0.015;
    // Le tirage serveur inclut les tapis et les nénuphars. Les deux inventaires
    // suivent l'ordre d'achat, donc les deux joueurs voient tomber le même meuble.
    const item = CATALOG[mess?.item]?.use === "floor"
      ? decor.find(d => d.use !== "floor")?.id
      : mess?.item;
    for (const d of decor) {
      const tip = item === d.id;
      if (tip === Boolean(d.tipped)) continue;
      d.tipped = tip;
      if (tip) { // couché sur le côté, posé au sol
        const baseY = d.obj.position.y;
        d.obj.rotation.z = 1.35;
        d.obj.updateMatrixWorld(true);
        d.obj.position.y += baseY - new THREE.Box3().setFromObject(d.obj).min.y;
      } else {
        d.obj.rotation.z = 0;
        d.obj.position.y = groundAt(habitat, d.obj.position.x, d.obj.position.z);
      }
      d.obj.updateMatrixWorld(true);
      d.box.setFromObject(d.obj);
      alignShade(d);
    }
    buildMap();
  }

  // Un point praticable juste devant un objet de déco (pour s'y rendre)
  function frontOf(d) {
    const c = d.box.getCenter(new THREE.Vector3());
    const reach = Math.max(d.box.max.x - d.box.min.x, d.box.max.z - d.box.min.z) / 2 + 0.45;
    return walkMap && spotNear(walkMap, { x: pet.position.x, z: pet.position.z }, { x: c.x, z: c.z }, reach);
  }
  // Hauteur du couchage (panier, coussin, hamac…) : un peu au-dessus du bas de l'objet ;
  // dans une maison, le sol intérieur (coussin, natte)
  const bedTop = d => isTree(d) ? (treeTop(d)?.y ?? floorY) : isHouse(d) ? houseFloor(d) : d.box.min.y + (d.box.max.y - d.box.min.y) * 0.3;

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
  // Devant la porte : en face, sinon un peu de biais (le palmier de la berge, un objet…) ; null si bouché
  // (leaving : il est à l'intérieur, le chemin part de la maison elle-même)
  function doorOf(d, leaving = false) {
    const o = d.obj.position, out = d.obj.rotation.y;
    const reach = Math.max(d.box.max.x - d.box.min.x, d.box.max.z - d.box.min.z) / 2 + 0.55;
    for (const turn of [0, 0.45, -0.45, 0.8, -0.8]) {
      for (const extra of [0, 0.5]) {
        const r = reach + extra, p = { x: o.x + Math.sin(out + turn) * r, z: o.z + Math.cos(out + turn) * r };
        if (walkMap && walkMap.walkable(p.x, p.z) && (leaving || clearPath(walkMap, { x: pet.position.x, z: pet.position.z }, p))) return p;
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
  // Où il se couche dans son couchage : au milieu du panier, au fond de la maison, sur le plateau
  function restSpot(d) {
    if (isTree(d)) return treeTop(d);
    if (isHouse(d)) return houseSpot(d);
    return d.box.getCenter(new THREE.Vector3());
  }
  // Un saut en arc (monter sur l'arbre, en redescendre), puis then
  const leap = (t, to, then) => ({ kind: "leap", start: t, until: t + 30, from: { x: pet.position.x, y: pet.position.y, z: pet.position.z }, to, then });

  // Où il va dormir : son panier, son coussin, sa maison ou son arbre (au hasard s'il en a plusieurs)
  function sleepPlace() {
    const all = sleepSpots();
    const d = all[Math.floor(Math.random() * all.length)];
    const exit = d && (isHouse(d) ? doorOf(d) : frontOf(d));
    return exit ? { bed: d, exit } : null;
  }

  // ---------- Repas ----------
  // Bruitages du repas : la portion qui tombe (croquettes versées, ou fruit posé), puis la mastication
  // (le capybara ne mange pas de croquettes : pastèque et carotte)
  function mealSound(delay) {
    const fruit = shownSpecies === "capybara";
    playSfx(fruit ? "bounce" : "pour", { delay });
    playSfx(fruit ? "eat_fruit" : "eat_kibble", { delay: delay + 0.6 });
  }
  function removePile() { if (pile) { disposeFood(pile.obj); pile = null; } }
  // À la gamelle s'il en a une ; sinon la portion tombe par terre juste devant lui
  function serveMeal(t) {
    const bowl = decor.find(d => d.use === "bowl" && !d.tipped); // renversée : par terre
    const to = bowl && frontOf(bowl);
    if (to) { act = { kind: "walk", to, then: null, bowl, hurry: true }; emotes.show("bang", 1, t); return; }
    removePile();
    const dx = camera.position.x - pet.position.x, dz = camera.position.z - pet.position.z;
    const d = Math.hypot(dx, dz) || 1, reach = 1.05 * shownGrowth;
    const p = { x: pet.position.x + (dx / d) * reach, z: Math.min(WALK_FRONT + 0.4, pet.position.z + (dz / d) * reach) };
    const obj = createFoodPile(shownSpecies);
    obj.scale.setScalar(PILE_SCALE);
    obj.position.set(p.x, floorY + 1.4, p.z);
    world.add(obj);
    pile = { obj, t0: t, y0: floorY + 1.4 };
    act = { kind: "eat", face: p, pile: true, start: t + 0.7, until: t + 4.5, emoted: true };
    mealSound(0.25);
    emotes.show("bang", 0.8, t);
  }

  // Jouets possédés (noms de js/models3d.js TOYS), posés dans l'ordre sur TOY_SPOTS
  async function placeToys() {
    const id = ++toyLoadId;
    const sp = shownSpecies;
    if (!sp) return;
    const names = toyNames.filter(t => TOYS[sp].includes(t)).slice(0, TOY_SPOTS.length);
    const objs = await Promise.all(names.map(t => placeModel(toyPath(sp, t), { height: TOY_HEIGHT })));
    if (id !== toyLoadId || sp !== shownSpecies) return;
    for (const t of toys) world.remove(t.obj); // clones : ressources partagées, rien à libérer
    toys = objs.map((obj, i) => {
      const [x, z, ry] = TOY_SPOTS[i];
      const baseY = groundAt(habitat, x, z);
      obj.position.set(x, baseY, z);
      obj.rotation.y = ry;
      // Pivot au milieu du jouet : en vol il tourne sur lui-même, pas autour de sa base (qui le plantait dans le sol)
      const pivot = new THREE.Group();
      pivot.position.y = TOY_HEIGHT / 2;
      const model = obj.children[0];
      model.position.y -= TOY_HEIGHT / 2;
      pivot.add(model);
      obj.add(pivot);
      world.add(obj);
      return { name: names[i], obj, pivot, baseY, hopAt: -10, spin: ry, fetch: FETCH[sp].includes(names[i]) };
    });
    buildMap();
    // Il allait vers un jouet qui n'est plus là, ou marchait sur une place désormais prise (sauf en excursion)
    if ((act.kind === "walk" && !act.trip) || ["play", "fetch", "watch"].includes(act.kind)) act = { kind: "idle", until: clock.getElapsedTime() + 1 };
    held = null;
  }
  setSpecies(species);

  // ---------- État ----------
  let mood = { hunger: 70, love: 70 };
  let growth = 1;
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
  let groundY = 0;        // sol sous les pattes (lissé)
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const clock = new THREE.Clock();
  let moodEmoteAt = 4;    // prochaine bulle d'humeur (faim, tristesse, joie)
  let heartAt = 0;        // prochain cœur pendant une caresse
  let pile = null;        // portion posée par terre : { obj, t0, y0 }
  let away = false;       // en promenade, même si on le voit encore
  let reported = { away: false, canCall: false };
  let hungryOnReturn = false; // on l'a nourri pendant son absence : il mange en arrivant
  let energy = 0.7;       // 0 épuisé → 1 plein d'énergie : remonte en dormant, baisse en jouant (js/behavior.js)
  // Instantané du cadre précédent, lu tout de suite (en dev, React monte, démonte et remonte :
  // tant qu'il n'est pas restauré, on n'en enregistre pas d'autre par-dessus)
  let pending = memory ? MEMORY.get(memory) ?? null : null;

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
  const urgentOk = a => a.urgent || (!pinned() && (a.trip === "back" || a.bowl || a.kind === "eat" || a.kind === "attention"));
  // Toucher le palmier : il court s'abriter (sur place si les mouvements sont réduits)
  function goShelter(t) {
    if (!shelter || saved) return;
    emotes.show("bang", 1, t);
    playSfx(`hello_${shownSpecies}`);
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
    playSfx("hello_chat");
  }
  // Guêpes : la dernière est partie, il est soulagé
  function waspsGone(t) {
    saved = true;
    buzzSound?.stop();
    buzzSound = null;
    act = { kind: "attention", urgent: true, until: t + 2.5, emoted: true };
    bounceStart = t;
    emotes.show("heart", 1.6, t);
    playSfx(`hello_${shownSpecies}`);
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
  const unfitWhenSick = a => ["play", "chase", "fetch"].includes(a.kind) || (a.kind === "walk" && Boolean(a.then));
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
    playSfx(`whimper_${shownSpecies}`, { volume, delay, every });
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
  const CURE_BOTTOM = 72; // sa place : son pied à 72 px du bas du cadre (juste au-dessus des jauges), au milieu ;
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
    return v.set(pet.position.x, pet.position.y + ANIMAL_HEIGHT * shownGrowth * 0.8, pet.position.z);
  }
  const toScreen = v => {
    const r = renderer.domElement.getBoundingClientRect(), p = v.clone().project(camera);
    return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height };
  };
  // l'outil et le rond : pas pendant l'aménagement ni une urgence, et seulement quand on voit l'animal
  const cureReady = () => Boolean(cure) && !cure.sent && Boolean(pet) && !editing && !urgency && petInFrame(petModel, camera);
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
      if (!petInFrame(petModel, camera)) { lastPanAt = -Infinity; return; }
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
    const canCall = ready && !editing && !urgency && !stranger && act.trip !== "back" && !petInFrame(petModel, camera);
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

  // Activité suivante, tirée selon l'humeur, son énergie et l'heure (la nuit, il dort beaucoup)
  function nextAction(t) {
    if (urgency) return urgentAct(t);
    // Dans l'aperçu interactif, laisser le compagnon et la balle à portée du geste.
    if (roam === "manual") return { kind: "idle", until: t + 4, start: t, glance: Math.random() < .5 };
    const from = { x: pet.position.x, z: pet.position.z };
    const night = nightAt();
    // Malade au fond du décor (arrêté sur le chemin du retour, ou tombé malade là-bas) : il revient près de nous
    if (sick() && walkMap && !calm && pet.position.z < SICK_FAR) {
      const path = planExcursion(walkMap, from, shownSpecies, { returning: true });
      if (path.at(-1)?.z > SICK_FAR) return { ...stroll(path), trip: "back" }; // sinon (bloqué par un meuble) : il reste là
    }
    const kind = walkMap ? chooseAction({ ...mood, sick: sick() }, { hasToys: toys.length > 0, calm, canRoam: roam, energy, night }) : "idle";
    if (kind === "roam") return excursion() ?? { kind: "idle", until: t + 2 };
    if (kind === "walk") { // une balade en plusieurs étapes, avec des arrêts pour renifler
      const route = planStroll(walkMap, from);
      if (route.length) return stroll(route);
    }
    if (kind === "play") {
      const toy = toys[Math.floor(Math.random() * toys.length)];
      const to = spotNear(walkMap, from, { x: toy.obj.position.x, z: toy.obj.position.z });
      if (to) return { kind: "walk", to, then: toy };
    }
    const still = ["lie", "sit", "sniff", "look"].includes(kind) ? kind : "idle";
    // Couché, il s'endort souvent s'il va bien (presque toujours s'il est fatigué ou la nuit)
    const sleep = still === "lie" && Math.random() < sleepChance(mood, energy, night);
    // Pour dormir, il va souvent dans son panier (ou son coussin, son hamac…)
    const place = sleep && Math.random() < 0.8 && sleepPlace();
    if (place) return { kind: "walk", to: place.exit, then: null, bed: place.bed, exit: place.exit };
    // Sur place, il regarde autour de lui ; de temps en temps seulement, il nous jette un coup d'œil
    if (still === "idle") return { kind: "idle", until: t + durationOf("idle"), start: t, glance: Math.random() < 0.25 };
    return { kind: still, until: t + durationOf(sleep ? "nap" : still), from: heading, start: t, sleep };
  }

  // Balade : l'étape suivante de son itinéraire
  const stroll = route => ({ kind: "walk", to: route[0], route: route.slice(1), then: null });

  // Une activité est finie : la suite
  function afterActivity(t) {
    if (act.after === "snub") { // il a regardé le jouet voler… et n'ira pas le chercher
      emotes.show("huff", 1.5, t);
      playSfx("huff");
      return { kind: "snub", stranger: true, start: t, until: t + 3, emoted: true };
    }
    if (act.kind === "lie" && act.bed && isTree(act.bed) && !calm) // réveillé sur son arbre : il redescend d'un bond
      return leap(t, { x: act.exit.x, y: floorY, z: act.exit.z }, { kind: "look", until: t + 3, from: heading, start: t + 0.8 });
    if (act.kind === "lie" && act.bed) return { kind: "walk", to: act.exit, then: null }; // réveillé dans son panier : il en sort
    if (act.kind === "lie" && act.sleep) return { kind: "look", until: t + 2.5, from: heading, start: t }; // il se réveille, regarde autour
    if (act.kind === "play" && act.bouts > 0) return playOn(t);
    if (act.route?.length) return stroll(act.route);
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
    const from = { x: pet.position.x, z: pet.position.z };
    const to = walkMap && spotNear(walkMap, from, { x: toy.obj.position.x, z: toy.obj.position.z });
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
  const hitsPet = e => { aim(e); return Boolean(pet) && raycaster.intersectObject(pet, true).length > 0; };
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
      if (walkMap && !walkMap.walkable(to.x, to.z)) { side = -side; to = { x: from.x + side * 1.1, z: from.z + 0.15 }; }
      if (walkMap && !walkMap.walkable(to.x, to.z)) to = from;
      act = { kind: "dodge", stranger: true, from, to, start: t, until: t + 0.6, emoted: true };
      bounceStart = t;
      emotes.show("bang", 1, t);
      playSfx("throw");
    } else if (kind === "flee") { // il file à l'autre bout de la pièce
      const to = (walkMap && pickTarget(walkMap, from, Math.random, { min: 2.2, max: 4 })) || { x: -from.x || 1.5, z: from.z };
      act = { kind: "walk", to, then: null, flee: true, hurry: true, stranger: true, emoted: true };
      emotes.show("bang", 1.2, t);
      playSfx("zip");
      playSfx(`stranger_${shownSpecies}`, { volume: 0.6, delay: 0.15 });
    } else if (kind === "hiss") { // il se gonfle et crache (le chat), grogne (le chien), souffle (le capybara)
      act = { kind: "hiss", stranger: true, start: t, until: t + 1.7, emoted: true };
      emotes.show("angry", 1.7, t);
      playSfx(`stranger_${shownSpecies}`);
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
      playSfx(`hello_${shownSpecies}`);
    }
  }

  const el = renderer.domElement;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", e => {
    if (fingers.size && startPan(e)) return; // deuxième doigt pendant qu'on se déplace : pincer
    if (editing) { grabDecor(e); return; }
    if (stranger) { // l'animal de l'autre : il réagit, ou se laisse caresser s'il a accepté
      if (!pet || urgency) return; // pendant son urgence, on regarde seulement
      const toy = hitToy(e);
      if (toy && toy.fetch && !toy.flying && !toy.carried && act.kind !== "fetch") { // son jouet : on peut le lui lancer
        grabToy(toy, e);
        return;
      }
      if (!hitsPet(e)) return;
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
      if (hitsPet(e)) { emotes.show("bang", 1, t); playSfx("hello_chat", { every: 1.5 }); return; } // trop haut pour le caresser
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
    if (!hitsPet(e)) { startPan(e); return; } // à côté de lui : on se déplace dans la pièce
    if (away) { comeBack(t, true); return; }
    playSfx(sick() ? `whimper_${shownSpecies}` : `hello_${shownSpecies}`, { every: 3 });
    startStroke(t, e);
    bounceStart = t;
  });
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
    act = { kind: "attention", until: t + 2.5, ...(stranger && { stranger: true, accepted: true, emoted: true }) }; // reste avec nous tant qu'on le caresse
    if (travelled > 70 && hitsPet(e)) {
      travelled = 0;
      if (sick()) { // malade : pas de ronronnement ni de cœurs, un petit gémissement (la caresse compte quand même)
        playSfx(`whimper_${shownSpecies}`, { every: 2.2, volume: 0.7 });
        emotes.show("sick", 1.6, t);
      } else playSfx(`pet_${shownSpecies}`, { every: 2.2 });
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
    held.samples.push({ x: o.x, z: o.z, t: now });
    held.samples = held.samples.filter(p => now - p.t < 0.12);
  }
  // Lâché : lancé s'il a bougé, sinon un simple toucher (il saute, l'animal vient jouer)
  function releaseToy() {
    const { toy, moved, samples } = held;
    held = null;
    const t = clock.getElapsedTime();
    if (!moved) { toy.hopAt = t; playSfx("bounce"); goPlay(toy, t); return; }
    playSfx("throw");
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
  const stop = () => { stroking = false; if (held) releaseToy(); if (sel?.dragging) dropDecor(); if (cushion?.drag) dropCushion(); if (cure?.drag) dropTool(); };

  // ---------- Aménager : déplacer et tourner la déco ----------
  let editing = false;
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
  // Il chevauche un autre objet ? (boîtes au sol, avec un peu de tolérance)
  function overlaps(d) {
    if (d.use === "floor") return false;
    // Pendant le glissement, le meuble est soulevé au-dessus des petits objets.
    const { min, max } = tmpBox.setFromObject(d.obj).expandByScalar(-0.08);
    return decor.some(o => o !== d && o.use !== "floor" &&
      min.x <= o.box.max.x && max.x >= o.box.min.x &&
      min.z <= o.box.max.z && max.z >= o.box.min.z);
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
    d.box.setFromObject(d.obj);
    alignShade(d);
    sel.start = { x: d.obj.position.x, z: d.obj.position.z, rot: d.obj.rotation.y };
    buildMap();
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

  // ---------- Se déplacer dans la pièce (vue agrandie et Aménager) ----------
  // Un doigt posé à côté de l'animal et des objets : on fait glisser la pièce (le sol reste sous le
  // doigt) ; deux doigts, ou la molette : on s'approche / on recule. Hors Aménager, la caméra revient
  // suivre l'animal PAN_RETURN s après le dernier geste ; en entrant dans Aménager ou en en sortant,
  // elle repart de la vue de départ.
  const canExplore = () => editing || zoom > 1;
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
    if (!canExplore() || fingers.size >= 2) return false;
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
  let tuck = 1;           // tassé dans sa maison (houseTuck)
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    cureRest.set(camera.aspect > 1.2 ? -0.3 : 0, -1 + 2 * CURE_BOTTOM / h);
    // Cadre étroit (portrait, carré) : on recule pour que le lieu de vie tienne en largeur ;
    // cadre bas : pour qu'il tienne en hauteur
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // zoom > 1 (animal agrandi) : on s'approche de l'animal
    camDist = Math.max(8.6, FIT_HALF_WIDTH / (halfH * camera.aspect), FIT_HALF_HEIGHT / halfH) / zoom;
    // Inclure les deux coins les plus proches et les grands meubles du dernier rang.
    fullDist = Math.max(3.75 + 9.35 / (halfH * camera.aspect), 6.7 / halfH);
    camera.position.copy(target).addScaledVector(viewDir, camDist);
    camera.lookAt(target);
    if (shiftUp) camera.setViewOffset(w, h, 0, h * shiftUp, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  // ---------- Animation ----------
  let shownGrowth = growth, drift = 0;
  const loop = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (habitat && t >= nextLightCheck) {
      nextLightCheck = t + 15;
      const dark = nightAt();
      if (dark !== night) lightRoom(dark);
    }
    if (!calm) habitat?.userData.tick?.(t);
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
      if (act.until !== undefined && t > act.until) {
        // Réveillé dans son panier : il en sort par l'avant avant de faire autre chose
        if (act.kind === "eat") { // repas fini : la portion a disparu, il est content
          removePile();
          emotes.show("heart", 1.4, t);
          playSfx(`hello_${shownSpecies}`);
          bounceStart = t;
          moodEmoteAt = t + 6;
          act = { kind: "idle", until: t + 1.5 };
        } else {
          if (act.kind === "playdead") { bounceStart = t; emotes.show("bang", 0.9, t); }
          act = afterActivity(t);
        }
      }

      // ----- Expressions : une bulle au début de certaines activités, et selon l'humeur -----
      if (!act.emoted) {
        act.emoted = true;
        if (act.kind === "sniff") emotes.show("question", 1.6, t);
        else if (act.kind === "walk" && act.then) emotes.show("bang", 1.3, t);
        else if (act.kind === "attention") emotes.show(ill ? "sick" : "heart", 1.6, t);
        else if (act.kind === "play") emotes.show("star", 1.4, t);
      }
      // La sieste (Zzz) seulement s'il va bien : triste, affamé ou malade, couché, il montre ce qui ne va pas
      if (act.kind === "lie" && act.sleep && sleeping > 0.8 && !emotes.kind && !ill) emotes.show("zzz", 2.4, t);
      if (t > moodEmoteAt && ["idle", "walk", "look", "lie"].includes(act.kind) && !emotes.kind) {
        if (ill) emotes.show("sick", 2.2, t);
        else if (mess && Math.random() < 0.5) emotes.show("huff", 1.8, t);
        else if (mood.hunger < 35) emotes.show("hungry", 2.2, t);
        else if (sad) emotes.show("sad", 2.2, t);
        else if (happy) emotes.show("note", 2, t);
        moodEmoteAt = t + (sad || ill ? 5 : 8) + Math.random() * 5;
      }
      if (petting && !ill && t > heartAt) { emotes.heart(t); heartAt = t + 0.35; } // malade : pas de cœurs

      // ----- Ce que fait l'animal -----
      let want = heading;     // cap visé
      let moving = false;
      let pitch = sad || ill ? 0.15 : 0;   // tête : basse s'il est triste ou malade
      let yaw = 0;
      let lieTarget = 0, sitTarget = 0, sleepTarget = 0;
      let lift = null;        // accroché ou en saut : hauteur imposée (pas le sol)
      let dropK = 0;          // avancée du saut du rideau
      // Caressé longtemps : il se couche, tout content, la tête vers nous
      const cuddled = petting && stroking && t - strokeStart > 0.9;
      if (act.kind === "walk") {
        const dx = act.to.x - pet.position.x, dz = act.to.z - pet.position.z;
        const dist = Math.hypot(dx, dz);
        want = headingTo(pet.position.x, pet.position.z, act.to.x, act.to.z);
        if (Math.abs(shortestAngle(heading, want)) < 0.4) { // il se tourne d'abord, puis avance
          const step = Math.min(dist, walkSpeed(act, { sad, ill }) * dt);
          pet.position.x += (dx / (dist || 1)) * step;
          pet.position.z += (dz / (dist || 1)) * step;
          moving = step > 0;
          gait += step * 11;
        }
        if (dist < 0.04 && act.trip && act.route.length) {
          act = { ...stroll(act.route), trip: act.trip, hurry: act.hurry };
        } else if (dist < 0.04 && act.trip === "out") {
          act = { kind: "away", start: t, until: t + durationOf("away") };
        } else if (dist < 0.04 && act.shelter) {  // sous les palmes : il s'ébroue
          arriveShelter(t);
        } else if (dist < 0.04 && act.trip === "back") {
          arriveBack(t);
        } else if (dist < 0.04 && act.bed && isTree(act.bed)) { // au pied de son arbre : il saute sur le plateau
          const top = treeTop(act.bed);
          const nap = { kind: "lie", sleep: true, bed: act.bed, exit: act.exit, until: t + 0.9 + durationOf("nap"), start: t + 0.9 };
          act = top && !calm ? leap(t, top, nap) : nap;
          playSfx("boing", { volume: 0.5 });
        } else if (dist < 0.04 && act.bed) {     // devant son panier : il s'y installe pour dormir
          act = { kind: "lie", sleep: true, bed: act.bed, exit: act.exit, until: t + durationOf("nap"), start: t };
        } else if (dist < 0.04 && act.bowl) {    // devant sa gamelle : il mange
          const c = act.bowl.box.getCenter(new THREE.Vector3());
          act = { kind: "eat", face: c, start: t + 0.3, until: t + 4, emoted: true };
          mealSound(0);
        } else if (dist < 0.04) {
          const { then, route, bouts } = act;
          if (then) { // au jouet : une partie de 2 à 4 manches (une seule s'il est venu parce qu'on l'a touché)
            act = { kind: "play", toy: then, until: t + 1.6, start: t, bouts: bouts ?? 2 + Math.floor(Math.random() * 3) };
            then.hopAt = t + 0.25;
            bounceStart = t + 0.12;
          } else if (route?.length) { // en balade : il renifle parfois avant l'étape suivante
            act = Math.random() < 0.45 ? { kind: "sniff", until: t + durationOf("sniff"), start: t, route } : stroll(route);
          } else act = { kind: "idle", until: t + 1 + Math.random() * 1.5, start: t };
        }
      } else if (act.kind === "fetch") {
        // Il poursuit le jouet même en vol, le prend, puis le rapporte devant nous.
        const o = act.toy.obj.position;
        const back = act.phase === "return" || act.phase === "away";
        const to = act.phase === "away" ? act.away // il part le garder pour lui
          : back ? { x: 0, z: PET_Z + 0.6 } : { x: o.x, z: o.z }; // cible fixe, indépendante du suivi
        const dx = to.x - pet.position.x, dz = to.z - pet.position.z;
        const dist = Math.hypot(dx, dz);
        const reach = back ? 0.05 : 0.75 * shownGrowth;
        want = headingTo(pet.position.x, pet.position.z, to.x, to.z);
        if (dist > reach && Math.abs(shortestAngle(heading, want)) < 0.6) {
          const step = Math.min(dist - reach * 0.9, (act.phase === "away" ? 1.4 : back ? 2 : 2.6) * dt);
          pet.position.x += (dx / (dist || 1)) * step;
          pet.position.z += (dz / (dist || 1)) * step;
          moving = step > 0;
          gait += step * 11;
        }
        if (!back && dist <= reach && !act.toy.flying) { // attrapé
          act.toy.carried = true;
          act.phase = act.keep ? "away" : "return";
          if (act.keep) { act.away = farSpot(); emotes.show("note", 1.4, t); } // « c'est à moi »
          else emotes.show("star", 1.2, t);
        } else if (act.phase === "return" && act.tease && dist <= 1.3) { // presque rendu… et non !
          act.phase = "away";
          act.away = farSpot();
          emotes.show("haha", 1.6, t);
          playSfx(`stranger_${shownSpecies}`, { volume: 0.5 });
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
          act = { kind: "attention", until: t + 2.5, emoted: true };
          emotes.show("heart", 1.6, t);
          playSfx(`hello_${shownSpecies}`);
          bounceStart = t + 0.1;
        }
      } else if (act.kind === "chase") { // il court après le jouet qu'il vient de pousser
        const o = act.toy.obj.position;
        const dx = o.x - pet.position.x, dz = o.z - pet.position.z, dist = Math.hypot(dx, dz);
        const reach = 0.75 * shownGrowth;
        want = headingTo(pet.position.x, pet.position.z, o.x, o.z);
        if (dist > reach && Math.abs(shortestAngle(heading, want)) < 0.6) {
          const step = Math.min(dist - reach * 0.9, 1.3 * dt);
          pet.position.x += (dx / (dist || 1)) * step;
          pet.position.z += (dz / (dist || 1)) * step;
          moving = step > 0;
          gait += step * 11;
        }
        if (dist <= reach && !act.toy.flying) { // rattrapé : il bondit dessus, manche suivante
          act = { kind: "play", toy: act.toy, until: t + 1.6, start: t, bouts: act.bouts };
          act.toy.hopAt = t + 0.25;
          bounceStart = t + 0.12;
        }
      } else if (act.kind === "watch") {
        want = headingTo(pet.position.x, pet.position.z, act.toy.obj.position.x, act.toy.obj.position.z);
      } else if (act.kind === "play") {
        want = headingTo(pet.position.x, pet.position.z, act.toy.obj.position.x, act.toy.obj.position.z);
      } else if (act.kind === "lie") {
        lieTarget = 1;
        if (act.sleep) sleepTarget = 1;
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
      } else if (act.kind === "eat") {   // tête dans la gamelle (ou au sol), il mâche
        want = headingTo(pet.position.x, pet.position.z, act.face.x, act.face.z);
        pitch = t > act.start ? 0.6 + Math.sin(t * 12) * 0.09 : 0.25;
        if (pile && act.pile) {
          const k = Math.min(1, Math.max(0, (t - act.start) / (act.until - act.start)));
          pile.obj.scale.setScalar(PILE_SCALE * Math.max(0.05, 1 - k * 0.95)); // la portion diminue bouchée après bouchée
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
        if (!stranger) playSfx("hello_chat", { every: 7, volume: 0.6 });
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
        if (k >= 1) { groundY = act.to.y; act = act.then; }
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
      if (interest && !calm && !sad && !ill && !petting && !urgency && !act.glance && (act.kind === "idle" || act.kind === "sit")) {
        const dx = interest.x - pet.position.x, dz = interest.z - pet.position.z;
        const angle = shortestAngle(heading, Math.atan2(dx, dz));
        if (Math.abs(angle) < 1.75) {
          yaw = clamp(angle, -.64, .64);
          const eyeY = pet.position.y + ANIMAL_HEIGHT * shownGrowth * .77;
          pitch = clamp(Math.atan2(eyeY - interest.y, Math.hypot(dx, dz)), -.4, .34);
        }
      }
      // Il refuse de manger : la tête se détourne de nous (réveillé s'il dormait), le corps continue ce qu'il faisait
      if (t - refuseAt < REFUSE && act.kind !== "leap" && !urgency) {
        yaw = refuseSide * 0.95;
        if (act.kind === "look") want = heading; // il ne se balance plus
        pitch = -0.1;
        sleepTarget = 0;
      }
      heading += shortestAngle(heading, want) * Math.min(1, dt * 5);
      energy = Math.min(1, Math.max(0, energy + energyRate(act.kind, Boolean(act.sleep) && sleeping > 0.5) * dt));
      lying = lerp(lying, lieTarget, Math.min(1, dt * (lieTarget ? 2 : 4)));
      sitting = lerp(sitting, sitTarget, Math.min(1, dt * (sitTarget ? 2.5 : 4)));
      sleeping = lerp(sleeping, sleepTarget, Math.min(1, dt * (sleepTarget ? 0.8 : 4)));
      walking = lerp(walking, moving ? 1 : 0, Math.min(1, dt * 8));
      headYaw = lerp(headYaw, yaw, Math.min(1, dt * 4));
      headPitch = lerp(headPitch, pitch, Math.min(1, dt * 4));

      // ----- Posture -----
      shownGrowth = lerp(shownGrowth, growth * (sad || ill ? 0.95 : 1), 0.05);
      const slow = sad || ill || lying > 0.5;
      const dog = shownSpecies === "chien", cat = shownSpecies === "chat";
      breathPhase += dt * (slow ? 1.2 : dog ? 2.9 : cat ? 2.25 : 1.85);
      const breath = calm ? 0 : Math.sin(breathPhase) * (slow ? 0.014 : 0.02);
      // Sauts : quand on le touche, en jouant, et de temps en temps s'il est heureux
      const hop = jump(calm || ill ? -1 : t - bounceStart); // malade : pas de petits sauts
      const step = walking * Math.sin(gait) ** 2;
      const stretch = hop.sy * (1 + step * (dog ? 0.032 : 0.016));
      const sy = shownGrowth * (1 + breath * 0.35) * stretch;
      const sxz = shownGrowth * (1 - breath * 0.5) / Math.sqrt(stretch);
      const puff = act.kind === "hiss" ? 1 + 0.14 * Math.min(1, (t - act.start) * 6) : 1;
      // dans sa maison, il se fait petit s'il ne tient pas (houseTuck) ; il reprend sa taille en sortant
      tuck = lerp(tuck, act.kind === "lie" && act.bed && isHouse(act.bed) ? houseTuck(act.bed) : 1, Math.min(1, dt * 2));
      pet.scale.set(sxz * puff * tuck, sy * (1 + (puff - 1) * 0.5) * tuck, sxz * puff * tuck);
      pet.rotation.y = heading;
      // Squelette : pattes, tête, queue (la queue bat s'il est heureux ou qu'on le caresse)
      const excited = act.kind === "watch" || act.kind === "fetch" || act.kind === "chase" || act.kind === "play";
      const eager = (happy || petting || excited) && !ill;
      const wag = calm ? 0 : cat ? Math.sin(t * 2.3 + Math.sin(t * 1.6)) * (eager ? .44 : .22)
        : eager ? Math.sin(t * 9) * (.44 + .13 * Math.sin(t * 3)) : Math.sin(t * 1.6) * .15;
      // Tête penchée, comme un chiot curieux, quand il nous regarde
      const curious = act.kind === "attention" || (act.kind === "idle" && Math.sin(t * 0.7) > 0.55);
      const listen = dog ? .32 : cat ? -.21 : .14;
      const inclination = petting ? .12 * Math.sin(t * 5) : curious ? listen : 0;
      headRoll = lerp(headRoll, calm ? 0 : inclination, 1 - Math.exp(-dt * 6));
      const nod = calm ? 0 : walking * Math.sin(2 * gait - .7) * (dog ? .06 : .032);
      rig?.pose({ lie: lying, sit: sitting, sleep: sleeping, walk: walking, phase: gait,
        headYaw, headPitch: headPitch + nod - breath, headRoll, breath, tail: wag });
      // fièvre : de petites salves de frissons (js/illness.js) ; guéri : il s'ébroue
      const look = illLook?.tick(t);
      const shiver = ill && !calm ? look?.shiver ?? 0 : 0;
      const roll = act.kind === "heal" && !calm && t - act.start < 1.1 ? Math.sin(t * 40) * 0.2 * Math.min(1, (1.1 - (t - act.start)) * 3)
        : act.kind === "playdead" ? (t - act.start > 0.35 ? ROLL : 0) : act.kind === "hiss" ? Math.sin(t * 45) * 0.05 :
        act.kind === "shake" ? Math.sin(t * 40) * 0.2 * Math.min(1, (act.until - t) * 2) : act.kind === "shiver" && !calm ? Math.sin(t * 55) * 0.025 : lying > 0.5 || calm ? 0 : walking * Math.sin(gait) * (cat ? .018 : .04);
      pet.rotation.z = lerp(pet.rotation.z, roll + Math.sin(t * 55) * 0.03 * shiver, petting || moving || shiver > 0 || ["hiss", "shake", "shiver", "heal"].includes(act.kind) ? 1 : act.kind === "playdead" ? 0.25 : 0.08);
      // Accroché au rideau : debout contre lui, le nez en l'air ; il se redresse pendant le saut
      const tilt = act.kind === "cling" ? -1.2 : act.kind === "drop" ? -1.2 * (1 - dropK) : 0;
      pet.rotation.x = lerp(pet.rotation.x, tilt, act.kind === "cling" || act.kind === "drop" ? 1 : 0.2);

      // ----- Hauteur : sol sous les pattes, démarche, sauts -----
      if (lift !== null) { // accroché ou en l'air : l'ombre reste au sol, petite
        pet.position.y = lift;
        emotes.tick(t, pet.position.x, lift + ANIMAL_HEIGHT * shownGrowth * 1.05, pet.position.z + 0.3);
        shadow.position.set(pet.position.x, floorY + 0.02, act.kind === "leap" || !perch ? pet.position.z : perch.spot.z - 0.6);
        shadow.scale.setScalar(shownGrowth * 0.6);
      } else {
        const onCushion = Boolean(cushion) && saved && Math.hypot(pet.position.x - cushion.obj.position.x, pet.position.z - cushion.obj.position.z) < 0.5;
        // perché sur son arbre à chat (touché, il se relève là-haut) : il reste sur le plateau tant qu'il n'en part pas
        const perchedOn = groundY > floorY + 0.5 && decor.find(d => isTree(d) && treeTop(d) &&
          Math.hypot(pet.position.x - treeTop(d).x, pet.position.z - treeTop(d).z) < 0.6);
        const under = onCushion ? floorY + CUSHION_TOP : act.kind === "lie" && act.bed ? bedTop(act.bed)
          : perchedOn ? treeTop(perchedOn).y : walkMap ? walkMap.height(pet.position.x, pet.position.z) : floorY;
        groundY = lerp(groundY || floorY, under, 0.2);
        const y = Math.max(step * (dog ? .055 : cat ? .018 : .03), hop.y);
        // relevé de ce que la pose (pattes repliées, sur le flanc) ferait passer sous le sol
        const raise = rig && petModel ? rig.lift({ lie: lying, sit: sitting, sleep: sleeping }, pet.rotation.z) * pet.scale.y * petModel.scale.y : 0;
        pet.position.y = groundY + y + raise;
        emotes.tick(t, pet.position.x, groundY + y + ANIMAL_HEIGHT * shownGrowth * (1 - 0.3 * Math.max(lying, sleeping) - 0.1 * sitting), pet.position.z);
        shadow.position.set(pet.position.x, groundY + 0.02, pet.position.z);
        shadow.scale.setScalar(shownGrowth * (1 + 0.15 * lying) * (1 - y * 0.8));
      }
    }
    // Portion qui tombe par terre (petit rebond)
    if (pile) {
      const e = t - pile.t0;
      const y = pile.y0 - 4.9 * e * e;
      pile.obj.position.y = y > floorY ? y : floorY + Math.max(0, Math.sin(Math.min(1, (e - Math.sqrt((pile.y0 - floorY) / 4.9)) * 6) * Math.PI) * 0.08);
    }
    // Jouets : un saut en tournant quand on les touche ou quand l'animal joue
    for (const toy of toys) {
      if (held?.toy === toy) continue; // il suit le doigt
      if (toy.flying) {                // en vol, puis il roule et s'arrête
        const f = toy.flying;
        const falling = f.vy;
        const rest = stepThrown(f, dt, { floor: floorY, minZ: throwLimit() });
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
      const p = t - toy.hopAt;
      const on = p >= 0 && p < 0.6;
      toy.obj.position.y = toy.baseY + (on ? Math.sin((p / 0.6) * Math.PI) * 0.6 : 0);
      toy.obj.rotation.y = toy.spin + (on ? (p / 0.6) * Math.PI * 2 : 0);
    }
    // Garder le suivi latéral en promenade. La caméra reste en retrait pour qu'on
    // voie le compagnon s'éloigner puis grandir à mesure qu'il revient vers nous.
    if (pet) {
      // Pendant l'averse, la vue se cale entre lui et le palmier : on voit l'abri à toucher
      // Accroché au rideau : entre lui et le coussin, pour voir les deux
      const rain = rainy() && shelter && !saved;
      const cling = pinned() && cushion;
      const x = pet.position.x, z = pet.position.z;
      const chase = act.kind === "fetch" && act.phase === "chase" && act.toy.obj.position;
      const strolling = away || act.trip;
      const distant = strolling || act.kind === "fetch";
      const goal = rain ? (x + shelter.x) / 2
        : chase ? (x + chase.x) / 2
        : cling ? (perch.x + cushion.obj.position.x) * .3
        : strolling ? x - clamp(x, -2.3, 2.3) : x - clamp(.3*x, -1, 1);
      const depth = rain ? (z+shelter.z)/2 : cling ? -1 : z - clamp(z, distant ? -8 : -1.8, .9);
      const width = rain || chase ? Math.abs(x-goal) + 1.45 : 0;
      const dist = width / (camera.aspect * Math.tan(camera.fov*Math.PI/360));
      const near = chase ? Math.max(z, chase.z) - depth : Math.abs(z-depth);
      extraDist = lerp(extraDist, Math.max(0, dist + near - camDist), Math.min(1, dt * 3));
      followZ = lerp(followZ, depth, Math.min(1, dt * 1.5));
      followX = lerp(followX, Math.max(-CAM_FOLLOW, Math.min(CAM_FOLLOW, goal)), Math.min(1, dt * 1.2));
      // perché (en haut de son arbre à chat) : la vue monte avec lui, sinon il sort du cadre par le haut
      followY = lerp(followY, Math.max(0, groundY - floorY - 0.3) * 0.8, Math.min(1, dt * 1.5));
    }
    editK = lerp(editK, editing ? 1 : 0, Math.min(1, dt * 3));
    // Déplacement au doigt (voir « Se déplacer dans la pièce ») : borné à la pièce, puis retour en douceur
    const baseX = lerp(followX, 0, editK), baseZ = lerp(followZ, -.75, editK);
    if (!fingers.size && (editing ? panHome : t - lastPanAt > PAN_RETURN)) {
      const k = Math.min(1, dt * 2);
      pan.x = lerp(pan.x, 0, k); pan.z = lerp(pan.z, 0, k); pan.k = lerp(pan.k, 1, k);
    }
    pan.x = clamp(pan.x, -PAN_X - baseX, PAN_X - baseX);
    pan.z = clamp(pan.z, PAN_Z_MIN - baseZ, PAN_Z_MAX - baseZ);
    target.set(baseX + pan.x, 0.55 + followY * (1 - editK), baseZ + pan.z);
    elevation = lerp(ELEV, clamp(1.13 / camera.aspect, .68, 1.24), editK);
    viewDir.set(0, Math.sin(elevation), Math.cos(elevation));
    camera.position.copy(target).addScaledVector(viewDir, lerp(camDist + extraDist, fullDist, editK) * pan.k);
    // Léger travelling autour du point visé. Figer la phase pendant le geste
    // évite le petit saut de cadrage qu'un retour immédiat au centre produirait.
    if (!calm && !editing && !urgency && !held && !cure?.drag && !stroking && !fingers.size && t-lastPanAt > PAN_RETURN) drift += dt;
    camera.position.x += (1-editK) * (.28*Math.sin(drift*.47) + .09*Math.sin(drift*.82));
    camera.position.y += (1-editK) * .075*Math.sin(drift*.63);
    camera.lookAt(target);
    const distance = camera.position.distanceTo(target);
    scene.fog.near = distance + 7;
    scene.fog.far = distance + 65;
    habitat?.userData.cutaway(editK > .16);
    const lamp = night && decor.find(d => d.id === "chat-lampe" && !d.tipped);
    glow.visible = Boolean(lamp);
    if (lamp) glow.position.copy(lamp.obj.position).add(tmpV.set(0, .48, .34));
    tickCure(t, dt);
    renderer.render(scene, camera);
    if (roam) reportVisibility();
  };
  renderer.setAnimationLoop(loop);

  // ---------- Mémoire : reprendre là où il en était (voir MEMORY) ----------
  // Temps enregistrés en durées restantes (l'horloge du cadre suivant repart de 0) ;
  // déco et jouets par leur id / nom (les objets 3D sont recréés). Repas, lancer, réactions : oubliés.
  function snapshot() {
    const t = clock.getElapsedTime(), a = act;
    const left = a.until !== undefined ? a.until - t : 0;
    let s = null;
    if (a.kind === "away") s = { kind: "away", left };
    else if (a.kind === "walk" && !a.bowl && !a.stranger && !a.flee) s = { kind: "walk", to: a.to, route: a.route, trip: a.trip, hurry: a.hurry, hungryOnReturn, toy: a.then?.name ?? null, bouts: a.bouts, bed: a.bed?.id ?? null, exit: a.exit };
    else if (a.kind === "lie" && !a.stranger) s = { kind: "lie", left, sleep: a.sleep, bed: a.bed?.id ?? null, exit: a.exit };
    else if (["sit", "sniff", "look", "idle"].includes(a.kind)) s = { kind: a.kind, left, route: a.route, glance: a.glance };
    else if (a.kind === "play") s = { kind: "play", left, toy: a.toy?.name, bouts: a.bouts };
    return {
      species: shownSpecies, savedAt: performance.now() / 1000, x: pet.position.x, z: pet.position.z,
      heading, lying, sitting, sleeping, followX, followZ, energy, act: s,
      toys: toys.filter(o => !o.flying && !o.carried).map(o => ({ name: o.name, x: o.obj.position.x, z: o.obj.position.z, spin: o.spin })),
    };
  }
  function restore(m) {
    pending = null;
    if (!pet || m.species !== shownSpecies) return;
    const t = clock.getElapsedTime();
    const gap = performance.now() / 1000 - m.savedAt;
    const fresh = gap < MEMORY_FRESH;
    energy = fresh ? m.energy : lerp(m.energy, 0.75, Math.min(1, gap / 1800)); // longtemps après : il s'est reposé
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
    heading = m.heading;
    followZ = m.followZ ?? 0;
    followX = m.followX; // la caméra ne glisse pas depuis le centre
    const a = m.act;
    if (!fresh || !a || (calm && (a.trip || a.kind === "away"))) {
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
      } else if (a.bed) act = bed ? { kind: "walk", to: a.exit, then: null, bed, exit: a.exit } : nextAction(t);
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
        act: act.kind, phase: act.phase ?? null, after: act.after ?? null,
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
    /** Pour les aperçus : il va dormir tout de suite (dans sa maison ou son panier s'il en a un). */
    nap() {
      const place = pet && sleepPlace();
      if (place) act = { kind: "walk", to: place.exit, then: null, bed: place.bed, exit: place.exit };
      return Boolean(place);
    },
    setMood(next) { mood = { ...mood, ...next }; },
    setGrowth(g) { growth = g; },
    /** Le bazar : null, ou { item } (déco renversée, ou null pour seulement la boue). */
    setMess(m) { mess = m ? { item: m.item ?? null } : null; applyMess(); },
    setSpecies,
    /**
     * Urgence en cours : null, ou "rain" (averse : pluie, il frissonne ; toucher le palmier l'abrite,
     * puis onDone()). Rien ne change si c'est la même ; quand elle se termine, la pluie s'arrête en fondu.
     * @param {string | null} kind @param {{ onDone?: () => void }} [cb]
     */
    setUrgency(kind, cb = {}) {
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
    setDecor(list) {
      decorList = list;
      const items = myDecorList(shownSpecies);
      // Mêmes objets : on ne fait que les replacer (pas de rechargement), sauf celui qu'on tient
      if (items.length === decor.length && items.every((d, i) => d.id === decor[i].id)) {
        items.forEach((item, i) => {
          if (sel?.d === decor[i]) return;
          setPlace(decor[i].obj, item);
          decor[i].tipped = false; // redressé par setPlace ; applyMess le renverse à nouveau
          decor[i].box.setFromObject(decor[i].obj);
          alignShade(decor[i]);
        });
        applyMess();
      } else placeDecor();
    },
    /** @param {boolean} on @param {{ onSelect?: (id: string | null) => void, onMove?: (id: string, x: number, z: number, rot: number) => void } | null} [callbacks] */
    setEditing(on, callbacks = null) {
      if (on !== editing) { panHome = true; lastPanAt = -Infinity; } // on repart de la vue de départ
      editing = on; editCb = callbacks;
      if (!on) selectDecor(null);
    },
    rotateSelected() { rotateSelected(); },
    // On vient de lui donner à manger : il se tourne vers nous, mange (gamelle), puis saute de joie
    eat() {
      if (!pet) return;
      const t = clock.getElapsedTime();
      if (away || act.trip) { hungryOnReturn = true; comeBack(t, true); return; } // il revient manger
      serveMeal(t);
    },
    /** Malade, on lui propose à manger : il détourne la tête, sans bouger de sa place (en promenade, il revient d'abord). */
    refuse() {
      if (!pet) return;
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
    // Pause : une seule scène 3D animée à la fois sur téléphone
    setPaused(p) { renderer.setAnimationLoop(p ? null : loop); },
    // Libère tout quand l'écran disparaît (l'iPhone limite le nombre de contextes WebGL)
    dispose() {
      rainSound?.stop();
      buzzSound?.stop();
      if (memory && pet && !pending) MEMORY.set(memory, snapshot()); // pas encore restauré : on garde l'ancien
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
