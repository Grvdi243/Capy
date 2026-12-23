// Lieux de vie. Les sols Blender en relief recouvrent le plan de contact (y = 0).
// Le palmier et le rideau servent aux urgences. Les objets achetés sont chargés par animals.js.
// Scenery exclut un élément des rayons des gestes et des mesures de hauteur.
import * as THREE from "three";
import { cloneModel } from "./models3d.js";
import { DECOR_AREA } from "./catalog.js";
import { bark, foliageAtlas, sandGrain, windMaterial, woodGrain } from "./vegetation.js";
import { createFlock } from "./oiseaux.js";
import { moodOf } from "./ambiances.js";
import { eau, eclairer, matiere, relief, teintesSalon, NETTETE_RASANTE } from "./matieres.js";
import { createSpring } from "./source.js";

// Couleurs alignées avec src/styles/global.css
const INK = "#1c2a22", CARD = "#fffaf0";
const TOMATO = "#d9472f", SUN = "#f2b53c";
// Brume : la couleur du ciel du cadre près de l'horizon (PetStage.module.css), ce qui est loin s'y fond
const HAZE = 0xcfe5ee;

export const BACK_Z = -6.7;  // Le dernier rang de meubles peut aller jusqu'à z = -6.
// Jusqu'où un jouet lancé peut aller vers le fond (devant le mur ; sur la berge, pas dans l'eau)
export const backLimit = species => BACK_Z + (species === "capybara" ? 0.8 : 0.35);
const SPAN = 126, DEPTH = 75;

// ---------- Hasard à graine : le même décor à chaque fois ----------
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Textures dessinées au canvas (une fois, partagées entre les scènes) ----------
const textures = new Map();
function canvasTexture(key, w, h, draw, repeat = true) {
  if (textures.has(key)) return textures.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext("2d"), w, h, seeded(key.length * 977 + w));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = NETTETE_RASANTE;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  textures.set(key, tex);
  return tex;
}
// La même texture répétée `rx` × `ry` fois (tournée de `rot`) : un exemplaire par réglage, gardé
// en cache (jamais libéré : il n'y en a qu'une poignée, et disposeScene ne touche pas aux textures)
const tilings = new Map();
function tiled(tex, rx, ry, rot = 0) {
  const k = `${tex.uuid}:${rx.toFixed(2)}:${ry.toFixed(2)}:${rot}`;
  if (!tilings.has(k)) {
    const t = tex.clone();
    t.repeat.set(rx, ry);
    t.rotation = rot;
    t.needsUpdate = true;
    tilings.set(k, t);
  }
  return tilings.get(k);
}

// Grain de papier : petits points d'encre très légers
function grain(c, w, h, rnd, n = 900, alpha = 0.05) {
  c.fillStyle = `rgba(28, 42, 34, ${alpha})`;
  for (let i = 0; i < n; i++) c.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
}
// Rond de pagne : cercles concentriques
function pagneDot(c, x, y, r, colors) {
  colors.forEach((col, i) => {
    c.beginPath(); c.arc(x, y, r * (1 - i / colors.length), 0, Math.PI * 2);
    c.fillStyle = col; c.fill();
  });
}
// Crête qui se raccorde d'une tuile à l'autre (nombres entiers d'ondulations)
const ridgeY = (x, w, h, base, waves) =>
  h * base - waves.reduce((s, [n, a, p]) => s + Math.sin((x / w) * Math.PI * 2 * n + p) * a * h, 0);
function silhouette(c, w, h, base, waves, fill, line) {
  c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w; x += w / 64) c.lineTo(x, ridgeY(x, w, h, base, waves));
  c.lineTo(w, h); c.closePath();
  c.fillStyle = fill; c.fill();
  if (line) {
    c.beginPath(); c.moveTo(0, ridgeY(0, w, h, base, waves));
    for (let x = 0; x <= w; x += w / 64) c.lineTo(x, ridgeY(x, w, h, base, waves));
    c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
  }
}
// Une touffe d'herbe : brins en éventail, contour d'encre (transparente autour)
function tuft(c, w, h, rnd, colors, blades = 14) {
  c.clearRect(0, 0, w, h);
  c.lineCap = "round";
  for (let i = 0; i < blades; i++) {
    const x0 = w / 2 + (rnd() - 0.5) * w * 0.3, lean = (i / (blades - 1) - 0.5) * w * 0.9;
    const top = h * (0.08 + rnd() * 0.35);
    const draw = (width, color) => {
      c.beginPath(); c.moveTo(x0, h);
      c.quadraticCurveTo(x0 + lean * 0.3, h * 0.55, x0 + lean * 0.55, top);
      c.lineWidth = width; c.strokeStyle = color; c.stroke();
    };
    draw(12, INK);
    draw(7, colors[i % colors.length]);
  }
}

