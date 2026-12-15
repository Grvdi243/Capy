// ============================================================
//  Lieux de vie construits en code (plus de modèle 3D) : ils remplissent tout le cadre.
//  Une pièce par espèce, vide au départ (on la remplit avec la boutique) :
//    chat     → salon : parquet, mur crème, frise de pagne, fenêtre sur le coucher de soleil
//    chien    → jardin : pelouse, palissade crème, ciel du cadre au-dessus
//    capybara → berge : sable, rivière, rive d'en face avec des roseaux, ciel au-dessus
//  Style de l'app (carnet de voyage) : aplats, traits d'encre, couleurs de global.css.
//  Le sol est plat (y = 0) ; le fond est à z = BACK_Z, derrière la zone où marche l'animal.
//  API : createRoom(species) → THREE.Group (sol + décor) ; les textures sont partagées.
// ============================================================
import * as THREE from "three";

// Couleurs alignées avec src/styles/global.css
const INK = "#1c2a22", CARD = "#fffaf0", PAPER = "#f4ecdc", PAPER_DEEP = "#eadfc8";
const FOREST = "#1f5a44", TOMATO = "#d9472f", SUN = "#f2b53c", SKY_TOP = "#ffe2c2", SKY_BOTTOM = "#f7c49b";

export const BACK_Z = -5.5;  // le fond (mur, palissade, rivière) : loin, la pièce est grande
// Jusqu'où un jouet lancé peut aller vers le fond (devant le mur ; sur la berge, pas dans l'eau)
export const backLimit = species => BACK_Z + (species === "capybara" ? 0.8 : 0.35);
const SPAN = 40;             // assez large pour remplir n'importe quel cadre
const DEPTH = 30;            // le sol s'étend vers la caméra

// ---------- Textures dessinées au canvas (une fois, partagées entre les scènes) ----------
const textures = new Map();
function canvasTexture(key, w, h, draw, repeat = true) {
  if (textures.has(key)) return textures.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  textures.set(key, tex);
  return tex;
}
// La même texture répétée `rx` × `ry` fois : un exemplaire par réglage, gardé en cache
// (jamais libéré : il n'y en a qu'une poignée, et disposeScene ne touche pas aux textures)
const tilings = new Map();
function tiled(tex, rx, ry) {
  const k = `${tex.uuid}:${rx.toFixed(2)}:${ry.toFixed(2)}`;
  if (!tilings.has(k)) {
    const t = tex.clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    tilings.set(k, t);
  }
  return tilings.get(k);
}

// Grain de papier : petits points d'encre très légers
function grain(c, w, h, n = 900, alpha = 0.05) {
  c.fillStyle = `rgba(28, 42, 34, ${alpha})`;
  for (let i = 0; i < n; i++) c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
}
// Rond de pagne : cercles concentriques
function pagneDot(c, x, y, r, colors) {
  colors.forEach((col, i) => {
    c.beginPath(); c.arc(x, y, r * (1 - i / colors.length), 0, Math.PI * 2);
    c.fillStyle = col; c.fill();
  });
}

