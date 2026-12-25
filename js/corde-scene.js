// ============================================================
//  La scène du tir à la corde (Three.js) : deux compagnons, une corde, une fosse de boue, la kermesse autour (js/kermesse.js).
//  createRopeScene(container, { mine, theirs }) ; mine / theirs = { species, look, age, tenue }. « me » à gauche, « them » à droite.
//  Le spectacle seulement : les points sont comptés par le serveur. Appelée avant d'être prête, elle retient l'essentiel
//  (qui mène, le résultat) et ignore le reste.
//  La fin : un dernier coup, le perdant décolle, plonge dans la boue (SPLASH secondes après finish) et en ressort marron.
// ============================================================
import * as THREE from "three";
import { creerRendu } from "./rendu.js";
import { tailleA } from "./croissance.js";
import { monteActeur, moque } from "./duelliste.js";
import { COMPAGNONS } from "./compagnons.js";
import { createEmotes } from "./emotes.js";
import { createKermesse } from "./kermesse.js";
import { disposeScene } from "./models3d.js";
import { libererScene } from "./animals.js";

export const SPLASH = .95; // du résultat au plouf : l'écran et les sons s'y calent
const PEAU = /Corps|Assis|Debout|Pelage|Paupiere|[Mm]eche|[Cc]ouche|[Pp]oil/, ECLAIRCI = { "alpaga-noir": 24 }; // la boue assombrit la fourrure : sur du noir, il faut au contraire l'éclaircir pour la voir
const ECART = 1.5, PROF = .15, RAYON = .05, ANNEAUX = 110, COTES = 9;
const { sin, cos, abs, PI, min, max, random } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k, borne = x => min(1, max(0, x)), doux = k => { k = borne(k); return k * k * (3 - 2 * k); }, h = (a = 1) => (random() - .5) * 2 * a;
const calme = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const toile = (w, hh, f, rx = 1) => { const c = document.createElement("canvas"); c.width = w; c.height = hh; f(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.x = rx; t.anisotropy = 4; return t; };
// Trois torons, leurs creux et quelques fibres ; clair : la couleur, sinon le relief
const brins = clair => g => {
  g.fillStyle = clair ? "#e6c48d" : "#999"; g.fillRect(0, 0, 128, 128);
  const tons = clair ? [[0, "#b98a54"], [.2, "#efcf98"], [.55, "#fff0cd"], [1, "#cfa368"]] : [[0, "#555"], [.5, "#fff"], [1, "#555"]];
  for (let i = -128; i < 256; i += 43) { const d = g.createLinearGradient(i, 0, i + 43, 0); for (const [k, c] of tons) d.addColorStop(k, c); g.save(); g.transform(1, 0, 1, 1, 0, 0); g.fillStyle = d; g.fillRect(i - 128, 0, 43.5, 128); g.fillRect(i, 0, 43.5, 128); g.restore(); }
  for (let i = 0; i < 260; i++) { g.strokeStyle = i % 2 ? "#fff3d233" : "#6b461f33"; const x = random() * 128, y = random() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y + 12); g.stroke(); }
};

