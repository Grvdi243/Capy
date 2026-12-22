// ============================================================
//  La fourrure et le regard des compagnons, comme sur les photos des modèles.
//  Chaque point du corps porte _poil (racine -> pointe, coiffure d'origine lue dans Blender). Ici on fait pousser :
//   - des couches (le corps redessiné de plus en plus loin, percé de trous) : l'épaisseur du pelage ;
//   - des mèches (petits rubans pointus) : la silhouette ébouriffée.
//  Tout est fait par la carte graphique (instances) : rien à télécharger, les os les déforment comme la peau.
// ============================================================
import * as THREE from "three";

const COUCHES = 12;
// Les couches dans un ordre où les premières couvrent déjà toute l'épaisseur : on peut n'en dessiner qu'une partie
const ORDRE = [11, 5, 2, 8, 0, 6, 3, 9, 1, 7, 4, 10];
// Part du pelage à dessiner selon la hauteur de l'animal à l'écran (points) : à 300 points, 12 couches et 7 se confondent
const GRAND = 720, PETIT = 260, MINI = .55;
export const partPelage = points => Math.min(1, Math.max(MINI, MINI + (1 - MINI) * (points - PETIT) / (GRAND - PETIT)));
const ici = new THREE.Vector3();
function dose(renderer, scene, camera, geometry) {
  const m = this.matrixWorld.elements, haut = this.userData.haut * Math.hypot(m[4], m[5], m[6]);
  const loin = Math.max(.1, ici.setFromMatrixPosition(this.matrixWorld).distanceTo(camera.position));
  const points = renderer.domElement.height * haut / (2 * loin * Math.tan(camera.fov * Math.PI / 360));
  geometry.instanceCount = Math.round(geometry.userData.total * partPelage(points));
}

function hasard(graine) {       // suite toujours identique : même pelage à chaque ouverture
  let a = graine;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Vue d'en haut de 64 × 64 poils : rouge = hauteur du poil à cet endroit, vert = sa nuance
let semis = null;
function textureSemis() {
  if (semis) return semis;
  const n = 256, c = 64, p = n / c, rnd = hasard(7), d = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) d[4 * i] = 0;
  for (let cy = 0; cy < c; cy++) for (let cx = 0; cx < c; cx++) {
    const x = (cx + .2 + .6 * rnd()) * p, y = (cy + .2 + .6 * rnd()) * p, h = .5 + .5 * rnd(), g = 255 * rnd(), r = p * .68;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const px = Math.floor(x) + i, py = Math.floor(y) + j, q = Math.hypot(px + .5 - x, py + .5 - y) / r;
      const v = 255 * h * (1 - q * q), k = 4 * (((py + n) % n) * n + (px + n) % n);
      if (v > d[k]) { d[k] = v; d[k + 1] = g; }
    }
  }
  semis = new THREE.DataTexture(d, n, n);
  semis.wrapS = semis.wrapT = THREE.RepeatWrapping;
  semis.magFilter = THREE.LinearFilter; semis.minFilter = THREE.LinearMipmapLinearFilter;
  semis.generateMipmaps = true; semis.anisotropy = 4; semis.needsUpdate = true;
  return semis;
}

// Ce que reflètent les yeux : un couchant très doux, sombre en haut, ambré en bas (pas de bande vive : elle coupait la pupille en deux), et une petite fenêtre de lumière
let ciel = null;
function refletYeux() {
  if (ciel) return ciel;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d"), f = g.createLinearGradient(0, 0, 0, 512);
  for (const [k, v] of [[0, "#10141c"], [.3, "#222a35"], [.44, "#343a44"], [.52, "#5c4a3a"], [.6, "#6b4a2c"], [.74, "#3f2918"], [1, "#120c09"]]) f.addColorStop(k, v);
  g.fillStyle = f; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#fff"; g.filter = "blur(2px)";
  for (const x of [660, 716]) for (const y of [96, 142]) g.fillRect(x, y, 50, 40); // fenêtre à quatre carreaux
  ciel = new THREE.CanvasTexture(c);
  ciel.mapping = THREE.EquirectangularReflectionMapping; ciel.colorSpace = THREE.SRGBColorSpace;
  return ciel;
}

