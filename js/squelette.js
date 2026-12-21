// ============================================================
//  Mouvements des compagnons (js/compagnons.js), articulés dans Blender (tools/compagnons_blender.py).
//  Même commande que js/rig.js : pose({ lie, sit, sleep, walk, phase, headYaw, headPitch, headRoll, breath, tail }),
//  donc promenades, repas, siestes, jouets, urgences, farces et duels les animent sans les connaître.
//  En plus, tout seuls : clignements, oreilles qui frémissent ; joie (caresse : yeux fermés), triste (yeux mi-clos).
//  Les os sont parallèles aux axes : x = hocher (+ : vers le bas / l'arrière pour une patte), y = tourner, z = pencher.
// ============================================================
import * as THREE from "three";
import { COMPAGNONS } from "./compagnons.js";
import { ROLL } from "./rig.js";
import { matieres, pelage } from "./pelage.js";

const { sin, cos, max, min, abs, PI } = Math;
const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FERME = 2.6;  // angle d'une paupière fermée (même valeur que dans Blender)
const COTES = [["G", 1], ["D", -1]];

// Réglages par famille : assis = bascule du corps, pli = pattes repliées,
// tete / dort : ampleur du hochement et tête posée en dormant ; queue : [abaissée couché, enroulée]
const REGLAGES = {
  chat:   { assis: .5, pli: 1.35, tete: .8, dort: [.42, -.45], queue: [-1.0, .75], oreille: .3 },
  renard: { assis: .36, pli: 1.3, tete: .7, dort: [.2, -.4], queue: [-.45, .55], oreille: .3 },
  alpaga: { assis: .3, pli: 1.2, tete: .7, dort: [.32, -.4], queue: [0, .2], oreille: .4 },
  agneau: { tete: .5, dort: [.16, -.25], queue: [0, 0], oreille: .3, penche: .2 },
  canard: { tete: .8, dort: [.3, -.75], queue: [0, 0] },
};

// Une patte pendant le pas : appui (elle recule au sol), puis elle se lève et revient devant
function pas(cycle) {
  const u = cycle - Math.floor(cycle);
  if (u < .6) return [-1 + 2 * u / .6, 0];
  const k = (u - .6) / .4;
  return [1 - 2 * smooth(0, 1, k), sin(PI * k)];
}