const DRAW = {
  // Parquet : lames chaudes, joints à l'encre, quelques nœuds (1 tuile = 4 lames)
  parquet(c, w, h) {
    const tones = ["#c8935a", "#bd8851", "#d09d63", "#c38e56"];
    const lane = h / 4;
    for (let i = 0; i < 4; i++) {
      const off = (i % 2) * w * 0.5;
      for (let k = -1; k < 2; k++) {
        c.fillStyle = tones[(i + k + 4) % 4];
        c.fillRect(off + k * w, i * lane, w, lane);
        c.fillStyle = "rgba(28, 42, 34, .55)";
        c.fillRect(off + k * w, i * lane, 3, lane); // joint de bout
      }
      c.fillStyle = "rgba(28, 42, 34, .6)";
      c.fillRect(0, i * lane, w, 3);              // joint long
      c.strokeStyle = "rgba(28, 42, 34, .12)"; c.lineWidth = 2;
      for (let s = 0; s < 3; s++) { // fil du bois
        const y = i * lane + lane * (0.3 + s * 0.2);
        c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y - 4, w * 0.6, y + 4, w, y); c.stroke();
      }
    }
    grain(c, w, h, 600, 0.06);
  },
  // Mur : papier crème un peu plus soutenu que le fond de l'app, légère trame
  wall(c, w, h) {
    c.fillStyle = PAPER_DEEP; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(28, 42, 34, .045)"; c.lineWidth = 2;
    for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    grain(c, w, h, 900, 0.05);
  },
  // Frise de pagne en bas du mur : bande vert forêt, ronds tomate / moutarde
  frieze(c, w, h) {
    c.fillStyle = FOREST; c.fillRect(0, 0, w, h);
    const r = h * 0.36;
    pagneDot(c, w * 0.25, h / 2, r, [TOMATO, SUN, TOMATO, SUN]);
    pagneDot(c, w * 0.75, h / 2, r, [SUN, TOMATO, SUN, FOREST]);
    c.fillStyle = INK; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5);
  },
  // Fenêtre : cadre d'encre, coucher de soleil, croisillons
  window(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, SKY_TOP); g.addColorStop(1, SKY_BOTTOM);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.beginPath(); c.arc(w * 0.66, h * 0.62, w * 0.18, 0, Math.PI * 2); c.fillStyle = "#fde4b4"; c.fill();
    c.beginPath(); c.arc(w * 0.66, h * 0.62, w * 0.11, 0, Math.PI * 2); c.fillStyle = "#fff3d6"; c.fill();
    c.fillStyle = "#e7a77c"; c.fillRect(0, h * 0.8, w, h * 0.2); // toits au loin
    c.fillStyle = CARD; c.fillRect(w / 2 - 6, 0, 12, h); c.fillRect(0, h * 0.45 - 6, w, 12);
    c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
    c.lineWidth = 4; c.strokeRect(w / 2 - 6, 0, 12, h); c.strokeRect(0, h * 0.45 - 6, w, 12);
  },
  // Pelouse : vert tendre, touffes plus sombres
  grass(c, w, h) {
    c.fillStyle = "#8cbf6a"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#6fa352"; c.lineWidth = 3; c.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y - 9); c.moveTo(x, y); c.lineTo(x + 3, y - 10); c.stroke();
    }
    for (let i = 0; i < 6; i++) pagneDot(c, Math.random() * w, Math.random() * h, 5, [CARD, SUN]); // pâquerettes
    grain(c, w, h, 500, 0.05);
  },
  // Palissade : planches crème à pointe, contour d'encre, traverse ; transparente au-dessus
  fence(c, w, h) {
    c.clearRect(0, 0, w, h);
    const n = 4, pw = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * pw + 4, x2 = (i + 1) * pw - 4, top = h * 0.12;
      c.beginPath(); c.moveTo(x, h); c.lineTo(x, top + 18); c.lineTo((x + x2) / 2, top); c.lineTo(x2, top + 18); c.lineTo(x2, h); c.closePath();
      c.fillStyle = i % 2 ? CARD : PAPER; c.fill();
      c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
    }
    c.fillStyle = PAPER_DEEP; c.fillRect(0, h * 0.55, w, 22);
    c.fillStyle = INK; c.fillRect(0, h * 0.55, w, 4); c.fillRect(0, h * 0.55 + 18, w, 4);
  },
  // Sable de la berge : beige doré, petits cailloux
  sand(c, w, h) {
    c.fillStyle = "#ead3a2"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 3, 2, Math.random() * 3, 0, Math.PI * 2);
      c.fillStyle = i % 3 ? "#d8bd88" : "#c9a874"; c.fill();
    }
    grain(c, w, h, 700, 0.06);
  },
  // Rivière : bleu ciel, rides claires
  water(c, w, h) {
    c.fillStyle = "#5aa9e6"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255, 250, 240, .55)"; c.lineWidth = 4; c.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 6, x + 28, y); c.stroke();
    }
  },
  // Rive d'en face : herbe, roseaux, contour d'encre ; transparente au-dessus
  bank(c, w, h) {
    c.clearRect(0, 0, w, h);
    // Crête ondulée qui se raccorde d'une tuile à l'autre ; seul le haut est tracé à l'encre
    const ridge = x => h * 0.55 + Math.sin((x / w) * Math.PI * 4) * 8;
    c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 32) c.lineTo(x, ridge(x));
    c.lineTo(w, h); c.closePath();
    c.fillStyle = "#6f9e4f"; c.fill();
    c.beginPath(); c.moveTo(0, ridge(0));
    for (let x = 0; x <= w; x += w / 32) c.lineTo(x, ridge(x));
    c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    c.lineCap = "round";
    for (let i = 0; i < 6; i++) { // roseaux
      const x = (i + 0.5) * w / 6, base = h * 0.6;
      c.strokeStyle = FOREST; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, base); c.lineTo(x + 3, base - h * 0.4); c.stroke();
      c.beginPath(); c.ellipse(x + 3, base - h * 0.42, 5, 13, 0.1, 0, Math.PI * 2);
      c.fillStyle = "#8a5a33"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    }
  },
};

