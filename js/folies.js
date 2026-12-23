// ============================================================
//  Les coups de folie : des moments absurdes, joués très sérieusement (pur spectacle, rien côté serveur).
//  Conception et règles : docs/superpowers/specs/2026-12-22-coups-de-folie-design.md
//  En haut, sans 3D (testé par tests/folies.test.mjs) : lequel, quand, et où passe la carotte.
//  En bas, la mise en scène : js/animals.js la branche comme une activité (« folie »). L'animal garde sa vraie
//  place dans la pièce ; la tête collée à la vitre, par exemple, est posée après la caméra (avant) et retirée
//  après l'image (apres). S'arrêter, même en plein milieu, le montre donc aussitôt là où il est vraiment.
//  Ajouter un coup de folie : son poids dans FOLIES, sa durée dans DUREE, son jeu dans JEUX (et AVANT).
//  Ceux où quelque chose débarque (ovni, famille de canards…) sont dans js/visiteurs.js.
// ============================================================
import * as THREE from "three";
import { distanceTo } from "./collisions.js";
import { headingTo, shortestAngle } from "./behavior.js";
import { hein, temoin } from "./acteur.js";
import { creerBuee } from "./buee.js";
import { eclaire, invite, marche } from "./invites.js";
import { creerVisiteurs } from "./visiteurs.js";

// Poids de tirage : chez soi, et chez l'autre (Espionner : il sait qu'on est là)
export const FOLIES = {
  chez: { ovni: 4, canards: 4, pince: 4, disco: 3.5, carotte: 3.5, vitre: 3.5, lune: 2.5, eternue: 2.5 },
  espion: { ovni: 4, canards: 4, vitre: 4, cache: 4, carotte: 2.5, lune: 1 },
};
// Durée (s) ; la carotte et les canards s'arrêtent une fois sortis du cadre
export const DUREE = { vitre: 18, eternue: 4.6, carotte: 14, lune: 5, cache: 13.6, ovni: 19.6, pince: 17.4, canards: 14, disco: 10.4 };