/** Prépare une fois pour toutes les matières d'un compagnon (partagées entre les scènes). */
export function matieres(peaux, teinte = [.88, .88, .94], reflet = 0) { // reflet : descend la petite fenêtre quand la paupière du haut la cache
  for (const { material: m } of peaux) {
    if (m.userData.pret) continue;
    m.userData.pret = true;
    if (/^Yeux/.test(m.name)) { m.envMap = refletYeux(); m.envMapRotation.x = reflet; m.envMapIntensity = 1.5; m.roughness = .04; continue; }
    if (/Trait/.test(m.name)) continue;
    // Les photos sont prises dans une lumière plus sombre et plus froide que celle de nos décors
    if (/^(Corps|Assis|Debout|Pelage|Paupiere)$/.test(m.name)) m.color.multiply(new THREE.Color(...teinte));
    // Peau douce : un peu de lumière la traverse, les ombres ne durcissent pas
    m.emissive = m.color.clone(); m.emissiveMap = m.map; m.emissiveIntensity = .17;
  }
}

const COURBE = "vec3 pousse(vec3 n, vec3 p, float t) { return (n * length(p) * (1. - t) + p * t) * t; }\n"; // droit à la racine, couché à la pointe
// Un ruban vu de dos garde l'éclairage de la peau : sans cela, une mèche sur deux serait noire
const DOUX = "#include <normal_fragment_begin>\n normal = normalize(vNormal);\n nonPerturbedNormal = normal;\n";
function poilu(base, nom, cle, attributs, normale, position, fragment, uniforms) {
  const m = base.clone();
  m.name = nom; m.normalMap = null; m.roughness = .95; m.userData = { pret: true };
  m.alphaToCoverage = true;
  // Garder le cadre opaque : le bord fondu d'un poil ne doit pas laisser voir la page derrière
  Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + attributs + COURBE)
      .replace("#include <beginnormal_vertex>", normale).replace("#include <begin_vertex>", position);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D semis; varying float vT; varying float vNu; varying vec2 vS;\n")
      .replace("#include <map_fragment>", "#include <map_fragment>\n" + fragment).replace("#include <normal_fragment_begin>", DOUX);
  };
  m.customProgramCacheKey = () => `pelage:${nom}:${cle}`; // les réglages sont écrits dans le programme
  return m;
}

function couches(corps, H, epaisseur) {
  const src = corps.geometry, geo = new THREE.InstancedBufferGeometry();
  geo.index = src.index;
  for (const k of ["position", "normal", "uv", "uv1", "_poil", "skinIndex", "skinWeight"]) geo.setAttribute(k, src.attributes[k]);
  geo.setAttribute("couche", new THREE.InstancedBufferAttribute(Float32Array.from(ORDRE, i => (i + 1) / (COUCHES + 1)), 1));
  geo.instanceCount = geo.userData.total = COUCHES;
  const mat = poilu(corps.material, "Couches", `${H}/${epaisseur}`,
    "attribute vec3 _poil; attribute vec2 uv1; attribute float couche; varying float vT; varying float vNu; varying vec2 vS;\n",
    "#include <beginnormal_vertex>",
    `vT = couche; vS = uv1 * ${(2.6 / Math.sqrt(epaisseur)).toFixed(2)}; vNu = length(_poil) / ${H.toFixed(5)};
     vec3 transformed = position + pousse(normal, _poil, couche * ${epaisseur > 1.5 ? "0.72" : "1."});`,
    `if (vNu < .004) discard;
     vec4 brin = texture2D(semis, vS);
     float plein = clamp((brin.r - vT * .96) / max(fwidth(brin.r), .02) + .5, 0., 1.);
     if (plein < .08) discard;
     diffuseColor.rgb *= mix(.62, 1.1, vT) * (.88 + .24 * brin.g);
     diffuseColor.a = plein;`, { semis: { value: textureSemis() } });
  return [geo, mat];
}

