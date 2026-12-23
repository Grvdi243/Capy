// Essai jetable : la scène 3D de la Bombe. Deux compagnons face à face dans le pré, une bombe qui a mauvais esprit.
import * as THREE from "three";
import { animalPath, placeModel } from "../../js/models3d.js";
import { rigAnimal } from "../../js/rig.js";
import { createField } from "../../js/rooms.js";
import { createEmotes } from "../../js/emotes.js";
import { tailleDe } from "../../js/compagnons.js";

const ECART = 1.32, R = .36, { sin, cos, abs, min, max, PI } = Math;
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

export async function creeScene(boite, looks) { // looks : [moi (à gauche), l'autre (à droite)]
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  rendu.setPixelRatio(min(devicePixelRatio, 2));
  boite.prepend(rendu.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const ciel = new THREE.HemisphereLight(0xffffff, 0x85898c, 1.4), soleil = new THREE.DirectionalLight(0xffffff, 1.8);
  soleil.position.set(3, 6, 5);
  const pre = createField(), br = pre.userData.fog;
  scene.add(ciel, soleil, pre); scene.fog = new THREE.Fog(br.color, br.near, br.far);
  const lueur = new THREE.PointLight(0xff8a2a, 0, 5); scene.add(lueur); // la mèche éclaire celui qui tient la bombe

  // ---------- Les deux animaux ----------
  const ombre = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .22, depthWrite: false });
  const rondOmbre = r => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), ombre); m.rotation.x = -PI / 2; m.position.y = .012; scene.add(m); return m; };
  const joueurs = await Promise.all(looks.map(async (look, i) => {
    const corps = await placeModel(animalPath(null, look), { height: 1.5 * tailleDe(look) / 1.7 });
    const pivot = new THREE.Group(); pivot.add(corps); scene.add(pivot);
    const mats = new Map();
    const j = { i, cote: i ? 1 : -1, pivot, corps, rig: null, mats, haut: corps.userData.box.max.y, avant: corps.userData.box.max.z,
      suie: 0, suieFond: 0, saute: -9, souffle: -9, fin: null, emotes: createEmotes(scene), ombre: rondOmbre(.7) };
    j.rig = rigAnimal(corps, null, look);
    corps.traverse(o => { const m = o.material; if (m?.color && !/^Yeux/.test(m.name)) mats.set(m, [m.color.clone(), m.emissive?.clone()]); });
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
  bombe.add(boule, col, fil); scene.add(bombe);
  const ombreB = rondOmbre(.36);
  const texFeu = rond([[0, "#fff"], [.25, "#ffe37a"], [.55, "#ff8a1fcc"]], "#ff5a0000"), texFumee = rond([[0, "#fffd"], [.7, "#fff9"]], "#fff0");
  const flamme = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFeu, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(flamme);

  // ---------- Particules : étincelles, fumée, suie (une réserve réutilisée) ----------
  const grains = Array.from({ length: 90 }, () => {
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
  let T = 0, avantT = performance.now(), porteur = 0, danger = 0, meche = 1, allumee = false, visible = false, vol = null, secousse = 0, regard = false, finie = false, etinc = 0;
  let camX = 0, camZoom = 1;
  const angleDe = j => -j.cote * .95, place = j => { const a = angleDe(j), d = j.avant * .8 + R + .12; return V(j.cote * ECART + sin(a) * d, R, cos(a) * d); };
  const taille = () => {
    const w = boite.clientWidth, hh = boite.clientHeight; if (!w || !hh) return;
    rendu.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix();
  };
  new ResizeObserver(taille).observe(boite); taille();
  const petit = new THREE.Vector3();

  function anime(j) {
    const tient = visible && !vol && porteur === j.i && allumee, k = tient ? danger : 0;
    const p = { sit: 0, walk: 0, phase: T * 6, headYaw: 0, headPitch: 0, headRoll: 0, breath: .02 * sin(T * 3), tail: .25 * sin(T * 3), joie: 0, triste: 0 };
    let x = j.cote * ECART, y = 0, z = 0, rz = 0, rx = 0, ry = angleDe(j), ec = 1;
    if (j.fin === "gagne") { y = abs(sin(T * 6)) * .42; p.joie = 1; p.tail = sin(T * 16) * .5; rx = sin(T * 8) * .08; ry *= .5; }
    else if (j.fin === "perd") { p.sit = 1; p.triste = 1; p.headPitch = .4; ry *= .5; }
    else if (tient) {                       // il n'ose plus bouger : il recule la tête, tremble, sautille d'une patte sur l'autre
      x += j.cote * .12 * k + (calme ? 0 : h(.018 + .03 * k)); rz = calme ? 0 : h(.012 * k);
      p.headPitch = -.18 - .25 * k; p.headYaw = .12 * sin(T * (3 + 9 * k)); p.walk = .15 + .6 * k; p.phase = T * (7 + 14 * k); p.tail = sin(T * 20) * .3 * k;
      if (regard) { p.walk = 0; p.headPitch = 0; p.headYaw = -ry * .9; x = j.cote * ECART; rz = 0; } // l'instant de silence : il nous regarde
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
    for (const [m, [c, e]] of j.mats) { const f = (1 - .96 * j.suie) ** 2; m.color.copy(c).multiplyScalar(f); if (e) m.emissive.copy(e).multiplyScalar(f); }
    j.emotes.tick(performance.now() / 1000, x - .4 * (j.cote > 0 ? 1.6 : 0), j.haut + y + .05, .2);
  }

  function image() {
    const n = performance.now(), dt = min(.05, (n - avantT) / 1000); avantT = n; T += dt;
    joueurs.forEach(anime);
    // ----- La bombe -----
    bombe.visible = ombreB.visible = visible; flamme.visible = visible && allumee && !regard;
    if (visible) {
      const enflee = 1 + .14 * danger + (allumee && !regard ? .05 * sin(T * (6 + 26 * danger)) * (.4 + danger) : 0);
      if (vol) {
        const k = min(1, (T - vol.t) / vol.duree), a = vol.de, b = vol.a;
        bombe.position.set(mix(a.x, b.x, k), mix(a.y, b.y, k) + sin(k * PI) * vol.haut, mix(a.z, b.z, k));
        bombe.rotation.z = -vol.sens * k * 2 * PI * vol.tours;
        if (k >= 1) { const f = vol.fini; vol = null; bombe.rotation.z = 0; f(); }
      } else {
        const j = joueurs[porteur]; bombe.position.copy(place(j));
        if (!calme && !regard) { bombe.position.x += h(.022 * danger); bombe.position.y += abs(sin(T * 9)) * .05 * danger; }
        bombe.rotation.y = -j.cote * (regard ? 0 : -.35);
      }
      bombe.scale.set(enflee, 2 - enflee < .9 ? .95 : enflee, enflee);
      const v = regard ? 0 : danger > .72 ? 2 : danger > .25 ? 1 : 0; if (peau.map !== visages[v]) peau.map = visages[v];
      peau.emissiveIntensity = regard ? 0 : danger > .3 ? .35 * danger * (.5 + .5 * sin(T * (8 + 24 * danger))) : 0;
      ombreB.position.set(bombe.position.x, .014, bombe.position.z); ombreB.scale.setScalar(max(.3, 1.1 - bombe.position.y * .35));
      const long = .12 + .88 * meche; fil.geometry.setDrawRange(0, Math.ceil(TR * long) * cote * 6);
      bombe.updateMatrixWorld(); flamme.position.copy(bombe.localToWorld(courbe.getPoint(long, petit)));
      flamme.scale.setScalar(.3 + .16 * danger + Math.random() * .14);
      if (flamme.visible && (etinc += dt * (22 + 40 * danger)) > 1) { etinc = 0; grain(flamme.position, V(h(1), .6 + Math.random() * 1.4, h(.6)), { vie: .35, t0: .09, t1: .02, g: 5, feu: true }); }
      lueur.position.copy(flamme.position); 
    }
    lueur.intensity = mix(lueur.intensity, flamme.visible ? 1.5 + 9 * danger * (.7 + .3 * Math.random()) : 0, .3);
    for (const q of grains) if (q.s.visible) {
      const k = (T - q.ne) / q.vie; if (k >= 1) { q.s.visible = false; continue; }
      q.v.y -= q.g * dt; if (!q.g) q.v.multiplyScalar(1 - 2.4 * dt); q.s.position.addScaledVector(q.v, dt);
      if (q.g && q.s.position.y < .04) { q.s.position.y = .04; q.v.y *= -.4; }
      q.s.scale.setScalar(mix(q.t0, q.t1, k)); q.s.material.opacity = q.alpha * (1 - k * k);
    }
    // ----- Caméra : elle se rapproche de celui qui tient la bombe à mesure que ça chauffe -----
    const vise = visible && !vol && !finie ? joueurs[porteur].cote * (.28 + .75 * danger) : 0;
    camX = mix(camX, vise, .06); camZoom = mix(camZoom, finie || vol ? 1 : 1 + .42 * danger, .06); secousse = max(0, secousse - dt * 1.6);
    const tanX = Math.tan(cam.fov * PI / 360) * cam.aspect, Z = max(5, 2.5 / tanX) / camZoom, vue = min(1.45, .95 + .5 * max(0, 1.25 - cam.aspect)), q = calme ? 0 : secousse * secousse * .5;
    cam.position.set(camX + h(q), .95 + Z * .13 + h(q), Z); cam.lookAt(camX + h(q) * .4, vue, 0);
    ciel.intensity = mix(1.4, .8, danger); soleil.intensity = mix(1.8, 1, danger);
    rendu.render(scene, cam);
    // Où est la bombe à l'écran : le halo de lumière la suit
    petit.copy(visible ? bombe.position : V(0, .9, 0)).setY(.8).project(cam);
    boite.style.setProperty("--hx", `${(petit.x + 1) * 50}%`); boite.style.setProperty("--hy", `${(1 - petit.y) * 50}%`);
  }
  await rendu.compileAsync(scene, cam);
  rendu.setAnimationLoop(image);

  return {
    tient(i) { porteur = i; visible = true; danger = 0; meche = 1; regard = false; const p = place(joueurs[i]); bombe.position.copy(p); },
    brule(d, m) { danger = d; meche = m; allumee = true; },
    regard(o) { regard = o; },
    bulle(i, sorte, s = 1.5) { joueurs[i].emotes.show(sorte, s); },
    passe(vers, { duree = .62, haut = 1.5, tours = 1 } = {}) {
      const de = visible ? bombe.position.clone() : V(0, 4.5, 0);
      if (visible) joueurs[1 - vers].saute = T;
      visible = true; danger = 0; regard = false;
      return new Promise(fini => {
        vol = { de, a: place(joueurs[vers]), t: T, duree, haut, tours, sens: joueurs[vers].cote, fini: () => { porteur = vers; joueurs[vers].saute = T; fini(); } };
      });
    },
    explose(i, fond) {
      const j = joueurs[i], o = bombe.position.clone(); visible = allumee = regard = false; danger = 0; secousse = 1;
      j.souffle = T; j.suieFond = fond; joueurs[1 - i].saute = T;
      for (let k = 0; k < 14; k++) grain(o, V(h(4), h(3) + 1.5, h(2)), { vie: .45, t0: .9, t1: 1.7, feu: true });
      for (let k = 0; k < 26; k++) grain(o, V(h(3.2), Math.random() * 3.2, h(2)), { vie: 1.2 + Math.random(), t0: .5, t1: 1.6, teinte: [0x3a3d42, 0x6a6d70, 0xb8b2a8][k % 3], alpha: .85 });
      for (let k = 0; k < 24; k++) grain(o, V(h(4.5), 2 + Math.random() * 4, h(2)), { vie: 1.4, t0: .12, t1: .06, g: 9, teinte: k % 2 ? 0x1d232c : 0xe0c48e });
      setTimeout(() => j.emotes.show("dizzy", 2.4), 1150);
      for (let k = 0; k < 8; k++) setTimeout(() => grain(V(j.pivot.position.x, j.haut, 0), V(h(.3), .8, .2), { vie: 1.3, t0: .15, t1: .55, teinte: 0x777777, alpha: .6 }), 1200 + 230 * k);
    },
    fin(gagnant) { finie = true; visible = allumee = false; joueurs.forEach(j => { j.fin = j.i === gagnant ? "gagne" : "perd"; }); },
    ferme() {
      rendu.setAnimationLoop(null);
      for (const j of joueurs) for (const [m, [c, e]] of j.mats) { m.color.copy(c); if (e) m.emissive.copy(e); } // matières partagées : rendues propres
      rendu.dispose(); rendu.forceContextLoss(); rendu.domElement.remove();
    },
  };
}