/** Le coup de folie suivant : jamais le même deux fois de suite, jamais un de `sauf` (impossible ici) ; mouvements réduits (calm) : aucun. */
export function tireFolie({ ou, last = null, calm = false, sauf = [] }, rnd = Math.random) {
  if (calm) return null;
  const poids = FOLIES[ou], permis = Object.keys(poids).filter(k => !sauf.includes(k) && k !== last);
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

// Monsieur Racine traverse le fond d'un pas pressé, sans s'arrêter ni courir (demande de Glady, 23/12/2026)
export const allureRacine = demi => Math.max(1.5, demi / 2.8);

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
const COURT = 1.1, DEHORS = 2, MONTE = 3.3, YEUX = 4.2, POUSSE = 5.4, COLLE = 5.9, ECRIT = 8.5;
const SOUFFLES = [6.2, 7.2];                                    // deux grands souffles sur la vitre
// cache : il s'éclipse sur la pointe des pieds, en trois fois ; entre deux, il se fige et vérifie qu'on ne regarde pas
const PARTI = 5.3, TETE = 6.7, TETE_FIN = 9.8, REVIENT = 10.8, REVENU = 12.6;
const DISCRET = [[1.3, 2.05, 0, .22], [2.95, 3.7, .22, .44], [4.5, 5.25, .44, 1]];
/** De 0 (à sa place) à 1 (hors du cadre), à l'instant e. */
export const sortie = e => DISCRET.reduce((s, [a, b, de, vers]) => (e > a ? de + (vers - de) * doux(entre(e, a, b)) : s), 0);

/**
 * @param {THREE.Scene} scene
 * @param {{ emotes: { show: Function, clear: Function }, son: Function, prevenir: (kind: string, phase: string) => void }} o
 */
export function creerFolies(scene, { emotes, son, prevenir }) {
  const buee = creerBuee(), carotte = invite("racine"); // Monsieur Racine, en route pour le bureau
  scene.add(buee.mesh, carotte);
  // Le cadre : pendant certains événements, la vue se relève (le sol vide du bas laisse la place à ce qui vient d'en haut),
  // puis recule juste assez pour que tout tienne dans l'image, sous les boutons
  let arriere = 1, monte = 0, vers = { k: 1, m: 0 }, cadreA = 0;
  function recule({ camera, cible }, k, m) {
    if (k > 1.001) camera.position.sub(cible).multiplyScalar(k).add(cible);
    camera.position.y += m;
    camera.updateMatrixWorld();
  }
  // De combien, pour que `besoin` (hauteur, demi-largeur, en fois sa taille) tienne autour de l'animal
  function cadre(o, besoin) {
    const { camera, pet, floorY, haut } = o, p = camera.position.clone(), haute = visiteurs.haute(camera), basse = visiteurs.basse(camera);
    const ny = y => v.set(pet.position.x, floorY + y, pet.position.z).project(camera).y;
    let k = 1, m = 0;
    for (; k < 1.8; k += .02) {
      camera.position.copy(p); recule(o, k, 0);
      const a = ny(0), b = (ny(haut) - a) / haut;       // où sont ses pattes, et ce que vaut une unité dans l'image
      m = Math.max(0, Math.min((a - basse) / b, (ny(besoin[0] * haut) - haute) / b * 1.04)); // pas plus que nécessaire
      camera.position.y += m; camera.updateMatrixWorld();
      const x = Math.max(...[-1, 1].map(s => Math.abs(v.set(pet.position.x + s * besoin[1] * haut, floorY, pet.position.z).project(camera).x)));
      if (ny(besoin[0] * haut) <= haute + .01 && x <= .98) break;
    }
    camera.position.copy(p); camera.updateMatrixWorld();
    return { k, m };
  }
  let act = null, passage = null, retenu = null; // passage : la carotte en chemin ; retenu : ce que « avant » a changé
  const v = new THREE.Vector3(), c = new THREE.Vector3(), avantDe = new THREE.Vector3(), droite = new THREE.Vector3(), haut = new THREE.Vector3();
  const tourne = new THREE.Quaternion(), AXE = new THREE.Vector3(0, 0, 1);
  const une = (cle, faire) => { if (!act.fait[cle]) { act.fait[cle] = true; faire(); } }; // une seule fois par coup de folie
  const demiVue = (camera, d) => { const h = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return { h, w: h * camera.aspect }; };

  const visiteurs = creerVisiteurs({ emotes, son, prevenir, une });
  scene.add(...visiteurs.objets);

  // Ce qu'il faut pour qu'il soit possible ici : ses réglages, ou null
  const PREPARE = {
    ...visiteurs.PREPARE,
    vitre({ prenom }) { // le prénom et un petit cœur, ou un grand cœur seul
      const mot = Math.random() < .75 ? (prenom ?? "").trim() : "", tMot = mot ? clamp(.26 * mot.length, 1.3, 3.2) : 0;
      buee.charge(mot);
      const fini = ECRIT + tMot + (mot ? 1.1 : 1.8), descend = fini + 3.1;
      return { mot, tMot, fini, descend, rentre: descend + 1.1, dedans: descend + 2, duree: descend + 2.4 };
    },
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
    carotte({ camera, solides, fond, pet, floorY }) {
      if (!carotte.userData.pret) return null;
      const dist = camera.position.distanceTo(v.set(0, floorY, fond)), demi = Math.min(8, demiVue(camera, dist).w + 1);
      const z = couloir(solides, { zMin: fond, zMax: Math.min(-1.6, pet.position.z - 1.8), demi, r: .55 });
      if (z === null) return null;
      return { z, demi, s: Math.random() < .5 ? 1 : -1, sortie: .6 + demi * 2 / allureRacine(demi) };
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
      const { fini, descend, rentre, dedans } = act, demiTour = e > descend + .3, court = (e > COURT && e < DEHORS) || (e > rentre && e < dedans);
      if (e > COLLE) une("tap", () => { son("tap"); prevenir(act.nom, "image"); });
      SOUFFLES.forEach((t, i) => { if (e > t) une("souffle" + i, () => son("breath")); });
      if (e > ECRIT) une("ecrit", () => { act.crisse = son("glass", { volume: .7, loop: true }); });
      if (e > fini) une("fini", () => act.crisse?.stop());
      if (e > COURT) une("zip", () => son("zip", { volume: .5 }));
      const admire = doux(entre(e, fini + .9, fini + 1.3)) * (1 - doux(entre(e, descend - .5, descend - .1))); // « alors ? »
      return { want: capCamera() + (demiTour ? Math.PI : 0), vif: 12, marche: court, allure: court ? 3 : 0,
        debout: e > MONTE && e < descend, yaw: e > ECRIT && e < fini ? -.35 : 0, pitch: e > ECRIT && e < fini ? -.08 : 0, penche: .32 * admire + (e > ECRIT && e < fini ? .06 * Math.sin(e * 5) : 0), cligne: Math.sin(Math.PI * entre(e, fini + 1.6, fini + 2.3)) };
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
    carotte(e, { pet, capCamera, voix }) {
      if (e > .6) une("part", () => { passage = { ...act, t0: act.start + .6 }; });
      const vu = .6 + (act.sortie - .6) * .34, fin = act.sortie + .3, nous = capCamera(); // l'instant où il comprend
      if (e > vu) une("quoi", () => { emotes.show("quoi", 1.8); son(`hello_${voix}`, { rate: 1.25 }); });
      const la = headingTo(pet.position.x, pet.position.z, passage ? carotte.position.x : -act.s * act.demi, act.z);
      const aNous = Math.max(temoin(e, vu + 1.2, vu + 2.1), e > fin ? 1 : 0); // « tu vois ce que je vois ? »
      const cap = la + shortestAngle(la, nous) * aNous;
      return { ...hein(e, vu, act.sortie - vu + 1.6), want: e > fin ? nous : nous + clamp(shortestAngle(nous, la) * .5, -.8, .8), tete: nous + clamp(shortestAngle(nous, cap), -1.5, 1.5),
        vif: e > vu ? 13 : 5, penche: e > fin + .5 ? .42 * act.s : 0 };
    },
    lune(e, { pet }) { // il marche… dans l'autre sens
      const k = entre(e, .8, 4.2);
      pet.position.x = act.x0 + act.s * act.d * k;
      const glisse = k > 0 && k < 1;
      if (glisse) une("glisse", () => son("boing", { volume: .35 }));
      return { want: -act.s * Math.PI / 2, marche: glisse, allure: act.d / 3.4 };
    },
    cache(e, { capCamera }) {
      const s = act.s, nous = capCamera(), pas = DISCRET.findIndex(([a, b]) => e > a - .1 && e < b), fige = e < PARTI && pas < 0; // fige : « je n'ai rien fait »
      DISCRET.forEach(([a], i) => { if (e > a - .05) une("pas" + i, () => son("sneak", { rate: 1 + i * .06 })); });
      if (e > PARTI) une("parti", () => prevenir(act.nom, "image"));
      if (e > TETE + .5) une("coucou", () => son("zip", { volume: .25, rate: .7 }));
      if (e > TETE_FIN) une("zip", () => son("zip", { volume: .5 }));
      if (e > REVIENT) { // il revient, l'air de rien
        const marche = e < REVENU - .15;
        return { want: marche ? -s * 1.45 : nous, vif: 6, marche, allure: marche ? 1.4 : 0, penche: e > REVENU + .2 ? .3 : 0 };
      }
      if (e > PARTI) return { want: nous, choc: e > TETE ? .8 : 0, cligne: Math.max(...[1.5, 1.8].map(d => Math.sin(Math.PI * entre(e, TETE + d, TETE + d + .2)))), yaw: .3 * Math.sin((e - TETE) * 2.2) * entre(e, TETE + .8, TETE + 1) };
      // D'abord un coup d'œil à droite, à gauche ; puis à chaque arrêt, la tête vers nous, les yeux ronds
      if (e < DISCRET[0][0] - .1) return { want: nous, vif: 9, yaw: .7 * (temoin(e, .15, .6) - temoin(e, .6, 1.1)), choc: .6 };
      const vitesse = act.d * s * (sortie(e + .02) - sortie(e)) / .02;
      return { want: s * 1.4, tete: fige ? nous : s * 1.4, vif: fige ? 15 : 9, pitch: fige ? 0 : .16, choc: fige ? 1 : .35, marche: pas >= 0, allure: Math.min(3, vitesse),
        cligne: fige ? Math.max(...DISCRET.map(([, b]) => Math.sin(Math.PI * entre(e, b + .4, b + .58)))) : 0 };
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
      const { pet, camera, floorY } = o, { mot, tMot, fini, descend, rentre, dedans } = act;
      if (e < COURT || e > dedans) return;
      if (e < DEHORS) { versNous(camera, floorY, entre(e, COURT, DEHORS) ** 1.5, pet); return; }
      une("toile", () => buee.prepare(mot, camera.aspect));
      if (e > ECRIT - .5) une("mesure", () => buee.prepare(mot, camera.aspect)); // la police a eu le temps d'arriver : le mot est mesuré avec elle
      // La buée : elle reste sur la vitre quand il repart, puis s'évapore
      const kMot = mot ? entre(e, ECRIT, ECRIT + tMot) : 0, kCoeur = entre(e, ECRIT + tMot + (mot ? .15 : 0), fini);
      const souffle = SOUFFLES.reduce((s, t) => s + doux(entre(e, t, t + .8)), 0) / SOUFFLES.length;
      buee.dessine(souffle * (1 - doux(entre(e, descend + .5, dedans))), kMot, kCoeur);
      const vue = demiVue(camera, .3), milieu = camera.view?.enabled ? -2 * camera.view.offsetY / camera.view.fullHeight : 0;
      camera.updateMatrixWorld();
      camera.matrixWorld.extractBasis(droite, haut, avantDe);
      buee.mesh.position.copy(camera.position).addScaledVector(avantDe, -.3).addScaledVector(haut, milieu * vue.h);
      buee.mesh.quaternion.copy(camera.quaternion);
      buee.mesh.scale.set(vue.w * 2, vue.h * 2, 1);
      if (e > rentre) { versNous(camera, floorY, 1 - doux(entre(e, rentre, dedans)), pet); return; }
      pet.visible = e > MONTE && e < descend + .35;
      if (!pet.visible) return;
      const ecrit = doux(entre(e, ECRIT - .5, ECRIT)) * (1 - doux(entre(e, fini + .1, fini + .7))), apres = doux(entre(e, fini + .1, fini + .7));
      const ras = Math.max(e < COLLE ? 1 - doux(entre(e, POUSSE, COLLE)) : 0, .72 * apres);        // d'abord seulement ses yeux ; à la fin aussi, sous son œuvre
      const y = -1.4 * (1 - doux(entre(e, MONTE, YEUX))) - 2.6 * entre(e, descend, descend + .35) ** 2;
      if (ecrit <= 0) { teteDevant(o, { y, ras, taille: 1.02 - .12 * apres }); return; }
      // Il écrit de la patte (ou de l'aile) : elle suit la dernière lettre, lui se tient juste à droite pour ne pas cacher ce qu'il a déjà écrit
      const plume = buee.plume(kMot, kCoeur, e), corps = buee.plume(kMot, 0, 0), t = .45, x = corps.x + t * 1.18 + .25 * (plume.x - corps.x), yy = corps.y + .05;
      teteDevant(o, { x: x * ecrit, y: y + (yy - y) * ecrit, ras: ras * (1 - ecrit), taille: 1.02 - (1.02 - t) * ecrit, incline: .1 * ecrit });
      pet.updateMatrixWorld(true);
      const d = -o.rig.head.localToWorld(c.copy(o.rig.snout)).sub(camera.position).dot(avantDe) * .97, ici = demiVue(camera, d);
      v.copy(camera.position).addScaledVector(avantDe, -d).addScaledVector(droite, plume.x * ici.w).addScaledVector(haut, (plume.y + milieu) * ici.h);
      o.rig.tends?.("D", v, ecrit);
    },
    eternue(e, { camera }) { // l'image tremble
      const k = .13 * (1 - entre(e, 2.15, 2.75)) * (e > 2.15 ? 1 : 0);
      camera.position.x += k * Math.sin(e * 71);
      camera.position.y += k * Math.sin(e * 57);
    },
    cache(e, o) {
      const { pet, camera } = o;
      if (e < PARTI) { // tassé, sur la pointe des pieds
        const bas = doux(entre(e, 1, 1.3)), avance = DISCRET.some(([a, b]) => e > a && e < b);
        pet.position.x += act.d * sortie(e);
        pet.scale.y *= 1 - .16 * bas;
        if (avance) pet.position.y += .07 * o.haut * Math.abs(Math.sin(e * 13));
        return;
      }
      if (e > REVIENT) { pet.position.x += act.d * (1 - doux(entre(e, REVIENT, REVENU))); return; }
      pet.visible = e > TETE && e < TETE_FIN + .25;
      if (!pet.visible) return;
      const dehors = 1 - doux(entre(e, TETE, TETE + .8)) + entre(e, TETE_FIN, TETE_FIN + .2);
      camera.updateMatrixWorld();
      teteDevant(o, { x: act.s * (.66 + .9 * dehors), y: .12, taille: .7, incline: act.s * .95 });
    },
  };

  function marcheCarotte(t) {
    if (!passage) return;
    const e = t - passage.t0, x = -passage.demi + allureRacine(passage.demi) * e, f = e * 12.5;
    if (x >= passage.demi) { passage = null; carotte.visible = false; return; }
    carotte.visible = e >= 0;
    carotte.position.set(passage.s * x, passage.sol + .04 * Math.abs(Math.sin(f)), passage.z);
    carotte.rotation.set(0, passage.s * Math.PI / 2, 0);
    marche(carotte, f, 1, t, { tete: [0, -.55 * passage.s, 0], corps: [0, -.25 * passage.s, 0] }); // un peu tourné vers nous : on voit sa tête fatiguée
  }

  return {
    objets: [buee.mesh, carotte, ...visiteurs.objets],
    get act() { return act; },
    get actif() { return Boolean(act || passage || visiteurs.actif || arriere > 1.001 || monte > .002); },
    /** Prépare ce coup de folie : télécharge ses invités et les envoie à la carte graphique (prepare), sans rien montrer. */
    charge: (nom, prepare) => (nom === "carotte" ? carotte.userData.charge(prepare) : visiteurs.charge(nom, prepare)),
    /** Vrai pendant qu'il est loin (l'ovni) : le toucher est ignoré, il ne surgirait que du néant. */
    sourd: t => Boolean(act) && visiteurs.sourd(act, t - act.start),
    /** Lance ce coup de folie : l'activité à jouer, ou null s'il est impossible ici. */
    commence(nom, t, o) {
      const besoin = visiteurs.besoin(nom), p = o.camera.position.clone(), ici = besoin ? cadre(o, besoin) : { k: 1, m: 0 };
      recule(o, ici.k, ici.m); // les réglages se prennent dans le cadre définitif
      const reglages = PREPARE[nom] ? PREPARE[nom](o) : {};
      o.camera.position.copy(p); o.camera.updateMatrixWorld();
      if (!reglages) return null;
      vers = ici;
      visiteurs.commence(nom, o.nuit);
      eclaire(carotte, o.nuit);
      act = { kind: "folie", nom, start: t, until: t + (nom === "carotte" ? reglages.sortie + 3 : reglages.duree ?? DUREE[nom]), emoted: true, fait: {}, sol: o.floorY, ...reglages };
      emotes.clear();
      prevenir(nom, "debut");
      return act;
    },
    /** Ce qu'il joue à cet instant (dans la boucle de js/animals.js). */
    jeu(t, o) {
      const j = JEUX[act.nom](t - act.start, o, act);
      if (j.tete !== undefined) j.yaw = clamp(shortestAngle(o.heading, j.tete), -.95, .95);
      act.geste = j;
      return j;
    },
    /** Caméra placée, juste avant l'image. */
    avant(t, o) {
      marcheCarotte(t);
      visiteurs.passe(t, o.camera);
      buee.mesh.visible = false;
      const dt = Math.min(.05, Math.max(0, t - cadreA)); cadreA = t;
      const but = act && t < act.until - .9 ? vers : { k: 1, m: 0 }, suit = 1 - Math.exp(-dt * (act ? 4.5 : 6));
      arriere += (but.k - arriere) * suit; monte += (but.m - monte) * suit;
      const bouge = arriere > 1.001 || monte > .002;
      if (!bouge) { arriere = 1; monte = 0; }
      if (!bouge && (!act || !(AVANT[act.nom] || act.geste))) return;
      const { pet, camera, ombre } = o;
      retenu = { pet, camera, ombre, p: pet.position.clone(), q: pet.quaternion.clone(), cp: camera.position.clone(), cq: camera.quaternion.clone(), near: camera.near, o: ombre.visible };
      if (act && camera.near !== .25) { camera.near = .25; camera.updateProjectionMatrix(); }
      recule(o, arriere, monte);
      if (!act) return;
      const { saut = 0, recul = 0, tremble = 0, vacille = 0 } = act.geste ?? {}, e = t - act.start; // son corps (js/acteur.js)
      if (recul || vacille) pet.rotateX(-recul + .1 * vacille * Math.cos(e * 4.6));
      if (vacille) pet.quaternion.premultiply(tourne.setFromAxisAngle(AXE, -.18 * vacille * Math.sin(e * 4.6)));
      pet.position.y += saut * o.haut;
      pet.position.x += o.haut * (.012 * tremble * Math.sin(e * 75) + .14 * vacille * Math.sin(e * 4.6));
      AVANT[act.nom]?.(e, o, act);
      if (!pet.visible || pet.position.y > act.sol + 1) ombre.visible = false;
      else ombre.position.set(pet.position.x, ombre.position.y, pet.position.z);
    },
    /** L'image est faite : tout reprend sa vraie place (les matrices de l'image restent, pour le toucher). */
    apres() {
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
      act.crisse?.stop();
      visiteurs.fin(act);
      const { nom } = act;
      act = null;
      buee.mesh.visible = false;
      camera.updateProjectionMatrix();
      prevenir(nom, "fin");
    },
  };
}