const DRAW = {
  fish(c) {
    c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = "round";
    c.beginPath(); c.moveTo(53, 48); c.lineTo(9, 15); c.lineTo(17, 48);
    c.lineTo(9, 81); c.closePath(); c.fillStyle = TOMATO; c.fill(); c.stroke();
    c.beginPath(); c.ellipse(108, 48, 69, 37, 0, 0, 2*Math.PI);
    c.fillStyle = SUN; c.fill(); c.stroke();
    for (const x of [72, 94]) {
      c.beginPath(); c.moveTo(x, 23); c.quadraticCurveTo(x-17, 46, x, 72);
      c.lineWidth = 10; c.strokeStyle = TOMATO; c.stroke();
    }
    pagneDot(c, 145, 41, 14, [CARD, INK]);
  },
  feather(c) {
    c.beginPath(); c.moveTo(14, 74);
    c.quadraticCurveTo(37, 5, 85, 23); c.lineTo(79, 32);
    c.quadraticCurveTo(144, 2, 184, 17); c.quadraticCurveTo(146, 68, 96, 71);
    c.lineTo(104, 60); c.quadraticCurveTo(74, 90, 14, 74);
    c.fillStyle = "#69bfa7"; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(3, 88); c.quadraticCurveTo(53, 55, 155, 27);
    c.strokeStyle = CARD; c.stroke();
  },
  wing(c, blue) {
    c.fillStyle = INK;
    c.beginPath(); c.moveTo(0, 112); c.bezierCurveTo(28, -40, 183, -12, 98, 71);
    c.bezierCurveTo(127, 123, 51, 142, 0, 112); c.fill();
    c.fillStyle = blue ? "#59deef" : SUN;
    c.beginPath(); c.ellipse(62, 54, 53, 18, -.75, 0, Math.PI*2); c.fill();
    pagneDot(c, 73, 94, 20, [blue ? "#4988ee" : TOMATO, CARD, INK]);
  },
  firefly(c, w, h) {
    const glow = c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    glow.addColorStop(0, CARD); glow.addColorStop(.21, "#fff599");
    glow.addColorStop(.32, "#ffd74880"); glow.addColorStop(1, "#ffc32a00");
    c.fillStyle = glow; c.fillRect(0,0,w,h);
  },
  contact(c, w, h) {
    const grad = c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    grad.addColorStop(0, INK);
    grad.addColorStop(.52, "rgba(28,42,34,.64)");
    grad.addColorStop(.85, "rgba(28,42,34,.12)");
    grad.addColorStop(1, "rgba(28,42,34,0)");
    c.fillStyle = grad; c.fillRect(0,0,w,h);
  },
  // Ombre douce (occlusion) : sombre en haut, transparente en bas
  shade(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(28, 42, 34, .32)"); g.addColorStop(1, "rgba(28, 42, 34, 0)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  },
  // Pelouse : vert tendre, touffes plus sombres
  grass(c, w, h, rnd) {
    c.fillStyle = "#8cbf6a"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#6fa352"; c.lineWidth = 3; c.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const x = rnd() * w, y = rnd() * h;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y - 9); c.moveTo(x, y); c.lineTo(x + 3, y - 10); c.stroke();
    }
    for (let i = 0; i < 6; i++) pagneDot(c, rnd() * w, rnd() * h, 5, [CARD, SUN]); // pâquerettes
    grain(c, w, h, rnd, 500, 0.05);
  },
  // Haie derrière la palissade : boules de feuillage, contour d'encre
  hedge(c, w, h, rnd) {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * w / 8, r = h * (0.28 + rnd() * 0.12), y = h - r * 0.7;
      for (const dx of [-w, 0, w]) { // aussi de l'autre côté : pas de coupure au raccord des tuiles
        c.beginPath(); c.arc(x + dx, y, r, 0, Math.PI * 2);
        c.fillStyle = i % 2 ? "#4f8a45" : "#5c9a4e"; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
      }
    }
    c.fillStyle = "#4f8a45"; c.fillRect(0, h * 0.75, w, h * 0.25);
  },
  // Arbres ronds au loin (jardin) : troncs et houppiers, contour d'encre fin
  roundTrees(c, w, h, rnd) {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.3 + rnd() * 0.4) * w / 4, top = h * (0.12 + rnd() * 0.25), r = w * (0.07 + rnd() * 0.03);
      const color = i % 2 ? "#4a8048" : "#568f50";
      for (const dx of [-w, 0, w]) { // aussi de l'autre côté : pas de coupure au raccord des tuiles
        c.fillStyle = "#7a5638"; c.fillRect(x + dx - 5, top + r, 10, h - top - r);
        // trois boules, chacune son tracé (sinon le crayon relie les cercles par un trait)
        for (const [ox, oy, k] of [[-0.6, 1.4, 0.75], [0.6, 1.4, 0.75], [0, 1, 1]]) {
          c.beginPath(); c.arc(x + dx + r * ox, top + r * oy, r * k, 0, Math.PI * 2);
          c.fillStyle = color; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
        }
      }
    }
    c.fillStyle = "#5c9a4e"; c.fillRect(0, h - 10, w, 10);
  },
  // Nuage de papier : crème, ventre un peu ombré, contour d'encre fin
  cloud(c, w, h) {
    c.clearRect(0, 0, w, h);
    const blob = () => {
      c.beginPath();
      c.arc(w * 0.3, h * 0.62, h * 0.28, Math.PI * 0.5, Math.PI * 1.5);
      c.arc(w * 0.45, h * 0.4, h * 0.3, Math.PI, Math.PI * 1.85);
      c.arc(w * 0.66, h * 0.45, h * 0.26, Math.PI * 1.2, Math.PI * 2);
      c.arc(w * 0.74, h * 0.66, h * 0.22, Math.PI * 1.5, Math.PI * 0.5);
      c.closePath();
    };
    blob(); c.fillStyle = "#fff6e6"; c.fill();
    c.save(); blob(); c.clip(); c.fillStyle = "rgba(231, 167, 124, .25)"; c.fillRect(0, h * 0.68, w, h); c.restore();
    blob(); c.lineWidth = 4; c.strokeStyle = "rgba(28, 42, 34, .55)"; c.stroke();
  },
  // Sable mouillé au bord de l'eau : plus sombre vers l'eau (en haut), fondu vers la plage
  wetSand(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(168, 128, 112, .5)"); g.addColorStop(1, "rgba(168, 128, 112, 0)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  },
  // Écume : ligne blanche ondulée, petites bulles (transparente)
  foam(c, w, h, rnd) {
    c.clearRect(0, 0, w, h);
    c.beginPath(); c.moveTo(0, h * 0.5);
    for (let x = 0; x <= w; x += w / 32) c.lineTo(x, h * 0.5 + Math.sin((x / w) * Math.PI * 6) * h * 0.18);
    c.lineWidth = h * 0.22; c.strokeStyle = "rgba(255, 252, 245, .95)"; c.lineCap = "round"; c.stroke();
    for (let i = 0; i < 14; i++) {
      c.beginPath(); c.arc(rnd() * w, h * (0.2 + rnd() * 0.6), 2 + rnd() * 3, 0, Math.PI * 2);
      c.fillStyle = "rgba(255, 252, 245, .85)"; c.fill();
    }
  },
  // Collines : proches (vert, trait d'encre), lointaines (plus pâles, sans trait : la brume les mange)
  hillsNear(c, w, h) { silhouette(c, w, h, 0.5, [[1, 0.16, 0.4], [3, 0.06, 1.3]], "#7fa863", 5); },
  hillsFar(c, w, h) { silhouette(c, w, h, 0.5, [[1, 0.18, 2.1], [2, 0.09, 0.2], [5, 0.03, 0]], "#a3b79b", 0); },
  meadow(c, w, h, rnd) {
    tuft(c, w, h, rnd, ["#6fa352", "#5c9a4e", "#86b862"]);
    for (let i = 0; i < 3; i++) pagneDot(c, w * (0.3 + rnd() * 0.4), h * (0.15 + rnd() * 0.3), 9, [INK, CARD, SUN]);
  },
  // Boue du duel : flaque brune, bord plus sombre, reflets
  mud(c, w, h) {
    c.clearRect(0, 0, w, h);
    c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.47, h * 0.42, 0, 0, Math.PI * 2);
    c.fillStyle = "#7a5638"; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.ellipse(w / 2, h / 2 + 4, w * 0.36, h * 0.28, 0, 0, Math.PI * 2);
    c.fillStyle = "#8f6643"; c.fill();
    c.fillStyle = "rgba(255, 250, 240, .35)";
    c.beginPath(); c.ellipse(w * 0.38, h * 0.42, w * 0.08, h * 0.04, -0.2, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(w * 0.62, h * 0.58, w * 0.05, h * 0.03, -0.2, 0, Math.PI * 2); c.fill();
  },
};