function meches(corps, H, nombre, epaisseur) {
  const { position: P, normal: N, uv: U, _poil: Q, skinIndex: SI, skinWeight: SW } = corps.geometry.attributes, I = corps.geometry.index;
  const rnd = hasard(21), v = () => new THREE.Vector3(), a = v(), b = v(), c = v(), n = v(), q = v(), x = v(), y = v();
  const cumul = []; let total = 0;
  for (let t = 0; t < I.count; t += 3) {
    const [i, j, k] = [I.getX(t), I.getX(t + 1), I.getX(t + 2)];
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, j); c.fromBufferAttribute(P, k);
    const poil = (x.fromBufferAttribute(Q, i).length() + x.fromBufferAttribute(Q, j).length() + x.fromBufferAttribute(Q, k).length()) / 3;
    total += poil > .006 * H ? b.sub(a).cross(c.sub(a)).length() : 0;
    cumul.push(total);
  }
  const f = m => new Float32Array(nombre * m), racine = f(3), normale = f(3), pointe = f(3), uv = f(2), si = new Uint16Array(nombre * 4), sw = f(4), graine = f(3);
  for (let m = 0; m < nombre; m++) {
    const r = rnd() * total; let lo = 0, hi = cumul.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cumul[mid] < r) lo = mid + 1; else hi = mid; }
    const s = [I.getX(lo * 3), I.getX(lo * 3 + 1), I.getX(lo * 3 + 2)];
    let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
    const k = [1 - u - w, u, w];
    const mele = (attr, out) => { out.set(0, 0, 0); s.forEach((i, e) => out.addScaledVector(y.fromBufferAttribute(attr, i), k[e])); return out; };
    mele(P, a).toArray(racine, m * 3); mele(N, n).normalize().toArray(normale, m * 3); mele(Q, q);
    const l = q.length();
    q.x += (rnd() - .5) * .3 * l; q.y += (rnd() - .5) * .3 * l; q.z += (rnd() - .5) * .3 * l;
    q.setLength(l * (.7 + .45 * rnd())).toArray(pointe, m * 3);
    uv[m * 2] = s.reduce((o, i, e) => o + U.getX(i) * k[e], 0); uv[m * 2 + 1] = s.reduce((o, i, e) => o + U.getY(i) * k[e], 0);
    const g = s[k.indexOf(Math.max(...k))];
    for (let e = 0; e < 4; e++) { si[m * 4 + e] = SI.getComponent(g, e); sw[m * 4 + e] = SW.getComponent(g, e); }
    graine.set([rnd() - .5, rnd() - .5, rnd()], m * 3);
  }
  const geo = new THREE.InstancedBufferGeometry();
  const T = [0, .4, .75, 1];    // ruban de trois morceaux, qui finit en pointe
  geo.setAttribute("position", new THREE.Float32BufferAttribute(T.flatMap(t => t < 1 ? [-1, t, 0, 1, t, 0] : [0, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  const inst = (nom, tab, k) => geo.setAttribute(nom, new THREE.InstancedBufferAttribute(tab, k));
  inst("racine", racine, 3); inst("normal", normale, 3); inst("pointe", pointe, 3); inst("uv", uv, 2); inst("skinIndex", si, 4); inst("skinWeight", sw, 4); inst("graine", graine, 3);
  geo.instanceCount = geo.userData.total = nombre;
  const mat = poilu(corps.material, "Meches", `${H}/${epaisseur}`,
    "attribute vec3 racine; attribute vec3 pointe; attribute vec3 graine; varying float vT; varying float vNu; varying vec2 vS;\n",
    "#include <beginnormal_vertex>",
    `vT = position.y; vNu = graine.z; vS = uv;
     vec3 cote = normalize(cross(pointe, graine.xyz - vec3(0., 0., .5) + normal * .01));
     vec3 transformed = racine + pousse(normal, pointe, vT) * 1.08 + cote * position.x * ${(H * .0024 * epaisseur).toFixed(6)} * (1. - .8 * vT);`,
    `diffuseColor.rgb *= mix(${epaisseur > 1.5 ? ".42, 1.2" : ".62, 1.12"}, vT) * (.86 + .28 * vNu);\n`, { semis: { value: textureSemis() } });
  mat.side = THREE.DoubleSide;
  return [geo, mat];
}

/**
 * Fait pousser le pelage d'un corps qui a une coiffure (_poil). H : hauteur du modèle, dans ses unités.
 * epaisseur : grosseur des mèches (js/compagnons.js MECHES).
 * Les géométries sont calculées une fois par modèle, puis partagées.
 */
export function pelage(corps, H, epaisseur = 1, nombre = 15000) {
  if (!corps?.geometry.attributes._poil) return [];
  const cache = corps.geometry.userData;
  cache.pelage ??= [couches(corps, H, epaisseur), meches(corps, H, nombre, epaisseur)];
  return cache.pelage.map(([geo, mat]) => {
    const p = new THREE.SkinnedMesh(geo, mat);
    p.position.copy(corps.position); p.quaternion.copy(corps.quaternion); p.scale.copy(corps.scale);
    p.bind(corps.skeleton, corps.bindMatrix);
    p.frustumCulled = false; p.userData.shared = true; p.userData.pelage = true;
    p.userData.haut = H; p.onBeforeRender = dose;
    p.raycast = () => {};       // le corps suffit pour savoir si on le touche
    corps.parent.add(p);
    return p;
  });
}
