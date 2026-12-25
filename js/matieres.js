// Les matières des lieux : ce que la lumière y fait (reflets, brillance, relief). Rien n'est une image à plat.
//  - reflets : ce qui entoure la scène, peint une fois (dehors ou dedans, jour ou nuit), se reflète selon la rugosité.
//  - relief : l'alpha des couleurs de sommets dit de quoi l'objet est fait (tools/formes_blender.py, `matiere`) :
//    1 enduit et pierre, .8 bois couché, .6 bois debout, .4 tissu, .2 laque, céramique ou feuille vernie.
import * as THREE from "three";
import { woodGrain } from "./vegetation.js";
import { RIVE_GLSL } from "./lisieres.js";

// Netteté des sols vus de biais : au-delà de 4, aucune différence visible.
export const NETTETE_RASANTE = 4;

function seeded(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
// lecture : on relira les pixels (sinon le navigateur les rapatrie de la carte graphique, 0,5 s de blocage)
function sheet(w, h, draw, lecture = false) {
  const el = document.createElement("canvas");
  el.width = w; el.height = h;
  draw(el.getContext("2d", { willReadFrequently: lecture }), w, h);
  return el;
}

// ---------- Ce qui se reflète ----------
// Panorama : u = .25 vers le fond de la scène, .75 vers la caméra ; haut de l'image = zénith.
const DEHORS = {
  jour: ["#7fc4ee", "#c9e8f7", "#ffffff", "#86a877", "#5f7a58", "#ffffff"],
  nuit: ["#0d1c3d", "#2a4274", "#5a78ac", "#1a3040", "#101e2c", "#dfeaff"],
};
const DEDANS = {
  jour: ["#c6c8da", "#dfe0ec", "#e9e6e6", "#c4a888", "#9c8165", "#ffffff"],
  nuit: ["#2c2d4c", "#3d3f66", "#45456a", "#3a3440", "#27232f", "#a9bcff"],
};
export function reflets(sp, night) {
  return once(`env:${sp === "chat"}:${night}`, () => {
    const dedans = sp === "chat", c5 = (dedans ? DEDANS : DEHORS)[night ? "nuit" : "jour"];
    const map = new THREE.CanvasTexture(sheet(1024, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      [[0, 0], [.36, 1], [.49, 2], [.53, 3], [1, 4]].forEach(([k, i]) => g.addColorStop(k, c5[i]));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = c5[5];
      if (dedans) {
        // Les baies du mur du fond, avec leurs croisillons : ce sont elles qu'on lit dans le vernis du parquet
        for (const u of [.125, .208, .292, .375]) {
          c.beginPath(); c.ellipse(w*u, h*.3, w*.027, h*.07, 0, Math.PI, 0); c.lineTo(w*(u+.027), h*.45); c.lineTo(w*(u-.027), h*.45); c.fill();
          c.save(); c.fillStyle = c5[1]; c.fillRect(w*u-2, h*.23, 4, h*.22); c.fillRect(w*(u-.027), h*.36, w*.054, 4); c.restore();
        }
        c.globalAlpha = .55; c.fillRect(w*.6, h*.12, w*.14, h*.2); c.globalAlpha = 1; // la lumière douce côté spectateur
      } else {
        const x = w*.61, y = h*.24, s = c.createRadialGradient(x, y, 4, x, y, 90);
        s.addColorStop(0, "#fff"); s.addColorStop(.16, night ? "#dfeaffaa" : "#fff"); s.addColorStop(1, "#fff0");
        c.fillStyle = s; c.fillRect(x-100, y-100, 200, 200);
        c.fillStyle = night ? "#8fa9d833" : "#ffffffaa";
        for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse((i*.117+.05)%1*w, h*(.27+.05*(i%3)), 58, 11, 0, 0, 7); c.fill(); }
      }
    }));
    map.mapping = THREE.EquirectangularReflectionMapping;
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  });
}

