// ============================================================
//  Les coups de folie : des moments absurdes, joués très sérieusement (pur spectacle, rien côté serveur).
//  Conception et règles : docs/superpowers/specs/2026-12-22-coups-de-folie-design.md
//  En haut, sans 3D (testé par tests/folies.test.mjs) : lequel, quand, et où passe la carotte.
//  En bas, la mise en scène : js/animals.js la branche comme une activité (« folie »). L'animal garde sa vraie
//  place dans la pièce ; la tête collée à la vitre ou les zooms sont posés après la caméra (avant) et retirés
//  après l'image (apres). S'arrêter, même en plein milieu, le montre donc aussitôt là où il est vraiment.
//  Ajouter un coup de folie : son poids dans FOLIES, sa durée dans DUREE, son jeu dans JEUX (et AVANT).
//  Ceux où quelque chose débarque (ovni, ascenseur, famille de canards…) sont dans js/visiteurs.js.
// ============================================================
import * as THREE from "three";
import { distanceTo } from "./collisions.js";
import { headingTo, shortestAngle } from "./behavior.js";
import { creerVisiteurs } from "./visiteurs.js";

// Poids de tirage : chez soi, et chez l'autre (Espionner : il sait qu'on est là)
export const FOLIES = {
  chez: { ovni: 4, canards: 4, ascenseur: 3.5, gravite: 3.5, pince: 3.5, disco: 3.5, vitre: 3, eternue: 3, coin: 2, carotte: 2.5, lune: 2.5, drame: 1.2 },
  espion: { ovni: 4, canards: 4, ascenseur: 3.5, vitre: 4, cache: 4, coupe: 3, coin: 1, carotte: 1.2, lune: 1 },
};
// Durée (s) ; la carotte et les canards s'arrêtent une fois sortis du cadre
export const DUREE = { vitre: 12.4, eternue: 4.6, coin: 4.4, carotte: 11, lune: 5, drame: 4.6, cache: 11.4, coupe: 8.4,
  ovni: 18.6, pince: 9.6, gravite: 9, ascenseur: 10.4, canards: 14, disco: 9.4 };
const SUR_PLACE = ["coin"]; // mouvements réduits

/** Le coup de folie suivant : jamais le même deux fois de suite, jamais un de `sauf` (impossible ici). */
export function tireFolie({ ou, last = null, calm = false, sauf = [] }, rnd = Math.random) {
  const poids = FOLIES[ou], permis = Object.keys(poids).filter(k => !sauf.includes(k) && (calm ? SUR_PLACE.includes(k) : k !== last));
  let r = rnd() * permis.reduce((s, k) => s + poids[k], 0);
  for (const k of permis) { r -= poids[k]; if (r < 0) return k; }
  return permis.at(-1) ?? null;
}

// Rare, sinon ce n'est plus drôle. premiere : la scène vient de s'ouvrir ; parfois, rien cette fois-ci.
const RYTHME = {
  chez: { tot: [9, 30], chance: .75, apres: [240, 480] },
  espion: { tot: [6, 16], chance: .8, apres: [90, 180] }, // on y reste moins longtemps
};
export function prochaine({ ou, premiere }, rnd = Math.random) {
  const { tot, chance, apres } = RYTHME[ou], [a, b] = premiere && rnd() < chance ? tot : apres;
  return a + rnd() * (b - a);
}

/** La rangée la plus au fond où passer de x = -demi à +demi sans toucher un meuble (null : aucune). */
export function couloir(solides, { zMin, zMax, demi, r }) {
  for (let z = zMin; z <= zMax; z += .2) {
    let libre = true;
    for (let x = -demi; libre && x <= demi; x += .2) libre = solides.every(s => distanceTo(s, x, z) >= r);
    if (libre) return z;
  }
  return null;
}

// Le rendez-vous survit au changement d'écran (accueil, boutique, leçon…) ; le dernier, d'une visite à l'autre
const rendezVous = { chez: null, espion: null };
const maintenant = () => performance.now() / 1000;
export const dernier = ou => { try { return localStorage.getItem(`folie_${ou}`); } catch { return null; } };
export function ouvre(ou) {
  rendezVous[ou] = rendezVous[ou] === null ? maintenant() + prochaine({ ou, premiere: true }) : Math.max(rendezVous[ou], maintenant() + 6);
}
export const cEstLHeure = ou => rendezVous[ou] !== null && maintenant() >= rendezVous[ou];
export function note(ou, kind) {
  rendezVous[ou] = maintenant() + prochaine({ ou, premiere: false });
  if (kind) try { localStorage.setItem(`folie_${ou}`, kind); } catch { /* navigation privée */ }
}

