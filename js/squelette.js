// ============================================================
//  Mouvements des compagnons (js/compagnons.js), articulés dans Blender (tools/compagnons_blender.py).
//  Même commande que js/rig.js : pose({ lie, sit, sleep, walk, phase, headYaw, headPitch, headRoll, breath, tail }),
//  donc promenades, repas, siestes, jouets, urgences, farces et duels les animent sans les connaître.
//  En plus, tout seuls : clignements, oreilles qui frémissent ; joie (caresse : yeux fermés), triste (yeux mi-clos),
//  choc (« hein ?! » : yeux écarquillés, oreilles dressées, plus un clignement) ; cligne : paupières commandées (0 à 1).
//  Les os sont parallèles aux axes : x = hocher (+ : vers le bas / l'arrière pour une patte), y = tourner, z = pencher.
// ============================================================
import * as THREE from "three";
import { COMPAGNONS } from "./compagnons.js";
import { ROLL } from "./rig.js";
import { matieres, pelage } from "./pelage.js";
import { formeA } from "./croissance.js";

const { sin, cos, max, min, abs, PI } = Math;
const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FERME = 2.6;  // angle d'une paupière fermée (même valeur que dans Blender)
const COTES = [["G", 1], ["D", -1]];

// Réglages par famille : assis = bascule du corps, pli = pattes repliées,
// replie : pli des pattes couché (pli sinon) ; pain : couché, les pattes trop courtes pour se plier rentrent sous lui (part cachée), comme un pain de mie ;
// tete / dort : ampleur du hochement et tête posée en dormant ; queue : [abaissée couché, enroulée]
const REGLAGES = {
  chat:   { assis: .5, pli: 1.35, tete: .8, dort: [.42, -.45], queue: [-1.0, .75], oreille: .3 },
  renard: { assis: .36, pli: 1.3, replie: .12, pain: .3, tete: .7, dort: [.2, -.4], queue: [-.45, .55], oreille: .3 },
  alpaga: { assis: .3, pli: 1.2, pain: .5, tete: .7, dort: [.32, -.4], queue: [0, .2], oreille: .4, reflet: .55 },
  lemur:  { assis: .5, pli: 1.3, tete: .75, dort: [.4, -.4], queue: [-.7, .6], oreille: .25, triste: .24, choc: .2 },
  canard: { tete: .8, dort: [.3, -.75], queue: [0, 0] },
};

// ----- La démarche -----
// Une patte dans le cycle : appui (posée, elle recule exactement à la vitesse du corps : elle ne glisse pas), puis
// lever. Renvoie [place de l'avant (1) vers l'arrière (-1), hauteur de 0 à 1] ; ni la place ni la vitesse ne sautent.
export function pas(cycle, appui) {
  const u = cycle - Math.floor(cycle);
  if (u < appui) return [1 - 2 * u / appui, 0];
  const k = (u - appui) / (1 - appui), m = -2 * (1 - appui) / appui, k2 = k * k, k3 = k2 * k;
  return [-(2 * k3 - 3 * k2 + 1) + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) + (k3 - k2) * m, sin(PI * k) ** 2];
}
/** L'allure à une vitesse donnée (unités de la pièce par seconde, animal d'échelle 1) : pas par seconde, part d'appui, 0 marche -> 1 course. */
export function allure(v, oiseau = false) {
  const course = smooth(.8, 2.2, v);
  return { cadence: oiseau ? min(5, 1.6 + 1.5 * v) : min(2.5, 1 + .6 * v), appui: .64 - .2 * course, course };
}