// ---------- Le grain des matières : rouge = fil du bois, vert = trame du tissu, bleu = crépi et pierre ----------
// Le calcul est long (0,3 s sur un ordinateur, 1 s sur un téléphone) : `etapes` le découpe, pour ne pas figer l'app
// pendant que le logo s'écrit (preparerMatieres). Demandé avant d'être prêt, il se finit d'un trait.
function* tracer() {
  const n = 1024, rnd = seeded(31), pixels = toile => toile.getContext("2d").getImageData(0, 0, n, n).data;
  const bois = pixels(sheet(n, n, (c, w, h) => woodGrain(c, w, h, rnd), true));
  yield;
  const toile = sheet(n, n, (c, w, h) => { c.fillStyle = "#999"; c.fillRect(0, 0, w, h); }, true), c = toile.getContext("2d");
  for (let i = 0; i < 9000; i++) {
    const x = n*rnd(), y = n*rnd(), r = 1.5+9*rnd()**3;
    c.fillStyle = rnd() > .5 ? "#ffffff1c" : "#00000018";
    for (const dx of [0, -n]) for (const dy of [0, -n]) if (x+dx+r > 0 && y+dy+r > 0) { c.beginPath(); c.ellipse(x+dx, y+dy, r, r*.7, i, 0, 7); c.fill(); }
    if (i % 1500 === 1499) yield;
  }
  const pierre = pixels(toile), out = new Uint8Array(n*n*4), trame = Array.from({ length: n }, (_, i) => Math.abs(Math.sin(i/n*Math.PI*128)));
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = 4*(j*n+i);
      out[k] = bois[k+2];
      out[k+1] = 110 + 95*((Math.floor(i/8)+Math.floor(j/8))%2 ? trame[i] : trame[j]);
      out[k+2] = pierre[k];
      out[k+3] = 255;
    }
    if (j % 256 === 255) yield;
  }
  const map = new THREE.DataTexture(out, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = NETTETE_RASANTE;
  map.needsUpdate = true;
  cache.set("details", map);
  if (import.meta.env.DEV) window.__details = map; // mesures
}
let etapes = null;
const avancer = () => cache.has("details") || (etapes ??= tracer()).next().done;
const details = () => { while (!avancer()); return cache.get("details"); };

