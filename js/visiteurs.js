// ============================================================
//  Les visiteurs : les coups de folie où quelque chose débarque dans la pièce (branchés par js/folies.js).
//  ovni, pince, canards, disco. Conception : docs/superpowers/specs/2026-12-22-coups-de-folie-design.md
//  En haut, sans 3D (testé par tests/folies.test.mjs) : les temps forts et les trajets.
//  Puis la mise en scène : PREPARE (possible ici ?), JEUX (ce que fait l'animal), AVANT (posé après la caméra,
//  retiré après l'image). Les personnages viennent de js/invites.js (Blender) ; en bas, ce qui les entoure : câbles, rayon, boule disco, pénombre.
//  Interrompu : le visiteur file en une demi-seconde ; les canards, eux, terminent leur chemin.
// ============================================================
import * as THREE from "three";
import { headingTo, shortestAngle } from "./behavior.js";
import { auDessus, margesDe } from "./marges.js";
import { distanceTo } from "./collisions.js";
import { hein, temoin, tournis } from "./acteur.js";
import { FAMILLE, brasCalinou, eclaire, invite, marche, ouvreDoigts, pose as attitude, visage } from "./invites.js";

export const VISITEURS = ["ovni", "pince", "canards", "disco"];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const entre = (e, a, b) => clamp((e - a) / (b - a), 0, 1);
const doux = k => k * k * (3 - 2 * k);
const melange = (a, b, k) => a + (b - a) * k;

// L'ovni : il l'avale, part, la pièce reste vide 5 s, il revient le rendre (à l'envers), le retourne, s'en va
export const OVNI = { arrive: 1.9, rayon: 2.2, avale: 4.3, file: 4.9, parti: 5.6, revient: 10.6, dessus: 11.8, rend: 13.7, hesite: 14.3, reprend: 14.9, retourne: 15.8, pose: 16.3, adieu: 16.7, loin: 17.3 };
const PINCE = { vise: 2.8, descend: 3.9, ferme: 4.25, monte: 4.6, haut: 5.7, secoue: 6, encore: 6.9, lache: 8.3, tombe: 8.68, part: 9.3 };
const FILS = { descend: 10.6, la: 11.7, serre: 12.1, mere: 13.5, prend: 14.4, part: 15, partis: 16.3 }; // Câlinou, le fils, vient faire un câlin ; sa mère revient le chercher
// Ce qui lui passe par la tête : elle s'ennuie, cherche, trouve, manigance… puis regarde ailleurs comme si de rien n'était
const DAME = [[0, "blasee"], [.9, "cherche"], [1.85, "trouve"], [2.45, "ruse"], [2.9, "vise"], [4.3, "ravie"], [5.95, "force"], [8, "ruse"], [8.25, "oups"], [8.75, "innocente"], [9.35, "digne"]];
const MERE = [[13, "digne"], [13.6, "furieuse"], [14.75, "soupir"], [15.6, "blasee"]];
const secousse = e => .55 * Math.sin(Math.PI * entre(e, PINCE.secoue, PINCE.secoue + .6)) + Math.sin(Math.PI * entre(e, PINCE.encore, PINCE.encore + 1.15)) ** .5; // un petit coup… puis un grand
const DISCO = { noir: .9, bas: 1.6, danse: 1.9, tour: 5.4, stop: 6.9, jour: 7.7 };

// Elle le vise par à-coups : trop loin, trop court, voilà
const ETAPES = [[.9, 1.35], [1.35, .55], [1.8, .55], [2.05, -.35], [2.35, -.35], [2.6, 0]];
const viseur = e => ETAPES.slice(1).reduce((x, [t, a], i) => melange(x, a, doux(entre(e, ETAPES[i][0], t))), 1.35);

// ---------- Les canards : la mère, cinq canetons, et l'intrus en dernier ----------
const ECART = [0, 1.24, .82, .8, .95, .8, .98];
const RETARD = ECART.map((_, i) => ECART.slice(0, i + 1).reduce((a, b) => a + b, 0));
const PART = .5, PAUSE = 2.4;                                     // l'intrus se sent regardé
const pasDe = demi => Math.max(.85, (demi * 2 + RETARD[6]) / 8); // cadre large : ils se dépêchent
const milieuDe = demi => PART + (demi + RETARD[6]) / pasDe(demi); // l'instant où l'intrus arrive au milieu
/** Où est chacun à l'instant e, sur une ligne de -demi à +demi. */
export function file(e, demi) {
  const v = pasDe(demi), stop = milieuDe(demi);
  return RETARD.map((r, i) => {
    const x = -demi - r + v * Math.max(0, e - PART);
    if (i < 6 || e < stop) return { x, arret: false, court: false };
    return e < stop + PAUSE ? { x: 0, arret: true, court: false } : { x: (e - stop - PAUSE) * v * 2.6, arret: false, court: true };
  }).map((c, i, l) => i === 6 && !c.arret ? { ...c, x: Math.min(c.x, l[5].x - .5) } : c);
}
export const dureeFile = demi => milieuDe(demi) + PAUSE + demi / (pasDe(demi) * 2.6);

