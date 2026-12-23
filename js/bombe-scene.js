// ============================================================
//  La scène de La Bombe (Three.js) : deux compagnons au cirque, une bombe qui a mauvais esprit.
//  createBombScene(container, { mine, theirs, veil }) ; mine / theirs = { species, look, growth, tenue } (comme js/arena.js) ;
//  veil : le voile de nuit posé par-dessus, dont on tient à jour le centre (--hx, --hy). « me » à gauche, « them » à droite.
//  Le spectacle seulement : c'est le serveur qui dit à qui est la bombe (038). Appelée avant d'être prête, elle retient
//  l'essentiel (qui a la bombe, qui a gagné) et ignore le reste.
//  La bombe est sur la tête de celui qui joue : posée entre les deux, on ne savait pas à qui était le tour (Glady, 23/12/2026).
// ============================================================
import * as THREE from "three";
import { animalPath, disposeScene, placeModel } from "./models3d.js";
import { rigAnimal } from "./rig.js";
import { createCircus } from "./cirque.js";
import { createEmotes } from "./emotes.js";
import { lookDe, tailleDe } from "./compagnons.js";
import { libererScene } from "./animals.js";
import { penderie } from "./garderobe.js";

const ECART = 1.45, R = .36, { sin, abs, min, max, PI } = Math;
const mix = (a, b, k) => a + (b - a) * k, borne = x => min(1, max(0, x)), doux = k => k * k * (3 - 2 * k);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Le visage de la bombe : 0 sourire en coin, 1 grand sourire de folle, 2 elle hurle de joie
function visage(n) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d"), f = g.createRadialGradient(256, 170, 20, 256, 256, 420);
  f.addColorStop(0, ["#4c5a6b", "#6d4a4a", "#a34336"][n]); f.addColorStop(1, ["#1d232c", "#301a1c", "#5c1710"][n]);
  g.fillStyle = "#1d232c"; g.fillRect(0, 0, 1024, 512); g.fillStyle = f; g.fillRect(0, 0, 1024, 512);
  g.lineJoin = g.lineCap = "round";
  for (const s of [-1, 1]) {
    const x = 256 + s * 50, r = [27, 31, 37][n];
    g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, 212, r, r * 1.15, 0, 0, 7); g.fill();
    g.fillStyle = "#14181d"; g.beginPath(); g.arc(x - s * 5, 216, [13, 9, 6][n], 0, 7); g.fill();
    g.strokeStyle = "#0b0d10"; g.lineWidth = 13; g.beginPath(); g.moveTo(x - s * 32, 184 + n * 3); g.lineTo(x + s * 34, 166 - n * 9); g.stroke();
  }
  g.beginPath();
  if (n === 0) { g.strokeStyle = "#fff"; g.lineWidth = 11; g.moveTo(212, 288); g.quadraticCurveTo(262, 326, 312, 270); g.stroke(); }
  else {
    const h = n === 1 ? 62 : 104;
    g.moveTo(180, 266); g.quadraticCurveTo(256, 290, 332, 266); g.quadraticCurveTo(322, 266 + h, 256, 276 + h); g.quadraticCurveTo(190, 266 + h, 180, 266); g.closePath();
    g.fillStyle = "#3a0d0d"; g.fill(); g.save(); g.clip();
    g.fillStyle = "#fff"; g.fillRect(170, 260, 180, n === 1 ? 40 : 34);
    g.strokeStyle = "#8d9aa8"; g.lineWidth = 4; for (let x = 204; x < 330; x += 26) { g.beginPath(); g.moveTo(x, 262); g.lineTo(x, 302); g.stroke(); }
    if (n === 2) { g.fillStyle = "#e2668d"; g.beginPath(); g.ellipse(256, 374, 42, 28, 0, 0, 7); g.fill(); }
    g.restore(); g.strokeStyle = "#0b0d10"; g.lineWidth = 8; g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rond(dedans, dehors) { // petites taches rondes : étincelle, fumée
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  for (const [k, v] of dedans) f.addColorStop(k, v); f.addColorStop(1, dehors);
  g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

async function monte(boite, qui, nuit, vivant) { // qui : [moi (à gauche), l'autre (à droite)]
  libererScene(); // deux grandes scènes à la fois : trop pour un téléphone
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  rendu.setPixelRatio(min(devicePixelRatio, 2)); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  // Safari (et tout navigateur d'iPhone) : la scène était dessinée mais pas affichée (45 à 60 images noires sur 60, mesuré
  // sous WebKit pour Windows, cause exacte inconnue). Recopiée sur un canvas simple, elle s'affiche toujours (0 sur 110).
  const miroir = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent) ? document.createElement("canvas").getContext("2d") : null;
  boite.prepend(miroir ? miroir.canvas : rendu.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  // Nuit de cirque : une poursuite blanche de face, deux contre-jours colorés qui détachent la fourrure du noir
  const ciel = new THREE.HemisphereLight(0xdfe6ff, 0x5a3f58, 1.05), soleil = new THREE.DirectionalLight(0xffffff, 1.9);
  soleil.position.set(1.5, 7, 5); soleil.castShadow = true; soleil.shadow.mapSize.set(1024, 1024); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .03; soleil.shadow.radius = 5;
  Object.assign(soleil.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  const bleu = new THREE.DirectionalLight(0x5fa8ff, 2.2), rose = new THREE.DirectionalLight(0xff5a86, 2.2); bleu.position.set(-6, 3.5, -5); rose.position.set(6, 3.5, -5);
  const cirque = createCircus(); scene.background = new THREE.Color(0x0b0920);
  scene.add(ciel, soleil, bleu, rose, cirque.groupe);
  const lueur = new THREE.PointLight(0xff8a2a, 0, 7); scene.add(lueur);
  // Le final : une seule poursuite, sur le gagnant (faisceau, rond au sol, vraie lumière). Présente dès le début, éteinte.
  const poursuite = new THREE.SpotLight(0xfff1cf, 0, 14, .24, .45, 0); poursuite.position.set(0, 8.5, 3); scene.add(poursuite, poursuite.target);
  const degrade = document.createElement("canvas"); degrade.width = 4; degrade.height = 128;
  { const g = degrade.getContext("2d"), d = g.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, "#fff"); d.addColorStop(.65, "#fff8"); d.addColorStop(1, "#fff2"); g.fillStyle = d; g.fillRect(0, 0, 4, 128); }
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.35, 1.35, 7.4, 48, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(degrade), color: 0xffe9b8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const flaque = new THREE.Mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  cone.position.y = 3.7; flaque.rotation.x = -PI / 2; flaque.position.y = .025; scene.add(cone, flaque); // la mèche éclaire celui qui tient la bombe

  // ---------- Les deux animaux ----------
  const ombre = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .3, depthWrite: false });
  const rondOmbre = r => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), ombre); m.rotation.x = -PI / 2; m.position.y = .012; scene.add(m); return m; };
  const joueurs = await Promise.all(qui.map(async ({ species, look: choisi, growth = 1, tenue = [] }, i) => {
    const look = lookDe(species, choisi), taille = .9 + (growth - .8) / .45 * .2; // la croissance se voit, sans que la bombe sorte du cadre
    const corps = await placeModel(animalPath(species, look), { height: 1.5 * taille * tailleDe(look) / 1.7 });
    const pivot = new THREE.Group(); pivot.add(corps); scene.add(pivot);
    const mats = new Map();
    const j = { i, cote: i ? 1 : -1, pivot, corps, rig: null, mats, haut: corps.userData.box.max.y, avant: corps.userData.box.max.z,
      suie: 0, suieFond: 0, clair: 1, saute: -9, souffle: -9, fin: null, emotes: createEmotes(scene), ombre: rondOmbre(.7) };
    j.rig = rigAnimal(corps, species, look);
    // Chacun ses matières : on les noircit (suie, pénombre), et deux animaux de même apparence partagent les mêmes
    const copies = new Map();
    const prends = () => corps.traverse(o => {
      const m = o.material;
      if (o.isSkinnedMesh && !o.userData.pelage) o.castShadow = true;
      if (!m?.color || /^Yeux/.test(m.name) || mats.has(m)) return;
      if (!copies.has(m)) {
        const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; // clone() les oublie (fourrure)
        copies.set(m, c); mats.set(c, [m.color.clone(), m.emissive?.clone()]);
      }
      o.material = copies.get(m);
    });
    prends();
    penderie(corps, j.rig, look).porte(tenue).then(() => { if (vivant()) prends(); }).catch(() => {});
    return j;
  }));

  // ---------- La bombe ----------
  const bombe = new THREE.Group(), visages = [0, 1, 2].map(visage);
  const peau = new THREE.MeshPhongMaterial({ map: visages[0], shininess: 90, specular: 0x8899aa, emissive: 0xff2a10, emissiveIntensity: 0 });
  const boule = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), peau);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .11, 20), new THREE.MeshPhongMaterial({ color: 0x39434f, shininess: 60 }));
  col.position.y = R + .02;
  const courbe = new THREE.CatmullRomCurve3([[0, R + .05, 0], [.03, R + .2, 0], [.14, R + .3, .02], [.27, R + .27, .04], [.36, R + .38, .04]].map(p => new THREE.Vector3(...p)));
  const TR = 48, cote = 8, fil = new THREE.Mesh(new THREE.TubeGeometry(courbe, TR, .026, cote), new THREE.MeshLambertMaterial({ color: 0xe0c48e }));
  bombe.add(boule, col, fil); boule.castShadow = true; scene.add(bombe);
  // Ondes de choc : des anneaux de lumière au ras de la piste, et un face à nous
  const ondes = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return { m, t: 0, vie: 1, max: 1 }; });
  const rondTour = new THREE.Mesh(new THREE.RingGeometry(.92, 1.12, 64), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); rondTour.rotation.x = -PI / 2; rondTour.position.y = .02; scene.add(rondTour);
  let quelle = 0;
  function onde(x, y, z, { max: grand = 2, vie = .5, c = 0xffd27a, debout = false } = {}) {
    const o = ondes[quelle = (quelle + 1) % ondes.length]; o.m.position.set(x, y, z); o.m.rotation.x = debout ? 0 : -PI / 2; o.m.material.color.setHex(c); Object.assign(o, { t: T, vie, max: grand }); o.m.visible = true;
  }
  const ombreB = rondOmbre(.36);
  const texFeu = rond([[0, "#fff"], [.25, "#ffe37a"], [.55, "#ff8a1fcc"]], "#ff5a0000"), texFumee = rond([[0, "#fffd"], [.7, "#fff9"]], "#fff0");
  const flamme = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFeu, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(flamme);

  // ---------- Particules : étincelles, fumée, suie (une réserve réutilisée) ----------
  const grains = Array.from({ length: 170 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFeu, transparent: true, depthWrite: false })); s.visible = false; scene.add(s);
    return { s, v: new THREE.Vector3(), ne: 0, vie: 0, t0: 0, t1: 0, g: 0 };
  });
  let prochain = 0;
  function grain(p, v, { vie, t0, t1, g = 0, feu = false, teinte = 0xffffff, alpha = 1 }) {
    const q = grains[prochain = (prochain + 1) % grains.length], m = q.s.material;
    m.map = feu ? texFeu : texFumee; m.blending = feu ? THREE.AdditiveBlending : THREE.NormalBlending; m.color.setHex(teinte); m.needsUpdate = true;
    q.s.position.copy(p); q.v.copy(v); Object.assign(q, { ne: T, vie, t0, t1, g, alpha }); q.s.visible = true;
  }
  const h = (a = 1) => (Math.random() - .5) * 2 * a, V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- État ----------
  let T = 0, avantT = performance.now(), porteur = 0, danger = 0, meche = 1, allumee = false, visible = false, vol = null, secousse = 0, regard = false, finie = false, etinc = 0, gros = 1, grosVu = 1, ralenti = 0, peur = 0, penche = 0, final = 0;
  let roi = null, camX = 0, camZoom = 1, images = 0, duree = 0, allege = 0, cadence = 0, aRetailler = false;
  const angleDe = j => -j.cote * .95, // La bombe tient en équilibre sur la tête de celui qui l'a : au milieu, on ne savait pas à qui était le tour (Glady, 23/12/2026)
  place = j => { j.pivot.updateMatrixWorld(true); const b = j.rig.headBox; return j.rig.head.localToWorld(V((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2)).add(V(0, R * grosVu * .86, 0)); };
  const taille = () => {
    const w = boite.clientWidth, hh = boite.clientHeight; if (!w || !hh) return;
    rendu.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix();
  };
  let partie = false; // avant la première vraie image, la caméra n'est pas encore à sa place
  const ro = new ResizeObserver(() => { taille(); if (partie) rendu.render(scene, cam); }); ro.observe(boite); taille();
  const petit = new THREE.Vector3();

  function anime(j) {
    const tient = visible && !vol && porteur === j.i && allumee, k = tient ? danger : 0;
    const p = { sit: 0, walk: 0, phase: T * 6, headYaw: 0, headPitch: 0, headRoll: 0, breath: .02 * sin(T * 3), tail: .25 * sin(T * 3), joie: 0, triste: 0 };
    let x = j.cote * ECART, y = 0, z = 0, rz = 0, rx = 0, ry = angleDe(j), ec = 1;
    const n = j.nargue && T - j.nargue.t < 2.7 ? j.nargue : null, s0 = calme ? 0 : 1;
    if (j.fin === "gagne" && T - final < .95) ry *= .4;                          // le noir : il attend la lumière
    else if (n) {                                                                 // il se moque, tourné vers le perdant
      const m = T - n.t, va = doux(borne(m / .3)) * doux(borne((2.7 - m) / .3)); p.joie = .5;
      if (n.sorte === "rire") { p.sit = va; ry = mix(ry * .4, -j.cote * 1.15, va); y = s0 * abs(sin(m * 17)) * .08; rz = s0 * sin(m * 8.5) * .09; p.headPitch = (-.32 + s0 * sin(m * 17) * .15) * va; p.tail = sin(m * 20) * .6; }
      else if (n.sorte === "derriere") { p.joie = 0; ry = mix(ry * .4, j.cote * 2.15, va); rz = s0 * sin(m * 15) * .2 * va; p.tail = s0 * sin(m * 22); p.headYaw = j.cote * 1.15 * va; x -= j.cote * .25 * va; }   // le derrière sous son nez
      else { ry = -j.cote * .4 + s0 * doux(borne(m / 1.5)) * 4 * PI; y = s0 * abs(sin(m * 5.2)) * .5; p.joie = 1; p.tail = sin(m * 16) * .5; }
    } else if (j.fin === "gagne") { y = s0 * abs(sin(T * 6)) * .34; p.joie = 1; p.tail = sin(T * 16) * .5; ry *= .4; }
    else if (j.fin === "perd") { p.sit = 1; p.triste = 1; p.headPitch = .38 + .05 * sin(T * 1.4); p.headYaw = -ry * .3; p.headRoll = .06 * sin(T * .9); }
    else if (tient) {                       // il n'ose plus bouger : il recule la tête, tremble, sautille d'une patte sur l'autre
      x += (calme ? 0 : h(.018 + .03 * k)); rz = calme ? 0 : h(.012 * k);
      p.headPitch = -.06; p.headYaw = .05 * sin(T * (3 + 9 * k)); p.headRoll = calme ? 0 : (.05 + .07 * k) * sin(T * (2.6 + 5 * k)); // il jongle
      if (regard) { p.walk = 0; p.headPitch = 0; p.headRoll = 0; p.headYaw = -ry * .9; x = j.cote * ECART; rz = 0; } // l'instant de silence : il nous regarde
    } else if (visible && !vol) {           // l'autre : soulagé, assis, il savoure, puis se penche pour voir
      p.sit = 1 - danger; p.joie = danger < .25 ? .5 : 0; p.tail = sin(T * 9) * .4; p.headPitch = -.1 * danger; x -= j.cote * .16 * danger; p.headRoll = .12 * sin(T * 1.7);
    }
    const s = (T - j.saute) / .5; if (s >= 0 && s < 1) { y += sin(s * PI) * .38; ec = 1 + .12 * sin(s * PI); }     // il attrape ou lance d'un bond
    const b = (T - j.souffle) / 1.1;                                                                               // soufflé par l'explosion
    if (b >= 0 && b < 1 && !calme) { y += sin(b * PI) * 1.05; x += j.cote * .55 * sin(b * PI); ry += doux(b) * 2 * PI; }
    if (b >= 1 && b < 3.4 && !j.fin) { p.sit = 1; p.headRoll = .25 * sin(T * 7) * (1 - (b - 1) / 2.4); p.triste = 1; }
    j.pivot.position.set(x, y, z); j.pivot.rotation.set(rx, ry, rz); j.corps.scale.y = ec;
    j.rig?.pose(p);
    j.ombre.position.set(x, .012, 0); j.ombre.scale.setScalar((1.2 - min(.6, y * .5)));
    // La suie : noir d'un coup, puis il s'éclaircit, sans redevenir tout propre
    if (b >= 0) j.suie = b < .25 ? 1 : max(j.suieFond, 1 - max(0, b - 2.6) * .25);
    j.clair = mix(j.clair, finie ? (j.fin === "gagne" ? (T - final < .95 ? .12 : 1.05) : .5) : visible && (vol ? vol.vers : porteur) !== j.i ? .34 : 1, finie && T - final > .95 ? .35 : .1); // l'autre attend dans l'ombre
    for (const [m, [c, e]] of j.mats) { const f = (1 - .96 * j.suie) ** 2 * j.clair; m.color.copy(c).multiplyScalar(f); if (e) m.emissive.copy(e).multiplyScalar(f); }
    const cote = visible && porteur === j.i; // la bulle laisse la place à la bombe
    j.emotes.tick(performance.now() / 1000, x - .4 + (cote ? j.cote * .85 : 0), j.haut + y + (cote ? -.35 : .05), .2);
  }

  function image() {
    const n = performance.now(), vrai = min(.05, (n - avantT) / 1000), dt = vrai * (n < ralenti ? .22 : 1); avantT = n; T += dt; grosVu = mix(grosVu, gros, .12);
    joueurs.forEach(anime);
    // ----- La bombe -----
    bombe.visible = ombreB.visible = visible; flamme.visible = visible && allumee && !regard;
    if (visible) {
      const enflee = 1 + .14 * danger + (allumee && !regard ? .05 * sin(T * (6 + 26 * danger)) * (.4 + danger) : 0);
      if (vol) {
        const k = min(1, (T - vol.t) / vol.duree), a = vol.de, b = place(joueurs[vol.vers]);
        bombe.position.set(mix(a.x, b.x, k), mix(a.y, b.y, k) + sin(k * PI) * vol.haut, mix(a.z, b.z, k));
        bombe.rotation.z = -vol.sens * k * 2 * PI * vol.tours;
        if (k >= 1) { const f = vol.fini; vol = null; bombe.rotation.z = 0; f(); }
      } else {
        const j = joueurs[porteur]; bombe.position.copy(place(j));
        if (!calme && !regard) { bombe.position.x += h(.022 * danger); bombe.position.y += abs(sin(T * 9)) * .06 * danger; }
        bombe.rotation.y = 0; if (!calme && !regard) bombe.rotation.z = (.06 + .12 * danger) * sin(T * (2.6 + 5 * danger) + .7);
      }
      bombe.scale.setScalar(enflee * grosVu);
      if (vol && !calme) for (let k = 0; k < 2; k++) grain(bombe.position, V(h(.5), h(.5), h(.3)), { vie: .45, t0: .55 * grosVu, t1: .1, feu: true, teinte: k ? 0xff5a1f : 0xffc247 }); // elle file comme une comète
      if (allumee && danger > .45 && Math.random() < danger * .25) grain(bombe.position, V(h(.3), .9, h(.2)), { vie: 1, t0: .2, t1: .6, teinte: 0x55505f, alpha: .5 });
      const v = regard ? 0 : danger > .72 ? 2 : danger > .25 ? 1 : 0; if (peau.map !== visages[v]) peau.map = visages[v];
      peau.emissiveIntensity = regard ? 0 : danger > .3 ? .35 * danger * (.5 + .5 * sin(T * (8 + 24 * danger))) : 0;
      ombreB.visible = Boolean(vol); ombreB.position.set(bombe.position.x, .014, bombe.position.z); ombreB.scale.setScalar(max(.3, 1.1 - bombe.position.y * .35));
      const long = .12 + .88 * meche; fil.geometry.setDrawRange(0, Math.ceil(TR * long) * cote * 6);
      bombe.updateMatrixWorld(); flamme.position.copy(bombe.localToWorld(courbe.getPoint(long, petit)));
      flamme.scale.setScalar((.42 + .3 * danger + Math.random() * .2) * grosVu);
      if (flamme.visible && (etinc += dt * (34 + 60 * danger)) > 1) { etinc = 0; grain(flamme.position, V(h(1), .6 + Math.random() * 1.4, h(.6)), { vie: .35, t0: .09, t1: .02, g: 5, feu: true }); }
      lueur.position.copy(flamme.position); 
    }
    lueur.intensity = mix(lueur.intensity, flamme.visible ? 1.5 + 9 * danger * (.7 + .3 * Math.random()) : 0, .3);
    for (const q of grains) if (q.s.visible) {
      const k = (T - q.ne) / q.vie; if (k >= 1) { q.s.visible = false; continue; }
      q.v.y -= q.g * dt; if (!q.g) q.v.multiplyScalar(1 - 2.4 * dt); q.s.position.addScaledVector(q.v, dt);
      if (q.g && q.s.position.y < .04) { q.s.position.y = .04; q.v.y *= -.4; }
      q.s.scale.setScalar(mix(q.t0, q.t1, k)); q.s.material.opacity = q.alpha * (1 - k * k);
    }
    // Le rond de lumière de celui qui a la bombe, à sa couleur
    const chez = visible && !finie ? joueurs[vol ? vol.vers : porteur] : null; rondTour.material.opacity = mix(rondTour.material.opacity, chez ? .95 : 0, .12);
    if (chez) { rondTour.position.x = mix(rondTour.position.x, chez.cote * ECART, .2); rondTour.material.color.setHex(chez.i ? 0x4aa8ff : 0xffc22e); rondTour.scale.setScalar(1 + .05 * sin(T * 5)); }
    for (const o of ondes) if (o.m.visible) { const k = (T - o.t) / o.vie; if (k >= 1) o.m.visible = false; else { o.m.scale.setScalar(.2 + o.max * (1 - (1 - k) ** 3)); o.m.material.opacity = (1 - k) ** 1.5; } }
    cirque.tick(dt, { danger: visible && allumee ? danger : 0, x: finie ? roi.cote * ECART : visible ? bombe.position.x : 0, peur: T < peur, fete: finie && T - final > .95, final: finie });
    // ----- Caméra : elle se rapproche de celui qui tient la bombe à mesure que ça chauffe -----
    const vise = finie ? roi.cote * .5 : visible && !vol ? joueurs[porteur].cote * (.6 + .5 * danger) : 0; // au final, le perdant reste au bord de l'image
    const plein = finie && T - final > .95 ? 1 : 0; cone.material.opacity = mix(cone.material.opacity, plein * (.34 + .03 * sin(T * 9)), .3); flaque.material.opacity = mix(flaque.material.opacity, plein * .5, .3); poursuite.intensity = mix(poursuite.intensity, plein * 5.5, .3);
    if (plein && !calme && Math.random() < dt * 26) grain(V(roi.cote * ECART + h(1.1), 4.2, .4 + h(.7)), V(h(.3), -.6, 0), { vie: 2.2, t0: .16, t1: .1, g: .7, feu: true, teinte: [0xffc22e, 0xffe9a0, 0xff8a2a][Math.floor(Math.random() * 3)] }); // pluie d'or
    camX = mix(camX, vise, .06); camZoom = mix(camZoom, finie ? 1.04 : vol ? 1 : 1.04 + .26 * danger, .06); secousse = max(0, secousse - dt * 1.6);
    const tanX = Math.tan(cam.fov * PI / 360) * cam.aspect, Z = max(5, 2.5 / tanX, 2.05 / Math.tan(cam.fov * PI / 360)) / camZoom, vue = .28 + min(1.45, .95 + .5 * max(0, 1.25 - cam.aspect)), q = calme ? 0 : secousse * secousse * .5;
    cam.position.set(camX + h(q), .95 + Z * .13 + h(q), Z); cam.lookAt(camX + h(q) * .4, vue, 0);
    penche = mix(penche, calme || !visible || vol ? 0 : joueurs[porteur].cote * .09 * danger, .06); cam.rotation.z += penche + h(q) * .25; // le cadre se penche avec la peur
    ciel.intensity = mix(1.05, .5, danger); soleil.intensity = mix(1.9, 1, danger); bleu.intensity = rose.intensity = 2.2 + danger; if (finie) { ciel.intensity = .34; soleil.intensity = .12; bleu.intensity = rose.intensity = .9; }
    partie = true;
    if (aRetailler) { aRetailler = false; rendu.setPixelRatio(min(devicePixelRatio, 1.5)); taille(); } // avant de dessiner : redimensionner efface l'image
    rendu.render(scene, cam);
    if (miroir) { const s = rendu.domElement, m = miroir.canvas; if (m.width !== s.width || m.height !== s.height) { m.width = s.width; m.height = s.height; } miroir.drawImage(s, 0, 0); }
    // Le téléphone peine (moins de 45 images par seconde pendant 1,5 s) : on allège, sans jamais tomber dans le flou
    if (vrai < .05) { duree += vrai; if (++images === 0) duree = 0; if (duree > 1.5) { if (images / duree < 45 && !allege) { allege = 1; aRetailler = true; } // ne pas couper les ombres en cours de partie : écran noir sous WebKit
      cadence = Math.round(images / duree); images = 0; duree = 0; } }
    // Où est la bombe à l'écran : le halo de lumière la suit
    petit.copy(visible ? bombe.position : V(0, .9, 0)).setY(.8).project(cam);
    nuit.style.setProperty("--hx", `${(petit.x + 1) * 50}%`); nuit.style.setProperty("--hy", `${(1 - petit.y) * 50}%`);
  }
  await rendu.compileAsync(scene, cam);
  if (vivant()) rendu.setAnimationLoop(image);

  return {
    tient(i) { porteur = i; visible = true; danger = 0; meche = 1; regard = false; const p = place(joueurs[i]); bombe.position.copy(p); },
    brule(d, m) { danger = d; meche = m; allumee = true; },
    etat: () => ({ cadence, allege }),
    regard(o) { regard = o; },
    grossit(n) { gros = 1 + min(.65, n * .085); },          // elle enfle à chaque passage : le prochain boum sera plus gros
    bravo(i, c = 0x6af0b0) { const j = joueurs[i]; cirque.flash(c, .45); onde(j.cote * ECART, .05, 0, { max: 1.8, vie: .5, c }); for (let k = 0; k < 16; k++) grain(V(j.cote * ECART, .7, .3), V(h(2.4), 1 + Math.random() * 2.6, h(1)), { vie: .7, t0: .22, t1: .04, g: 5, feu: true, teinte: k % 2 ? c : 0xffffff }); },
    ecran() { const p = (visible ? bombe.position.clone() : V(0, .8, 0)).project(cam), b = boite.getBoundingClientRect(); return [b.x + (p.x + 1) * b.width / 2, b.y + (1 - p.y) * b.height / 2]; },
    bulle(i, sorte, s = 1.5) { joueurs[i].emotes.show(sorte, s); },
    passe(vers, { duree = .5, haut = 1.5, tours = 1 } = {}) {
      const de = visible ? bombe.position.clone() : V(0, 4.5, 0);
      if (visible) joueurs[1 - vers].saute = T;
      visible = true; danger = 0; regard = false;
      return new Promise(fini => {
        vol = { de, vers, t: T, duree, haut, tours, sens: joueurs[vers].cote, fini: () => {
          porteur = vers; joueurs[vers].saute = T; secousse = max(secousse, .35); const p = bombe.position; onde(p.x, .03, p.z, { max: 1.7, vie: .4 });
          for (let k = 0; k < 10; k++) grain(V(p.x, p.y - R, p.z), V(h(2.4), .5, h(1.4)), { vie: .5, t0: .15, t1: .45, teinte: 0xd9c8b8, alpha: .55 }); fini();
        } };
      });
    },
    explose(i, fond) {
      const j = joueurs[i], o = bombe.position.clone(); visible = allumee = regard = false; danger = 0; secousse = 1.25; if (!calme) ralenti = performance.now() + 420;
      const f = gros; peur = T + 1.5; cirque.eteins(); setTimeout(() => cirque.rallume(), 1500); cirque.marque(o.x, o.z); gros = 1;
      onde(o.x, .04, o.z, { max: 6.5 * f, vie: .8, c: 0xff8a2a }); onde(o.x, .05, o.z, { max: 4 * f, vie: .55, c: 0xffffff }); onde(o.x, .9, o.z, { max: 4.4 * f, vie: .5, c: 0xffe2a0, debout: true });
      lueur.position.set(o.x, .9, o.z + .8); lueur.intensity = 90;
      j.souffle = T; j.suieFond = fond; joueurs[1 - i].saute = T;
      for (let k = 0; k < 34; k++) grain(o, V(h(5) * f, h(3) + 2, h(2.5)), { vie: .35 + .035 * k / 2, t0: 1.1 * f, t1: 2.3 * f * Math.random() + .3, feu: true, teinte: [0xffffff, 0xffd257, 0xff7a1f, 0xff3a14][k % 4] });
      for (let k = 0; k < 34; k++) grain(o, V(h(3.6), Math.random() * 4.2, h(2)), { vie: 1.1 + Math.random(), t0: .5, t1: 1.9 * f, teinte: [0x3a3d42, 0x6a6d70, 0xb8b2a8][k % 3], alpha: .85 });
      for (let k = 0; k < 44; k++) grain(o, V(h(5.5), 2 + Math.random() * 5.5, h(2.5)), { vie: 1.5, t0: .16, t1: .05, g: 9, feu: k % 3 > 0, teinte: k % 3 ? 0xffb03a : 0x1d232c });
      setTimeout(() => j.emotes.show("dizzy", 2.4), 1150);
      for (let k = 0; k < 8; k++) setTimeout(() => grain(V(j.pivot.position.x, j.haut, 0), V(h(.3), .8, .2), { vie: 1.3, t0: .15, t1: .55, teinte: 0x777777, alpha: .6 }), 1200 + 230 * k);
    },
    fin(gagnant) {
      finie = true; visible = allumee = false; final = T; roi = joueurs[gagnant]; joueurs.forEach(j => { j.fin = j.i === gagnant ? "gagne" : "perd"; j.suie = j.i === gagnant ? 0 : j.suie; if (j.i === gagnant) j.souffle = -9; });
      for (const m of [cone, flaque]) m.position.x = roi.cote * ECART; poursuite.position.x = roi.cote * ECART; poursuite.target.position.set(roi.cote * ECART, .6, 0);
    },
    /** Le gagnant se moque : "rire", "derriere" ou "toupie". */
    nargue(sorte) { roi.nargue = { sorte, t: T }; roi.emotes.show(sorte === "rire" ? "haha" : sorte === "derriere" ? "note" : "star", 2.2); const l = joueurs[1 - roi.i]; setTimeout(() => l.emotes.show(sorte === "derriere" ? "angry" : "sad", 1.8), 500); },
    ferme() {
      rendu.setAnimationLoop(null);
      ro.disconnect();
      for (const j of joueurs) for (const m of j.mats.keys()) m.dispose();
      for (const v of visages) v.dispose();
      disposeScene(scene); // les modèles viennent du cache partagé : ils ne sont pas libérés ici
      rendu.dispose(); rendu.forceContextLoss(); (miroir?.canvas ?? rendu.domElement).remove();
    },
  };
}

