// ============================================================
//  Les visiteurs : les coups de folie où quelque chose débarque dans la pièce (branchés par js/folies.js).
//  ovni, pince, canards, disco. Conception : docs/superpowers/specs/2026-12-22-coups-de-folie-design.md
//  En haut, sans 3D (testé par tests/folies.test.mjs) : les temps forts et les trajets.
//  Puis la mise en scène : PREPARE (possible ici ?), JEUX (ce que fait l'animal), AVANT (posé après la caméra,
//  retiré après l'image). En bas, les modèles, construits en code comme la carotte.
//  Interrompu : le visiteur file en une demi-seconde ; les canards, eux, terminent leur chemin.
// ============================================================
import * as THREE from "three";
import { headingTo, shortestAngle } from "./behavior.js";
import { hein, temoin, tournis } from "./acteur.js";

export const VISITEURS = ["ovni", "pince", "canards", "disco"];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const entre = (e, a, b) => clamp((e - a) / (b - a), 0, 1);
const doux = k => k * k * (3 - 2 * k);
const melange = (a, b, k) => a + (b - a) * k;

// L'ovni : il l'avale, part, la pièce reste vide 5 s, il revient le rendre (à l'envers), le retourne, s'en va
export const OVNI = { arrive: 1.9, rayon: 2.2, avale: 4.3, file: 4.9, parti: 5.6, revient: 10.6, dessus: 11.8, rend: 13.7, hesite: 14.3, reprend: 14.9, retourne: 15.8, pose: 16.3, adieu: 16.7, loin: 17.3 };
const PINCE = { vise: 2.8, descend: 3.9, ferme: 4.25, monte: 4.6, haut: 5.7, secoue: 6, encore: 6.9, lache: 8.3, tombe: 8.68, part: 9.3 };
const secousse = e => .55 * Math.sin(Math.PI * entre(e, PINCE.secoue, PINCE.secoue + .6)) + Math.sin(Math.PI * entre(e, PINCE.encore, PINCE.encore + 1.15)) ** .5; // un petit coup… puis un grand
const DISCO = { noir: .9, bas: 1.6, danse: 1.9, tour: 5.4, stop: 6.9, jour: 7.7 };

// Elle le vise par à-coups : trop loin, trop court, voilà
const ETAPES = [[.9, 1.35], [1.35, .55], [1.8, .55], [2.05, -.35], [2.35, -.35], [2.6, 0]];
const viseur = e => ETAPES.slice(1).reduce((x, [t, a], i) => melange(x, a, doux(entre(e, ETAPES[i][0], t))), 1.35);

// ---------- Les canards : la mère, cinq canetons, et l'intrus en dernier ----------
const ECART = [0, .74, .54, .54, .54, .54, .62];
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