/** La rangée libre la plus près de nous, de ideal en reculant jusqu'à min, autour de x (null : aucune). */
export function rangee(solides, { ideal, min, x = 0, demi, r }) {
  for (let z = ideal; z >= min; z -= .1) {
    let libre = true;
    for (let k = -demi; libre && k <= demi; k += .2) libre = solides.every(s => distanceTo(s, x + k, z) >= r);
    if (libre) return z;
  }
  return null;
}

// ---------- Mise en scène ----------
/** @param {{ emotes, son, prevenir, une: (cle: string, faire: () => void) => void }} o */
export function creerVisiteurs({ emotes, son, prevenir, une }) {
  const soucoupe = creerSoucoupe(), pince = suspendu("crochet", 1.0), fils = suspendu("calinou", 1.0);
  const boule = creerBoule(), nuit = creerNuit(), famille = new THREE.Group();
  famille.add(...FAMILLE.map(invite));
  famille.visible = false;
  const objets = [soucoupe, pince, fils, boule, nuit, famille];
  const QUI = { ovni: [soucoupe.userData.lui], pince: [pince.userData.lui, fils.userData.lui], canards: famille.children };
  const prets = nom => QUI[nom].every(g => g.userData.pret);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), HAUT = new THREE.Vector3(0, 1, 0), FACE = new THREE.Vector3(0, 0, 1);
  let defile = null, departs = []; // les canards en chemin ; ceux qui filent

  // Le point de l'image (de -1 à 1) ramené dans la pièce, à la profondeur z
  const vise = (camera, nx, ny, z) => {
    camera.updateMatrixWorld();
    v.set(nx, ny, .5).unproject(camera).sub(camera.position);
    return v.multiplyScalar((z - camera.position.z) / v.z).add(camera.position);
  };
  const largeur = (camera, z) => vise(camera, 1, 0, z).x - vise(camera, -1, 0, z).x;
  // Les canards passent tout contre l'écran, bien posés au sol, les pattes juste au-dessus de la barre des jauges (js/marges.js)
  const H = camera => camera.view?.fullHeight ?? 900;
  const bord = camera => auDessus(margesDe(camera), 8, H(camera));
  const pres = (camera, floorY) => {
    camera.updateMatrixWorld();
    v.set(0, bord(camera), .5).unproject(camera).sub(camera.position);
    return camera.position.z + v.z * (floorY - camera.position.y) / v.y;
  };
  // Le haut de l'image où rien ne gêne : sous le menu et les jauges, ou sous la bulle
  const haute = camera => 1 - 2 * Math.min(margesDe(camera).haut + 4, (camera.userData.marges ? .24 : .13) * H(camera)) / H(camera);
  const boucle = (act, cle, id, o) => une(cle, () => { (act.boucles ??= {})[cle] = son(id, { ...o, loop: true }); });
  const tais = (act, cle) => { act.boucles?.[cle]?.stop(); };
  // Tenu par son milieu : un point de l'espace, son cap, puis une inclinaison face à nous
  function tiens(pet, haut, x, y, z, { tour = 0, roule = 0, taille = 1 } = {}) {
    pet.scale.multiplyScalar(taille);
    pet.quaternion.premultiply(q.setFromAxisAngle(HAUT, tour)).premultiply(q.setFromAxisAngle(FACE, roule));
    pet.position.set(x, y, z).sub(n.set(0, haut * taille / 2, 0).applyQuaternion(pet.quaternion));
  }

  // Le câble reste accroché à sa couronne, même quand elle penche ou rentre la tête
  function accroche() {
    const { lui, cable } = pince.userData, { couronne } = lui.userData.os;
    pince.updateMatrixWorld(true);
    cable.position.copy(pince.worldToLocal(couronne.localToWorld(v.set(0, .15, 0))));
  }

  const PREPARE = {
    ovni({ pet, camera, floorY, haut }) {
      const l = largeur(camera, pet.position.z);
      if (!prets("ovni")) return null;
      const top = vise(camera, 0, haute(camera), pet.position.z).y, bas = floorY + haut * 1.28, H = clamp(top - bas, haut * .9, haut * 1.75); // H : hauteur de la soucoupe, colis compris
      return { r: H * .5, H, y: Math.max(bas, top - H), cote: Math.random() < .5 ? 1 : -1, large: l };
    },
    pince: ({ pet, camera, floorY, haut }) => prets("pince") && ({ top: vise(camera, 0, 1, pet.position.z).y, net: Math.min(vise(camera, 0, haute(camera), pet.position.z).y, floorY + haut * 2.45), k: haut * 1.32, cote: Math.random() < .5 ? 1 : -1, flanc: pet.position.x > camera.position.x ? -1 : 1 }),
    canards({ camera, floorY, solides, pet, corps }) { // tout contre l'écran ; un meuble ou un massif est là (petit téléphone) : une rangée libre plus au fond, sinon une autre fois
      if (!prets("canards")) return null;
      const ideal = pres(camera, floorY), demi = largeur(camera, ideal) / 2 + .85;
      const z = rangee(solides, { ideal, min: pet.position.z + Math.max(corps.front, corps.back) + .7, x: camera.position.x, demi, r: .5 });
      if (z === null) return null;
      return { demi, z: z === ideal ? null : z, s: Math.random() < .5 ? 1 : -1, stop: milieuDe(demi), duree: dureeFile(demi) + 3 };
    },
    disco: ({ pet, camera }) => ({ cote: Math.random() < .5 ? 1 : -1, y: vise(camera, 0, .7, pet.position.z).y, top: vise(camera, 0, 1.3, pet.position.z).y }),
  };

  const JEUX = {
    ovni(e, { capCamera, voix }, act) {
      const T = OVNI, guette = (e > .7 && e < T.avale) ? doux(entre(e, .7, 1.4)) : 0;
      if (e > .3) boucle(act, "aller", "ufo", { volume: .7 });
      if (e > T.rayon) une("rayon1", () => son("ufo_beam"));
      if (e > T.file) une("file1", () => { tais(act, "aller"); son("zip"); });
      if (e > T.parti) une("sorti", () => prevenir(act.nom, "image"));
      if (e > T.revient) { boucle(act, "retour", "ufo", { volume: .7 }); }
      if (e > T.dessus) une("rendu", () => { prevenir(act.nom, "retour"); son("ufo_beam", { rate: .85 }); });
      if (e > T.reprend) une("rayon3", () => son("ufo_beam", { rate: 1.2, volume: .6 }));
      if (e > T.adieu) une("file2", () => { tais(act, "retour"); son("zip"); });
      if (e > T.loin) une("sonne", () => emotes.show("dizzy", 1.5));
      if (e > 1.1) une("quoi", () => { emotes.show("quoi", 1.2); son(`hello_${voix}`, { rate: 1.25 }); });
      const h = hein(e, 1.1, 1), dedans = e > T.rayon && e < T.adieu, ciel = temoin(e, T.loin + .75, T.loin + 1.6); // il regarde où elle est passée… puis nous
      if (e > T.loin) return { ...tournis(e, T.adieu, 2), want: capCamera(), pitch: -.4 * ciel, yaw: .5 * act.cote * ciel, choc: 1, vif: 8, penche: .4 * doux(entre(e, T.loin + 1.7, T.loin + 1.9)) };
      return { ...h, choc: dedans ? 1 : h.choc, tremble: e < T.rayon ? doux(entre(e, 1.5, 2)) : 0, cligne: Math.max(h.cligne, Math.sin(Math.PI * entre(e, T.rend + .25, T.rend + .45)), Math.sin(Math.PI * entre(e, T.rend + .6, T.rend + .8))),
        want: capCamera(), pitch: -.35 * guette, vif: 8 };
    },
    pince(e, { capCamera, voix }, act) {
      if (e > .4 && e < PINCE.descend) boucle(act, "moteur", "claw", { volume: .7 });
      if (e > PINCE.descend) une("serre", () => { tais(act, "moteur"); son("claw_grab"); });
      if (e > PINCE.monte && e < PINCE.haut) boucle(act, "treuil", "claw", { volume: .5 });
      if (e > PINCE.haut) une("arret", () => tais(act, "treuil"));
      if (e > PINCE.secoue) une("secoue", () => son("claw_shake", { volume: .6 }));
      if (e > PINCE.encore) une("encore", () => { son("claw_shake"); son(`hello_${voix}`, { rate: 1.3 }); });
      if (e > PINCE.lache) une("lache", () => son("claw_grab", { rate: 1.3 }));
      if (e > PINCE.tombe) une("pouf", () => { son("boing", { volume: .8 }); });
      if (e > PINCE.tombe + .2) une("sonne", () => emotes.show("dizzy", 1.7));
      const choc = entre(e, PINCE.tombe, PINCE.tombe + .1) * (1 - doux(entre(e, PINCE.tombe + .15, PINCE.tombe + .5)));
      const T = PINCE, s = secousse(e), h = hein(e, 1, 1.2);
      if (e > FILS.descend) { // le fils : surpris, puis il se laisse faire, puis encore plus perdu
        if (e > FILS.descend + .2) une("fils", () => { emotes.show("quoi", 1.2); boucle(act, "fils", "claw", { volume: .4 }); });
        if (e > FILS.la) une("arrive", () => tais(act, "fils"));
        if (e > FILS.serre) une("calin", () => son("hug"));
        for (let i = 0; i < 5; i++) if (e > FILS.serre + .2 + i * .4) une("coeur" + i, () => emotes.coeur());
        if (e > FILS.prend) une("prend", () => son("claw_grab"));
        if (e > FILS.part) une("emporte", () => son("claw", { volume: .5 }));
        if (e > FILS.partis - .3) une("fin", () => emotes.show("quoi", 1.4));
        const serre = doux(entre(e, FILS.la, FILS.serre)) * (1 - doux(entre(e, FILS.prend, FILS.part))), apres = e > FILS.part;
        return { want: capCamera(), vif: 9, choc: serre > .5 ? 0 : 1, cligne: serre > .5 ? .92 : 0, gonfle: -.1 * serre, penche: -.3 * act.flanc * serre + .08 * serre * Math.sin(e * 6) + (e > FILS.partis + .2 ? .4 : 0), pitch: apres ? -.4 * temoin(e, FILS.part, FILS.partis + .2) : -.05,
          tremble: serre > .2 ? 0 : hein(e, FILS.descend + .2).tremble, saut: hein(e, FILS.descend + .2).saut };
      }
      if (e > T.tombe) return { ...tournis(e, T.tombe + .1, 3.2), want: capCamera(), gonfle: .16 * choc, vif: 14, assis: e > T.tombe + 3 ? 1 : 0, choc: 1 - doux(entre(e, T.tombe + .1, T.tombe + .4)) };
      // Il la suit des yeux, se fait tout petit quand elle descend, puis pend, secoué comme un tapis
      return { ...h, choc: Math.max(h.choc, .5, e > T.vise ? 1 : 0), want: capCamera(), vif: s > .05 ? 30 : 9,
        pitch: e < T.descend ? -.32 * doux(entre(e, .8, 1.4)) : .3 * s * Math.sin(e * 31), yaw: e < T.descend ? .55 * act.cote * viseur(e) : .5 * s * Math.sin(e * 23), penche: .6 * s * Math.sin(e * 27),
        gonfle: -.1 * doux(entre(e, T.vise, T.descend)) * (1 - doux(entre(e, T.monte, T.haut))), tremble: e > T.vise && e < T.monte ? 1 : h.tremble };
    },
    canards(e, { pet, camera, floorY, capCamera, voix }, act) {
      une("part", () => { defile = { ...act, t0: act.start, son: son("ducks") }; });
      const vu = act.stop - .35, l = file(e, act.demi), nous = capCamera(); // l'instant où il comprend
      if (e > vu) une("quoi", () => { emotes.show("quoi", 1.8); son(`hello_${voix}`, { rate: 1.25 }); });
      if (e > act.stop + PAUSE - .75) une("coin", () => son("fake_quack"));
      const fuit = act.stop + PAUSE + 1.3;                               // l'intrus est loin : il nous prend à témoin
      const suivi = l[e < vu ? Math.min(5, Math.floor(6 * entre(e, PART, vu))) : 6];
      const x = camera.position.x + act.s * clamp(suivi.x, -act.demi, act.demi);
      const la = headingTo(pet.position.x, pet.position.z, x, act.z ?? pres(camera, floorY)), aNous = Math.max(temoin(e, vu + 1.15, vu + 1.95), e > fuit ? 1 : 0); // « tu vois ce que je vois ? »
      const cap = la + shortestAngle(la, nous) * aNous;
      return { want: nous + shortestAngle(nous, cap) * (e < fuit ? .35 : 0), tete: cap, ...hein(e, vu, fuit - vu + 1.4), vif: e > vu ? 14 : 6,
        pitch: (e > vu && e < fuit ? .22 : .12) * (1 - aNous), penche: (e > vu + .7 && e < fuit ? .5 * (1 - aNous) : e > fuit + .6 ? -.4 : 0) * act.s };
    },
    disco(e, { capCamera }, act) {
      const T = DISCO, danse = e > T.danse && e < T.stop, temps = (e - T.danse) * 2; // 120 à la minute
      if (e > T.bas) une("disco", () => { act.boucles = { disco: son("disco") }; });
      if (e > T.stop) une("stop", () => { tais(act, "disco"); son("disco_stop"); });
      if (e > T.stop) { // la lumière revient : pris sur le fait. À gauche, à droite… personne n'a rien vu ?
        const f = e - T.stop;
        return { ...hein(e, T.stop, 2.2), saut: 0, recul: 0, want: capCamera(), yaw: .7 * act.cote * (temoin(f, .7, 1.35) - temoin(f, 1.35, 2.05)), vif: 13, assis: f > 2.2 ? 1 : 0 };
      }
      if (!danse) return { ...hein(e, .5, .9), want: capCamera(), pitch: -.3 * doux(entre(e, .8, 1.3)), vif: 9 };
      const cote = Math.floor(temps) % 2 ? 1 : -1;
      return { want: capCamera() + .45 * cote, yaw: -.4 * cote, pitch: .16 * Math.cos(temps * Math.PI * 2), penche: .28 * cote, vif: 11, marche: true, allure: .5 };
    },
  };

  const AVANT = {
    ovni(e, { pet, floorY, haut }, act) {
      const T = OVNI, { x, z } = pet.position, { r, cote, large } = act;
      const loin = (k, s) => ({ x: x + s * k * (large * .5 + r * 1.6), y: act.y + k * 1.1 }); // hors du cadre, de côté et vers le haut
      const p = e < T.file ? loin((1 - doux(entre(e, .4, T.arrive))) ** 1.4, -cote) : e < T.parti ? loin(entre(e, T.file, T.parti) ** 2.4, cote)
        : e < T.adieu ? loin((1 - doux(entre(e, T.revient, T.dessus))) ** 1.4, cote) : loin(entre(e, T.adieu, T.loin) ** 2.4, -cote);
      const presque = .12 * doux(entre(e, T.rend + .1, T.hesite)) * (1 - doux(entre(e, T.hesite, T.reprend - .2))); // il part… ah, non
      soucoupe.visible = (e > .4 && e < T.parti) || (e > T.revient && e < T.loin);
      soucoupe.position.set(p.x - cote * presque * 5, p.y + .05 * Math.sin(e * 3.1) + presque, z);
      soucoupe.userData.lui.rotation.set(0, -.28 * cote, .05 * Math.sin(e * 2.3) - (p.x - x) * .12 + (e > T.avale && e < T.file ? .12 * Math.sin(e * 24) : 0));
      soucoupe.scale.setScalar(act.H);
      const { rayon, sol, lui } = soucoupe.userData, file = Math.abs(p.x - x) / large;
      // Trompinou, blasé : il regarde à peine ce qu'il ramasse, consulte son écran quand il s'aperçoit de l'erreur ; les colis tanguent
      const lit = temoin(e, T.rend + .1, T.reprend - .1);
      attitude(lui, { pilote: [.05 * Math.sin(e * 2.1) + .2 * temoin(e, T.rayon, T.avale) + .16 * lit, .35 * Math.sin(e * .9) * (1 - lit) - .35 * lit, .07 * Math.sin(e * 1.6)], colis: [.05 * Math.sin(e * 5.3), 0, .06 * Math.sin(e * 4.1) + .25 * file * cote] });
      const allume = Math.max(doux(entre(e, T.arrive + .1, T.rayon + .2)) * (1 - entre(e, T.avale, T.avale + .2)),
        entre(e, T.dessus, T.dessus + .3) * (1 - entre(e, T.rend, T.rend + .2)), entre(e, T.reprend, T.reprend + .2) * (1 - entre(e, T.pose, T.pose + .2)));
      rayon.visible = sol.visible = allume > .01;
      rayon.scale.y = sol.position.y = (floorY + .03 - soucoupe.position.y) / act.H; // jusqu'au sol, quelle que soit sa taille
      rayon.scale.x = rayon.scale.z = sol.scale.x = sol.scale.y = clamp(haut * .8 / act.H, .4, .8)
      rayon.scale.y *= -1;
      rayon.material.opacity = .7 * allume * (.93 + .07 * Math.sin(e * 9));
      sol.material.opacity = .3 * allume;
      // Lui
      const bas = floorY + haut / 2, dedans = act.y + act.H * .3;
      if (e > T.rayon && e < T.avale) {
        const k = entre(e, T.rayon, T.avale) ** 1.7;
        tiens(pet, haut, x, melange(bas, dedans, k), z, { tour: 1.1 * Math.sin(k * 5) * k, roule: .14 * Math.sin(e * 2.6) * Math.min(1, k * 5), taille: 1 - .78 * doux(entre(k, .5, 1)) });
      } else if (e >= T.avale && e < T.dessus + .1) pet.visible = false;
      else if (e >= T.dessus + .1 && e < T.pose) {
        const k = e < T.rend ? 1 - doux(entre(e, T.dessus + .1, T.rend)) : 0;
        const re = .55 * haut * doux(entre(e, T.reprend + .1, T.reprend + .5)) * (1 - doux(entre(e, T.retourne, T.pose))); // soulevé pour le retourner
        const envers = Math.PI * (1 - doux(entre(e, T.reprend + .4, T.retourne)));
        tiens(pet, haut, x, melange(bas, dedans, k) + re, z, { roule: envers + .06 * Math.sin(e * 5) * (k > 0 ? 1 : .4), taille: 1 - .78 * doux(entre(k, .5, 1)) });
      }
    },
    pince(e, { pet, floorY, haut }, act) {
      const T = PINCE, { x, z } = pet.position, { k, top, net, cote } = act, repos = net - k, prise = floorY + haut * .42; // le bout de ses doigts
      const ecart = viseur(e), s = secousse(e), va = s * Math.sin(e * 25); // va : la secousse, de gauche à droite
      const leve = clamp(net - prise - k, .3 * haut, .95 * haut); // elle reste entière à l'image, couronne comprise
      const monte = leve * doux(entre(e, T.monte, T.haut));
      let y = melange(top + k * .2, repos, doux(entre(e, .3, .9)));
      y = melange(y, prise, doux(entre(e, T.vise, T.descend)));
      if (e > T.monte) y = prise + monte;
      if (e > T.part) y += (top + k * .3 - prise - monte) * doux(entre(e, T.part, T.part + 1));
      const balance = e > T.monte && e < T.part ? .13 * Math.sin((e - T.monte) * 4.2) * entre(e, T.monte, T.monte + .4) : 0;
      pince.visible = (e > .3 && e < T.part + 1) || (e > FILS.mere && e < FILS.partis);
      pince.position.set(x + cote * ecart * k * .5 + va * .2 * haut, y + s * .06 * haut * Math.sin(e * 37), z);
      pince.rotation.set(0, 0, .22 * va);
      pince.scale.setScalar(k);
      const ouvre = Math.max(doux(entre(e, 2.5, 2.8)) * (1 - doux(entre(e, T.descend, T.ferme))), entre(e, T.lache - .08, T.lache + .04) * (1 - doux(entre(e, T.part, T.part + .6))));
      // Madame Crochet : elle toise la pièce, le regarde de haut, le lâche et détourne la tête
      const dame = pince.userData.lui, snobe = temoin(e, T.lache + .25, T.part + 1.2);
      const gonfle = temoin(e, T.vise - .75, T.vise - .35), effort = doux(entre(e, T.monte, T.monte + .3)) * (1 - doux(entre(e, T.haut - .2, T.haut + .1)));
      attitude(dame, { ...visage(e, DAME, [-cote * ecart * .8 * (1 - snobe) + .18 * Math.sin(e * 1.7), 0]),
        tete: [.26 * temoin(e, T.vise - .4, T.lache) - .2 * snobe, -.3 * cote * ecart * (1 - snobe) + .8 * snobe, .16 * va + .07 * Math.sin(e * 2.2) + .22 * temoin(e, 1.9, 2.7), 0, .03 * gonfle, 0, 1 + .05 * effort - .05 * gonfle, 1 - .09 * effort + .1 * gonfle], couronne: [0, 0, .16 * va + .12 * Math.sin(e * 9) * gonfle] });
      ouvreDoigts(dame, ouvre);
      accroche();
      calin(e, act, pet, haut, floorY);
      if (e > T.monte && e < T.lache) { // il pend, sans un mot
        pet.position.y += monte;
        const roule = balance + .75 * s * Math.sin(e * 25 - .9); // le corps suit avec un temps de retard
        pet.quaternion.premultiply(q.setFromAxisAngle(FACE, roule));
        pet.position.x += Math.sin(roule) * haut + va * .2 * haut;
        pet.position.y += (1 - Math.cos(roule)) * haut + s * .06 * haut * Math.sin(e * 37);
        pince.position.x += Math.sin(balance) * haut * .15;
      } else if (e >= T.lache && e < T.tombe) pet.position.y += monte * (1 - entre(e, T.lache, T.tombe) ** 2);
    },
    disco(e, { pet, camera, haut }, act) {
      const T = DISCO, k = doux(entre(e, .2, T.noir)) * (1 - doux(entre(e, T.stop + .2, T.jour)));
      const bas = doux(entre(e, .5, T.bas)) * (1 - doux(entre(e, T.stop + .3, T.jour + .3)) ** 2), { x, z } = pet.position;
      boule.visible = bas > 0;
      boule.position.set(x, melange(act.top + .5, act.y, bas), z - .5);
      boule.scale.setScalar(Math.min(.42, haut * .42));
      boule.userData.tourne.rotation.y = e * .9;
      if (e > T.danse && e < T.stop) { // des petits sauts sur le temps, et une pirouette
        const temps = (e - T.danse) * 2;
        pet.position.y += .1 * haut * Math.abs(Math.sin(temps * Math.PI));
        pet.quaternion.premultiply(q.setFromAxisAngle(HAUT, Math.PI * 2 * doux(entre(e, T.tour, T.tour + .8))));
        pet.quaternion.premultiply(q.setFromAxisAngle(FACE, .13 * Math.sin(temps * Math.PI)));
      }
      nuit.visible = k > .001;
      const u = nuit.material.uniforms;
      camera.updateMatrixWorld();
      v.copy(pet.position).setY(pet.position.y + haut * .5).project(camera); u.lui.value.set(v.x, v.y);
      v.copy(boule.position).project(camera); u.boule.value.set(v.x, v.y);
      u.force.value = k; u.points.value = bas ** 6; u.temps.value = e; u.aspect.value = camera.aspect;
    },
  };

  // Câlinou descend à côté de lui, le serre joue contre joue dans ses quatre moufles ; sa mère l'attrape par la casquette et l'emmène, il tend les bras
  function calin(e, { top, flanc }, pet, haut, floorY) {
    const F = FILS, k = haut * 1.15, x = pet.position.x + flanc * haut * .78, z = pet.position.z - haut * .02, lui = fils.userData.lui, dame = pince.userData.lui;
    fils.visible = e > F.descend && e < F.partis;
    if (!fils.visible) return;
    const serre = doux(entre(e, F.la, F.serre)) * (1 - doux(entre(e, F.prend, F.part))), monte = doux(entre(e, F.part, F.partis)), bas = floorY + haut * .04;
    const y = melange(top + k * .2, bas, doux(entre(e, F.descend, F.la))) + (top + k * .6 - bas) * monte + .02 * haut * Math.sin(e * 9) * serre;
    fils.position.set(x - flanc * haut * .1 * serre, y, z);
    fils.scale.setScalar(k);
    fils.rotation.set(0, -flanc * .58 * (1 - monte), .1 * Math.sin(e * 5) * (1 - monte) * (1 - serre) + .16 * Math.sin(e * 11) * monte + flanc * .16 * serre);
    attitude(lui, { ...brasCalinou(lui, serre, (1 - serre) * (.45 + .55 * monte), e), corps: [.12 * serre, 0, .07 * Math.sin(e * 6) * serre] });
    if (e > F.mere) { // sa mère, au-dessus de lui
      const K = haut * 1.32, pris = y + k * .84, vient = doux(entre(e, F.mere, F.prend));
      pince.position.set(x, melange(top + K * .2, pris, vient), z);
      pince.rotation.set(0, 0, 0); pince.scale.setScalar(K);
      attitude(dame, { ...visage(e, MERE), tete: [.3 * vient - .3 * doux(entre(e, F.part, F.part + .3)), .16 * Math.sin(e * 9) * temoin(e, F.prend - .6, F.part), 0] }); // elle fait non de la tête, puis lève les yeux au ciel
      accroche();
      ouvreDoigts(dame, .7 * (1 - doux(entre(e, F.prend - .25, F.prend))) - .25 * doux(entre(e, F.prend - .25, F.prend)));
    }
  }

  // Les canards en chemin, et les visiteurs interrompus qui filent
  function passe(t, camera) {
    if (defile) {
      const e = t - defile.t0, l = file(e, defile.demi);
      if (e > dureeFile(defile.demi) + .3) { famille.visible = false; defile.son?.stop(.3); defile = null; }
      else {
        famille.visible = true;
        const z = defile.z ?? pres(camera, defile.sol);
        famille.position.set(camera.position.x, defile.sol, z); // même si la vue bouge
        famille.children.forEach((c, i) => {
          const { x, arret, court } = l[i], f = e * (court ? 24 : [8, 13, 13, 9, 11, 12.5, 12][i]) + i * 1.9;
          c.visible = true;
          c.position.set(defile.s * x, arret ? 0 : [.02, .03, .03, .01, .05, .03, .025][i] * Math.abs(Math.sin(f)), 0);
          if (i < 6) { c.rotation.y = defile.s * Math.PI / 2; marche(c, f, 1, e, i ? {} : { tete: [0, -.5 - .5 * defile.s, 0] }); return; } // Madame Plume regarde toujours vers nous
          // Ananard : il se fige, tourne lentement la tête vers l'animal, puis vers nous, puis détale en battant des ailes
          const d = e - defile.stop, tourne = arret ? doux(entre(d, .15, .5)) : 0, versNous = doux(entre(d, 1.25, 1.55));
          c.rotation.y = defile.s * (Math.PI / 2 * (1 - tourne) + tourne * melange(Math.PI * .86, .06, versNous));
          const bat = court ? .9 + .5 * Math.sin(e * 34) : 0, crispe = arret ? .25 : 0;
          marche(c, f, arret ? 0 : 1, e, { aile_g: [0, 0, bat - crispe], aile_d: [0, 0, -bat + crispe], corps: [court ? .16 : 0, 0, 0] });
        });
      }
    }
    departs = departs.filter(d => {
      d.t0 ??= t; d.dt = t - (d.vu ?? t); d.vu = t;
      const k = (t - d.t0) / .55;
      if (d.obj === nuit) { nuit.material.uniforms.force.value = d.force * Math.max(0, 1 - k); }
      else d.obj.position.y += d.sens * d.dt * (2 + 14 * k);
      return (d.obj.visible = k < 1);
    });
  }

  return {
    objets, PREPARE, JEUX, AVANT, passe,
    /** Ce qui doit tenir dans l'image : hauteur et demi-largeur autour de l'animal, en fois sa taille (js/folies.js recule la vue s'il le faut). */
    besoin: nom => ({ ovni: [2.45, 1.0], pince: [2.34, 1.5], disco: [1.95, .8] })[nom] ?? null,
    haute,
    basse: camera => auDessus(margesDe(camera), 30, H(camera)), // où poser ses pattes : un peu au-dessus de ce que l'écran couvre
    /** Télécharge les invités de ce coup de folie (rien à faire pour les autres). */
    charge: (nom, prepare) => Promise.all((QUI[nom] ?? []).map(g => g.userData.charge(prepare))),
    /** Tous repartis : leurs modèles sont rendus. */
    rends: nom => { for (const g of QUI[nom] ?? []) g.userData.rends(); },
    get actif() { return Boolean(defile || departs.length); },
    /** Un nouveau spectacle commence : plus rien ne traîne du précédent. */
    commence(nom, nuit) { for (const d of departs) d.obj.visible = false; departs = []; for (const g of QUI[nom] ?? []) eclaire(g, nuit); },
    fin(act) {
      for (const b of Object.values(act.boucles ?? {})) b?.stop();
      soucoupe.userData.rayon.visible = soucoupe.userData.sol.visible = false;
      for (const [obj, sens] of [[soucoupe, 1], [pince, 1], [fils, 1], [boule, 1], [nuit, 0]]) if (obj.visible) departs.push({ obj, sens, force: nuit.material.uniforms.force.value });
    },
  };
}