const INDEX = { me: 0, them: 1 };
const TAUNTS = { laugh: "rire", wiggle: "derriere", spin: "toupie" };
// La suie qui reste selon les vies perdues
const SUIE = [1, .62, .32, 0];

export function createBombScene(container, { mine, theirs, veil }) {
  let s = null, mort = false, porteur = null, gagnant = null;
  const ready = monte(container, [mine, theirs], veil, () => !mort).then(api => {
    if (mort) { api.ferme(); return; }
    s = api;
    if (gagnant) s.fin(INDEX[gagnant]); else if (porteur) s.tient(INDEX[porteur]);
  });
  return {
    ready,
    /** La bombe est chez lui, sans mise en scène (reprise après un rechargement). */
    hold(who) { porteur = who; s?.tient(INDEX[who]); },
    /** danger 0 → 1 ; left : part de la mèche qui reste. */
    burn(danger, left) { s?.brule(danger, left); },
    /** Elle vole chez lui ; la promesse se règle quand il l'attrape. */
    pass(who, options) { porteur = who; return s ? s.passe(INDEX[who], options) : new Promise(r => setTimeout(r, 500)); },
    /** L'instant de silence avant le boum : il nous regarde. */
    look(on) { s?.regard(on); },
    explode(who, livesLeft) { porteur = null; s?.explose(INDEX[who], SUIE[livesLeft]); },
    cheer(who) { s?.bravo(INDEX[who]); },
    grow(n) { s?.grossit(n); },
    bubble(who, kind, seconds) { s?.bulle(INDEX[who], kind, seconds); },
    /** Le final : le noir, puis une seule lumière sur le gagnant (à 0,95 s). */
    finish(who) { gagnant = who; s?.fin(INDEX[who]); },
    /** Le gagnant se moque : laugh, wiggle ou spin. */
    taunt(kind) { if (gagnant) s?.nargue(TAUNTS[kind] ?? "rire"); },
    /** Où est la bombe, en pixels de la page. */
    where: () => s?.ecran() ?? null,
    stats: () => s?.etat() ?? null,
    dispose() { mort = true; s?.ferme(); s = null; },
  };
}