const tex = (name, w = 256, h = 256, repeat = true) => canvasTexture(name, w, h, DRAW[name], repeat);
export function lampGlow() {
  const glow = backdrop(tex("firefly", 64, 64, false), 1.6, 1.6, 0);
  glow.material.color.setHex(0xffbf55);
  glow.material.blending = THREE.AdditiveBlending;
  glow.material.alphaTest = 0;
  glow.material.depthWrite = false;
  glow.material.opacity = .54;
  return glow;
}

export const contactShadow = () => tex("contact", 128, 128, false);

// ---------- Construction ----------
// Le décor ajouté ne compte ni pour la hauteur du sol ni pour les touchers
function scenery(obj) {
  obj.traverse(o => { o.raycast = () => {}; });
  return obj;
}
function plane(width, height, map, { transparent = false, flat = false, opacity = 1, color } = {}) {
  const Material = flat ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new Material({
      map, transparent: transparent || opacity < 1, opacity,
      alphaTest: transparent && opacity === 1 ? 0.5 : 0, depthWrite: opacity === 1,
      ...(color ? { color } : {}),
    }),
  );
}
// Un calque posé à plat sur le sol (sable mouillé, ombre, tache de soleil…), sans écrire la profondeur
function decal(map, w, d, x, z, { y = 0.004, opacity = 1 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  return scenery(m);
}
// Un plan debout, au fond (collines, arbres, nuages) : aplat, la brume le pâlit avec la distance
function backdrop(map, width, height, z, { y = 0, x = 0, transparent = true } = {}) {
  const m = plane(width, height, map, { transparent, flat: true });
  m.position.set(x, y + height / 2, z);
  return scenery(m);
}
// Une touffe en volume : deux plans croisés, toujours lisibles quel que soit l'angle
function crossed(map, size, x, z, rotY = 0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  for (const r of [0, Math.PI / 2]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    p.position.y = size / 2;
    p.rotation.y = r + 0.6;
    g.add(p);
  }
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return scenery(g);
}
// Nuages à différentes hauteurs et profondeurs
function clouds(g, list) {
  for (const [x, y, z, s] of list) g.add(backdrop(tex("cloud", 256, 128, false), 2.4 * s, 1.2 * s, z, { x, y }));
}

// ---------- Le palmier de la berge : tronc annelé qui penche vers le milieu, palmes qui retombent ----------
// Tronc à (x, z) ; ses palmes couvrent `spot`, où le capybara s'abrite de l'averse.
export const PALM = { x: 2.6, z: -1.5, r: 0.45, spot: { x: 1.75, z: -0.85 } };
// Le salon : le rideau intérieur de la fenêtre de droite, où le chat reste coincé (urgence « rideau ») ;
// y = hauteur de ses pattes arrière ; cushion = où le coussin attend, spot = où le poser (sous lui)
export const PERCH = { x: 1.03, y: 1.9, z: BACK_Z + 0.3, cushion: { x: -1.6, z: 1.2 }, spot: { x: 1.03, z: BACK_Z + 1.55 } };
const PALM_GREENS = ["#3f8463", "#6da565", "#468f66", "#7fb36a", "#569a62"];
function palmTree() {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.08, 1.1, 0.04),
    new THREE.Vector3(-0.35, 2.2, 0.1), new THREE.Vector3(-0.8, 3.15, 0.2),
  ]);
  const trunk = new THREE.CylinderGeometry(.098,.183,1,24,44);
  const vertices = trunk.attributes.position;
  for (let i=0; i<vertices.count; i++) {
    const s = vertices.getY(i)+.5;
    const axis = curve.getPoint(s);
    const r = 1+.33*Math.exp(-s*19)+.034*Math.cos(s*44*Math.PI);
    vertices.setXYZ(i,axis.x+r*vertices.getX(i),axis.y,axis.z+r*vertices.getZ(i));
  }
  trunk.computeVertexNormals();
  g.add(new THREE.Mesh(trunk,matiere("capybara", .4, { map: canvasTexture("bark",256,1024,bark), bumpMap: canvasTexture("bark",256,1024,bark), bumpScale: 5, roughness: .75 })));
  const top = curve.getPoint(1);
  // Les folioles se plient de chaque côté de la côte, avec un peu de jour entre les pointes.
  const fronds = [];
  const rnd = seeded(937);
  for (let f = 0; f < 15; f++) {
    const ang = f * 2.4, L = 1.97 - .033*f + .2*Math.sin(f);
    const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), side = new THREE.Vector3(-dir.z, 0, dir.x);
    const pos = [], idx = [], colors = [], S = 19;
    const base = new THREE.Color(PALM_GREENS[f % PALM_GREENS.length]);
    const tip = new THREE.Color(f % 2 ? "#cfe39a" : "#b5d98c");
    function point(s, span, drop, tone) {
      const y = (1.38 + .094*f)*s - (2.48 - .031*f)*s*s - drop;
      pos.push(dir.x*s*L + side.x*span, y, dir.z*s*L + side.z*span);
      const color = base.clone().lerp(tip,.54*s*s).multiplyScalar(tone);
      colors.push(color.r,color.g,color.b);
    }
    for (let i=0; i<S; i++) {
      const s = i/S, o = pos.length/3, r = .022*(1-.76*s);
      point(s,-r,0,1.58); point(s,r,0,1.32);
      point(s+1/S,-r,0,1.58); point(s+1/S,r,0,1.32);
      idx.push(o,o+1,o+2,o+1,o+3,o+2);
      if (i<2) continue;
      for (const sign of [-1,1]) {
        const k = pos.length/3;
        const span = sign*(.34+.099*rnd())*Math.sin(Math.PI*s)**.67;
        const shade = .9 + .18*rnd(), bend = .035+.16*Math.abs(span);
        const sag = Math.abs(span)*(.72+.38*rnd());
        point(s,0,0,shade);
        point(s+.066,0,0,shade*1.2);
        point(s+bend*.42,span*.58,sag*.34,shade*.83);
        point(s+bend*.42+.064,span*.58,sag*.33,shade*1.16);
        point(s+bend,span*.94,sag*.9,shade*.84);
        point(s+bend+.036,span*.94,sag*.88,shade*1.05);
        point(s+bend+.03,span*1.06,sag,shade*.95);
        idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4,k+4,k+5,k+6);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const leaf = new THREE.Mesh(geo, matiere("capybara", .32, { vertexColors: true, side: THREE.DoubleSide, roughness: .46 }));
    leaf.position.copy(top);
    fronds.push(leaf);
    g.add(leaf);
  }
  const nut = matiere("capybara", .6, { color: "#9a6a50", roughness: .4 });
  for (const [dx, dz] of [[0.12, 0.08], [-0.1, 0.12], [0.02, -0.13]]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(.134,12,8), nut);
    c.position.set(top.x + dx, top.y - 0.14, top.z + dz);
    g.add(c);
  }
  // Son ombre sur le sable est une vraie ombre portée : elle bouge avec les palmes.
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.add(decal(contactShadow(), 1.12, .92, 0, 0, { opacity: .38 }));
  g.userData.breeze = t => {
    for (let i = 0; i < fronds.length; i++) {
      fronds[i].rotation.z = .045 * Math.sin(t * 1.6 + i * .72) + .022 * Math.sin(t * 3);
      fronds[i].rotation.x = .035 * Math.cos(t * 2 + i);
    }
  };
  g.position.set(PALM.x, 0, PALM.z);
  return scenery(g);
}

