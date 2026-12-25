// ============================================================
//  La vitrine : un compagnon et son double, vivants, sur un podium (écran « Choisis ton compagnon »).
//  Le choisi est devant ; son double attend derrière, fait coucou, et prend la place si on le touche.
//  Fond transparent : la couleur, le pagne et le grand nom sont en HTML derrière (Choose.tsx).
//  API : createVitrine(container, { onTouch, onDouble }) → { show(look, double, sens), fete(), prepare(looks), dispose }
//  - sens : 1 il entre par la droite (on avance), -1 par la gauche
//  Il arrive en courant, saute sur le podium, fait son geste à lui, puis vit (respire, regarde le doigt, recommence).
// ============================================================
import * as THREE from "three";
import { creerRendu } from "./rendu.js";
import { placeModel, animalPath, disposeScene, prepareProgrammes } from "./models3d.js";
import { rigAnimal } from "./rig.js";
import { createEmotes } from "./emotes.js";
import { COMPAGNONS, tailleDe } from "./compagnons.js";
import { creerFinesse, finesseRetenue, retenirFinesse } from "./finesse.js";

const TAILLE = 1.72;      // hauteur à l'écran, la même pour tous (dans leur lieu, chacun garde la sienne)
const MARCHE = 0.34;      // hauteur du podium
const LOIN = 3.6;         // hors du cadre
const ENTREE = 1.15, SORTIE = 0.6;
const FACE = -0.3;        // de trois quarts
// Les places sur le podium : x, z, taille, cap
const DEVANT = { x: -.44, z: .34, s: .94, cap: .16 }, DERRIERE = { x: .74, z: -.62, s: .84, cap: -.5 }, SEUL = { x: 0, z: 0, s: 1, cap: FACE };
const ECHANGE = .62;      // durée de l'échange (s)
const { sin, PI, abs, min, max } = Math;
const lisse = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bond = (e, debut, duree, h) => { const k = (e - debut) / duree; return k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0; };
const cloche = (e, a, b) => lisse(a, a + .3, e) * (1 - lisse(b - .3, b, e));

// Le geste de chaque animal : e = secondes depuis le début du geste
const GESTES = {
  // Il s'assoit, penche la tête d'un côté puis de l'autre, ravi
  chat: { duree: 3.4, pose: e => ({ sit: cloche(e, 0, 3.4), roulis: sin(e * 2.6) * .28 * cloche(e, .4, 3), joie: cloche(e, 1.2, 2.8), queue: sin(e * 5) * .7 }) },
  // Deux petits bonds puis un tour sur lui-même en l'air
  renard: { duree: 2.3, pose: e => ({ y: bond(e, 0, .38, .2) + bond(e, .42, .38, .24) + bond(e, .95, .62, .62), tour: lisse(.95, 1.57, e) * 2 * PI, queue: sin(e * 14) * .8, joie: cloche(e, 1.5, 2.3) }) },
  // Très digne : il tourne la tête à gauche, à droite, puis sautille deux fois
  alpaga: { duree: 3.6, pose: e => ({ tete: sin(e * 1.9) * .6 * cloche(e, 0, 2.6), haut: -.18 * cloche(e, 0, 2.4), y: bond(e, 2.5, .42, .24) + bond(e, 2.95, .42, .24), joie: cloche(e, 2.4, 3.6) }) },
  // Il danse d'une patte sur l'autre, la queue en balancier
  lemur: { duree: 3, pose: e => { const k = cloche(e, 0, 3); return { penche: sin(e * 6.3) * .13 * k, y: abs(sin(e * 6.3)) * .09 * k, roulis: -sin(e * 6.3) * .2 * k, queue: sin(e * 6.3 - .8) * 1.1, joie: cloche(e, 1.6, 2.8) }; } },
  // Il se tourne un peu, remue le derrière, puis bat des ailes en sautant
  canard: { duree: 2.8, pose: e => { const k = cloche(e, 0, 1.5); return { tour: -.9 * k, penche: sin(e * 21) * .11 * k, y: bond(e, 1.6, .5, .34) + bond(e, 2.12, .4, .2), joie: cloche(e, 1.4, 2.8) }; } },
};
const FETE = { duree: 2.6, pose: e => ({ y: bond(e, 0, .5, .45) + bond(e, .55, .6, .6) + bond(e, 1.2, .5, .4), tour: lisse(.55, 1.15, e) * 2 * PI, joie: 1, queue: sin(e * 15) * .9 }) };
const COUCOU = { duree: .9, pose: e => ({ y: bond(e, 0, .4, .22), joie: cloche(e, 0, .9) + .3, queue: sin(e * 15) * .8 }) };