/** Le squelette d'un compagnon posé par placeModel, ou null si ce modèle n'en est pas un. */
export function squelette(group, look) {
  const c = COMPAGNONS[look];
  const peaux = [];
  group.traverse(o => { if (o.isSkinnedMesh) peaux.push(o); });
  if (!c || !peaux.length) return null;
  const R = REGLAGES[c.famille];
  const os = {}, repos = {};
  for (const b of peaux[0].skeleton.bones) { os[b.name] = b; repos[b.name] = b.position.clone(); }
  for (const p of peaux) p.frustumCulled = false; // couché ou assis, il sort de sa boîte d'origine
  const model = group.children[0];
  const echelle = model.scale.y;                   // unités du modèle -> pièce
  const H = c.tall / echelle;                      // hauteur du modèle, dans ses unités
  matieres(peaux, c.teinte);
  pelage(peaux.find(p => p.material.name === "Corps"), H, c.meches);
  // Le chat a deux corps : assis (la sculpture d'origine, au repos) et debout (pour marcher et se coucher)
  const assis = peaux.filter(p => p.material.name === "Assis"), debout = peaux.filter(p => /^(Debout|Pelage)$/.test(p.material.name));
  let pose_assise = false, change = -1;
  function choisisCorps(p, couche) {
    if (!assis.length) return false;
    const vouluAssis = p.walk < (pose_assise ? .3 : .12) && couche < .06;
    if (vouluAssis !== pose_assise) { pose_assise = vouluAssis; change = p.t; }
    for (const m of assis) m.visible = pose_assise;
    for (const m of debout) m.visible = !pose_assise;
    // Un petit tassement cache le passage de l'un à l'autre
    const k = (p.t - change) / .22;
    os.racine.scale.y = k >= 0 && k < 1 ? 1 - .1 * sin(PI * k) : 1;
    return pose_assise;
  }
  const tourne = (nom, x = 0, y = 0, z = 0) => os[nom]?.rotation.set(x, y, z);
  const monte = (nom, y) => { if (os[nom]) os[nom].position.y = repos[nom].y + y; };

  // Cadence : la longueur du pas suit celle des pattes, elles ne glissent pas trop au sol
  const patte = (os.patte_ar_G ? repos.racine.y + repos.bassin.y + repos.patte_ar_G.y : 0) * echelle;
  const cadence = c.corps === "quatre" ? min(1.15, max(.6, .57 * .6 / (2 * patte * sin(.45)))) : 1;

  let allonge = 0; // pattes avant plus longues, assis (ajusteAssis)

  // ----- Les corps : p = commande, haut = 1 debout, 0 couché ; renvoie ce que la tête doit compenser -----
  const corps = {
    quatre(p, { couche, haut, f }) {
      const bascule = -R.assis * p.sit * haut, sway = sin(f) * p.walk * haut * .05;
      tourne("racine", bascule, 0, .08 * p.sleep);
      tourne("bassin", 0, .28 * p.sleep + sway, sway * .8);
      tourne("poitrine", 0, -sway, -sway * .8);
      for (const [k, s] of COTES) for (const av of [true, false]) {
        const [a, leve] = pas(f / (2 * PI) + (av === (s > 0) ? .5 : 0));
        const nom = `${av ? "av" : "ar"}_${k}`, pli = av ? R.pli * couche : R.pli * max(couche, p.sit);
        const marche = .45 * a * p.walk * haut;
        tourne("patte_" + nom, marche - .22 * leve * p.walk * haut - pli - bascule * (av ? 1 : .6), 0, av ? 0 : s * .18 * p.sit * haut);
        tourne("genou_" + nom, .75 * leve * p.walk * haut + (av ? .25 * couche : .35 * max(couche, p.sit)));
        if (av) os["patte_" + nom].scale.y = 1 + allonge * p.sit * haut;
      }
      return -bascule * .85;
    },
    debout(p, { couche, haut, f }) {          // l'agneau, sculpté assis, avance par petits bonds
      const bond = abs(sin(f / 2)) * min(1, p.walk) * haut, elan = cos(f / 2) * sin(f / 2) * p.walk * haut;
      const penche = (R.penche ?? .42) * couche + max(0, p.headPitch) * .35 * haut + .1 * p.walk * haut;
      tourne("racine", penche - .3 * elan, 0, .06 * p.sleep);
      tourne("poitrine", -.08 * p.sit * haut);
      for (const [k, s] of COTES) {
        tourne("patte_ar_" + k, -penche + .5 * elan);
        tourne("patte_av_" + k, -.25 * bond - .35 * couche + .06 * sin(1.7 * p.t + s), 0, s * .12 * bond);
      }
      corps.saut = .075 * H * bond;
      return -penche * .55;
    },
    oiseau(p, { couche, haut, f }) {          // il se dandine, les ailes battent quand il est content
      const penche = max(0, p.headPitch) * .55 * haut + .06 * p.walk;
      tourne("racine", penche, .1 * sin(f) * p.walk * haut, .13 * sin(f) * p.walk * haut);
      tourne("bassin", .05 * sin(2 * f) * p.walk);
      const aile = .1 * p.walk * (1 + sin(2 * f)) + p.joie * (.35 + .3 * sin(16 * p.t)) + .25 * max(0, p.walk - .75);
      for (const [k, s] of COTES) {
        const [a, leve] = pas(f / (2 * PI) + (s > 0 ? .5 : 0));
        tourne("patte_ar_" + k, .5 * a * p.walk * haut - penche, 0, -.13 * sin(f) * p.walk * haut);
        monte("patte_ar_" + k, .03 * H * leve * p.walk * haut + .055 * H * max(couche, p.sit));
        tourne("patte_av_" + k, 0, 0, s * aile);
      }
      return -penche * .4;
    },
  };

  // ----- Vie propre : clignements, oreilles, queue qui suit avec un peu de retard -----
  let avant = 0, joie = 0, triste = 0, clin = 1 + 3 * Math.random(), tic = 2 + 4 * Math.random(), coteTic = 0, retard = 0;
  const vif = !(typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);

  function applique(p, sol) {
    const couche = max(p.lie, p.sleep);
    if (choisisCorps(p, couche)) { p = { ...p, sit: 0, walk: 0 }; }
    const haut = 1 - couche, f = p.phase * cadence;
    corps.saut = 0;
    const compense = corps[c.corps](p, { couche, haut, f });
    os.racine.position.y = repos.racine.y + corps.saut + sol;
    if (os.poitrine) os.poitrine.scale.x = 1 + p.breath;
    const [baisse, tourneTete] = R.dort, eveil = 1 - p.sleep;
    tourne("tete", compense + p.headPitch * R.tete * eveil + baisse * p.sleep + .1 * couche * eveil - .1 * p.joie * haut,
      p.headYaw * eveil + tourneTete * p.sleep, p.headRoll * haut + .1 * p.joie * sin(5 * p.t) * haut);
    // Queue : chaque segment suit le précédent
    const [tombe, enroule] = R.queue;
    tourne("queue1", tombe * couche, p.tail * .55 * eveil + enroule * p.sleep);
    tourne("queue_a1", 0, p.tail * .4);
    tourne("queue_a2", 0, p.suite * .5);
    tourne("queue2", tombe * .3 * couche, p.suite * .6 * eveil + enroule * p.sleep);
    tourne("queue3", 0, p.suite * .5 * eveil + enroule * p.sleep);
    // Oreilles : en arrière quand il dort, est caressé ou triste ; elles rebondissent en marchant
    if (R.oreille) COTES.forEach(([k, s], i) => tourne("oreille_" + k,
      -R.oreille * (max(p.sleep, .7 * p.joie, .8 * p.triste)) - R.oreille * .45 * p.walk * haut * sin(2 * f - .9), 0,
      -s * R.oreille * (.55 * max(p.joie, p.triste) + .8 * (coteTic === i ? p.tic : 0))));
    const ferme = max(p.clin, smooth(.35, .85, p.sleep), .97 * p.joie, .36 * p.triste);
    tourne("paupiere_G", FERME * ferme);
    tourne("paupiere_D", FERME * ferme);
  }

  // ----- Le sol : on mesure une fois chaque attitude, pour qu'il pose toujours au sol, ni dedans ni au-dessus -----
  const neutre = { lie: 0, sit: 0, sleep: 0, walk: 0, phase: 0, headYaw: 0, headPitch: 0, headRoll: 0, breath: 0, tail: 0, suite: 0, joie: 0, triste: 0, clin: 0, tic: 0, t: 0 };
  function mesure(p, roll = 0, un = 2, zone = null) {
    applique({ ...neutre, ...p }, 0);
    group.updateMatrixWorld(true);
    const inverse = new THREE.Matrix4().copy(group.matrixWorld).invert().premultiply(new THREE.Matrix4().makeRotationZ(roll));
    const v = new THREE.Vector3(), box = new THREE.Box3();
    for (const peau of peaux) {
      if (!peau.visible || /Paupiere|Trait/.test(peau.material.name)) continue;
      const m = new THREE.Matrix4().multiplyMatrices(inverse, peau.matrixWorld), pos = peau.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += un) {
        if (zone && (pos.getZ(i) > repos.racine.z) !== (zone === "avant")) continue;
        box.expandByPoint(peau.applyBoneTransform(i, v.fromBufferAttribute(pos, i)).applyMatrix4(m));
      }
    }
    return box;
  }
  // Assis : l'arrière-train et les pattes avant touchent le sol en même temps
  function ajusteAssis() {
    let a = -.5, b = 1.5;
    for (let i = 0; i < 7; i++) {
      allonge = (a + b) / 2;
      if (mesure({ sit: 1 }, 0, 6, "avant").min.y > mesure({ sit: 1 }, 0, 6, "arriere").min.y) a = allonge; else b = allonge;
    }
    return allonge;
  }
  const cache = peaux[0].geometry.userData;
  allonge = cache.allonge ??= c.corps === "quatre" ? ajusteAssis() : 0;
  if (!cache.sols) {
    const bas = p => -mesure(p).min.y / echelle;
    cache.sols = { sit: bas({ sit: 1 }), lie: bas({ lie: 1 }), sleep: bas({ lie: 1, sleep: 1 }) };
    const boule = mesure({ lie: 1, sleep: 1 });
    cache.boule = { w: boule.max.x - boule.min.x, h: boule.max.y - boule.min.y, back: -boule.min.z, front: boule.max.z };
    cache.flanc = max(0, -mesure({}, ROLL).min.y);
  }
  const { sols, boule, flanc } = cache;
  applique(neutre, 0);

  function pose({ lie = 0, sit = 0, sleep = 0, walk = 0, phase = 0, headYaw = 0, headPitch = 0, headRoll = 0, breath = 0, tail = 0, joie: content = 0, triste: peine = 0 }) {
    const t = performance.now() / 1000, dt = min(.1, max(0, t - avant));
    avant = t;
    joie += (content - joie) * min(1, 7 * dt);
    triste += (peine - triste) * min(1, 3 * dt);
    retard += (tail - retard) * min(1, 9 * dt);
    if (t > clin + .2) clin = t + (Math.random() < .2 ? .12 : 2 + 3.5 * Math.random());
    if (t > tic + .5) { tic = t + 2 + 5 * Math.random(); coteTic = Math.random() < .5 ? 0 : 1; }
    const couche = max(lie, sleep);
    const etendu = couche > 0 ? sols.lie + (sols.sleep - sols.lie) * min(1, sleep / couche) : 0;
    applique({ lie, sit, sleep, walk, phase, headYaw, headPitch, headRoll, breath, tail, suite: retard, joie, triste, t,
      clin: vif && t > clin ? sin(PI * min(1, (t - clin) / .2)) : 0,
      tic: vif && t > tic ? sin(4 * PI * min(1, (t - tic) / .5)) * (1 - min(1, (t - tic) / .5)) : 0,
    }, couche * etendu + (1 - couche) * sit * sols.sit);
  }

  return {
    pose,
    // Le sol des attitudes est déjà dans pose() : il ne reste que le roulis (« faire le mort »)
    lift: (_p, roll = 0) => flanc * min(1, abs(sin(roll)) / sin(ROLL)),
    curled: boule,
    head: os.tete,
  };
}