/** La corde et son foulard : { groupe, trace(points, milieu, T, elan) }. Rien n'est créé à chaque image. (Aussi pour l'affiche, design/affiches.html.) */
export function fabriqueCorde() {
  const groupe = new THREE.Group(), couleur = toile(128, 128, brins(true), 30); couleur.colorSpace = THREE.SRGBColorSpace;
  const n = (ANNEAUX + 1) * (COTES + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i <= ANNEAUX; i++) for (let k = 0; k <= COTES; k++) {
    uv.set([i / ANNEAUX, k / COTES], (i * (COTES + 1) + k) * 2);
    if (i < ANNEAUX && k < COTES) { const a = i * (COTES + 1) + k, b = a + COTES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const corde = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: couleur, bumpMap: toile(128, 128, brins(false), 30), bumpScale: 3, roughness: .9, side: THREE.DoubleSide })); corde.castShadow = true; corde.frustumCulled = false;
  const pois = toile(128, 256, g => { g.fillStyle = "#d9432b"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#ffe9c4"; for (let y = 16; y < 256; y += 34) for (let x = 0; x < 160; x += 34) { g.beginPath(); g.arc(x + (y % 68 > 30 ? 17 : 0), y, 6, 0, 7); g.fill(); } }); pois.colorSpace = THREE.SRGBColorSpace;
  const tissu = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, map: pois }), foulard = new THREE.Group();
  const noeud = new THREE.Mesh(new THREE.SphereGeometry(.13, 24, 18), tissu); noeud.scale.set(1, .85, .9); foulard.add(noeud);
  const pans = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 14), tissu); m.castShadow = true; m.frustumCulled = false; foulard.add(m); return { s, m }; });
  groupe.add(corde, foulard);
  const courbe = new THREE.CatmullRomCurve3([], false, "centripetal"), p = V(0, 0, 0), q = V(0, 0, 0), t = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), REF = V(.05, .25, 1).normalize();
  return {
    groupe, foulard,
    trace(points, milieu, T, elan = 0, pose = 0) { // pose : 0 il pend, 1 il est étalé par terre
      courbe.points = points;
      courbe.getPoint(0, p); courbe.getPoint(1 / ANNEAUX, q);
      for (let i = 0; i <= ANNEAUX; i++) {
        t.subVectors(q, p).normalize(); a.crossVectors(REF, t).normalize(); b.crossVectors(t, a);
        const r = i % ANNEAUX ? RAYON : 0; // les deux bouts sont fermés
        for (let k = 0; k <= COTES; k++) {
          const w = 2 * PI * k / COTES, j = (i * (COTES + 1) + k) * 3, x = a.x * cos(w) + b.x * sin(w), y = a.y * cos(w) + b.y * sin(w), z = a.z * cos(w) + b.z * sin(w);
          if (r) { nor[j] = x; nor[j + 1] = y; nor[j + 2] = z; } else { const sens = i ? 1 : -1; nor[j] = sens * t.x; nor[j + 1] = sens * t.y + .6; nor[j + 2] = sens * t.z + .6; } // la coupe prend la lumière
          pos[j] = p.x + x * r; pos[j + 1] = p.y + y * r; pos[j + 2] = p.z + z * r;
        }
        if (i < ANNEAUX - 1) { p.copy(q); courbe.getPoint((i + 2) / ANNEAUX, q); } else p.copy(q);
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      foulard.position.copy(milieu); foulard.rotation.set(-1.25 * pose, 0, calme ? 0 : .08 * sin(T * 3) * (1 - pose));
      for (const { s, m } of pans) { // deux pans d'étoffe qui pendent, s'évasent et flottent
        const g = m.geometry.attributes, vent = calme ? 0 : 1 - pose;
        for (let i = 0; i < g.position.count; i++) { const u = g.uv.getX(i) - .5, v = 1 - g.uv.getY(i), l = .07 + .2 * v; g.position.setXYZ(i, s * (.03 + .17 * v) + u * l + elan * .3 * v * v, -.05 - .56 * v - .07 * v * (1 - 4 * u * u), .05 + .035 * sin(u * 13 + s) * v + .03 * vent * sin(T * 3 + v * 5 + s) * v); }
        g.position.needsUpdate = true; m.geometry.computeVertexNormals();
      }
    },
  };
}

/** Le soleil de la kermesse, le même que dans Blender (tools/kermesse/atelier.py) : les ombres tombent du même côté. */
export function soleilKermesse(scene) {
  const soleil = new THREE.DirectionalLight(0xfffbf2, 2.15), contre = new THREE.DirectionalLight(0xdff1ff, 1.3); contre.position.set(3, 4, -6);
  soleil.position.set(-4.2, 8, 6); soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .03; soleil.shadow.radius = 4;
  Object.assign(soleil.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.ShadowMaterial({ color: 0x1c2410, opacity: .42, depthWrite: false })); sol.rotation.x = -PI / 2; sol.position.y = .012; sol.receiveShadow = true;
  scene.add(new THREE.HemisphereLight(0xe4f2ff, 0x9cc47e, 1.45), soleil, contre, sol);
}