// La trajectoire reste dans le lit de la rivière. Deux ondes marquent la sortie et le retour.
function riverJump(g) {
  const fish = backdrop(tex("fish", 192, 96, false), .76, .38, -7.65);
  fish.visible = false;
  const drops = new THREE.Float32BufferAttribute(new Float32Array(9 * 3), 3);
  const spray = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({
    size: .095, color: 0xe7fbff, transparent: true, depthWrite: false,
  }));
  spray.geometry.setAttribute("position", drops);
  spray.frustumCulled = false;
  spray.visible = false;
  g.add(scenery(spray));
  const rings = [0, 1].map(() => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(.88, 1, 32),
      new THREE.MeshBasicMaterial({ color: CARD, transparent: true, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    g.add(scenery(ring));
    return ring;
  });
  g.add(fish);
  return t => {
    const phase = t % 8.5;
    const dir = Math.floor(t / 8.5) % 2 ? -1 : 1;
    const p = phase / .86;
    fish.visible = p < 1;
    if (fish.visible) {
      fish.position.set(dir * (-2.85 + 2.3*p), 4.2*p*(1-p) - .29, -7.65);
      fish.rotation.z = dir * Math.atan2(4.2*(1-2*p), 2.3);
      fish.scale.x = dir;
    }
    for (let i=0; i<2; i++) {
      const age = phase - (.06 + i*.74);
      const ring = rings[i];
      ring.visible = age >= 0 && age < 1;
      if (!ring.visible) continue;
      ring.position.set(dir * (-2.7 + 2*i), -.016, -7.65);
      ring.scale.setScalar(.12 + .66 * Math.sqrt(age));
      ring.material.opacity = .94 * (1-age);
    }
    const landing = phase >= .8;
    const u = (phase - (landing ? .8 : .06)) / .46;
    spray.visible = u >= 0 && u < 1;
    if (spray.visible) {
      spray.position.set(dir * (landing ? -.7 : -2.7), 0, -7.65);
      for (let i=0; i<drops.count; i++) {
        const a = i * 2.4;
        drops.setXYZ(i, u*.73*Math.cos(a), u*(1-u)*(1.2 + .55*(i%3)), u*.5*Math.sin(a));
      }
      drops.needsUpdate = true;
      spray.material.opacity = 1-u*u;
    }
    return fish.visible ? fish.position : null;
  };
}

// Une peinture par support. Les instances partagent les images, jamais les teintes.
const paintings = new Map();
function painting(key, rx = 1, ry = 1) {
  if (!paintings.has(key)) {
    const image = new Image();
    const base = document.createElement("canvas");
    base.width = base.height = 1;
    const ctx = base.getContext("2d");
    ctx.fillStyle = ({ sable: "#f1dac6", herbe: "#a7bd59", parquet: "#d9bd9f", eau: "#68c5c3" })[key] ?? "#ffdeaa";
    ctx.fillRect(0, 0, 1, 1);
    const map = new THREE.Texture(base);
    map.needsUpdate = true;
    // Le stockage WebGL du pixel provisoire ne peut pas être redimensionné.
    map.userData.prete = new Promise(fini => {
      image.onload = () => { map.dispose(); map.image = image; map.needsUpdate = true; fini(); };
      image.onerror = () => fini(); // la couleur provisoire reste
    });
    image.src = `${import.meta.env.BASE_URL}lieux/${key}.webp`;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = NETTETE_RASANTE;
    map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
    map.repeat.set(rx, ry);
    if (key === "herbe" || key === "sable") map.offset.set(.5 - rx/2, .5 - ry + .7);
    paintings.set(key, map);
  }
  return paintings.get(key);
}

const SHORE = -6.24;
const LAND = {
  chat: { ground: "parquet", far: BACK_Z, night: 0x8f96d6 },
  chien: { ground: "herbe", far: -8.7, night: 0x596fba },
  capybara: { ground: "sable", far: SHORE, night: 0x4f86b8 },
};

// Seule la lumière du ciel est à l'infini. Les crêtes, arbres, îlots et baies
// sont des maillages distincts devant elle, avec leurs distances propres.
function sky(g, sp) {
  const view = backdrop(null, 220, 80, -63, { y: -11, transparent: false });
  view.material.fog = false;
  view.renderOrder = -5; // le ciel d'abord : le bord fondu des feuilles se pose sur lui, pas sur la page
  g.add(view);
  // Petits cumulus en volume, derrière les collines.
  const cloud = new THREE.SphereGeometry(1, 12, 8);
  const cotton = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  const puffs = new THREE.Group();
  g.add(puffs);
  for (const [x,y,z,r] of [[-13,5.25,-42,1.15], [6.8,4.7,-47,.92], [17,6.1,-44,1.2], [-3.6,6.05,-45,.45]]) {
    for (let i=-2; i<=2; i++) {
      const puff = new THREE.Mesh(cloud, cotton);
      const h = r*(1.15-.39*Math.abs(i));
      puff.position.set(x+i*r*1.12,y+h*.63,z+.3*Math.cos(i));
      puff.scale.set(h+r*.7,h,r);
      puffs.add(scenery(puff));
    }
  }
  return night => {
    cotton.color.setHex(night ? 0x7d80ae : 0xffffff);
    const mood = moodOf(sp, night);
    puffs.visible = mood.clouds;
    const key = (night ? "nightSky" : "daySky") + mood.sky.join("");
    view.material.map = canvasTexture(key, 2048, 768, (c,w,h,rnd) => {
      const grad = c.createLinearGradient(0, .66*h, 0, .876*h);
      const palette = mood.sky;
      grad.addColorStop(0, palette[0]); grad.addColorStop(.59,palette[1]); grad.addColorStop(1,palette[2]);
      c.fillStyle = grad; c.fillRect(0,0,w,h);
      if (night) {
        for (let i=0; i<680; i++) {
          c.fillStyle = "rgba(235,244,255,"+rnd()+")";
          c.beginPath(); c.arc(rnd()*w, (.61+.25*rnd())*h, .4+1.6*rnd(), 0, 2*Math.PI); c.fill();
        }
      }
      if (!mood.orb) return;
      const x = w*.464, y = h*.80;
      const light = c.createRadialGradient(x,y,9,x,y,98);
      light.addColorStop(0, night ? "#f1f4ff85" : "#ffffff");
      light.addColorStop(1, "#ffffff00");
      c.fillStyle = light; c.fillRect(x-100,y-100,200,200);
      c.fillStyle = "#fffddd"; c.beginPath(); c.arc(x,y,night ? 10 : 14,0,Math.PI*2); c.fill();
    }, false);
  };
}