// ---------- Mise en scène ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const entre = (e, a, b) => clamp((e - a) / (b - a), 0, 1);       // où l'on en est entre deux instants, de 0 à 1
const doux = k => k * k * (3 - 2 * k);

// Vers la vitre : il court, le cadre reste vide, puis sa tête remonte
const COURT = 1.1, DEHORS = 2, MONTE = 3.3, YEUX = 4.2, POUSSE = 5.4, COLLE = 5.9, DESCEND = 9.7, RENTRE = 10.9, RENTRE_FIN = 11.8;
const COUPS = [.95, 1.5, 2.05], PRES = [1, .62, .4, .24];       // drame : les trois zooms
const NOIR = 1.75, IMAGE = 3.9;                                 // coupe : la caméra lâche, puis revient
const FILE = 1.2, PARTI = 3, TETE = 4.6, TETE_FIN = 7.4, REVIENT = 8.4, REVENU = 10.4; // cache

/**
 * @param {THREE.Scene} scene
 * @param {{ emotes: { show: Function, clear: Function }, son: Function, prevenir: (kind: string, phase: string) => void }} o
 */
export function creerFolies(scene, { emotes, son, prevenir }) {
  const buee = creerBuee(), carotte = creerCarotte();
  scene.add(buee, carotte);
  let act = null, passage = null, retenu = null; // passage : la carotte en chemin ; retenu : ce que « avant » a changé
  const v = new THREE.Vector3(), c = new THREE.Vector3(), avantDe = new THREE.Vector3(), droite = new THREE.Vector3(), haut = new THREE.Vector3();
  const tourne = new THREE.Quaternion(), AXE = new THREE.Vector3(0, 0, 1);
  const une = (cle, faire) => { if (!act.fait[cle]) { act.fait[cle] = true; faire(); } }; // une seule fois par coup de folie
  const demiVue = (camera, d) => { const h = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return { h, w: h * camera.aspect }; };

  const visiteurs = creerVisiteurs({ emotes, son, prevenir, une, creerCarotte });
  scene.add(...visiteurs.objets);

  // Ce qu'il faut pour qu'il soit possible ici : ses réglages, ou null
  const PREPARE = {
    ...visiteurs.PREPARE,
    lune({ pet, camera, corps, libre }) { // il part du côté où il y a le plus de place, sans sortir du cadre
      const bord = demiVue(camera, camera.position.distanceTo(pet.position)).w - corps.back - .15;
      let mieux = null;
      for (const s of [-1, 1]) for (let d = 3.4; d > 1.1; d -= .2) {
        const to = { x: pet.position.x + s * d, z: pet.position.z };
        if (Math.abs(to.x - camera.position.x) < bord && libre(pet.position, to)) { if (!mieux || d > mieux.d) mieux = { s, d, x0: pet.position.x }; break; }
      }
      return mieux;
    },
    eternue({ pet, capCamera, libre }) {
      const cap = capCamera();
      for (let d = 2.4; d > .7; d -= .2) {
        const to = { x: pet.position.x - Math.sin(cap) * d, z: pet.position.z - Math.cos(cap) * d };
        if (libre(pet.position, to)) return { de: { x: pet.position.x, z: pet.position.z }, to };
      }
      return null;
    },
    coin: ({ capCamera }) => ({ cap: capCamera() + (Math.random() < .5 ? 1 : -1) * 1.25 }),
    carotte({ camera, solides, fond, pet, floorY }) {
      const dist = camera.position.distanceTo(v.set(0, floorY, fond)), demi = Math.min(8, demiVue(camera, dist).w + 1);
      const z = couloir(solides, { zMin: fond, zMax: Math.min(-1.6, pet.position.z - 1.8), demi, r: .55 });
      return z === null ? null : { z, demi, s: Math.random() < .5 ? 1 : -1, sortie: 1 + Math.min(6.5, demi * 2 / 1.25) };
    },
    cache({ pet, camera, solides, corps }) {
      const { w } = demiVue(camera, camera.position.distanceTo(pet.position));
      const cote = s => { // tout droit jusqu'au-delà du bord du cadre, sans traverser un meuble
        const fin = camera.position.x + s * (w + corps.front + corps.r + .5);
        if (Math.abs(fin) > 8.4) return null;
        for (let x = pet.position.x; (fin - x) * s > 0; x += s * .2) if (solides.some(o => distanceTo(o, x, pet.position.z) < corps.r)) return null;
        return { s, d: fin - pet.position.x };
      };
      return cote(-1) ?? cote(1); // par la gauche : à droite, les boutons d'Espionner cacheraient sa tête
    },
  };

  // Ce qu'il joue, à sa place : cap (want), tête (yaw, pitch, penche), assis, pas…
  const JEUX = {
    ...visiteurs.JEUX,
    vitre(e, { capCamera }) {
      const rentre = e > DESCEND + .3, court = (e > COURT && e < DEHORS) || (e > RENTRE && e < RENTRE_FIN);
      if (e > COLLE) une("tap", () => { son("tap"); prevenir(act.nom, "image"); });
      if (e > COURT) une("zip", () => son("zip", { volume: .5 }));
      return { want: capCamera() + (rentre ? Math.PI : 0), vif: 12, marche: court, allure: court ? 3 : 0,
        penche: .3 * doux(entre(e, 7.1, 7.5)) * (1 - doux(entre(e, 8.9, 9.3))) };
    },
    eternue(e, { pet, capCamera, sauter }) {
      const inspire = .35 * doux(entre(e, .5, 1)) - .2 * doux(entre(e, 1.1, 1.3)) + .5 * doux(entre(e, 1.4, 2));
      const parti = e > 2.15;
      if (parti) une("atchoum", () => { son("sneeze"); sauter(.22); emotes.show("huff", .9); });
      if (parti) {
        const k = 1 - (1 - entre(e, 2.15, 3)) ** 3;
        pet.position.x = act.de.x + (act.to.x - act.de.x) * k;
        pet.position.z = act.de.z + (act.to.z - act.de.z) * k;
      }
      if (e > 3.1) une("sonne", () => emotes.show("dizzy", 1.3));
      return { want: capCamera(), pitch: parti ? .6 * (1 - doux(entre(e, 2.5, 3))) : -inspire, vif: parti ? 22 : 9, assis: e > 2.7 ? 1 : 0, gonfle: parti ? 0 : inspire * .16 };
    },
    coin(e) { // figé, le poil qui monte… puis plus rien
      return { want: act.cap, pitch: -.1, gonfle: .15 * doux(entre(e, 1.5, 1.9)) * (1 - doux(entre(e, 3.7, 4.1))) };
    },
    carotte(e, { pet, capCamera }) {
      if (e > .6) une("part", () => { passage = { ...act, t0: act.start + .6 }; });
      const passe = e < act.sortie + .5;
      const cap = passe ? headingTo(pet.position.x, pet.position.z, passage ? carotte.position.x : -act.s * act.demi, act.z) : capCamera();
      return { want: cap, tete: cap, vif: passe ? 6 : 2.2 };
    },
    lune(e, { pet }) { // il marche… dans l'autre sens
      const k = entre(e, .8, 4.2);
      pet.position.x = act.x0 + act.s * act.d * k;
      const glisse = k > 0 && k < 1;
      if (glisse) une("glisse", () => son("boing", { volume: .35 }));
      return { want: -act.s * Math.PI / 2, marche: glisse, allure: act.d / 3.4 };
    },
    drame(e, { capCamera }) {
      COUPS.forEach((t, i) => { if (e > t) une("coup" + i, () => son("stab", { rate: 1 - i * .08 })); });
      return { want: capCamera() + .55, tete: e > .6 ? capCamera() : undefined, yaw: -.5, vif: 16, fige: e > .6 };
    },
    cache(e, { capCamera }) {
      if (e > PARTI) une("parti", () => prevenir(act.nom, "image"));
      if (e > TETE_FIN) une("zip", () => son("zip", { volume: .5 }));
      return { want: capCamera(), fige: true };
    },
    coupe(e, { capCamera }) {
      if (e > .8) une("zip", () => son("zip", { volume: .5 }));
      if (e > NOIR) une("noir", () => { prevenir(act.nom, "noir"); act.neige = son("static", { volume: .8, loop: true }); });
      if (e > IMAGE) une("image", () => { act.neige?.stop(); prevenir(act.nom, "image"); });
      if (e > IMAGE + .5) une("air", () => emotes.show("note", 1.8)); // il sifflote, innocent
      if (e < NOIR) return { want: capCamera(), vif: 12, marche: e > .8, allure: 3 };
      const vu = doux(entre(e, IMAGE + 2.3, IMAGE + 2.7)) * (1 - doux(entre(e, IMAGE + 3.5, IMAGE + 3.8))); // un coup d'œil : ça a marché ?
      return { want: capCamera() + .7, yaw: .5 - 1.2 * vu, assis: 1, vif: e < IMAGE ? 30 : 5 };
    },
  };

  // Le point du sol, sous la caméra, où il sort du cadre par le bas
  function versNous(camera, floorY, k, pet) {
    camera.getWorldDirection(v).setY(0).normalize().add(camera.position);
    pet.position.x += (v.x - pet.position.x) * k;
    pet.position.z += (v.z - pet.position.z) * k;
  }
  // La tête à un endroit de l'image : x, y de -1 à 1 (bords du cadre), ras (0 à 1) : descendue jusqu'à ce que
  // seuls ses yeux dépassent du bord du bas, taille = sa part du cadre, incline (radians)
  function teteDevant({ pet, rig, camera }, { x = 0, y = 0, ras = 0, taille = 1, incline = 0 }) {
    if (!act.tete) { // mesurée une fois : largeur et hauteur de la tête
      pet.updateMatrixWorld(true);
      const t = rig.headBox.getSize(new THREE.Vector3()).multiply(rig.head.getWorldScale(new THREE.Vector3()));
      const joue = rig.head.localToWorld(v.copy(rig.cheek)).y - rig.head.localToWorld(rig.headBox.getCenter(c)).y;
      act.tete = { w: t.x, h: t.y, joue };
    }
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(act.tete.w / (2 * tan * camera.aspect * taille), act.tete.h / (2 * tan * taille)), vue = demiVue(camera, d);
    const milieu = camera.view?.enabled ? -2 * camera.view.offsetY / camera.view.fullHeight : 0; // l'image est décalée (shiftUp)
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(droite, haut, avantDe);
    pet.quaternion.copy(camera.quaternion).multiply(tourne.setFromAxisAngle(AXE, incline));
    pet.updateMatrixWorld(true);
    rig.head.localToWorld(rig.headBox.getCenter(c));
    v.copy(camera.position).addScaledVector(avantDe, -d).addScaledVector(droite, x * vue.w).addScaledVector(haut, (y + milieu) * vue.h + ras * (-.72 * vue.h - act.tete.joue));
    pet.position.add(v.sub(c));
    return { d, vue };
  }

  const AVANT = {
    ...visiteurs.AVANT,
    vitre(e, o) {
      const { pet, camera, floorY } = o;
      if (e < COURT || e > RENTRE_FIN) return;
      if (e < DEHORS) { versNous(camera, floorY, entre(e, COURT, DEHORS) ** 1.5, pet); return; }
      if (e > RENTRE) { versNous(camera, floorY, 1 - doux(entre(e, RENTRE, RENTRE_FIN)), pet); return; }
      const bas = -2.6; // sous le cadre
      const ras = e < COLLE ? 1 - doux(entre(e, POUSSE, COLLE)) : 0; // d'abord seulement les yeux qui dépassent
      const y = e < POUSSE ? 0 : bas * entre(e, DESCEND, DESCEND + .35) ** 2;
      const cachee = 1.4 * (1 - doux(entre(e, MONTE, YEUX)));
      pet.visible = e > MONTE && e < DESCEND + .35;
      if (!pet.visible) return;
      const { d, vue } = teteDevant(o, { y: y - cachee, ras, taille: 1.02 });
      // Son souffle sur la vitre, sous le museau
      const souffle = entre(e, COLLE, COLLE + .5) * (1 - entre(e, DESCEND + .1, DESCEND + 1)) * (.45 + .55 * Math.sin((e - COLLE) * 2.6) ** 2);
      buee.visible = souffle > .01;
      buee.material.opacity = .8 * souffle;
      o.rig.head.localToWorld(buee.position.copy(o.rig.snout));
      buee.position.sub(camera.position).multiplyScalar(.32 / d).add(camera.position); // tout contre l'objectif
      buee.quaternion.copy(camera.quaternion);
      buee.scale.setScalar(vue.w * .32 / d * (.5 + .3 * souffle));
    },
    eternue(e, { camera }) { // l'image tremble
      const k = .13 * (1 - entre(e, 2.15, 2.75)) * (e > 2.15 ? 1 : 0);
      camera.position.x += k * Math.sin(e * 71);
      camera.position.y += k * Math.sin(e * 57);
    },
    coupe(e, { pet, camera, floorY }) {
      if (e > .8 && e < NOIR) versNous(camera, floorY, entre(e, .8, NOIR) ** 1.5, pet);
    },
    cache(e, o) {
      const { pet, camera } = o;
      if (e < PARTI || e > REVIENT) { // il glisse, sans bouger une patte
        pet.position.x += act.d * (e < PARTI ? doux(entre(e, FILE, PARTI)) : 1 - doux(entre(e, REVIENT, REVENU)));
        return;
      }
      pet.visible = e > TETE && e < TETE_FIN + .25;
      if (!pet.visible) return;
      const dehors = 1 - doux(entre(e, TETE, TETE + .8)) + entre(e, TETE_FIN, TETE_FIN + .2);
      camera.updateMatrixWorld();
      teteDevant(o, { x: act.s * (.86 + .7 * dehors), y: .12, taille: .72, incline: act.s * .95 });
    },
    drame(e, { camera, cible, rig }) {
      let k = PRES[0];
      COUPS.forEach((t, i) => { k += (PRES[i + 1] - PRES[i]) * entre(e, t, t + .07); });
      k -= .025 * entre(e, COUPS[2] + .1, 3.7);                                     // il continue d'avancer, tout doucement
      k += (1 - k) * doux(entre(e, 3.8, 4.5));
      if (k > .999) return;
      rig.head.updateWorldMatrix(true, false);
      rig.head.localToWorld(rig.headBox.getCenter(c));
      camera.position.sub(c).multiplyScalar(k).add(c);
      camera.lookAt(v.copy(c).lerp(cible, k));
    },
  };

  function marcheCarotte(t) {
    if (!passage) return;
    const k = (t - passage.t0) / (passage.sortie - .6), f = t * 11;
    if (k >= 1) { passage = null; carotte.visible = false; return; }
    carotte.visible = k >= 0;
    carotte.position.set(passage.s * passage.demi * (2 * k - 1), passage.sol + .05 * Math.abs(Math.sin(f)), passage.z);
    carotte.rotation.set(0, passage.s * Math.PI / 2, 0);
    const { corps, jambes, bras } = carotte.userData;
    corps.rotation.set(.09, 0, .05 * Math.sin(f));
    jambes.forEach((j, i) => { j.rotation.x = .75 * Math.sin(f + i * Math.PI); });
    bras.rotation.x = .3 * Math.sin(f + Math.PI);
  }

  return {
    objets: [buee, carotte, ...visiteurs.objets],
    get act() { return act; },
    get actif() { return Boolean(act || passage || visiteurs.actif); },
    /** Vrai pendant qu'il est loin (l'ovni) : le toucher est ignoré, il ne surgirait que du néant. */
    sourd: t => Boolean(act) && visiteurs.sourd(act, t - act.start),
    /** Lance ce coup de folie : l'activité à jouer, ou null s'il est impossible ici. */
    commence(nom, t, o) {
      const reglages = PREPARE[nom] ? PREPARE[nom](o) : {};
      if (!reglages) return null;
      visiteurs.commence();
      act = { kind: "folie", nom, start: t, until: t + (nom === "carotte" ? reglages.sortie + 3 : reglages.duree ?? DUREE[nom]), emoted: true, fait: {}, sol: o.floorY, ...reglages };
      emotes.clear();
      prevenir(nom, "debut");
      return act;
    },
    /** Ce qu'il joue à cet instant (dans la boucle de js/animals.js). */
    jeu(t, o) {
      const j = JEUX[act.nom](t - act.start, o, act);
      if (j.tete !== undefined) j.yaw = clamp(shortestAngle(o.heading, j.tete), -.95, .95);
      return j;
    },
    /** Caméra placée, juste avant l'image. */
    avant(t, o) {
      marcheCarotte(t);
      visiteurs.passe(t, o.camera);
      buee.visible = false;
      if (!act || !AVANT[act.nom]) return;
      const { pet, camera, ombre } = o;
      retenu = { pet, camera, ombre, p: pet.position.clone(), q: pet.quaternion.clone(), cp: camera.position.clone(), cq: camera.quaternion.clone(), near: camera.near, o: ombre.visible };
      if (camera.near !== .25) { camera.near = .25; camera.updateProjectionMatrix(); }
      AVANT[act.nom](t - act.start, o, act);
      if (!pet.visible || pet.position.y > act.sol + 1) ombre.visible = false;
      else ombre.position.set(pet.position.x, ombre.position.y, pet.position.z);
    },
    /** L'image est faite : tout reprend sa vraie place (les matrices de l'image restent, pour le toucher). */
    apres() {
      visiteurs.apres();
      if (!retenu) return;
      const { pet, camera, ombre, p, q, cp, cq, near, o } = retenu;
      retenu = null;
      pet.position.copy(p); pet.quaternion.copy(q); pet.visible = true;
      camera.position.copy(cp); camera.quaternion.copy(cq); camera.near = near;
      ombre.visible = o;
    },
    /** Fini ou interrompu. La carotte et les canards, eux, terminent leur chemin. */
    fin(camera) {
      if (!act) return;
      act.neige?.stop();
      visiteurs.fin(act);
      const { nom } = act;
      act = null;
      buee.visible = false;
      camera.updateProjectionMatrix();
      prevenir(nom, "fin");
    },
  };
}