async function monte(boite, qui, vivant) {
  libererScene(); // deux grandes scènes à la fois : trop pour un téléphone
  const rendu = creerRendu({ antialias: true, alpha: true });
  rendu.setPixelRatio(min(devicePixelRatio, 3)); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap; rendu.debug.checkShaderErrors = import.meta.env.DEV;
  // Safari : la scène peut être dessinée mais pas affichée ; recopiée sur un canvas simple, elle s'affiche toujours (voir js/bombe-scene.js)
  const miroir = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent) ? document.createElement("canvas").getContext("2d") : null;
  boite.prepend(miroir ? miroir.canvas : rendu.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), fete = createKermesse(), corde = fabriqueCorde();
  soleilKermesse(scene); scene.add(fete.groupe, corde.groupe);
  // Sous le niveau du sol, rien ne se voit : le perdant s'enfonce vraiment dans la boue
  const cache = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshBasicMaterial({ colorWrite: false })); cache.rotation.x = -PI / 2; cache.position.set(0, -.004, 3); cache.renderOrder = -5; cache.visible = false; scene.add(cache);

  const joueurs = await Promise.all(qui.map(async (joueur, i) => {
    const taille = .92 + (tailleA(joueur.age ?? 2 / 3) - .8) / .45 * .16; // la croissance se voit, sans que personne sorte du cadre
    const a = await monteActeur(joueur, espece => 1.62 * taille * espece / 1.7, vivant); scene.add(a.pivot);
    return { ...a, i, cote: i ? 1 : -1, oiseau: COMPAGNONS[a.look].corps === "oiseau", tire: -9, glisse: -9, saute: -9, boue: 0, fin: null, nargue: null, emotes: createEmotes(scene) };
  }));
  await fete.prete;

  // ---------- Mottes et gouttes de boue (une réserve réutilisée) ----------
  const forme = new THREE.IcosahedronGeometry(1, 4), fp = forme.attributes.position;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), k = 1 + .22 * sin(3.1 * x + 1) * cos(2.7 * y) + .16 * sin(5 * z + 2 * x); fp.setXYZ(i, x * k, y * k * .8, z * k); }
  forme.computeVertexNormals();
  const terre = [new THREE.MeshStandardMaterial({ color: 0x7d4c2b, roughness: .35 }), new THREE.MeshStandardMaterial({ color: 0x9a683d, roughness: .8 })];
  const mottes = Array.from({ length: 130 }, (_, i) => { const m = new THREE.Mesh(forme, terre[i % 2]); m.visible = false; m.castShadow = i < 60; scene.add(m); return { m, v: V(0, 0, 0), t: 0, r: 0 }; });
  let quelle = 0;
  function motte(x, y, z, vx, vy, vz, r) { const g = mottes[quelle = (quelle + 1) % mottes.length]; g.m.visible = true; g.t = 0; g.r = r; g.m.position.set(x, y, z); g.v.set(vx, vy, vz); }
  const jette = (x, sens, n) => { for (let i = 0; i < (calme ? n / 4 : n); i++) motte(x + h(.25), .06, PROF + h(.3), sens * (.5 + random() * 2), 1.2 + random() * 2.6, h(1.2), .018 + random() ** 2 * .06); };
  // Le plouf : une couronne de boue qui s'ouvre, et des ronds dans la fosse
  const ronds = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 64), new THREE.MeshBasicMaterial({ color: 0xc79566, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(0, .03, PROF); m.visible = false; scene.add(m); return m; });
  function plouf(x) {
    for (let k = 0; k < (calme ? 18 : 96); k++) { const w = 2 * PI * k / 96 + h(.1), f = .8 + random() * 2.4; motte(x + cos(w) * .35, .08, PROF + sin(w) * .25, cos(w) * f, 2.2 + random() * 4.2, sin(w) * f * .8 + .5, .025 + random() ** 2 * .1); }
    plongeon = T; secousse = 1.6;
  }

  // Où il mord la corde : sous le bout du museau, ou au bout du bec
  const gueules = [V(0, 0, 0), V(0, 0, 0)];
  function gueule(j) {
    j.pivot.updateMatrixWorld(true); const b = j.rig.headBox, v = gueules[j.i];
    if (j.oiseau) v.set((b.min.x + b.max.x) / 2, mix(b.min.y, b.max.y, .3), b.max.z * .97); else { b.getCenter(v).lerp(j.rig.snout, .97); v.y -= .035; }
    return j.rig.head.localToWorld(v);
  }

  // ---------- État ----------
  let T = 0, avant = performance.now(), mene = 0, but = 0, joie = 0, secousse = 0, tension = 0, tendu = 0, final = -1, plongeon = -9, roi = null, egal = false, depart = 0, zoom = 1, camX = 0, images = 0, duree = 0, allege = 0, cadence = 0, aRetailler = false, prete = false;
  const bosse = (t0, d) => { const k = (T - t0) / d; return k > 0 && k < 1 ? sin(k * PI) : 0; };
  const taille = () => { const w = boite.clientWidth, hh = boite.clientHeight; if (!w || !hh) return; rendu.setSize(w, hh, false); cam.aspect = w / hh; };
  const ro = new ResizeObserver(() => { taille(); if (prete) dessine(); }); ro.observe(boite); taille();
  const petit = V(0, 0, 0), milieu = V(0, 0, 0), fil = Array.from({ length: 16 }, () => V(0, 0, 0)), MARRON = new THREE.Color(0x8a5230);

  function anime(j) {
    const y0 = bosse(j.tire, .6), g0 = bosse(j.glisse, .65), force = -j.cote * mene, repos = -j.cote * 1.15;
    const p = { sit: 0, walk: .3 + .6 * max(y0, g0) + .15 * tendu, phase: (5 + 3 * tendu) * T + 6 * y0, headPitch: -.04 - .1 * y0 + .12 * g0, headYaw: j.cote * .16, headRoll: 0, tail: .35 * sin(T * 9), joie: 0, triste: 0, breath: .02 * sin(T * 4) };
    let x = j.cote * (ECART + .24 * y0 - .2 * g0) - mene * .55, y = 0, ry = repos, rz = 0, rx = -.13 - .05 * force - .2 * y0 + .16 * g0 + (calme ? 0 : .01 * sin(T * 17)); // arc-bouté en arrière ; l'autre pique du nez
    const f = T - final, s0 = calme ? 0 : 1;
    if (final >= 0 && egal) { rx *= 1 - doux(f / .5); p.walk = 0; p.sit = doux((f - .3) / .6); p.joie = .6; p.headYaw = j.cote * .7 * sin(T * 1.6); ry = mix(repos, repos * .45, doux(f / .8)); }
    else if (final >= 0 && j === roi) {
      const n = j.nargue && T - j.nargue.t < 2.7 ? j.nargue : null, tir = f < .3 ? sin(f / .3 * PI) : 0; j.depuis ??= x; x = mix(j.depuis, j.cote * (ECART + .2), doux(f / 1.2)) + j.cote * .3 * tir;
      rx = f < .5 ? -.35 * (1 - doux(f / .5)) : 0; p.walk = 0; ry = mix(repos, repos * .55, doux((f - .4) / .6));
      if (n) { const m = moque(n.sorte, T - n.t, p, { cote: j.cote, ry, calme }); x += m.dx; y = m.y; ry = m.ry; rz = m.rz; }
      else if (f > SPLASH) { y = s0 * abs(sin(T * 6)) * .3; p.joie = 1; p.tail = sin(T * 16) * .5; }
    } else if (final >= 0) { // il décolle, tournoie, plonge ; puis il refait surface, assis dans la boue
      j.depuis ??= x; const v = borne((f - .18) / (SPLASH - .18));
      x = mix(j.depuis, j.cote * .2, v ** .8);
      if (v < 1) { y = s0 * sin(v * PI) * 1.25; rx = mix(-.13, .5, v); rz = s0 * -j.cote * v * 2 * PI; p.walk = 1; p.phase = T * 26; p.headPitch = -.3; }
      else {
        const m = f - SPLASH, sort = doux((m - .45) / .5); y = mix(-1.5, -.13, sort) + .02 * sin(T * 2.2); rx = 0; ry = mix(repos, -j.cote * .35, sort); p.walk = 0; p.sit = 1; p.triste = 1;
        p.headPitch = .16 + .05 * sin(T * 1.4); p.headYaw = -ry * .4; p.headRoll = m > .9 && m < 2.1 ? s0 * .3 * sin(T * 24) * (1 - (m - .9) / 1.2) : .06 * sin(T * .9); // il s'ébroue
        j.boue = 1; if (m > .9 && m < 2 && random() < .35 * s0) motte(x + h(.3), j.haut * .8, PROF + .2, h(3), 1 + random() * 1.5, h(1), .02 + random() * .02);
        if (m > 2 && random() < dtVu * 2.2) motte(x + h(.35), .25 + random() * j.haut * .6, PROF + .45, 0, 0, 0, .016 + random() * .014); // ça goutte encore
      }
    } else if (!depart) { rx *= .45; p.walk = .12; }
    j.pivot.position.set(x, y, PROF); j.pivot.rotation.set(0, ry, rz); j.corps.rotation.x = rx;
    j.rig.pose(p);
    if (j.boue !== j.vu) { j.vu = j.boue; for (const [m, [c, e]] of j.mats) { m.color.copy(c); if (j.boue) m.color.multiply(MARRON).multiplyScalar((PEAU.test(m.name) && ECLAIRCI[j.look]) || 1.15); if (e) m.emissive.copy(e).multiplyScalar(j.boue ? .2 : 1); } }
    j.emotes.tick(performance.now() / 1000, x - .4, j.haut + max(0, y) + .05, .4);
  }

  // Seize points : le bout qui traîne à gauche (0 à 3), une gueule (4), l'entre-deux (5 à 10), l'autre gueule (11), le bout de droite (12 à 15)
  const TRAINE = [[.35, 0, -.42], [.9, .06, -.5], [1.6, .05, -.1], [2.1, .05, .62]]; // de la gueule vers le bout : il retombe derrière l'animal, puis file dans l'herbe
  function lienCorde() {
    const bouts = joueurs.map(gueule), f = T - final, lache = final >= 0 && !egal ? doux((f - .2) / .35) : 0, tombe = final >= 0 && egal ? doux(f / .5) : lache;
    if (lache) bouts[1 - roi.i].lerp(petit.set(roi.cote * .25, .05, 1.15), lache); // le perdant a lâché : son bout tombe devant la fosse
    for (const { i, cote } of joueurs) TRAINE.forEach(([dx, y, z], e) => {
      const q = bouts[i], v = fil[i ? 12 + e : 3 - e].set(q.x + cote * dx, y || q.y * .42, z);
      if (lache && i !== roi.i) v.lerp(petit.set(q.x + cote * .16 * (e + 1), .05, 1.15 + .07 * (e + 1)), lache);
    });
    fil[4].copy(bouts[0]); fil[11].copy(bouts[1]);
    const creux = mix(.1 * (1 - max(...joueurs.map(j => bosse(j.tire, .6)))), .3, tombe);
    for (let i = 1; i < 7; i++) {
      const k = i / 7, v = fil[4 + i].lerpVectors(bouts[0], bouts[1], k); v.z += .5 * tombe * sin(k * PI);
      v.y = max(.05, v.y - 4 * creux * k * (1 - k) + (calme ? 0 : .02 * sin(T * 40 + i) * min(1, secousse) * (1 - tombe)));
    }
    milieu.lerpVectors(fil[7], fil[8], .5); milieu.y += .01;
    corde.trace(fil, milieu, T, calme ? 0 : min(1, secousse) * sin(T * 14) * (1 - tombe), tombe);
  }

  function dessine() {
    rendu.render(scene, cam);
    if (miroir) { const s = rendu.domElement, m = miroir.canvas; if (m.width !== s.width || m.height !== s.height) { m.width = s.width; m.height = s.height; } miroir.drawImage(s, 0, 0); }
  }
  let dtVu = 0;
  function image() {
    const n = performance.now(), vrai = min(.05, (n - avant) / 1000), dt = dtVu = vrai; avant = n; T += dt;
    mene = mix(mene, final >= 0 ? 0 : but, .07); joie = max(final >= 0 && T - final > SPLASH ? .85 : .3 * tendu, joie - dt * .6); secousse = max(0, secousse - dt * 2.4); tendu = mix(tendu, final >= 0 ? 0 : tension, .05);
    if (final >= 0 && !egal && plongeon < 0 && T - final >= SPLASH) plouf(-roi.cote * .2);
    cache.visible = final >= 0 && !egal && T - final > SPLASH;
    joueurs.forEach(anime); lienCorde();
    for (const g of mottes) if (g.m.visible) {
      g.t += dt; g.v.y -= 8 * dt; g.m.position.addScaledVector(g.v, dt); if (g.v.x) g.m.rotation.x += 7 * dt;
      if (g.m.position.y < .03 && g.v.y < 0) { g.v.set(0, 0, 0); g.m.position.y = .02; }
      g.m.scale.setScalar(g.r * min(1, max(0, 1.6 - g.t) * 4)); if (g.t > 1.6) g.m.visible = false;
    }
    ronds.forEach((m, i) => { const k = (T - plongeon - i * .16) / 1.1; m.visible = plongeon > 0 && k > 0 && k < 1; if (m.visible) { m.scale.set(.25 + .85 * k, .2 + .65 * k, 1); m.material.opacity = .7 * (1 - k); } });
    fete.tick(T, { x: final >= 0 && !egal ? 0 : milieu.x, joie });
    const f = final >= 0 && !egal ? doux((T - final - .3) / .8) : 0;
    camX = mix(camX, f ? roi.cote * .35 * f : -mene * .3, .08); zoom = mix(zoom, 1 + .05 * joie * (1 - f) + .09 * tendu + .06 * f, .08);
    const q = calme ? 0 : .025 * secousse + .006 * tendu;
    fete.cadre(cam, { x: camX + h(q), dy: h(q), zoom });
    if (aRetailler) { aRetailler = false; rendu.setPixelRatio(min(devicePixelRatio, 2)); taille(); fete.cadre(cam, { x: camX, zoom }); }
    prete = true; dessine();
    // Le téléphone peine (moins de 45 images par seconde pendant 1,5 s) : on allège, jamais sous 2 points par pixel (flou)
    if (vrai < .05) { duree += vrai; images++; if (duree > 1.5) { cadence = Math.round(images / duree); if (cadence < 45 && !allege) { allege = 1; aRetailler = true; } images = 0; duree = 0; } }
  }
  fete.cadre(cam, {}); await rendu.compileAsync(scene, cam);
  if (vivant()) rendu.setAnimationLoop(image);

  return {
    mene(r) { but = max(-1, min(1, r)); }, demarre() { depart = 1; joie = 1; }, tension(k) { tension = k; },
    tire(i) { const a = joueurs[i], b = joueurs[1 - i]; a.tire = T; b.glisse = T; joie = 1; secousse = 1; jette(a.pivot.position.x + a.cote * .1, a.cote * .6, 12); jette(b.pivot.position.x - b.cote * .3, -b.cote * .7, 16); },
    fin(gagnant) { if (final >= 0) return; depart = 1; final = T; egal = gagnant === null; roi = egal ? null : joueurs[gagnant]; if (roi) { joueurs[1 - gagnant].glisse = -9; setTimeout(() => joueurs[1 - gagnant].emotes.show("dizzy", 2.2), (SPLASH + 1) * 1000); } else joueurs.forEach(j => j.emotes.show("note", 2)); secousse = 1; joie = 1; },
    nargue(sorte) { if (!roi) return; roi.nargue = { sorte, t: T }; roi.emotes.show(sorte === "rire" ? "haha" : sorte === "derriere" ? "note" : "star", 2.2); const l = joueurs[1 - roi.i]; setTimeout(() => l.emotes.show(sorte === "derriere" ? "angry" : "sad", 1.8), 500); },
    ecran(i) { const p = petit.copy(i === null ? milieu : joueurs[i].pivot.position).setY(i === null ? milieu.y : .7).project(cam), b = boite.getBoundingClientRect(); return [b.x + (p.x + 1) * b.width / 2, b.y + (1 - p.y) * b.height / 2]; },
    etat: () => ({ cadence, allege, final: final >= 0 ? T - final : null }),
    ferme() {
      rendu.setAnimationLoop(null); ro.disconnect();
      for (const j of joueurs) for (const m of j.mats.keys()) m.dispose();
      fete.dispose(); disposeScene(scene); // les modèles viennent du cache partagé : ils ne sont pas libérés ici
      rendu.fermer(); (miroir?.canvas ?? rendu.domElement).remove();
    },
  };
}