// Parquet verni où se lisent les baies, sable mat au grain visible
function materialFor(ground) {
  const wood = ground === "parquet";
  const grain = wood ? canvasTexture("woodGrain", 2048, 2048, woodGrain) : tiled(canvasTexture("sandGrain", 1024, 1024, sandGrain), 4, 4);
  return matiere(wood ? "chat" : "capybara", wood ? 1.25 : .3, {
    vertexColors: true, side: THREE.DoubleSide, roughness: wood ? .2 : .9,
    color: wood ? new THREE.Color().setRGB(.62, .6, .6) : new THREE.Color().setRGB(.93, .84, .79), // la lumière jade verdit le sable, on le réchauffe ici
    map: grain, bumpMap: grain, bumpScale: wood ? .7 : 2,
  });
}

// Un seul exemplaire en mémoire GPU, répété par modules visibles. Les coordonnées
// des pattes et des achats restent sur le plan de contact, jamais sur une pousse.
async function surface(g, sp, floor, extension, skin, grass) {
  const { far } = LAND[sp];
  const model = await cloneModel(`sols/${sp}.glb`);
  const wood = sp === "chat";
  const w = wood ? 6.2 : 8, d = wood ? 6.65 : 8;
  model.traverse(o => {
    if (!o.isMesh) return;
    o.material = skin;
    o.receiveShadow = true;
    const geo = o.geometry;
    if (geo.attributes.uv) return;
    const pos = geo.attributes.position;
    const uv = new THREE.Float32BufferAttribute(new Float32Array(pos.count*2),2);
    const span = grass ? SPAN : w, depth = grass ? DEPTH : d;
    for (let i=0; i<pos.count; i++) uv.setXY(i,pos.getX(i)/span+.5,pos.getZ(i)/depth);
    geo.setAttribute("uv", uv);
  });
  const across = wood ? 1 : 3;
  for (let i=-across; i<=across; i++) {
    for (let j=0; j<5; j++) {
      const tile = model.clone();
      tile.position.set(i*w,0,far+j*d);
      (wood && j>=2 ? extension : g).add(scenery(tile));
    }
  }
  floor.visible = false;
}

async function volume(g, path, material, cast = false) {
  const model = await cloneModel(path+".glb");
  model.traverse(o => { if (o.isMesh) { o.material = material; o.receiveShadow = true; o.castShadow = cast; } });
  g.add(scenery(model));
}

function placementGuide(g) {
  const { side, front, back } = DECOR_AREA;
  const guide = decal(canvasTexture("limits",1024,672,(c,w,h) => {
    c.lineWidth = 9;
    c.setLineDash([23,13]);
    c.strokeStyle = "#57382788";
    c.strokeRect(6,7,w-12,h-14);
    c.strokeStyle = "#fff3c8";
    c.lineWidth = 6;
    c.strokeRect(6,6,w-12,h-12);
  }, false), side*2+.2, front-back+.2, 0, (front+back)/2, { y: .045, opacity: .9 });
  guide.visible = false;
  guide.renderOrder = 2;
  g.add(guide);
  return guide;
}

function landscape(g, sp) {
  const { far, ground } = LAND[sp];
  const wood = sp === "chat";
  const floor = plane(SPAN, DEPTH, painting(ground, SPAN/8, DEPTH/8), { flat: true });
  floor.rotation.x = -Math.PI/2;
  floor.position.z = far + DEPTH/2;
  g.add(floor);
  const base = plane(SPAN, DEPTH, painting(wood ? "herbe" : ground, SPAN/8, DEPTH/8));
  base.rotation.x = -Math.PI/2;
  base.position.set(0,wood ? -.45 : -.06,far + DEPTH/2 - (wood ? 3 : 0));
  g.add(scenery(base));
  if (wood) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(19,.51,13.56),
      new THREE.MeshLambertMaterial({ color: "#b08c6a" }));
    plinth.position.set(0,-.305,-.18);
    g.add(scenery(plinth));
    g.add(decal(tex("shade", 16, 64), 18.5, 1.65, 0, far+.825));
    for (const sign of [-1,1]) {
      const shade = decal(tex("shade", 16, 64), 13.3, 1.45, sign*8.52,-.05);
      shade.rotation.z = -sign*Math.PI/2;
      g.add(shade);
    }
  }
  const extension = new THREE.Group();
  g.add(extension);
  const time = { value: 0 };
  const atlas = canvasTexture("feuillages",2048,2048,foliageAtlas,false);
  atlas.flipY = false; // même convention UV que le GLB
  const both = { vertexColors: true, side: THREE.DoubleSide };
  const foliage = windMaterial(matiere(sp, .35, { ...both, map: atlas, bumpMap: atlas, bumpScale: 2.4, roughness: .52 }),time);
  const grass = sp === "chien" ? windMaterial(matiere(sp, .2, { ...both, map: floor.material.map, roughness: .62 }),time,true) : null;
  const skin = grass ?? materialFor(ground), teintes = teintesSalon(), solid = relief(sp, teintes);
  const own = [foliage, skin, solid];
  g.userData.lit = own;
  g.userData.setSalon = teintes.choisir;
  g.userData.wind = time;
  g.userData.foliage = foliage;
  g.userData.dispose = () => own.forEach(m => m.dispose());
  const loads = [
    surface(g, sp, floor, extension, skin, grass),
    volume(g, "lieux/"+sp, solid, true),
    volume(g, "paysages/"+(wood ? "chien" : sp), foliage),
  ];
  if (wood) {
    const walls = relief(sp, teintes, true); // murs et lambris prennent les couleurs choisies (AMBIANCES_SALON)
    own.push(walls);
    loads.push(volume(g, "paysages/chat", walls), volume(extension, "paysages/charpente", walls));
  }
  let guide;
  g.userData.cutaway = open => {
    if (wood) extension.visible = !open;
    if (open) guide ??= placementGuide(g);
    if (guide) guide.visible = open;
  };
  g.userData.exterior = night => {
    base.material.color.setHex(night ? 0x5f7396 : 0xffffff);
    // La lumière de la nuit fait l'essentiel ; ici, seulement une pointe de bleu.
    grass?.color.setHex(night ? 0x9db0d8 : 0xe2e2e2);
    foliage.color.setHex(night ? 0x9db2e0 : 0xffffff);
    for (const m of g.userData.lit) eclairer(m, sp, night);
  };
  g.userData.prete = Promise.allSettled([...loads, ...[...paintings.values()].map(p => p.userData.prete)]); // tout est posé et peint
  for (const load of loads) load.catch(error => console.warn("Volume Blender indisponible", sp, error));
}