// Les yeux n'ont pas d'os : une seconde forme, plus grande (et un peu plus en avant), où l'on glisse quand il est surpris
function ecarquille(oeil) {
  const g = oeil.geometry;
  if (!g.morphAttributes.position) {
    const p = g.attributes.position, d = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (const s of [-1, 1]) { // un œil de chaque côté, parfois dans la même pièce
      const b = new THREE.Box3();
      for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).x * s >= 0) b.expandByPoint(v);
      if (b.isEmpty()) continue;
      const c = b.getCenter(new THREE.Vector3()), demi = (b.max.x - b.min.x) / 2, k = Math.min(.24, Math.max(.1, .8 * (abs(c.x) - demi) / demi)); // sans qu'ils se touchent au milieu
      for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).x * s >= 0) v.sub(c).multiplyScalar(k).toArray(d, i * 3);
    }
    g.morphAttributes.position = [new THREE.BufferAttribute(d, 3)];
    g.morphTargetsRelative = true;
  }
  oeil.updateMorphTargets();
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
  const globes = peaux.filter(p => /^Yeux/.test(p.material.name));
  globes.forEach(ecarquille);
  const model = group.children[0];
  let echelle = model.scale.y;                   // unités du modèle -> pièce
  const H = c.tall / echelle;                      // hauteur du modèle, dans ses unités
  matieres(peaux, c.teinte, R.reflet);
  for (const p of peaux) p.userData.poils = p.geometry.attributes._poil && /^(Corps|Assis|Debout)$/.test(p.material.name) ? pelage(p, H, c.meches, peaux.some(q => q.material.name === "Assis") ? 7500 : 15000) : [];
  // Le chat et le lémur ont deux corps : assis (la sculpture d'origine, au repos) et debout (pour marcher et se coucher)
  const assis = peaux.filter(p => p.material.name === "Assis"), debout = peaux.filter(p => /^(Debout|Pelage)$/.test(p.material.name));
  let pose_assise = false, change = -1;
  function choisisCorps(p, couche) {
    if (!assis.length) return false;
    const vouluAssis = p.walk < (pose_assise ? .3 : .12) && couche < .06;
    if (vouluAssis !== pose_assise) { pose_assise = vouluAssis; change = p.t; }
    for (const m of assis) for (const x of [m, ...m.userData.poils]) x.visible = pose_assise;
    for (const m of debout) for (const x of [m, ...m.userData.poils]) x.visible = !pose_assise;
    if (forme && enPlace !== (pose_assise ? "assis" : "debout")) place(pose_assise ? "assis" : "debout"); // chaque corps a ses proportions
    // Un petit tassement cache le passage de l'un à l'autre
    const k = (p.t - change) / .22;
    os.racine.scale.y = k >= 0 && k < 1 ? 1 - .1 * sin(PI * k) : 1;
    return pose_assise;
  }
  /** Les vêtements (js/garderobe.js) : ceux du corps assis et du corps debout se montrent avec lui. */
  const nus = [assis.slice(), debout.slice()];
  function vetir(meshes) {
    [assis, debout].forEach((liste, i) => liste.splice(0, Infinity, ...nus[i], ...meshes.filter(m => m.material.name.includes(i ? "Debout" : "Assis"))));
    for (const m of assis) for (const x of [m, ...m.userData.poils]) x.visible = pose_assise;
    for (const m of debout) for (const x of [m, ...m.userData.poils]) x.visible = !pose_assise;
    if (forme) proportionne(); // les habits prennent la forme de son âge
  }
  const tourne = (nom, x = 0, y = 0, z = 0) => os[nom]?.rotation.set(x, y, z);

  // ----- Les pattes : le pied suit une trajectoire, la patte vise ce point et s'allonge ou se tasse un peu (pattes de peluche :
  // plier un genou enroulait la peau du renard et de l'alpaga) -----
  // Repère du modèle : y vers le haut, z vers l'avant. Un angle a (autour de x) vise (-cos a, -sin a) en (y, z).
  const angle = (y, z) => Math.atan2(-z, -y);
  const jambes = [];
  if (c.corps === "quatre") for (const [k, s] of COTES) for (const av of [true, false]) {
    const nom = `${av ? "av" : "ar"}_${k}`, tronc = av ? "poitrine" : "bassin", ph = repos["patte_" + nom], pg = repos["genou_" + nom];
    let bas = Infinity, z = 0, n = 0; const pts = [];
    for (const peau of peaux) {
      if (/^(Assis|Paupiere|Trait)/.test(peau.material.name)) continue;
      const { position: P, skinIndex: I, skinWeight: Q } = peau.geometry.attributes, g = peau.skeleton.bones.indexOf(os["genou_" + nom]);
      for (let i = 0; i < P.count; i++) for (let e = 0; e < 4; e++)
        if (I.getComponent(i, e) === g && Q.getComponent(i, e) > .5) { pts.push([P.getY(i), P.getZ(i)]); bas = min(bas, P.getY(i)); }
    }
    for (const [y, zz] of pts) if (y < bas + .02 * H) { z += zz; n++; }
    const hy = repos[tronc].y + ph.y, hz = repos[tronc].z + ph.z;       // hanche, depuis la racine
    const fy = bas - repos.racine.y, fz = z / n - repos.racine.z;       // pied au repos, depuis la racine
    jambes.push({ nom, s, av, hy, hz, fy, fz,
      // pas : arrière gauche, avant gauche, arrière droite, avant droite ; en course, les diagonales partent ensemble
      depart: (s > 0 ? 0 : .5) + (av ? .25 : 0) });
  }
  let grandes = 1; // pattes plus longues qu'à l'origine : couché ou assis, elles rentrent sous lui
  let L = jambes.length ? jambes.reduce((m, j) => m + j.hy - j.fy, 0) / 4 : .1 * H;  // longueur d'une patte

  // ----- L'âge : chaque os a sa taille (js/croissance.js) ; les articulations se déplacent avec l'os qui les porte -----
  // Les os eux-mêmes ne sont pas agrandis (leurs enfants hériteraient de l'échelle) : seule la peau l'est, dans boneInverses.
  const origine = Object.fromEntries(Object.entries(repos).map(([k, v]) => [k, v.clone()])), pieds = jambes.map(j => ({ ...j }));
  // Ce qu'on accroche à la tête (joues de la fièvre, jouet dans la gueule) grandit avec elle
  const tete = new THREE.Group(); os.tete.add(tete);
  const inverses = new WeakMap(), echelle0 = echelle, place0 = model.position.clone(), L0 = L;
  let forme = null, etats = null, enPlace = null;
  const rien = new THREE.Vector3(1, 1, 1);
  /** La taille de chaque os (D) et la place des articulations (R), pour le corps debout ou le corps assis. */
  function etat(estAssis) {
    const oiseau = c.corps === "oiseau", [px, py] = forme.patte, t = estAssis ? forme.assis : forme.tronc, D = {}, R = {};
    for (const nom in os) {
      const f = /^(tete|paupiere)/.test(nom) ? forme.tete : /^oreille/.test(nom) ? forme.tete * forme.oreille : /^queue/.test(nom) ? forme.queue
        : oiseau && /^patte/.test(nom) ? (/_av_/.test(nom) ? forme.aile : forme.pied) : 0;
      D[nom] = new THREE.Vector3(...(f ? [f, f, f] : /^(patte|genou)/.test(nom) ? [px, py, px] : t));
    }
    for (const nom in os) R[nom] = origine[nom].clone().multiply(D[os[nom].parent?.name] ?? rien);
    R.tete.multiply(new THREE.Vector3(1, ...(estAssis ? forme.couAssis : forme.cou)));
    let pose = null;
    if (oiseau) {                       // il est posé sur ses pieds
      const cheville = origine.racine.y + origine.patte_ar_G.y;
      R.racine.y = cheville * forme.pied - R.patte_ar_G.y;
    } else if (estAssis) R.racine.y = origine.racine.y * t[1]; // le dessous du corps assis reste au sol
    else {                              // les quatre pieds au même niveau : chaque patte prend la longueur qu'il lui faut
      const hanche = pieds.map(j => { const h = R[j.av ? "poitrine" : "bassin"], p = R["patte_" + j.nom]; return [h.y + p.y, h.z + p.z]; });
      const sol = pieds.reduce((m, j, i) => m + hanche[i][0] + py * (j.fy - j.hy), 0) / 4;
      pose = pieds.map((j, i) => {
        const [hy, hz] = hanche[i], k = (sol - hy) / (j.fy - j.hy);
        D["patte_" + j.nom].y = D["genou_" + j.nom].y = k;
        R["genou_" + j.nom].y = origine["genou_" + j.nom].y * k;
        return { hy, hz, fy: sol, fz: hz + px * (j.fz - j.hz) };
      });
      R.racine.y = origine.racine.y + pieds.reduce((m, j) => m + j.fy, 0) / 4 - sol;
    }
    return { D, R, pose };
  }
  /** Les articulations et la peau du corps qu'on voit (le chat et le lémur en ont deux). */
  function place(quoi) {
    const { R, pose } = etats[enPlace = quoi];
    for (const nom in os) { repos[nom].copy(R[nom]); os[nom].position.copy(R[nom]); }
    pose?.forEach((x, i) => Object.assign(jambes[i], x));
    for (const [sk, mats] of etats.peaux) sk.boneInverses = mats[quoi];
    tete.scale.setScalar(forme.tete);
  }
  function proportionne() {
    etats = { debout: etat(false), peaux: new Map() };
    if (assis.length) etats.assis = etat(true);
    const S = new THREE.Matrix4();
    group.traverse(o => {
      const sk = o.isSkinnedMesh && o.skeleton;
      if (!sk || etats.peaux.has(sk)) return;
      if (!inverses.has(sk)) inverses.set(sk, sk.boneInverses);
      const pour = D => inverses.get(sk).map((m, i) => { const d = D[sk.bones[i].name]; return d ? S.makeScale(d.x, d.y, d.z).clone().multiply(m) : m; });
      etats.peaux.set(sk, { debout: pour(etats.debout.D), assis: etats.assis && pour(etats.assis.D) });
    });
    place(assis.length && pose_assise ? "assis" : "debout");
    if (jambes.length) { L = etats.debout.pose.reduce((m, j) => m + j.hy - j.fy, 0) / 4; grandes = max(1, L / L0); }
  }

  let allonge = 0; // pattes avant plus longues, assis (ajusteAssis)

  // ----- Les corps : p = commande, haut = 1 debout, 0 couché ; renvoie ce que la tête doit compenser [x, y, z] -----
  // p.foulee : distance (unités du modèle) parcourue pendant l'appui d'un pied ; p.appui, p.course : voir allure()
  const corps = {
    quatre(p, { couche, haut, f }) {
      const w = min(1, p.walk) * haut, vif = 1 + p.course, S = sin(f);
      const bascule = -R.assis * p.sit * haut + .05 * p.course * w * sin(2 * f + .6);
      const roulis = .035 * S * w, lacet = .05 * S * w;
      tourne("racine", bascule, 0, .08 * p.sleep + roulis);
      tourne("bassin", 0, .28 * p.sleep + lacet, roulis * .5);
      tourne("poitrine", 0, -lacet, -roulis * .9);
      corps.cote = .035 * L * S * w;                       // le poids passe d'un côté à l'autre
      const descend = -(.07 + .04 * p.course) * L * w;     // genoux souples : le pied garde de la réserve
      corps.saut = descend + .025 * L * vif * cos(2 * f - .5) * w;
      const ik = smooth(0, .35, w), cb = cos(bascule), sb = sin(bascule);
      for (const j of jambes) {
        const { nom, s, av } = j, pli = max((R.replie ?? R.pli * (1 - .6 * (R.pain ?? 0))) * couche, av ? 0 : R.pli * p.sit * haut);
        const patte = os["patte_" + nom];
        let x1 = -pli - bascule * (av ? 1 : .6), x2 = R.replie !== undefined && couche > p.sit ? 0 : av ? .25 * couche : .35 * max(couche, p.sit), long = 1;
        if (ik > 0) {
          const [a, leve] = pas(f / (2 * PI) + j.depart + (av ? .25 * p.course : 0), p.appui);
          // cible du pied vue de la hanche, dans le repère de la racine inclinée
          const ty = j.fy - corps.saut + leve * L * (.2 + .12 * p.course) * w, tz = j.fz + a * p.foulee / 2;
          const vy = ty * cb + tz * sb - j.hy, vz = tz * cb - ty * sb - j.hz;
          const y0 = j.fy - j.hy, z0 = j.fz - j.hz, d = min(1.25 * -y0, max(.45 * -y0, Math.hypot(vy, vz)));
          const k = Math.sqrt(max(.01 * y0 * y0, d * d - z0 * z0)) / -y0, vise = angle(vy, vz) - angle(k * y0, z0);
          x1 += (vise - x1) * ik; x2 += (.5 * leve * w - x2) * ik; long += (k - 1) * ik;   // le bout de la patte traîne un peu quand elle se lève
        }
        patte.rotation.set(x1, 0, av ? 0 : s * .18 * p.sit * haut);
        tourne("genou_" + nom, x2);
        patte.scale.y = long * (av ? 1 + allonge * p.sit * haut : 1) * (1 - (R.pain ?? 0) * couche) * (1 - (1 - 1 / grandes) * max(couche, av ? 0 : p.sit * haut));
      }
      return [-bascule * .85, lacet * .6, -roulis * .8];
    },
    oiseau(p, { couche, haut, f }) {          // il se dandine au-dessus du pied posé, les ailes battent quand il est content
      const w = min(1, p.walk) * haut, S = sin(f);
      const penche = max(0, p.headPitch) * .55 * haut + (.05 + .14 * p.course) * w, lacet = .09 * cos(f) * w, roulis = -.1 * S * w;
      os.racine.rotation.set(penche, lacet, roulis, "YXZ");
      tourne("bassin", 0, -lacet * 1.4, 0);
      corps.cote = .014 * H * S * w;
      corps.saut = (.012 + .012 * abs(cos(f))) * H * w - .055 * H * max(couche, p.sit * haut);
      const aile = .06 * w * (1 + sin(2 * f)) + p.joie * (.35 + .3 * sin(16 * p.t)) + p.choc * (.5 + .15 * sin(34 * p.t)) + p.course * w * (.3 + .2 * sin(2 * f));
      const inverse = q.copy(os.racine.quaternion).invert();
      for (const [k, s] of COTES) {
        const [a, leve] = pas(f / (2 * PI) + (s > 0 ? 0 : .5), p.appui), pied = os["patte_ar_" + k], r0 = repos["patte_ar_" + k];
        // Les pieds restent où ils sont posés pendant que le corps se balance au-dessus d'eux
        pied.position.set(r0.x - corps.cote, r0.y - corps.saut + .035 * H * leve * w, r0.z + a * p.foulee / 2).applyQuaternion(inverse);
        pied.quaternion.setFromEuler(e.set((.45 * leve - .25 * max(0, -a) * leve) * w, 0, 0)).premultiply(inverse);
        tourne("patte_av_" + k, 0, 0, s * aile);
      }
      return [-penche * .4 + .05 * sin(2 * f + .4) * w, -lacet * .8, -roulis * .75];
    },
  };
  const q = new THREE.Quaternion(), e = new THREE.Euler();

  // ----- Vie propre : clignements, oreilles, queue qui suit avec un peu de retard -----
  let avant = 0, cycle = Math.random() * 2 * PI, vitesse = 0, joie = 0, triste = 0, choc = 0, clin = 1 + 3 * Math.random(), tic = 2 + 4 * Math.random(), coteTic = 0, retard = 0;
  const vif = !(typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);

  function applique(p, sol) {
    const couche = max(p.lie, p.sleep);
    if (choisisCorps(p, couche)) { p = { ...p, sit: 0, walk: 0 }; }
    const haut = 1 - couche, f = p.phase;
    const [cx, cy, cz] = corps[c.corps](p, { couche, haut, f });
    // Le tassement (choisisCorps) écrase vers le sol, pas vers la hanche : les pattes restent posées
    os.racine.position.set(repos.racine.x + corps.cote, repos.racine.y * os.racine.scale.y + corps.saut + sol, repos.racine.z);
    if (os.poitrine) os.poitrine.scale.x = 1 + p.breath;
    const [baisse, tourneTete] = R.dort, eveil = 1 - p.sleep;
    tourne("tete", cx + .02 * sin(2 * f - .9) * p.walk * haut + p.headPitch * R.tete * (p.headPitch > 0 && forme ? min(1, forme.tete ** -3) : 1) * eveil + baisse * p.sleep + .1 * couche * eveil - .1 * p.joie * haut,
      cy + p.headYaw * eveil + tourneTete * p.sleep, cz + p.headRoll * haut + .1 * p.joie * sin(5 * p.t) * haut);
    // Queue : chaque segment suit le précédent
    const [tombe, enroule] = R.queue;
    p.tail += .22 * sin(f - .8) * p.walk * haut; p.suite += .22 * sin(f - 1.6) * p.walk * haut; // elle balance avec le pas
    tourne("queue1", tombe * couche, p.tail * .55 * eveil + enroule * p.sleep);
    tourne("queue_a1", 0, p.tail * .4);
    tourne("queue_a2", 0, p.suite * .5);
    tourne("queue2", tombe * .3 * couche, p.suite * .6 * eveil + enroule * p.sleep);
    tourne("queue3", 0, p.suite * .5 * eveil + enroule * p.sleep);
    // Oreilles : en arrière quand il dort, est caressé ou triste ; elles rebondissent en marchant
    if (R.oreille) COTES.forEach(([k, s], i) => tourne("oreille_" + k,
      -R.oreille * (max(p.sleep, .7 * p.joie, .8 * p.triste)) - R.oreille * (.18 + .3 * p.course) * p.walk * haut * sin(2 * f - .9) + .5 * R.oreille * p.choc, 0,
      -s * R.oreille * (.55 * max(p.joie, p.triste) + .8 * (coteTic === i ? p.tic : 0))));
    const ferme = max(p.clin, smooth(.35, .85, p.sleep), .97 * p.joie, (R.triste ?? .36) * p.triste);
    for (const [k] of COTES) {     // ouverte, elle rentre dans l'œil : rien ne dépasse autour, même de profil
      tourne("paupiere_" + k, FERME * ferme, 0, p.fache * (k === "G" ? .55 : -.55)); // fâché : elles penchent vers le nez, le regard noir
      os["paupiere_" + k].rotation.order = "ZYX";
      os["paupiere_" + k].scale.setScalar(.8 + .2 * smooth(0, .12, ferme));
    }
  }

  // ----- Le sol : on mesure une fois chaque attitude, pour qu'il pose toujours au sol, ni dedans ni au-dessus -----
  const neutre = { lie: 0, sit: 0, sleep: 0, walk: 0, phase: 0, headYaw: 0, headPitch: 0, headRoll: 0, breath: 0, tail: 0, suite: 0, joie: 0, triste: 0, choc: 0, fache: 0, clin: 0, tic: 0, t: 0, foulee: 0, appui: .64, course: 0 };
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
  allonge = cache.allonge ??= c.corps === "quatre" && !assis.length ? ajusteAssis() : 0;
  if (!cache.sols) {
    const bas = p => -mesure(p).min.y / echelle;
    cache.sols = { sit: bas({ sit: 1 }), lie: bas({ lie: 1 }), sleep: bas({ lie: 1, sleep: 1 }) };
    const boule = mesure({ lie: 1, sleep: 1 });
    cache.boule = { w: boule.max.x - boule.min.x, h: boule.max.y - boule.min.y, back: -boule.min.z, front: boule.max.z };
    cache.flanc = max(0, -mesure({}, ROLL).min.y);
  }
  const { boule, flanc } = cache;
  let solDe = cache.sols, ampleur = { front: 1, back: 1, r: 1, tete: 1 }; // emprise au sol, en parts du modèle d'origine
  applique(neutre, 0);

  // Le sol et la hauteur, mesurés à quelques âges (seulement ceux qu'il faut) ; entre deux, on glisse de l'un à l'autre
  const N = 6;
  function mesureAge(i) {
    forme = formeA(c.famille, i / N); proportionne();
    model.scale.setScalar(echelle = echelle0); model.position.copy(place0);
    if (c.corps === "quatre" && !assis.length) allonge = ajusteAssis();
    const debout0 = group.userData.box.max.y, haut = mesure({}).max.y / debout0, bas = b => -b.min.y / echelle, dort = mesure({ lie: 1, sleep: 1 });
    return { allonge, haut, sit: bas(mesure({ sit: 1 })), lie: bas(mesure({ lie: 1 })), sleep: bas(dort),
      ...Object.fromEntries(Object.entries({ w: dort.max.x - dort.min.x, h: dort.max.y - dort.min.y, back: -dort.min.z, front: dort.max.z }).map(([k, v]) => [k, v / haut / debout0])) };
  }
  /** Lui donner un âge, de 0 à 1 : sa forme change, sa hauteur reste celle du modèle (la taille se règle sur le groupe). */
  function grandir(a) {
    cache.ages ??= [];
    a = min(1, max(0, a));
    const x = a * N, i = min(N - 1, Math.floor(x)), A = cache.ages[i] ??= mesureAge(i), B = cache.ages[i + 1] ??= mesureAge(i + 1), m = k => A[k] + (B[k] - A[k]) * (x - i);
    forme = formeA(c.famille, a); proportionne();
    allonge = m("allonge");
    solDe = { sit: m("sit"), lie: m("lie"), sleep: m("sleep"), boule: Object.fromEntries(["w", "h", "back", "front"].map(k => [k, m(k) * group.userData.box.max.y])) };
    const h = m("haut"), [large, , long] = forme.tronc;
    ampleur = { front: max(long, forme.tete) / h, back: long / h, r: large / h, tete: forme.tete / h };
    model.scale.setScalar(echelle = echelle0 / h); model.position.copy(place0).divideScalar(h);
  }

  // ----- Le visage, dans le repère de l'os de la tête : pour y accrocher les signes de maladie (js/illness.js) -----
  // headBox : la tête, sans les oreilles ; coiffe : avec elles (sa bulle se pose au-dessus) ; snout : le bout du museau ; cheek : la joue droite, sur la peau, juste sous l'œil
  function mesureVisage() {
    group.updateMatrixWorld(true);
    const tete = new THREE.Box3(), coiffe = new THREE.Box3(), oeil = new THREE.Box3(), points = [], v = new THREE.Vector3();
    for (const peau of peaux) {
      const nom = peau.material.name, yeux = /^Yeux/.test(nom);
      if (/Paupiere|Trait/.test(nom) || (assis.length && debout.includes(peau))) continue;
      const { position: P, skinIndex: I, skinWeight: Q } = peau.geometry.attributes, t = peau.skeleton.bones.indexOf(os.tete), oreilles = peau.skeleton.bones.flatMap((o, i) => (/^oreille/.test(o.name) ? [i] : []));
      for (let i = 0; i < P.count; i++) {
        let poids = 0, dessus = 0;
        for (let e = 0; e < 4; e++) { const o = I.getComponent(i, e); if (o === t) poids += Q.getComponent(i, e); else if (oreilles.includes(o)) dessus += Q.getComponent(i, e); }
        if (!yeux && poids + dessus < .6) continue;
        os.tete.worldToLocal(peau.applyBoneTransform(i, v.fromBufferAttribute(P, i)).applyMatrix4(peau.matrixWorld));
        if (yeux) { if (v.x > 0) oeil.expandByPoint(v); continue; }
        coiffe.expandByPoint(v);
        if (poids >= .6) { tete.expandByPoint(v); points.push(v.clone()); }
      }
    }
    const museau = points.reduce((a, b) => (b.z > a.z ? b : a)).clone(), taille = tete.getSize(new THREE.Vector3());
    const c = oeil.isEmpty() ? museau.clone().setX(taille.x * .25) : oeil.getCenter(new THREE.Vector3());
    const x = c.x * 1.18, y = (oeil.isEmpty() ? c.y : oeil.min.y) - taille.y * .045, pres = .045 * taille.x;
    const joue = points.filter(p => abs(p.x - x) < pres && abs(p.y - y) < pres).reduce((a, b) => (!a || b.z > a.z ? b : a), null);
    return { headBox: tete, coiffe, snout: museau, cheek: joue?.clone() ?? new THREE.Vector3(x, y, c.z) };
  }
  const visage = cache.visage ??= mesureVisage();

  /**
   * vitesse (unités / s, ramenée à un animal d'échelle 1) : il règle lui-même son pas pour que ses pieds ne glissent pas.
   * Sans vitesse (duel, moquerie, farces) : il marche sur place au rythme de phase.
   */
  function pose({ vitesse: v, lie = 0, sit = 0, sleep = 0, walk = 0, phase = 0, headYaw = 0, headPitch = 0, headRoll = 0, breath = 0, tail = 0, joie: content = 0, triste: peine = 0, choc: surpris = 0, cligne = 0, fache = 0 }) {
    const t = performance.now() / 1000, dt = min(.1, max(0, t - avant));
    avant = t;
    joie += (content - joie) * min(1, 7 * dt);
    triste += (peine - triste) * min(1, 3 * dt);
    choc += (surpris - choc) * min(1, 16 * dt);
    for (const o of globes) o.morphTargetInfluences[0] = choc * (R.choc ?? 1); // le lémur : ses yeux remplissent déjà l'orbite, le blanc coulait sur la joue
    retard += (tail - retard) * min(1, 9 * dt);
    if (t > clin + .2) clin = t + (Math.random() < .2 ? .12 : 2 + 3.5 * Math.random());
    if (t > tic + .5) { tic = t + 2 + 5 * Math.random(); coteTic = Math.random() < .5 ? 0 : 1; }
    let pasDe = { cadence: 0, appui: .55, course: max(0, walk - .8) }, foulee = .7 * L * walk;
    if (v !== undefined) {
      vitesse += (v - vitesse) * min(1, 14 * dt);
      pasDe = allure(vitesse, c.corps === "oiseau");
      cycle = (cycle + 2 * PI * pasDe.cadence * dt) % (2 * PI * 1000);
      phase = cycle;
      foulee = pasDe.appui * vitesse / pasDe.cadence / echelle;
    }
    const couche = max(lie, sleep);
    const etendu = couche > 0 ? solDe.lie + (solDe.sleep - solDe.lie) * min(1, sleep / couche) : 0;
    applique({ lie, sit, sleep, walk, phase, foulee, appui: pasDe.appui, course: pasDe.course, headYaw, headPitch, headRoll, breath, tail, suite: retard, joie, triste, choc, fache, t,
      clin: max(cligne, vif && t > clin && choc < .3 ? sin(PI * min(1, (t - clin) / .2)) : 0),
      tic: vif && t > tic ? sin(4 * PI * min(1, (t - tic) / .5)) * (1 - min(1, (t - tic) / .5)) : 0,
    }, couche * etendu + (1 - couche) * sit * solDe.sit);
  }

  return {
    pose,
    foulees: () => cycle,        // où il en est de son pas, en radians (empreintes)
    // Le sol des attitudes est déjà dans pose() : il ne reste que le roulis (« faire le mort »)
    lift: (_p, roll = 0) => flanc * min(1, abs(sin(roll)) / sin(ROLL)),
    get curled() { return solDe.boule ?? boule; },
    get emprise() { return ampleur; },
    head: tete, headBox: visage.headBox, coiffe: visage.coiffe, snout: visage.snout, cheek: visage.cheek,
    vetir, grandir,
  };
}