const INDEX = { me: 0, them: 1 }, TAUNTS = { laugh: "rire", wiggle: "derriere", spin: "toupie" };

export function createRopeScene(container, { mine, theirs }) {
  let s = null, mort = false, avance = 0, parti = false, fini; // fini : undefined, null (égalité) ou l'indice du gagnant
  const ready = monte(container, [mine, theirs], () => !mort).then(api => {
    if (mort) { api.ferme(); return; }
    s = api; s.mene(avance); if (parti) s.demarre(); if (fini !== undefined) s.fin(fini);
  });
  return {
    ready,
    /** r entre -1 et 1, positif = je mène : tout glisse de mon côté. */
    lead(r) { avance = r; s?.mene(r); },
    /** Le coup de sifflet : ils se penchent en arrière. */
    start() { parti = true; s?.demarre(); },
    /** Les dernières secondes, 0 → 1 : la vue se rapproche, ils s'affolent. */
    tension(k) { s?.tension(k); },
    pull(who) { s?.tire(INDEX[who]); },
    /** "win", "lose" ou "draw". Le perdant touche la boue SPLASH secondes plus tard. */
    finish(result) { fini = result === "draw" ? null : result === "win" ? 0 : 1; s?.fin(fini); },
    /** Le gagnant se moque : laugh, wiggle ou spin. */
    taunt(kind) { s?.nargue(TAUNTS[kind] ?? "rire"); },
    /** Où est le foulard (ou un joueur), en pixels de la page. */
    where: who => s?.ecran(who ? INDEX[who] : null) ?? null,
    stats: () => s?.etat() ?? null,
    dispose() { mort = true; s?.ferme(); s = null; },
  };
}