// Une découpe de lumière par baie, projetée de biais à travers les croisillons.
function sunlight(c, w, h) {
  const r = w*.32;
  c.translate(w*.5, h*.07);
  c.fillStyle = "#fff9f0";
  c.filter = "blur(2px)";
  c.beginPath();
  c.moveTo(-r,0); c.lineTo(r,0); c.lineTo(r,h*.62);
  c.ellipse(0,h*.62,r,h*.23,0,0,Math.PI);
  c.closePath(); c.fill();
  c.globalCompositeOperation = "destination-out";
  c.fillRect(-6,0,12,h);
  for (const y of [.23,.46,.62]) c.fillRect(-r,y*h,2*r,16);
}

function dapple(c, w, h, rnd) {
  c.filter = "blur(4px)";
  c.fillStyle = "#28454b";
  for (let i=0; i<190; i++) {
    const a = 2*Math.PI*rnd(), r = .19+.19*rnd();
    c.beginPath();
    c.ellipse(w*(.5+r*Math.cos(a)), h*(.5+r*Math.sin(a)), 11+53*rnd(), 8+24*rnd(), a, 0, 2*Math.PI);
    c.fill();
  }
  const fade = c.createRadialGradient(w/2,h/2,w*.33,w/2,h/2,w*.49);
  fade.addColorStop(0, "#fff"); fade.addColorStop(1, "#fff0");
  c.filter = "none"; c.globalCompositeOperation = "destination-in";
  c.fillStyle = fade; c.fillRect(0,0,w,h);
}

// Ce qui vole dans un lieu et que l'animal peut chasser (js/envies.js). maison : là où elle volerait seule ;
// la : elle est là (visible) ; pilote : js/animals.js la place lui-même ; chasse : il la chasse en ce moment.
const newPrey = obj => ({ obj, maison: new THREE.Vector3(), la: false, pilote: false, chasse: false, cachee: false }); // cachee : tests

function butterfly(g, blue = false) {
  const body = new THREE.Group();
  const map = canvasTexture(blue ? "azure" : "wing",128,128,c => DRAW.wing(c,blue),false);
  for (const side of [-1,1]) {
    const wing = plane(.22,.22,map,{ flat: true, transparent: true });
    wing.material.side = THREE.DoubleSide;
    wing.geometry.translate(.11,.08,0);
    wing.scale.x = side;
    body.add(wing);
  }
  body.userData.flutter = t => {
    body.rotation.z = .38*Math.sin(t*2);
    body.rotation.x = -.35;
    body.children[0].rotation.y = .74 + Math.sin(23*t)*.67;
    body.children[1].rotation.y = -body.children[0].rotation.y;
  };
  g.add(scenery(body));
  return body;
}

// Éclats du soleil sur l'eau, qui s'allument et s'éteignent un à un. Le jour seulement.
function sparkles(g) {
  const n = 130, rnd = seeded(77), at = new Float32Array(n*3), phase = new Float32Array(n);
  for (let i = 0; i < n; i++) { at.set([-13+26*rnd(), .015, -6.7-11*rnd()**1.4], i*3); phase[i] = rnd(); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
  geometry.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
  const now = { value: 0 }, density = { value: 1 };
  const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: { now, density }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float phase; uniform float now, density; varying float on;
      void main(){ on = pow(max(0., sin(now*1.7+phase*43.)), 9.); vec4 v = modelViewMatrix*vec4(position,1.);
        gl_Position = projectionMatrix*v; gl_PointSize = density*on*(1.+phase)*170./-v.z; }`,
    // Une étoile à quatre branches fines, nette
    fragmentShader: `varying float on; void main(){ vec2 p = abs(gl_PointCoord-.5)*2.;
      float a = max(0., 1.-p.x*p.y*60.-max(p.x,p.y))+max(0.,1.-length(p)*3.2);
      gl_FragColor = vec4(vec3(1.), min(1.,a)*on); }`,
  }));
  stars.onBeforeRender = renderer => { density.value = renderer.getPixelRatio(); };
  stars.frustumCulled = false;
  g.add(scenery(stars));
  (g.userData.daylight ??= []).push(stars);
  return t => { now.value = t; };
}

// Quelques pétales d'hibiscus que le vent emporte vers l'eau
function driftingPetals(g) {
  const shape = new THREE.PlaneGeometry(.12, .09, 3, 2), p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 4*p.getX(i)**2 - 3*p.getY(i)**2);
  shape.computeVertexNormals();
  const list = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(shape, new THREE.MeshLambertMaterial({ color: ["#ff5f7c", "#ff9c86", "#ffc1cf"][i%3], side: THREE.DoubleSide }));
    g.add(scenery(m));
    return m;
  });
  return t => list.forEach((m, i) => {
    const u = (t*.055 + i*.618) % 1, s = 1.5 + i%4;
    m.position.set(-6+12*u + .5*Math.sin(t*.9+i), .25+(1-u)*(1.2+.35*s) + .22*Math.sin(t*1.7+2*i), 2.6-1.5*s-1.5*u);
    m.rotation.set(t*1.3+i, t*.8+2*i, .6*Math.sin(t+i));
    m.scale.setScalar(Math.min(1, u*12, (1-u)*12));
  });
}

// Le soleil entre par les baies : rayons obliques dans l'air et poussière qui y danse. Le jour seulement.
function sunbeams(g) {
  const now = { value: 0 };
  const beam = new THREE.ShaderMaterial({
    uniforms: { now }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform float now; varying vec2 p; void main(){
      float rays = .62+.24*sin(p.x*19.+.21*now)+.14*sin(p.x*43.-.33*now);
      float a = rays*smoothstep(0.,.18,p.x)*smoothstep(1.,.82,p.x)*pow(p.y,.8)*smoothstep(1.,.93,p.y);
      gl_FragColor = vec4(1.,.985,.96,.27*a); }`,
  });
  const lights = new THREE.Group();
  for (const x of [-6.31, -2.12, 2.12, 6.31]) for (const k of [-.42, .42]) {
    // Du haut de la baie jusqu'à la tache de lumière au sol
    const quad = new THREE.BufferGeometry(), w = .62;
    quad.setAttribute("position", new THREE.Float32BufferAttribute([
      x+k-w, 4, -6.5, x+k+w, 4, -6.5, x+k-w*1.3+1.5, 0, -.3+k, x+k+w*1.3+1.5, 0, -.3+k], 3));
    quad.setAttribute("uv", new THREE.Float32BufferAttribute([0,1, 1,1, 0,0, 1,0], 2));
    quad.setIndex([0, 2, 1, 1, 2, 3]);
    lights.add(new THREE.Mesh(quad, beam));
  }
  const n = 90, rnd = seeded(12), base = Array.from({ length: n }, () => [-5+10*rnd(), .3+3.1*rnd(), -5.6+5*rnd(), 6.3*rnd()]);
  const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({
    size: .05, color: 0xffffff, map: tex("firefly", 64, 64, false), transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }));
  const place = new THREE.BufferAttribute(new Float32Array(n*3), 3);
  dust.geometry.setAttribute("position", place);
  dust.frustumCulled = false;
  lights.add(dust);
  g.add(scenery(lights));
  (g.userData.daylight ??= []).push(lights);
  const tick = t => {
    now.value = t;
    base.forEach(([x, y, z, a], i) => place.setXYZ(i, x+.35*Math.sin(t*.21+a), y+.28*Math.sin(t*.17+2*a), z+.3*Math.cos(t*.19+a)));
    place.needsUpdate = true;
  };
  tick(0);
  return tick;
}