function creerBuee() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const x = canvas.getContext("2d"), g = x.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.55, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false, depthWrite: false, fog: false }));
  m.renderOrder = 20;
  m.visible = false;
  return m;
}

// Une carotte plus grande que lui, en route pour le travail, mallette à la main
function creerCarotte() {
  const mat = (color, roughness = .75) => new THREE.MeshStandardMaterial({ color, roughness });
  const encre = mat(0x2b2622, .6), orange = mat(0xec7f27, .62), vert = mat(0x5c9a45, .8), cuir = mat(0x8a5430, .55);
  const g = new THREE.Group(), corps = new THREE.Group(), jambes = [];
  const profil = [];
  for (let i = 0; i <= 48; i++) { // pointe en bas, épaules en haut, anneaux irréguliers
    const k = i / 48, r = .4 * Math.pow(Math.sin(Math.min(1, k * 1.02) * Math.PI / 2), .8) * (k > .93 ? Math.sqrt(Math.max(0, 1 - ((k - .93) / .07) ** 2)) : 1);
    profil.push(new THREE.Vector2(Math.max(.002, r * (1 - .035 * Math.max(0, Math.sin(k * 41 + 2 * Math.sin(k * 13))) ** 6)), .3 + k * 1.5));
  }
  corps.add(new THREE.Mesh(new THREE.LatheGeometry(profil, 40), orange));
  for (let i = 0; i < 7; i++) { // fanes
    const a = i * 2.4, f = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .42 + .1 * (i % 3), 4, 10), vert);
    f.position.set(Math.cos(a) * .1, 2, Math.sin(a) * .1);
    f.rotation.set(Math.sin(a) * .45, 0, -Math.cos(a) * .45);
    corps.add(f);
  }
  const bras = new THREE.Group(); // la mallette
  bras.position.set(.33, 1.2, 0);
  const manche = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .5, 4, 8), encre);
  manche.position.y = -.25;
  const valise = new THREE.Mesh(new THREE.BoxGeometry(.13, .3, .44), cuir), poignee = new THREE.Mesh(new THREE.TorusGeometry(.07, .018, 8, 16, Math.PI), encre);
  valise.position.y = -.74; poignee.position.y = -.59; poignee.rotation.y = Math.PI / 2;
  bras.add(manche, valise, poignee);
  corps.add(bras);
  g.add(corps);
  for (const s of [-1, 1]) {
    const j = new THREE.Group(), tige = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .46, 4, 8), encre), pied = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), encre);
    j.position.set(s * .13, .62, 0);
    tige.position.y = -.28; pied.position.set(0, -.55, .06); pied.scale.set(.8, .65, 1.4);
    j.add(tige, pied); g.add(j); jambes.push(j);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.visible = false;
  g.userData = { corps, jambes, bras };
  return g;
}