// Le bandeau de pagne autour du podium : losanges et points, dessinés
function bandeau() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 128, 64);
  g.fillStyle = "#1c2a22"; g.fillRect(0, 0, 128, 5); g.fillRect(0, 59, 128, 5);
  g.beginPath(); g.moveTo(32, 12); g.lineTo(54, 32); g.lineTo(32, 52); g.lineTo(10, 32); g.closePath(); g.fill();
  g.fillStyle = "#f2b53c"; g.beginPath(); g.arc(32, 32, 7, 0, 2 * PI); g.fill();
  g.fillStyle = "#d9472f"; g.beginPath(); g.arc(96, 32, 13, 0, 2 * PI); g.fill();
  g.fillStyle = "#1c2a22"; g.beginPath(); g.arc(96, 32, 5, 0, 2 * PI); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(14, 1); t.anisotropy = 4;
  return t;
}

/**
 * @param {HTMLElement} container
 * @param {{ onTouch?: (famille: string) => void, onDouble?: (look: string) => void, age?: number }} [options]  age : on adopte un bébé (0) ; un animal déjà là garde le sien (js/croissance.js)
 */
export function createVitrine(container, { onTouch, onDouble, age = 0 } = {}) {
  const renderer = creerRendu({ antialias: true, alpha: true });
  const finesse = creerFinesse(window.devicePixelRatio, finesseRetenue("podium"));
  renderer.setPixelRatio(finesse.valeur);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, .5, 40);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9bcc0, 1.6));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.7);
  soleil.position.set(-3, 6, 5);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  Object.assign(soleil.shadow.camera, { left: -3, right: 3, top: 3, bottom: -2, near: 1, far: 16 });
  soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .025;
  scene.add(soleil);
  const contre = new THREE.DirectionalLight(0xffffff, 1.5); // détache la fourrure du fond
  contre.position.set(2, 3, -5);
  scene.add(contre);

  // Le podium, et l'ombre qu'il pose sur le fond
  const podium = new THREE.Group();
  const dessus = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, .05, 72), new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: .95 }));
  dessus.position.y = -.025; dessus.receiveShadow = true;
  const tour = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, MARCHE - .05, 72, 1, true), new THREE.MeshStandardMaterial({ map: bandeau(), roughness: .9 }));
  tour.position.y = -.05 - (MARCHE - .05) / 2;
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.ShadowMaterial({ opacity: .22 }));
  sol.rotation.x = -PI / 2; sol.position.y = -MARCHE; sol.receiveShadow = true;
  dessus.castShadow = tour.castShadow = true;
  podium.add(dessus, tour);
  scene.add(podium, sol);
  const emotes = createEmotes(scene);

  const calme = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  let mort = false, demande = 0, actuel = null, double = null, zoom = 0, zoomVoulu = 0, avant = performance.now() / 1000;
  const doigt = { x: 0, y: 0 };
  const acteurs = new Map(); // look → acteur, construit une fois puis gardé

  function construire(look) {
    if (!acteurs.has(look)) acteurs.set(look, (async () => {
      const c = COMPAGNONS[look];
      const corps = await placeModel(animalPath(c.species, look), { height: tailleDe(look) });
      if (mort) return null;
      const groupe = new THREE.Group();
      corps.traverse(o => { if (o.isMesh && !o.userData.pelage && !o.material.transparent) o.castShadow = true; });
      const rig = rigAnimal(corps, c.species, look); rig?.grandir(age);
      const k = TAILLE / tailleDe(look);
      corps.scale.setScalar(k);
      groupe.add(corps);
      await prepareProgrammes(renderer, groupe, camera, scene); // sans bloquer celui qu'on regarde
      if (mort) return null;
      groupe.visible = false;
      scene.add(groupe);
      return { look, famille: c.famille, groupe, rig, k, haut: corps.userData.box.max.y * k, etat: "loge", t0: 0, sens: 1, geste: null, g0: 0, prochain: 0, x: LOIN, y: 0, cap: FACE, de: SEUL, vers: SEUL, c0: -9, cote: 0,
        p: { sit: 0, headYaw: 0, headPitch: 0, headRoll: 0, tail: 0, joie: 0, walk: 0, penche: 0 } };
    })().catch(err => { acteurs.delete(look); throw err; }));
    return acteurs.get(look);
  }

  function animer(a, t, dt) {
    const e = t - a.t0, x0 = a.x, seconde = a === double;
    // Sa place : en changeant, chacun contourne l'autre d'un bond
    const kc = calme ? 1 : min(1, (t - a.c0) / ECHANGE), kd = lisse(0, 1, kc), arc = sin(PI * kc) * a.cote;
    const mele = c => a.de[c] + (a.vers[c] - a.de[c]) * kd;
    const place = { x: mele("x") + arc * .5, z: mele("z") + arc * .5, s: mele("s"), cap: mele("cap") };
    let y = kc < 1 && a.cote ? sin(PI * kc) * .42 : 0, tourne = 0, v = 0, cap = place.cap;
    const but = { sit: 0, headYaw: 0, headPitch: 0, headRoll: 0, tail: sin(t * 2.2) * .25, joie: 0, walk: 0, penche: 0 };
    if (a.etat === "entre" || a.etat === "sort") {
      const entre = a.etat === "entre", k = min(1, max(0, e) / (entre ? ENTREE : SORTIE));
      a.x = calme ? 0 : entre ? a.sens * LOIN * (1 - k) ** 1.6 : -a.sens * LOIN * k ** 1.5;
      v = abs(a.x - x0) / max(dt, .001);
      cap = -a.sens * PI / 2;
      // Le podium : un bond pour monter, un pour descendre
      const d = abs(a.x), monte = lisse(1.75, .85, d);
      y = calme ? 0 : -MARCHE * (1 - monte) + sin(PI * min(1, max(0, (1.9 - d) / 1.3))) * .38;
      but.walk = 1;
      if (entre && k > .82) { cap = place.cap; but.walk = 0; }
      if (k >= 1) {
        if (entre) { a.etat = "la"; a.x = 0; a.geste = calme ? null : seconde ? COUCOU : GESTES[a.famille]; a.g0 = t; a.prochain = t + 6; }
        else { a.etat = "loge"; a.groupe.visible = false; return; }
      }
    } else if (a.geste) {
      const g = t - a.g0;
      if (g > a.geste.duree) { a.geste = null; a.prochain = t + (seconde ? 4 : 3) + 3 * Math.random(); }
      else {
        const p = a.geste.pose(g);
        y += p.y ?? 0; tourne = p.tour ?? 0;
        Object.assign(but, { sit: p.sit ?? 0, headYaw: p.tete ?? 0, headPitch: p.haut ?? 0, headRoll: p.roulis ?? 0, tail: p.queue ?? but.tail, joie: p.joie ?? 0, penche: p.penche ?? 0 });
      }
    } else {
      // Au repos : il suit le doigt des yeux, ou regarde autour de lui
      but.headYaw = (doigt.x ? (doigt.x - place.x * .5) * .55 : sin(t * .7 + (seconde ? 2 : 0)) * .3) - place.cap * .7;
      but.headPitch = doigt.y * .25 + sin(t * .5) * .05;
      but.headRoll = sin(t * .45) * .09;
      if (!calme && t > a.prochain) { a.geste = seconde ? COUCOU : GESTES[a.famille]; a.g0 = t; }
    }
    const vite = min(1, 12 * dt);
    for (const c in but) a.p[c] += (but[c] - a.p[c]) * (c === "tail" ? min(1, 18 * dt) : vite);
    a.cap += (cap - a.cap) * min(1, 13 * dt);
    a.y = y;
    // Tassé juste avant et après un bond, étiré en l'air
    const etire = calme ? 0 : min(.07, y > 0 ? y * .14 : 0);
    a.groupe.position.set(a.x + place.x, y, place.z);
    a.groupe.rotation.set(0, a.cap + tourne, a.p.penche);
    a.groupe.scale.set((1 - etire * .5) * place.s, (1 + etire + sin(t * 2.4) * .006) * place.s, (1 - etire * .5) * place.s);
    a.rig?.pose({ ...a.p, vitesse: v / (a.k * place.s), breath: sin(t * 2.4) * .015 });
  }

  function image() {
    const t = performance.now() / 1000, dt = min(.05, t - avant);
    avant = t;
    zoom += (zoomVoulu - zoom) * min(1, 4 * dt);
    for (const a of vivants) if (a.etat !== "loge") animer(a, t, dt);
    cadrer();
    emotes.tick(t, (actuel?.groupe.position.x ?? 0) - .1, (actuel?.haut ?? 1.5) + (actuel?.y ?? 0) - .1, .3);
    renderer.render(scene, camera);
    const net = finesse.image(t - dernier); dernier = t;
    if (net) { renderer.setPixelRatio(net); retenirFinesse("podium", net); }
  }
  let dernier = avant;
  const vivants = new Set();

  // Le podium et l'animal tiennent toujours dans la largeur ; il garde les pieds dans le bas du cadre
  let ratio = 1;
  function cadrer() {
    const demi = Math.tan(camera.fov * PI / 360);
    const d = max(1.42 / (demi * ratio), 1.62 / demi) * (1 - .1 * zoom);
    camera.position.set(0, .95 + d * .1, d);
    camera.lookAt(0, .82, 0);
  }
  const taille = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = ratio = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(taille);
  ro.observe(container);
  taille();

  // Le doigt (ou la souris) : il le suit des yeux ; toucher l'animal lui fait plaisir
  const rayon = new THREE.Raycaster(), pt = new THREE.Vector2(), boite = new THREE.Box3();
  let depart = null;
  const place = ev => {
    const r = container.getBoundingClientRect();
    doigt.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    doigt.y = ((ev.clientY - r.top) / r.height) * 2 - 1;
  };
  const bouge = ev => place(ev);
  const pose = ev => { place(ev); depart = [ev.clientX, ev.clientY]; };
  const leve = ev => {
    const tape = depart && Math.hypot(ev.clientX - depart[0], ev.clientY - depart[1]) < 10;
    depart = null;
    if (ev.pointerType !== "mouse") doigt.x = doigt.y = 0;
    if (!tape || !actuel || actuel.etat !== "la") return;
    place(ev);
    rayon.setFromCamera(pt.set(doigt.x, -doigt.y), camera);
    const touche = (a, l) => {
      const q = a.groupe.position;
      boite.set(new THREE.Vector3(q.x - l, 0, q.z - .5), new THREE.Vector3(q.x + l, a.haut * a.vers.s, q.z + .5));
      return rayon.ray.intersectsBox(boite);
    };
    if (!touche(actuel, .6)) {
      if (double?.etat === "la" && touche(double, .75)) onDouble?.(double.look);
      return;
    }
    if (actuel.geste !== FETE && !calme) { actuel.geste = COUCOU; actuel.g0 = performance.now() / 1000; }
    for (let i = 0; i < 3; i++) setTimeout(() => { if (!mort) emotes.heart(undefined, 1.2); }, i * 130);
    onTouch?.(actuel.famille);
  };
  const parti = () => { doigt.x = doigt.y = 0; depart = null; };
  container.addEventListener("pointerdown", pose);
  container.addEventListener("pointermove", bouge);
  container.addEventListener("pointerup", leve);
  container.addEventListener("pointercancel", parti);
  container.addEventListener("pointerleave", parti);

  renderer.setAnimationLoop(image);

  return {
    /** Fait entrer ce compagnon et son double ; ceux qui étaient là s'en vont de l'autre côté. Même paire : ils échangent leur place. */
    async show(look, autre, sens = 1) {
      const moi = ++demande, maintenant = () => performance.now() / 1000;
      if (actuel?.look === autre && double?.look === look) {
        const t = maintenant();
        [actuel, double] = [double, actuel];
        Object.assign(actuel, { de: DERRIERE, vers: DEVANT, c0: t, cote: 1, geste: null, prochain: t + ECHANGE + .15 });
        Object.assign(double, { de: DEVANT, vers: DERRIERE, c0: t, cote: -1, geste: null, prochain: t + 4 });
        return;
      }
      if (actuel?.look === look) return;
      const entre = (a, place, retard) => {
        Object.assign(a, { etat: "entre", t0: maintenant() + retard, sens, x: sens * LOIN, geste: null, cap: -sens * PI / 2, de: place, vers: place, c0: -9, cote: 0 });
        a.groupe.visible = true;
        vivants.add(a);
      };
      const a = await construire(look);
      if (mort || moi !== demande || !a) return;
      for (const vieux of [actuel, double]) if (vieux) {
        Object.assign(vieux, { etat: calme ? "loge" : "sort", t0: maintenant(), sens, geste: null });
        if (calme) vieux.groupe.visible = false;
      }
      actuel = a; double = null; zoomVoulu = 0;
      entre(a, DEVANT, 0);
      const b = await construire(autre);
      if (mort || moi !== demande || !b) return;
      double = b;
      entre(b, DERRIERE, .22);
    },
    /** Adopté : son double lui laisse le podium, il vient au milieu et saute de joie, des cœurs s'envolent. */
    fete() {
      if (!actuel) return;
      demande++;
      const t = performance.now() / 1000;
      if (double) {
        Object.assign(double, { etat: calme ? "loge" : "sort", t0: t, sens: -1, geste: null });
        if (calme) double.groupe.visible = false;
        double = null;
      }
      Object.assign(actuel, { etat: "la", x: 0, de: actuel.vers, vers: SEUL, c0: t, cote: 0, geste: calme ? null : FETE, g0: t });
      zoomVoulu = 1;
      for (let i = 0; i < 26; i++) setTimeout(() => { if (!mort) emotes.heart(undefined, 3.2); }, i * 75);
    },
    /** Construit à l'avance, un par un, ceux qu'on risque de voir ensuite (ils entrent alors sans attendre). */
    async prepare(looks) {
      for (const l of looks) {
        if (mort) return;
        await construire(l).catch(() => {});
        await new Promise(r => setTimeout(r, 60));
      }
    },
    dispose() {
      mort = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      for (const [n, f] of [["pointerdown", pose], ["pointermove", bouge], ["pointerup", leve], ["pointercancel", parti], ["pointerleave", parti]]) container.removeEventListener(n, f);
      tour.material.map.dispose();
      disposeScene(scene);
      renderer.fermer();
      renderer.domElement.remove();
    },
  };
}