// Vaguelettes de l'eau (carte de normales qui se raccorde)
const vagues = () => once("vagues", () => {
  const n = 512, rnd = seeded(5), out = new Uint8Array(n*n*4), k2 = 2*Math.PI/n;
  const waves = Array.from({ length: 22 }, () => [Math.round(-9+18*rnd()), Math.round(2+13*rnd()), 6.3*rnd()]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let dx = 0, dy = 0;
    for (const [a, b, p] of waves) { const s = Math.cos((a*i+b*j)*k2+p)/Math.hypot(a, b); dx += a*s; dy += b*s; }
    const l = Math.hypot(dx*.16, dy*.16, 1);
    out.set([127.5-127.5*dx*.16/l, 127.5-127.5*dy*.16/l, 127.5+127.5/l, 255], 4*(j*n+i));
  }
  const map = new THREE.DataTexture(out, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = NETTETE_RASANTE;
  map.needsUpdate = true;
  return map;
});

// Les matières mates (herbe, feuillages, sable, murs, bois, tissu) n'ont pas de reflet lisible : la lumière qui vient
// d'autour se résume à un dégradé du ciel au sol. Le calculer ainsi, au lieu de relire le panorama plusieurs fois par
// point, fait gagner 4 à 16 % de chaque image, sans différence visible (22/12/2026). Parquet et eau : vrais reflets.
const MAT = .3; // au-dessus de cette rugosité, une matière est mate
const CIEL = "envmap_physical_pars_fragment";
THREE.ShaderChunk[CIEL] = `#ifdef CIEL_HAUT
  vec3 cielAutour(vec3 d, float flou) {
    vec3 doux = mix(CIEL_BAS, CIEL_HAUT, .5 + .5 * d.y);
    vec3 franc = mix(CIEL_BAS, mix(CIEL_BORD, CIEL_HAUT, smoothstep(.0, .7, d.y)), smoothstep(-.3, .12, d.y));
    return mix(franc, doux, flou);
  }
  vec3 getIBLIrradiance(const in vec3 normal) { return PI * cielAutour(inverseTransformDirection(normal, viewMatrix), 1.) * envMapIntensity; }
  vec3 getIBLRadiance(const in vec3 viewDir, const in vec3 normal, const in float roughness) {
    vec3 r = normalize(mix(reflect(-viewDir, normal), normal, roughness * roughness));
    return cielAutour(inverseTransformDirection(r, viewMatrix), min(1., roughness * 1.3)) * envMapIntensity;
  }
#else
${THREE.ShaderChunk[CIEL]}
#endif`;
function ciel(m, sp, night) {
  const [haut, milieu, bord, bas, fond] = (sp === "chat" ? DEDANS : DEHORS)[night ? "nuit" : "jour"].map(c => new THREE.Color(c));
  const glsl = (...l) => { const c = l.reduce((s, x) => s.add(x), new THREE.Color(0, 0, 0)).multiplyScalar(1 / l.length); return `vec3(${c.toArray().map(v => v.toFixed(4)).join(", ")})`; };
  m.defines = { ...m.defines, CIEL_HAUT: glsl(haut, milieu, milieu, bord), CIEL_BORD: glsl(bord), CIEL_BAS: glsl(bas, fond) };
  m.needsUpdate = true;
}

/** Une matière éclairée qui reflète son lieu. `brillance` : part des reflets, gardée pour le passage jour / nuit. */
export function matiere(sp, brillance, options) {
  const m = new THREE.MeshStandardMaterial({ envMap: reflets(sp, false), envMapIntensity: brillance, ...options });
  m.userData.brillance = brillance;
  m.userData.mate = (options.roughness ?? 1) > MAT;
  if (m.userData.mate) ciel(m, sp, false);
  return m;
}
export function eclairer(m, sp, night) {
  m.envMap = reflets(sp, night);
  m.envMapIntensity = m.userData.brillance * (night ? .9 : 1);
  if (m.userData.mate) ciel(m, sp, night);
}

/** Pendant l'ouverture de l'app : le long calcul est fait avant que la pièce en ait besoin. */
export async function preparerMatieres(sp) {
  const souffle = () => new Promise(suite => setTimeout(suite));
  while (!avancer()) await souffle();
  reflets(sp, false); reflets(sp, true);
  await souffle();
  if (sp === "capybara") vagues();
}

export function eau(map, sp) {
  const waves = vagues().clone();
  waves.repeat.set(30, 5);
  waves.needsUpdate = true;
  const m = matiere(sp, .8, { map, color: 0x8fe6e2, roughness: .09, normalMap: waves, normalScale: new THREE.Vector2(.5, .5), transparent: true });
  // Au bord, on voit le sable à travers ; l'eau prend sa couleur avec la profondeur : pas de ligne entre les deux
  m.customProgramCacheKey = () => "eau";
  m.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec2 auSol;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nauSol = (modelMatrix * vec4(position,1.)).xz;");
    shader.fragmentShader = `varying vec2 auSol;\n${RIVE_GLSL}\n` + shader.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      float large = rive(auSol.x) - auSol.y;
      diffuseColor.rgb = mix(diffuseColor.rgb*.55 + vec3(.40,.55,.47), diffuseColor.rgb, smoothstep(0.,3.4,large));
      diffuseColor.a = smoothstep(0.,.35,large) * mix(.3, 1., smoothstep(0.,4.2,large));
    `);
  };
  return m;
}

// ---------- Les ambiances du salon : rideaux, murs, lambris ----------
// Les couleurs de « naturel » sont celles cuites dans les modèles ; les autres les remplacent en gardant plis et pénombre.
export const AMBIANCES_SALON = {
  naturel: { fr: "Naturel", es: "Natural", rideaux: "#d29a45", murs: "#94c5c0", lambris: "#5d9697" },
  nuit:    { fr: "Bleu nuit", es: "Azul noche", rideaux: "#34507c", murs: "#b9c3c9", lambris: "#6d7f8f" },
  foret:   { fr: "Forêt", es: "Bosque", rideaux: "#3f7352", murs: "#d3c9ae", lambris: "#8d7a5c" },
  corail:  { fr: "Corail", es: "Coral", rideaux: "#ee8f78", murs: "#94c5c0", lambris: "#5d9697" },
  lilas:   { fr: "Lilas", es: "Lila", rideaux: "#e2a6c4", murs: "#cfc4e6", lambris: "#a394c4" },
};
/** Les teintes d'une pièce : à passer à `relief`, puis `choisir(id)` les change en direct. */
export function teintesSalon() {
  const uniforms = { rideaux: { value: new THREE.Color(1, 1, 1) }, murs: { value: new THREE.Color(1, 1, 1) }, lambris: { value: new THREE.Color(1, 1, 1) } };
  function choisir(id) {
    const base = AMBIANCES_SALON.naturel, choix = AMBIANCES_SALON[id] ?? base;
    for (const k of Object.keys(uniforms)) {
      const a = new THREE.Color(choix[k]), b = new THREE.Color(base[k]);
      uniforms[k].value.setRGB(a.r/b.r, a.g/b.g, a.b/b.b, THREE.LinearSRGBColorSpace);
    }
  }
  return { uniforms, choisir };
}

/** La matière des volumes Blender : chaque objet a son grain, son relief et sa brillance selon l'alpha de ses sommets. */
export function relief(sp, teintes, mur = false) {
  const m = matiere(sp, .5, { vertexColors: true, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => "relief:"+mur;
  m.onBeforeCompile = shader => {
    shader.uniforms.details = { value: details() };
    Object.assign(shader.uniforms, teintes.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 lieu; varying vec3 face;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nlieu = position; face = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 lieu; varying vec3 face;
        uniform sampler2D details; uniform vec3 rideaux, murs, lambris;
        vec2 grainUv; vec3 grain; float force;
        float hauteur(vec2 uv) { return dot(texture2D(details, uv).rgb, grain); }
        vec3 creuser(vec3 pos, vec3 n, float dir) {
          vec2 dx = dFdx(grainUv), dy = dFdy(grainUv);
          float h = hauteur(grainUv);
          vec2 d = force * vec2(hauteur(grainUv+dx)-h, hauteur(grainUv+dy)-h);
          vec3 sx = normalize(dFdx(pos)), sy = normalize(dFdy(pos));
          vec3 r1 = cross(sy, n), r2 = cross(n, sx);
          float det = dot(sx, r1) * dir;
          return normalize(abs(det)*n - sign(det)*(d.x*r1 + d.y*r2));
        }`)
      .replace("#include <color_fragment>", `
        float sorte = vColor.a;
        vec3 axe = abs(face);
        grainUv = axe.z > max(axe.x, axe.y) ? lieu.xy : axe.x > axe.y ? lieu.zy : lieu.xz;
        float poli = .9;
        grain = vec3(0., 0., 1.); force = .55;
        float teinte = .22;
        if (sorte < .3) { force = .12; poli = .24; teinte = .05; grainUv *= .8; }
        else if (sorte < .5) { grain = vec3(0., 1., 0.); force = .5; poli = .86; teinte = .3; grainUv *= 2.6; }
        else if (sorte < .9) { if (sorte < .7) grainUv = grainUv.yx; grain = vec3(1., 0., 0.); force = .8; poli = .4; teinte = 1.; grainUv *= .42; }
        else grainUv *= .75;
        vec3 peinture = sorte > .3 && sorte < .5 ? rideaux : vec3(1.);
        ${mur ? "if (sorte > .9) peinture = murs; else if (sorte < .3) peinture = lambris;" : ""}
        diffuseColor.rgb *= .8 * peinture * vColor.rgb * mix(1., hauteur(grainUv) + (sorte > .9 ? .4 : sorte > .5 ? 0. : .3), teinte);`)
      .replace("#include <emissivemap_fragment>", "if (vColor.a < .1) totalEmissiveRadiance += vColor.rgb * .75;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = poli;")
      .replace("#include <normal_fragment_maps>", "normal = creuser(-vViewPosition, normal, faceDirection);");
  };
  return m;
}
