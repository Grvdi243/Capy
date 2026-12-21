// Les matières des lieux : ce que la lumière y fait (reflets, brillance, relief). Rien n'est une image à plat.
//  - reflets : ce qui entoure la scène, peint une fois (dehors ou dedans, jour ou nuit), se reflète selon la rugosité.
//  - relief : l'alpha des couleurs de sommets dit de quoi l'objet est fait (tools/formes_blender.py, `matiere`) :
//    1 enduit et pierre, .8 bois couché, .6 bois debout, .4 tissu, .2 laque, céramique ou feuille vernie.
import * as THREE from "three";
import { woodGrain } from "./vegetation.js";

function seeded(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
function sheet(w, h, draw) {
  const el = document.createElement("canvas");
  el.width = w; el.height = h;
  draw(el.getContext("2d"), w, h);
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
const details = () => once("details", () => {
  const n = 1024, rnd = seeded(31);
  const wood = sheet(n, n, (c, w, h) => woodGrain(c, w, h, rnd)).getContext("2d").getImageData(0, 0, n, n).data;
  const stone = sheet(n, n, (c, w, h) => {
    c.fillStyle = "#999"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = w*rnd(), y = h*rnd(), r = 1.5+9*rnd()**3;
      c.fillStyle = rnd() > .5 ? "#ffffff1c" : "#00000018";
      for (const dx of [0, -w]) for (const dy of [0, -h]) { c.beginPath(); c.ellipse(x+dx+(dx ? 0 : 0), y+dy, r, r*.7, i, 0, 7); c.fill(); }
    }
  }).getContext("2d").getImageData(0, 0, n, n).data;
  const out = new Uint8Array(n*n*4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = 4*(j*n+i), a = Math.sin(i/n*Math.PI*128), b = Math.sin(j/n*Math.PI*128);
    out[k] = wood[k+2];
    out[k+1] = 150 + 95*((Math.floor(i/8)+Math.floor(j/8))%2 ? Math.abs(a) : Math.abs(b)) - 40;
    out[k+2] = stone[k];
    out[k+3] = 255;
  }
  const map = new THREE.DataTexture(out, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 16;
  map.needsUpdate = true;
  return map;
});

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
  map.anisotropy = 16;
  map.needsUpdate = true;
  return map;
});

/** Une matière éclairée qui reflète son lieu. `brillance` : part des reflets, gardée pour le passage jour / nuit. */
export function matiere(sp, brillance, options) {
  const m = new THREE.MeshStandardMaterial({ envMap: reflets(sp, false), envMapIntensity: brillance, ...options });
  m.userData.brillance = brillance;
  return m;
}
export function eclairer(m, sp, night) {
  m.envMap = reflets(sp, night);
  m.envMapIntensity = m.userData.brillance * (night ? .9 : 1);
}

export function eau(map, sp) {
  const waves = vagues().clone();
  waves.repeat.set(30, 5);
  waves.needsUpdate = true;
  return matiere(sp, .8, { map, color: 0x8fe6e2, roughness: .09, normalMap: waves, normalScale: new THREE.Vector2(.5, .5) });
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