// ---------- Les modèles ----------
const mat = (color, roughness = .7, plus = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...plus });
const pose = (geo, m, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz);
  return o;
};
function toile(w, h, dessine) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  dessine(c.getContext("2d"), c);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// La soucoupe de Trompinou (js/invites.js), et son rayon : un cône de lumière qui s'évase, plus doux vers le bas (longueur réglée à chaque image)
function creerSoucoupe() {
  const g = new THREE.Group(), lui = invite("trompinou");
  const degrade = toile(4, 128, c => { const d = c.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, "#fff8cf"); d.addColorStop(.6, "#a89f6c"); d.addColorStop(1, "#4b4a34"); c.fillStyle = d; c.fillRect(0, 0, 4, 128); });
  const lueur = plus => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...plus });
  const cone = new THREE.CylinderGeometry(.27, .82, 1, 48, 1, true).translate(0, -.5, 0), rayon = new THREE.Mesh(cone, lueur({ map: degrade, side: THREE.BackSide })); // le fond du cône seulement : lui reste net devant la lumière
  const halo = toile(128, 128, c => { const d = c.createRadialGradient(64, 64, 8, 64, 64, 63); d.addColorStop(0, "#fff3b5"); d.addColorStop(.75, "#c9bd7a"); d.addColorStop(1, "#000"); c.fillStyle = d; c.fillRect(0, 0, 128, 128); });
  const sol = pose(new THREE.CircleGeometry(.95, 48), lueur({ map: halo }), [0, -1, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  rayon.renderOrder = sol.renderOrder = 12;
  rayon.position.y = .08;
  lui.visible = true;
  g.add(lui, rayon, sol);
  g.visible = false;
  g.userData = { rayon, sol, lui };
  return g;
}

// Un invité pendu à son câble, accroché en haut de sa tête
function suspendu(nom, haut) {
  const g = new THREE.Group(), lui = invite(nom);
  lui.visible = true;
  const cable = pose(new THREE.CylinderGeometry(.014, .014, 9, 8).translate(0, 4.5, 0), mat(0x9a7a56, .9), [0, haut - .02, nom === "crochet" ? -.045 : 0]);
  g.add(lui, cable);
  g.visible = false;
  g.userData = { lui, cable };
  return g;
}

// La boule à facettes (rayon 1) : chaque carreau a sa teinte, elle scintille en tournant doucement
function creerBoule() {
  const g = new THREE.Group(), tourne = new THREE.Group(), geo = new THREE.SphereGeometry(1, 30, 20).toNonIndexed(), nb = geo.attributes.position.count, couleurs = new Float32Array(nb * 3);
  const teintes = [0xffffff, 0xdfe8ee, 0x9fb4c2, 0x6d8494, 0xf6b9d0, 0xffe08a, 0x9fe3dc].map(c => new THREE.Color(c));
  const p = geo.attributes.position, c = new THREE.Vector3(), a = new THREE.Vector3();
  for (let i = 0; i < nb; i += 3) { // les deux triangles d'un carreau ont la même case, donc la même teinte
    c.set(0, 0, 0); for (let j = 0; j < 3; j++) c.add(a.fromBufferAttribute(p, i + j));
    c.normalize();
    const col = Math.floor((Math.atan2(c.z, c.x) + Math.PI) / (Math.PI * 2) * 30 + 1e-4), lig = Math.floor(Math.acos(clamp(c.y, -1, 1)) / Math.PI * 20);
    const t = teintes[Math.floor(Math.abs(Math.sin(col * 12.9898 + lig * 78.233) * 43758.5453) % 1 * teintes.length)];
    for (let j = 0; j < 3; j++) t.toArray(couleurs, (i + j) * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(couleurs, 3));
  const lisse = plus => new THREE.MeshBasicMaterial({ transparent: true, fog: false, ...plus }); // transparent : dessinée par-dessus la pénombre
  const sphere = new THREE.Mesh(geo, lisse({ vertexColors: true })), fil = pose(new THREE.CylinderGeometry(.03, .03, 14, 8), lisse({ color: 0x8b979d }), [0, 8, 0]), attache = pose(new THREE.CylinderGeometry(.16, .2, .16, 20), lisse({ color: 0xb9c4ca }), [0, 1.02, 0]);
  tourne.add(sphere);
  g.add(tourne, fil, attache);
  g.traverse(o => { o.renderOrder = 16; });
  g.visible = false;
  g.userData = { tourne };
  return g;
}

// La pénombre : un voile posé sur l'image, percé d'un projecteur sur lui et de points de lumière qui glissent lentement
function creerNuit() {
  const m = new THREE.ShaderMaterial({
    uniforms: { force: { value: 0 }, temps: { value: 0 }, points: { value: 0 }, aspect: { value: 1 }, lui: { value: new THREE.Vector2() }, boule: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      varying vec2 p; uniform float force, temps, aspect, points; uniform vec2 lui, boule;
      float h(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 a = vec2(aspect, 1.);
        vec3 c = vec3(.17, .15, .34);
        c += vec3(.8, .72, .62) * smoothstep(.95, .25, length((p - lui) * a * vec2(1., .9)) / min(1., .55 + aspect * .5));
        vec2 d = (p - boule) * a; float r = length(d);
        vec2 g = vec2((atan(d.y, d.x) / 6.28318 + .5) * 14. + temps * .22, r * 3.2 - .3);
        vec2 id = vec2(mod(floor(g.x), 14.), floor(g.y)); vec2 f = fract(g) - .5;
        float x = h(id);
        vec3 t = x < .33 ? vec3(1., .5, .72) : x < .66 ? vec3(1., .86, .42) : vec3(.45, .92, .95);
        c += t * smoothstep(.34, .2, length(f)) * step(.35, h(id + 7.)) * smoothstep(.35, .7, r) * .75 * points;
        gl_FragColor = vec4(mix(vec3(1.), min(c, 1.), force), 1.);
      }`,
    transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const nuit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  nuit.frustumCulled = false;
  nuit.renderOrder = 15;
  nuit.visible = false;
  return nuit;
}