const tex = (name, w = 256, h = 256) => canvasTexture(name, w, h, DRAW[name]);

// ---------- Construction ----------
// Les sols prennent la lumière ; ce qui est debout (mur, palissade, rive) reste en aplat,
// pour garder les couleurs exactes du thème (sinon la lumière rasante les grise)
function plane(width, height, map, { transparent = false, flat = false } = {}) {
  const Material = flat ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new Material({ map, transparent, alphaTest: transparent ? 0.5 : 0 }),
  );
}
// Sol plat, de BACK_Z vers la caméra ; `tile` = taille d'un motif en unités
function floor(map, tile, from = BACK_Z) {
  const m = plane(SPAN, DEPTH, tiled(map, SPAN / tile, DEPTH / tile));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0, from + DEPTH / 2);
  return m;
}

const BUILD = {
  chat(g) {
    g.add(floor(tex("parquet"), 1.6));
    const wall = plane(SPAN, 16, tiled(tex("wall"), SPAN / 2.4, 16 / 2.4), { flat: true });
    wall.position.set(0, 8, BACK_Z);
    g.add(wall);
    const frieze = plane(SPAN, 0.42, tiled(canvasTexture("frieze", 256, 128, DRAW.frieze), SPAN / 0.84, 1), { flat: true });
    frieze.position.set(0, 0.36, BACK_Z + 0.01);
    g.add(frieze);
    const base = new THREE.Mesh(new THREE.BoxGeometry(SPAN, 0.16, 0.08), new THREE.MeshLambertMaterial({ color: INK }));
    base.position.set(0, 0.08, BACK_Z + 0.04);
    g.add(base);
    // Deux grandes fenêtres : la pièce paraît vaste et lumineuse
    for (const x of [-2.6, 2.6]) {
      const win = plane(1.9, 2.15, canvasTexture("window", 256, 290, DRAW.window, false), { flat: true });
      win.position.set(x, 2.3, BACK_Z + 0.02);
      g.add(win);
    }
  },
  chien(g) {
    g.add(floor(tex("grass"), 1.4, BACK_Z - 6));
    const fence = plane(SPAN, 1.5, tiled(canvasTexture("fence", 256, 256, DRAW.fence), SPAN / 1.6, 1), { transparent: true, flat: true });
    fence.position.set(0, 0.75, BACK_Z);
    g.add(fence);
  },
  capybara(g) {
    g.add(floor(tex("sand"), 1.3, BACK_Z + 0.5));
    // La rivière, entre notre berge (z = BACK_Z + 0.5) et la rive d'en face (z = FAR)
    const FAR = BACK_Z - 3.5;
    const water = plane(SPAN, BACK_Z + 0.5 - FAR, tiled(tex("water"), SPAN / 1.5, (BACK_Z + 0.5 - FAR) / 1.5));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.03, (BACK_Z + 0.5 + FAR) / 2);
    g.add(water);
    const land = plane(SPAN, 3, tiled(tex("grass"), SPAN / 1.4, 3 / 1.4)); // une bande d'herbe, puis le ciel du cadre
    land.rotation.x = -Math.PI / 2;
    land.position.set(0, 0, FAR - 1.5);
    g.add(land);
    const shore = new THREE.Mesh(new THREE.BoxGeometry(SPAN, 0.04, 0.06), new THREE.MeshLambertMaterial({ color: INK }));
    shore.position.set(0, 0, BACK_Z + 0.5);
    g.add(shore);
    const bank = plane(SPAN, 1.3, tiled(canvasTexture("bank", 256, 256, DRAW.bank), SPAN / 2, 1), { transparent: true, flat: true });
    bank.position.set(0, 0.3, FAR);
    g.add(bank);
  },
};

export function createRoom(species) {
  const g = new THREE.Group();
  (BUILD[species] ?? BUILD.capybara)(g);
  g.userData.room = species;
  return g;
}