// ---------- Mise en scène ----------
/** @param {{ emotes, son, prevenir, une: (cle: string, faire: () => void) => void }} o */
export function creerVisiteurs({ emotes, son, prevenir, une }) {
  const caneton = creerCanard(), soucoupe = creerSoucoupe(caneton), pince = creerPince();
  const boule = creerBoule(), nuit = creerNuit(), famille = creerFamille(caneton);
  const objets = [soucoupe, pince, boule, nuit, famille];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), HAUT = new THREE.Vector3(0, 1, 0), FACE = new THREE.Vector3(0, 0, 1);
  let defile = null, departs = []; // les canards en chemin ; ceux qui filent

  // Le point de l'image (de -1 à 1) ramené dans la pièce, à la profondeur z
  const vise = (camera, nx, ny, z) => {
    camera.updateMatrixWorld();
    v.set(nx, ny, .5).unproject(camera).sub(camera.position);
    return v.multiplyScalar((z - camera.position.z) / v.z).add(camera.position);
  };
  const largeur = (camera, z) => vise(camera, 1, 0, z).x - vise(camera, -1, 0, z).x;
  // Les canards passent tout contre l'écran, les pattes juste au-dessus de la barre des jauges (58 px, posée par l'app)
  const bord = camera => -1 + 2 * 66 / (camera.view?.fullHeight ?? 900);
  const pres = (camera, floorY) => {
    camera.updateMatrixWorld();
    v.set(0, bord(camera), .5).unproject(camera).sub(camera.position);
    return camera.position.z + v.z * (floorY - camera.position.y) / v.y + 1.3;
  };
  const boucle = (act, cle, id, o) => une(cle, () => { (act.boucles ??= {})[cle] = son(id, { ...o, loop: true }); });
  const tais = (act, cle) => { act.boucles?.[cle]?.stop(); };
  // Tenu par son milieu : un point de l'espace, son cap, puis une inclinaison face à nous
  function tiens(pet, haut, x, y, z, { tour = 0, roule = 0, taille = 1 } = {}) {
    pet.scale.multiplyScalar(taille);
    pet.quaternion.premultiply(q.setFromAxisAngle(HAUT, tour)).premultiply(q.setFromAxisAngle(FACE, roule));
    pet.position.set(x, y, z).sub(n.set(0, haut * taille / 2, 0).applyQuaternion(pet.quaternion));
  }

  const PREPARE = {
    ovni({ pet, camera, floorY, haut }) {
      const l = largeur(camera, pet.position.z), r = Math.min(1.25, l * .3, haut * 1.1);
      return { r, y: clamp(vise(camera, 0, .66, pet.position.z).y, floorY + haut * 1.35, floorY + haut + 2.4), cote: Math.random() < .5 ? 1 : -1, large: l };
    },
    pince: ({ pet, camera, haut }) => ({ top: vise(camera, 0, 1, pet.position.z).y, k: haut * .8, cote: Math.random() < .5 ? 1 : -1 }),
    canards({ camera, floorY }) { // tout contre l'écran, devant tous les meubles
      const demi = largeur(camera, pres(camera, floorY)) / 2 + .75;
      return { demi, s: Math.random() < .5 ? 1 : -1, stop: milieuDe(demi), duree: dureeFile(demi) + 3 };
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
      if (e > PINCE.tombe + .2) une("sonne", () => emotes.show("dizzy", 2.9));
      if (e > PINCE.tombe + 3.3) une("pfff", () => emotes.show("huff", 1.2));
      const choc = entre(e, PINCE.tombe, PINCE.tombe + .1) * (1 - doux(entre(e, PINCE.tombe + .15, PINCE.tombe + .5)));
      const T = PINCE, s = secousse(e), h = hein(e, 1, 1.2);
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
      const la = headingTo(pet.position.x, pet.position.z, x, pres(camera, floorY)), aNous = Math.max(temoin(e, vu + 1.15, vu + 1.95), e > fuit ? 1 : 0); // « tu vois ce que je vois ? »
      const cap = la + shortestAngle(la, nous) * aNous;
      return { want: nous + shortestAngle(nous, cap) * (e < fuit ? .35 : 0), tete: cap, ...hein(e, vu, fuit - vu + 1.4), vif: e > vu ? 14 : 6,
        pitch: (e > vu && e < fuit ? .22 : .12) * (1 - aNous), penche: (e > vu + .7 && e < fuit ? .5 * (1 - aNous) : e > fuit + .6 ? -.4 : 0) * act.s };
    },
    disco(e, { capCamera }, act) {
      const T = DISCO, danse = e > T.danse && e < T.stop, temps = (e - T.danse) * 2; // 120 à la minute
      if (e > T.bas) une("disco", () => { act.boucles = { disco: son("disco") }; });
      if (e > T.stop) une("stop", () => { tais(act, "disco"); son("scratch"); });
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
      soucoupe.rotation.set(0, 0, .05 * Math.sin(e * 2.3) - (p.x - x) * .12 + (e > T.avale && e < T.file ? .12 * Math.sin(e * 24) : 0));
      soucoupe.scale.setScalar(r);
      const { rayon, tourne, sol } = soucoupe.userData;
      tourne.rotation.y = e * 2.2;
      const allume = Math.max(doux(entre(e, T.arrive + .1, T.rayon + .2)) * (1 - entre(e, T.avale, T.avale + .2)),
        entre(e, T.dessus, T.dessus + .3) * (1 - entre(e, T.rend, T.rend + .2)), entre(e, T.reprend, T.reprend + .2) * (1 - entre(e, T.pose, T.pose + .2)));
      rayon.visible = sol.visible = allume > .01;
      rayon.scale.y = sol.position.y = (floorY + .03 - soucoupe.position.y) / r; // jusqu'au sol, quelle que soit sa taille
      rayon.scale.y *= -1;
      rayon.material.opacity = .7 * allume * (.93 + .07 * Math.sin(e * 9));
      sol.material.opacity = .3 * allume;
      // Lui
      const bas = floorY + haut / 2, dedans = act.y - r * .1;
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
      const T = PINCE, { x, z } = pet.position, { k, top, cote } = act, repos = top - k * .4, prise = floorY + haut + k * .2;
      const ecart = viseur(e), s = secousse(e), va = s * Math.sin(e * 25); // va : la secousse, de gauche à droite
      const leve = Math.min(top - prise - k * .1, haut * .95);
      const monte = Math.max(.25 * haut, leve) * doux(entre(e, T.monte, T.haut));
      let y = melange(top + k * 1.4, repos, doux(entre(e, .3, .9)));
      y = melange(y, prise, doux(entre(e, T.vise, T.descend)));
      if (e > T.monte) y = prise + monte;
      if (e > T.part) y += (top + k * 1.6 - prise - monte) * doux(entre(e, T.part, T.part + 1));
      const balance = e > T.monte && e < T.part ? .13 * Math.sin((e - T.monte) * 4.2) * entre(e, T.monte, T.monte + .4) : 0;
      pince.visible = e > .3 && e < T.part + 1;
      pince.position.set(x + cote * ecart * k * 1.1 + va * .2 * haut, y + s * .06 * haut * Math.sin(e * 37), z);
      pince.rotation.set(0, .5, .22 * va);
      pince.scale.setScalar(k);
      const ouvre = .16 + .5 * Math.max(doux(entre(e, 2.5, 2.8)) * (1 - doux(entre(e, T.descend, T.ferme))), entre(e, T.lache - .08, T.lache + .04) * (1 - doux(entre(e, T.part, T.part + .6))));
      for (const d of pince.userData.doigts) d.rotation.x = -ouvre;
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

  // Les canards en chemin, et les visiteurs interrompus qui filent
  function passe(t, camera) {
    if (defile) {
      const e = t - defile.t0, l = file(e, defile.demi);
      if (e > dureeFile(defile.demi) + .3) { famille.visible = false; defile.son?.stop(.3); defile = null; }
      else {
        famille.visible = true;
        const z = pres(camera, defile.sol);
        famille.position.set(camera.position.x, vise(camera, 0, bord(camera), z).y, z); // même si la vue bouge
        famille.children.forEach((c, i) => {
          const { x, arret, court } = l[i], f = e * (court ? 26 : i ? 15 : 9) + i * 1.9, regarde = arret ? doux(entre(e, defile.stop, defile.stop + .3)) : 0;
          const { corps, pattes } = c.userData;
          c.position.x = defile.s * x;
          c.rotation.y = defile.s * Math.PI / 2 * (1 - regarde) + regarde * Math.PI * (e > defile.stop + 1.2 ? .03 : .97) * defile.s; // vers l'animal, puis vers nous
          corps.rotation.z = arret ? 0 : (i ? .13 : .08) * Math.sin(f);
          corps.position.y = arret ? 0 : .02 * Math.abs(Math.sin(f));
          pattes.forEach((p, j) => { p.rotation.x = arret ? 0 : .7 * Math.sin(f + j * Math.PI); });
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
    get actif() { return Boolean(defile || departs.length); },
    /** Un nouveau spectacle commence : plus rien ne traîne du précédent. */
    commence() { for (const d of departs) d.obj.visible = false; departs = []; },
    /** Il n'est pas là : le toucher ne peut pas le ramener d'un coup. */
    sourd: (act, e) => act.nom === "ovni" && e > OVNI.avale - .4 && e < OVNI.rend,
    fin(act) {
      for (const b of Object.values(act.boucles ?? {})) b?.stop();
      soucoupe.userData.rayon.visible = soucoupe.userData.sol.visible = false;
      for (const [obj, sens] of [[soucoupe, 1], [pince, 1], [boule, 1], [nuit, 0]]) if (obj.visible) departs.push({ obj, sens, force: nuit.material.uniforms.force.value });
    },
  };
}

// ---------- Les modèles ----------
const mat = (color, roughness = .7, plus = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...plus });
const ENCRE = 0x2b2622;
const pose = (geo, m, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz);
  return o;
};
const ombres = g => { g.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; }); return g; };
const rond = new THREE.SphereGeometry(1, 28, 20);
function toile(w, h, dessine) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  dessine(c.getContext("2d"), c);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Deux pattes palmées au bout de leur tige
function pattesPalmees(haut, ecart, m) {
  return [-1, 1].map(s => {
    const p = new THREE.Group();
    p.position.set(s * ecart, haut, 0);
    p.add(pose(new THREE.CylinderGeometry(.018, .022, haut, 10), m, [0, -haut / 2, 0]), pose(rond, m, [0, -haut + .012, .045], [.05, .014, .075]));
    return p;
  });
}
function creature(corps, pattes) {
  const g = new THREE.Group(), c = new THREE.Group();
  c.add(...corps); g.add(c, ...pattes);
  return Object.assign(ombres(g), { userData: { corps: c, pattes } });
}

// Un canard, regardant vers +z : caneton jaune, ou sa mère, blanche
function creerCanard(mere = false) {
  const plume = mat(mere ? 0xf7f2e6 : 0xf8cf4a, .92), aile = mat(mere ? 0xe9e1cf : 0xefbb35, .92), bec = mat(0xee8a2c, .5), encre = mat(ENCRE, .25), blanc = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const k = mere ? 1.75 : 1, cou = mere ? .1 : 0, tete = [0, .44 + cou, .13 + cou * .3], r = mere ? .098 : .118; // proportions d'un petit : grosse tête
  const corps = [
    pose(rond, plume, [0, .235, 0], [.15, .135, .195]), pose(rond, plume, [0, .285, .09], [.115, .12, .11]),
    pose(new THREE.CapsuleGeometry(.068, .1 + cou, 6, 18), plume, [0, .36 + cou * .5, .115], [1, 1, 1], [.12, 0, 0]),
    pose(rond, plume, tete, [r, r * .97, r * 1.02]),
    pose(new THREE.ConeGeometry(.075, .16, 18), plume, [0, .29, -.19], [1, 1, .6], [-1.0, 0, 0]),
    pose(rond, bec, [0, tete[1] - .022, tete[2] + r + .024], [.05, .017, .068]), pose(rond, bec, [0, tete[1] - .04, tete[2] + r + .012], [.04, .012, .05]),
  ];
  for (const s of [-1, 1]) corps.push(
    pose(rond, aile, [s * .135, .25, -.03], [.035, .085, .135], [.25, s * -.12, 0]),
    pose(rond, encre, [s * r * .74, tete[1] + .025, tete[2] + r * .62], [.017, .021, .017]),
    pose(rond, blanc, [s * r * .79, tete[1] + .033, tete[2] + r * .72], [.0055, .0055, .0055]));
  const g = creature(corps, pattesPalmees(.12, .062, bec));
  g.scale.setScalar(k);
  return g;
}

// L'intrus : un ananas au faux bec de carton, tenu par une ficelle. Personne ne remarquera rien.
function creerIntrus() {
  const peau = mat(0xe9a92f, .8), pique = mat(0xa8661f, .85), feuille = mat(0x4f8f45, .75, { side: THREE.DoubleSide }), carton = mat(0xf08c2e, .9), encre = mat(ENCRE, .25), ficelle = mat(0xf4ead6, .9), blanc = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const r = .158, h = .2, cy = .32, corps = [pose(rond, peau, [0, cy, 0], [r, h, r])];
  const ecaille = new THREE.ConeGeometry(.021, .03, 4), N = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0);
  const points = [];
  for (let l = 0; l < 8; l++) for (let i = 0; i < 12; i++) {
    const a = (i + l % 2 / 2) / 12 * Math.PI * 2, b = -1.12 + l * .32;
    N.set(Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a));
    if (N.z > .72 && Math.abs(N.y) < .55) continue; // le visage
    points.push(N.clone());
  }
  const peaux = new THREE.InstancedMesh(ecaille, pique, points.length);
  points.forEach((p, i) => peaux.setMatrixAt(i, M.compose(new THREE.Vector3(p.x * r, cy + p.y * h, p.z * r), Q.setFromUnitVectors(U, p), new THREE.Vector3(1, 1, 1))));
  corps.push(peaux);
  for (let i = 0; i < 16; i++) { // le toupet
    const a = i * 2.4, k = i / 16, penche = .95 - k * .8;
    const f = pose(new THREE.ConeGeometry(.026, .2 + .07 * k, 6), feuille, [Math.sin(a) * .035 * (1 - k), cy + h + .06 + .03 * k, Math.cos(a) * .035 * (1 - k)], [1, 1, .4]);
    f.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), penche).multiply(Q.setFromAxisAngle(U, a));
    corps.push(f);
  }
  // Le bec, un peu de travers
  corps.push(pose(rond, carton, [.006, cy + .015, r + .035], [.062, .021, .08], [0, .1, .16]), pose(rond, carton, [.004, cy - .012, r + .022], [.05, .014, .058], [.16, .1, .16]),
    pose(new THREE.TorusGeometry(r * 1.015, .0055, 8, 48), ficelle, [0, cy + .015, 0], [1, 1, 1], [Math.PI / 2, .05, 0]));
  for (const s of [-1, 1]) corps.push(pose(rond, blanc, [s * .055, cy + .085, r * .83], [.034, .038, .02]), pose(rond, encre, [s * .053, cy + .083, r * .83 + .017], [.015, .017, .009]));
  return creature(corps, pattesPalmees(.13, .06, carton));
}