const BUILD = {
  chat(g) {
    for (const x of [-6.31, -2.12, 2.12, 6.31]) {
      const patch = decal(canvasTexture("sunlight", 384, 768, sunlight, false), 3.95, 8.8, x+.85, -1.35, { opacity: .31 });
      patch.rotation.z = .24;
      g.add(patch);
    }
    g.userData.perch = PERCH;
    const beams = sunbeams(g);
    const plume = backdrop(tex("feather", 192, 96, false), .58, .29, -2);
    plume.visible = false;
    g.add(plume);
    // La proie du chat (js/envies.js) : tant qu'il la chasse, elle ne se pose pas.
    const proie = g.userData.proie = newPrey(plume);
    let size = 0;
    g.userData.tick = t => {
      beams(t);
      // Une plume portée par le courant d'air traverse le salon puis se pose.
      const p = (t % 13) / 6;
      if (p < 1) {
        const side = Math.floor(t / 13) % 2 ? -1 : 1;
        const sway = Math.sin(t * 3);
        proie.maison.set(side * (2.6 - 4.3*p + .55*sway), 2.5*(1-p) + .1 + .14*sway*(1-p), -5 + 6*p);
      }
      size = proie.chasse ? Math.min(1, size + .05) : Math.max(p < 1 ? Math.min(1, p*8, (1-p)*9) : 0, size - .04);
      plume.visible = size > 0;
      if (plume.visible) {
        if (!proie.pilote) plume.position.copy(proie.maison);
        plume.rotation.z = Math.cos(t * 3) * .58;
        plume.scale.setScalar(size);
      }
      g.userData.interest = plume.visible ? plume.position : null;
    };
  },
  chien(g) {
    const visitor = butterfly(g);
    g.userData.butterfly = visitor;
    const proie = g.userData.proie = newPrey(visitor); // ce que le compagnon de la prairie chasse (js/envies.js)
    g.userData.tick = t => {
      const a = t * .57;
      const visit = (.5 + .5*Math.sin(a)) ** 3;
      proie.maison.set(2.15 * Math.cos(a), 1.07 + .24 * Math.sin(t * 3.2) + .35 * Math.cos(2*a) + 1.5*visit, -2.25 + .92 * Math.sin(2*a) + 3.45*visit);
      if (!proie.pilote) visitor.position.copy(proie.maison);
      g.userData.interest = visitor.visible && (visit > .25 || proie.chasse) ? visitor.position : null;
      visitor.userData.flutter(t);
    };
    g.userData.tick(0);
  },
  capybara(g) {
    const glint = sparkles(g), petals = driftingPetals(g);
    const far = -21;
    const depth = SHORE - far;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, depth+.4), eau(painting("eau", SPAN/6, 3), "capybara"));
    water.rotation.x = -Math.PI/2;
    water.position.set(0, -.024, far+depth/2);
    const foam = decal(tiled(tex("foam", 256, 32), SPAN/3.6, 1), SPAN, .41, 0, SHORE, { opacity: .86 });
    const wet = decal(tex("wetSand", 16, 64), SPAN, 1.5, 0, SHORE+.75);
    for (const sign of [-1, 1]) {
      g.add(decal(contactShadow(), 6.5, 2.45, sign*6.28, -7.91, { opacity: .37, y: -.012 }));
    }
    // Le sable mouillé brille : il reflète le ciel au bord de l'eau
    wet.material = matiere("capybara", 1.1, { map: tex("wetSand", 16, 64), transparent: true, depthWrite: false, roughness: .16 });
    const palm = palmTree();
    const jump = riverJump(g);
    const spring = createSpring({ shore: SHORE, far, span: SPAN, halo: canvasTexture("halo", 128, 128, (c,w) => {
      const r = c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);
      r.addColorStop(0, "#ffffffcc"); r.addColorStop(.35, "#ffffff44"); r.addColorStop(1, "#ffffff00");
      c.fillStyle = r; c.fillRect(0,0,w,w);
    }, false) });
    g.add(spring.root);
    g.userData.spring = spring;
    g.userData.shelter = PALM;
    g.add(scenery(water), wet, foam, palm);
    g.userData.tick = t => {
      water.position.x = .085*Math.sin(t*.72);
      water.material.normalMap.offset.set(.012*t, -.03*t);
      foam.position.z = SHORE + .07*Math.sin(t*1.6);
      foam.material.opacity = .74 + .15*Math.sin(t*1.6);
      palm.userData.breeze(t);
      const jelly = spring.tick(t);
      glint(t);
      petals(t);
      g.userData.interest = jump(t) ?? jelly;
    };
  },
};