function creerFamille(caneton) { // pas d'ombre portée : ils passent tout contre l'objectif, loin au-dessus du sol
  const g = new THREE.Group();
  const petit = k => { // même géométrie, ses propres pattes
    const c = new THREE.Group(), corps = caneton.userData.corps.clone(), pattes = caneton.userData.pattes.map(p => p.clone());
    c.add(corps, ...pattes); c.scale.setScalar(k);
    c.userData = { corps, pattes };
    return c;
  };
  g.add(creerCanard(true), petit(1), petit(.92), petit(1.03), petit(.95), petit(.88), creerIntrus());
  g.traverse(o => { o.castShadow = false; });
  g.visible = false;
  return g;
}

// La soucoupe (rayon 1) ; aux commandes, un caneton, très concentré
function creerSoucoupe(caneton) {
  const creme = mat(0xf4ead2, .38, { metalness: .15 }), bleu = mat(0x2f8f97, .4, { metalness: .2 }), tomate = mat(0xd9472f, .45);
  const g = new THREE.Group(), tourne = new THREE.Group();
  const coque = [[0, -.2], [.34, -.2], [.42, -.17], [.72, -.08], [.95, .0], [1, .045], [.95, .085], [.7, .16], [.46, .225], [.4, .24]].map(p => new THREE.Vector2(...p));
  g.add(pose(new THREE.LatheGeometry(new THREE.SplineCurve(coque).getPoints(40), 56), creme), pose(new THREE.TorusGeometry(.985, .045, 14, 64), bleu, [0, .045, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
    pose(new THREE.TorusGeometry(.41, .03, 12, 48), tomate, [0, .235, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pose(new THREE.CylinderGeometry(.33, .27, .07, 36), bleu, [0, -.22, 0]));
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    tourne.add(pose(rond, new THREE.MeshBasicMaterial({ color: [0xffd65c, 0xff7d5c, 0x8fe3d2][i % 3] }), [Math.cos(a) * .76, -.075, Math.sin(a) * .76], [.05, .035, .05]));
  }
  g.add(tourne);
  const pilote = new THREE.Group();
  pilote.add(caneton.userData.corps.clone());
  pilote.position.set(0, .06, 0); pilote.scale.setScalar(.92);
  const verre = pose(new THREE.SphereGeometry(.41, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9f2f4, roughness: .08, transparent: true, opacity: .3, depthWrite: false }), [0, .235, 0], [1, .98, 1]);
  const reflet = pose(rond, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthWrite: false }), [-.17, .52, .27], [.035, .075, .02], [0, 0, -.6]);
  g.add(pilote, verre, reflet);
  // Le rayon : un cône de lumière qui s'évase, plus doux vers le bas (longueur 1, réglée à chaque image)
  const degrade = toile(4, 128, c => { const d = c.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, "#fff8cf"); d.addColorStop(.6, "#a89f6c"); d.addColorStop(1, "#4b4a34"); c.fillStyle = d; c.fillRect(0, 0, 4, 128); });
  const lueur = plus => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...plus });
  const cone = new THREE.CylinderGeometry(.27, .82, 1, 48, 1, true).translate(0, -.5, 0), rayon = new THREE.Mesh(cone, lueur({ map: degrade, side: THREE.BackSide })); // le fond du cône seulement : lui reste net devant la lumière
  const halo = toile(128, 128, c => { const d = c.createRadialGradient(64, 64, 8, 64, 64, 63); d.addColorStop(0, "#fff3b5"); d.addColorStop(.75, "#c9bd7a"); d.addColorStop(1, "#000"); c.fillStyle = d; c.fillRect(0, 0, 128, 128); });
  const sol = pose(new THREE.CircleGeometry(.95, 48), lueur({ map: halo }), [0, -1, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  rayon.renderOrder = sol.renderOrder = 12;
  g.add(rayon, sol);
  ombres(g);
  g.visible = false;
  g.userData = { rayon, sol, tourne };
  return g;
}

// La pince de fête foraine (origine : le moyeu ; les doigts descendent d'environ .75)
function creerPince() {
  const acier = mat(0xc3cbd0, .32, { metalness: .55 }), tomate = mat(0xd9472f, .42), jaune = mat(0xf2b53c, .45), encre = mat(ENCRE, .5);
  const g = new THREE.Group(), doigts = [];
  g.add(pose(new THREE.CylinderGeometry(.022, .022, 9, 10), encre, [0, 4.7, 0]), pose(new THREE.CylinderGeometry(.13, .2, .24, 32), tomate, [0, .16, 0]), pose(new THREE.TorusGeometry(.2, .03, 12, 36), jaune, [0, .05, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
    pose(rond, acier, [0, 0, 0], [.17, .1, .17]), pose(rond, jaune, [0, .29, 0], [.08, .06, .08]));
  const courbe = new THREE.CatmullRomCurve3([[0, 0, 0], [0, -.05, .24], [0, -.26, .4], [0, -.52, .37], [0, -.72, .2]].map(p => new THREE.Vector3(...p)));
  const tube = new THREE.TubeGeometry(courbe, 28, .036, 10);
  for (let i = 0; i < 4; i++) {
    const axe = new THREE.Group(), d = new THREE.Group();
    axe.rotation.y = i * Math.PI / 2;
    d.position.set(0, 0, .13);
    d.add(new THREE.Mesh(tube, acier), pose(rond, tomate, [0, -.72, .19], [.05, .05, .05]), pose(rond, jaune, [0, -.03, .02], [.055, .055, .055]));
    axe.add(d); g.add(axe); doigts.push(d);
  }
  ombres(g);
  g.visible = false;
  g.userData = { doigts };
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