// Un seul lot de points pour toute la berge ou le jardin.
function fireflies(g) {
  const positions = new THREE.Float32BufferAttribute(new Float32Array(24 * 3), 3);
  const colors = new THREE.Float32BufferAttribute(new Float32Array(positions.count * 3), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const lights = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: .46, map: tex("firefly", 64, 64, false), transparent: true, depthWrite: false,
    vertexColors: true, blending: THREE.AdditiveBlending,
  }));
  lights.frustumCulled = false;
  g.add(scenery(lights));
  const visitor = new THREE.Vector3();
  const drift = t => {
    const near = (.5 + .5*Math.sin(t*.51)) ** 4;
    visitor.set(1.95*Math.cos(t*.8), 1.65 + .45*Math.sin(t*2), -2 + 3.4*near);
    for (let i = 0; i < positions.count; i++) {
      const a = i * 2.4 + t * .63;
      const glow = i ? .07 + .82*(.5 + .5*Math.sin(a*3 + i*.12*t)) ** 2 : .95;
      colors.setXYZ(i, glow, glow, glow);
      if (!i) positions.setXYZ(i, visitor.x, visitor.y, visitor.z);
      else positions.setXYZ(i, (i * 3.71) % 12 - 6 + .42*Math.cos(a),
        .84 + .57*Math.sin(a*1.35) + .18*Math.cos(3*a), -4 + (i*1.71)%3 + .33*Math.sin(a));
    }
    colors.needsUpdate = true;
    positions.needsUpdate = true;
    return near > .42 ? visitor : null;
  };
  drift(0);
  return { lights, drift };
}

export function createRoom(species) {
  const g = new THREE.Group();
  const sp = BUILD[species] ? species : "capybara";
  BUILD[sp](g);
  landscape(g, sp);
  const shadows = decal(canvasTexture("leaves", 512, 512, dapple, false), 18, 14, 0, -.55, { opacity: .14 });
  if (sp !== "chat") g.add(shadows); // le parquet reste net sous la lumière des baies
  g.userData.room = sp;
  // Les matériaux appartiennent à cette pièce. Les textures, elles, sont en cache commun.
  const original = new Map();
  g.traverse(o => {
    const m = o.material;
    if (m?.isMeshBasicMaterial && !original.has(m)) original.set(m, m.color.clone());
  });
  g.traverse(o => { if (o.material?.userData?.brillance && !g.userData.lit.includes(o.material)) g.userData.lit.push(o.material); });
  const lightSky = sky(g, sp);
  const moonlight = decal(null, sp === "chat" ? 18.52 : SPAN, DEPTH, 0, DEPTH/2 + LAND[sp].far,
    { y: .0005, opacity: sp === "chat" ? .19 : .46 });
  moonlight.material.color.setHex(sp === "chat" ? 0x4a4a92 : 0x223f79);
  moonlight.renderOrder = -1;
  moonlight.visible = false;
  g.add(moonlight);
  let swarm;
  const birds = scenery(createFlock(sp));
  g.add(birds);
  const azure = butterfly(g,true);
  birds.visible = azure.visible = false;
  if (sp === "capybara") g.userData.proie = newPrey(azure); // à la lagune, le papillon bleu vient jusqu'à la rive
  const lagoon = g.userData.proie?.obj === azure ? g.userData.proie : null;
  const azureHome = lagoon?.maison ?? new THREE.Vector3();
  const animate = g.userData.tick;
  g.userData.tick = t => {
    g.userData.wind.value = t;
    if (!g.userData.night) {
      birds.userData.tick(t);
      // Sur la rive, dans les hautes herbes ou dehors au ras des vitres.
      const a = .39*t + (sp === "chien" ? 2 : 0);
      const height = sp === "chat" ? 2.1 : 1;
      azureHome.set(3.2*Math.sin(a)+.33*Math.cos(t*2),
        height+.4*Math.sin(a*3)+.19*Math.sin(t*3.1),
        (sp === "chat" ? -7.8 : -5.3) + .73*Math.cos(a*2));
      if (!lagoon?.pilote) azure.position.copy(azureHome);
      azure.userData.flutter(t*.86);
      azure.visible = true;
    }
    shadows.position.x = .33*Math.sin(.82*t);
    shadows.material.opacity = .14 + .026*Math.sin(1.37*t);
    animate(t);
    const proie = g.userData.proie;
    if (proie) {
      proie.la = proie.obj.visible && !g.userData.night && !proie.cachee;
      if (proie.chasse && proie.la) g.userData.interest = proie.obj.position;
    }
    if (swarm?.lights.visible) {
      const visitor = swarm.drift(t);
      g.userData.interest ??= visitor;
    }
  };
  g.userData.setNight = night => {
    g.userData.night = night;
    if (night) birds.visible = azure.visible = false;
    lightSky(night);
    for (const o of g.userData.daylight ?? []) o.visible = !night;
    g.userData.exterior(night);
    g.userData.spring?.setNight(night);
    moonlight.visible = night && sp !== "chien";
    if (sp === "chien" && night) swarm ??= fireflies(g);
    if (swarm) swarm.lights.visible = night;
    if (g.userData.butterfly) g.userData.butterfly.visible = !night;
    const tint = new THREE.Color(LAND[sp].night);
    for (const [m, color] of original) {
      m.color.copy(color);
      if (night) m.color.multiply(tint);
    }
  };
  return g;
}

// ---------- Le terrain du duel (js/arena.js) ----------
// Pré dégagé : herbe, flaque de boue au milieu (le perdant y est tiré), arbres et collines au fond.
// Le terrain s'étend en largeur (l'équipe glisse) ; les animaux tirent le long de l'axe x, en z = 0.
export function createField() {
  const g = new THREE.Group();
  const ground = plane(60, 40, tiled(tex("grass"), 60 / 1.6, 40 / 1.6));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 4);
  g.add(ground);
  const mud = decal(tex("mud", 256, 128, false), 1.5, 1.0, 0, 0, { y: 0.006 });
  g.add(mud);
  g.add(backdrop(tiled(tex("hedge", 512, 128), 40 / 3, 1), 40, 1.1, -6));
  g.add(backdrop(tiled(tex("roundTrees", 512, 256), 56 / 7, 1), 56, 2.5, -10.5));
  g.add(backdrop(tiled(tex("hillsNear", 512, 256), 70 / 18, 1), 70, 5, -15));
  g.add(backdrop(tiled(tex("hillsFar", 512, 256), 100 / 30, 1), 100, 8, -24));
  clouds(g, [[-4, 5, -20, 1.4], [3.5, 6, -22, 1.7], [9, 4.4, -18, 1.1]]);
  for (const [x, z, s] of [[-3.6, 1.6, 0.8], [3.9, 1.4, 0.7], [-5.5, -2.5, 0.9], [5.8, -2.2, 0.8]]) {
    g.add(crossed(tex("meadow", 128, 128, false), s, x, z, x));
  }
  g.userData.fog = { color: HAZE, near: 12, far: 40 };
  return g;
}
