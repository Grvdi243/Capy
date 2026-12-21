// ============================================================
//  Lieux de vie : volumes Blender sur des sols et des horizons dessinés.
//  Une pièce par espèce, à aménager avec la boutique :
//    chat     → salon : parquet qui fuit vers le fond, mur crème, frise de pagne, fenêtres, rideaux,
//               taches de soleil au sol
//    chien    → jardin : pelouse, pas japonais, palissade, haie, arbres et collines au loin
//    capybara → berge : sable ridé, sable mouillé, écume, rivière, rive d'en face, palmiers, collines
//  Style de l'app (carnet de voyage) : aplats, traits d'encre, couleurs de global.css.
//  La profondeur vient de plans successifs (qui glissent les uns devant les autres quand la caméra
//  suit l'animal), d'une brume d'horizon de la couleur du ciel du cadre (userData.fog), d'éléments
//  au premier plan et de sols qui fuient vers le fond.
//  Le sol est plat (y = 0) ; le fond est à z = BACK_Z, derrière la zone où marche l'animal.
//  Le décor ajouté (collines, touffes, rochers…) est invisible aux rayons (scenery) : il ne
//  compte ni pour la hauteur du sol (groundAt) ni pour les touchers, et reste hors de la zone de marche.
//  Sur la berge, un palmier de notre côté (PALM) : l'abri du capybara quand il pleut (urgence « averse »,
//  js/urgences.js) ; userData.shelter = { x, z, r, spot } (tronc à éviter, place à l'abri sous les palmes).
//  Dans le salon, userData.perch (PERCH) : le rideau où le chat reste coincé (urgence « rideau »).
//  API : createRoom(species) → THREE.Group (userData.fog, userData.tick(t) pour l'eau et l'écume) ;
//        createField() → le terrain du duel (js/arena.js). Les textures sont partagées.
// ============================================================
import * as THREE from "three";
import { cloneModel } from "./models3d.js";

// Couleurs alignées avec src/styles/global.css
const INK = "#1c2a22", CARD = "#fffaf0", PAPER = "#f4ecdc", PAPER_DEEP = "#eadfc8";
const FOREST = "#1f5a44", TOMATO = "#d9472f", SUN = "#f2b53c", SKY_TOP = "#ffe2c2", SKY_BOTTOM = "#f7c49b";
// Brume : la couleur du ciel du cadre près de l'horizon (PetStage.module.css), ce qui est loin s'y fond
const HAZE = 0xf8d2ae;

export const BACK_Z = -5.5;  // le fond (mur, palissade, rivière) : loin, la pièce est grande
// Jusqu'où un jouet lancé peut aller vers le fond (devant le mur ; sur la berge, pas dans l'eau)
export const backLimit = species => BACK_Z + (species === "capybara" ? 0.8 : 0.35);
const SPAN = 40;             // assez large pour remplir n'importe quel cadre
const DEPTH = 30;            // le sol s'étend vers la caméra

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
  tex.anisotropy = 4;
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
  // Parquet : lames chaudes, joints à l'encre, quelques nœuds (1 tuile = 4 lames)
  parquet(c, w, h, rnd) {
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
    grain(c, w, h, rnd, 600, 0.06);
  },
  // Mur : papier crème un peu plus soutenu que le fond de l'app, légère trame
  wall(c, w, h, rnd) {
    c.fillStyle = PAPER_DEEP; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(28, 42, 34, .045)"; c.lineWidth = 2;
    for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    grain(c, w, h, rnd, 900, 0.05);
  },
  // Frise de pagne en bas du mur : bande vert forêt, ronds tomate / moutarde
  frieze(c, w, h) {
    c.fillStyle = FOREST; c.fillRect(0, 0, w, h);
    const r = h * 0.36;
    pagneDot(c, w * 0.25, h / 2, r, [TOMATO, SUN, TOMATO, SUN]);
    pagneDot(c, w * 0.75, h / 2, r, [SUN, TOMATO, SUN, FOREST]);
    c.fillStyle = INK; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5);
  },
  // Petite sérigraphie de la berge dans le salon.
  print(c, w, h) {
    c.fillStyle = INK; c.fillRect(0, 0, w, h);
    c.fillStyle = CARD; c.fillRect(6, 6, w-12, h-12);
    c.translate(21, 21);
    c.beginPath(); c.rect(0, 0, w-42, h-42); c.clip();
    c.fillStyle = SKY_TOP; c.fillRect(0, 0, w, h);
    c.fillStyle = TOMATO; c.beginPath(); c.arc(143, 74, 52, 0, Math.PI*2); c.fill();
    c.fillStyle = SUN; c.fillRect(0, 97, w, h);
    for (let i=0; i<5; i++) {
      c.fillStyle = CARD; c.fillRect(118 + 10*Math.sin(i*4), 103+i*9, 52-i*7, 3);
    }
    c.fillStyle = FOREST;
    c.beginPath(); c.moveTo(0, 70); c.quadraticCurveTo(100, 80, 175, 200); c.lineTo(0,200); c.fill();
    c.fillStyle = INK;
    c.beginPath(); c.moveTo(0,165); c.quadraticCurveTo(170,170,220,105); c.lineTo(220,200); c.lineTo(0,200); c.fill();
    c.translate(53,42);
    c.fillRect(-3,0,6,75);
    for (let i=0; i<7; i++) {
      c.rotate(Math.PI*2/7); c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(13,-27,44,0); c.quadraticCurveTo(26,-6,0,0); c.fill();
    }
  },
  sail(c) {
    c.lineJoin = "round"; c.strokeStyle = INK; c.lineWidth = 5;
    c.fillStyle = INK; c.fillRect(107, 12, 6, 147);
    c.beginPath(); c.moveTo(119, 17); c.quadraticCurveTo(192, 55, 206, 132);
    c.lineTo(119, 132); c.closePath(); c.fillStyle = CARD; c.fill(); c.stroke();
    c.save(); c.clip();
    c.fillStyle = TOMATO; c.fillRect(115, 48, 96, 25);
    pagneDot(c, 146, 104, 19, [SUN, FOREST, SUN]);
    c.restore();
    c.beginPath(); c.moveTo(100, 52); c.lineTo(100, 130); c.lineTo(37,130); c.closePath();
    c.fillStyle = SUN; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(8, 145); c.quadraticCurveTo(128, 164, 248, 145);
    c.lineTo(214, 182); c.lineTo(46, 182); c.closePath(); c.fillStyle = TOMATO; c.fill(); c.stroke();
    c.fillStyle = FOREST; c.fillRect(43, 168, 175, 9);
  },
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
  wing(c) {
    c.fillStyle = INK;
    c.beginPath(); c.moveTo(0, 112); c.bezierCurveTo(28, -40, 183, -12, 98, 71);
    c.bezierCurveTo(127, 123, 51, 142, 0, 112); c.fill();
    c.fillStyle = SUN;
    c.beginPath(); c.ellipse(62, 54, 53, 18, -.75, 0, Math.PI*2); c.fill();
    pagneDot(c, 73, 94, 20, [TOMATO, CARD, INK]);
  },
  // Fenêtre : cadre d'encre, coucher de soleil, croisillons
  window(c, w, h, _rnd, night = false) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, night ? "#102943" : SKY_TOP); g.addColorStop(1, night ? "#477594" : SKY_BOTTOM);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.beginPath(); c.arc(w * 0.66, h * 0.62, w * 0.18, 0, Math.PI * 2); c.fillStyle = night ? "#ffffff22" : "#fde4b4"; c.fill();
    c.beginPath(); c.arc(w * 0.66, h * 0.62, w * 0.11, 0, Math.PI * 2); c.fillStyle = "#fff3d6"; c.fill();
    if (night) {
      for (let i=0; i<24; i++) c.fillRect((73*i)%w, (37*i)%165, 3, 3);
    }
    for (let i=0; i<7; i++) {
      const x = i*40, y = 206 + 20*Math.cos(i*4);
      c.fillStyle = night ? "#28354b" : i%2 ? "#cf8057" : "#b9664b"; c.fillRect(x, y, 40, 110);
      c.fillStyle = "#804736"; c.fillRect(x, y-5, 40, 6); c.fillRect(x+5,y-17,8,14);
      c.fillStyle = night ? "#ffd578" : CARD;
      for (let j=0; j<3; j++) c.fillRect(x+14, y+9+j*24, 11, 13);
    }
    c.fillStyle = CARD; c.fillRect(w / 2 - 6, 0, 12, h); c.fillRect(0, h * 0.45 - 6, w, 12);
    c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
    c.lineWidth = 4; c.strokeRect(w / 2 - 6, 0, 12, h); c.strokeRect(0, h * 0.45 - 6, w, 12);
  },
  // Rideau : tissu tomate à plis, ourlet de pagne, contour d'encre
  curtain(c, w, h) {
    c.clearRect(0, 0, w, h);
    c.beginPath(); c.moveTo(6, 0); c.lineTo(w - 6, 0);
    c.quadraticCurveTo(w * 0.8, h * 0.5, w - 10, h - 6); c.lineTo(10, h - 6);
    c.quadraticCurveTo(w * 0.2, h * 0.5, 6, 0); c.closePath();
    c.fillStyle = TOMATO; c.fill();
    c.save(); c.clip();
    for (let x = 0; x < w; x += w / 5) { // plis : bandes plus sombres et plus claires
      c.fillStyle = "rgba(28, 42, 34, .14)"; c.fillRect(x + w / 10, 0, w / 14, h);
      c.fillStyle = "rgba(255, 250, 240, .12)"; c.fillRect(x, 0, w / 18, h);
    }
    c.fillStyle = FOREST; c.fillRect(0, h - 40, w, 34);
    for (let x = w / 8; x < w; x += w / 4) pagneDot(c, x, h - 23, 11, [SUN, TOMATO, SUN]);
    c.restore();
    c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
  },
  // Tache de soleil au sol : lumière chaude aux bords adoucis (posée en transparence)
  sunPatch(c, w, h) {
    c.clearRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255, 236, 190, .9)"); g.addColorStop(0.7, "rgba(255, 236, 190, .55)"); g.addColorStop(1, "rgba(255, 236, 190, 0)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(196, 140, 80, .35)"; // ombre des croisillons de la fenêtre
    c.fillRect(w / 2 - 5, 0, 10, h); c.fillRect(0, h * 0.45 - 5, w, 10);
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
  canopy(c, w, h) {
    c.translate(w/2,h/2); c.fillStyle = INK;
    for (let i=0; i<8; i++) {
      c.rotate(Math.PI/4);
      const length = 99 + 18*Math.cos(3*i);
      c.beginPath(); c.moveTo(-9,0);
      c.quadraticCurveTo(35,-44,length,0);
      c.lineTo(79,2); c.lineTo(61,-6); c.lineTo(72,7);
      c.lineTo(46,8); c.lineTo(32,0); c.lineTo(37,13);
      c.quadraticCurveTo(20,18,-9,0); c.fill();
    }
  },
  garden(c, w, h) {
    for (let i=0; i<38; i++) {
      const x = 14 + (w-28)*i/37, y = h*(.53 + .18*Math.cos(i*.46) + .09*Math.sin(i*7));
      c.strokeStyle = FOREST; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x,h); c.lineTo(x,y); c.stroke();
      for (const side of [-1,1]) {
        c.fillStyle = i%2 ? "#568545" : "#86af50";
        c.beginPath(); c.ellipse(x+side*7,y+24,6,16,side*.8,0,Math.PI*2); c.fill(); c.stroke();
      }
      if (i%3 === 1) continue;
      c.fillStyle = [TOMATO, CARD, SUN, CARD][i%4];
      c.beginPath();
      for (let j=0; j<5; j++) {
        const a = j*Math.PI*.4;
        const px = x+7*Math.cos(a), py = y+7*Math.sin(a);
        c.moveTo(px+6,py); c.arc(px,py,6,0,Math.PI*2);
      }
      c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x,y,4,0,Math.PI*2); c.fill();
    }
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
  // Pas japonais : dalle claire, bord d'encre (transparente autour)
  stone(c, w, h) {
    c.clearRect(0, 0, w, h);
    c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.44, h * 0.4, 0.2, 0, Math.PI * 2);
    c.fillStyle = "#d9cfbd"; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.ellipse(w * 0.42, h * 0.42, w * 0.2, h * 0.14, 0.2, 0, Math.PI * 2);
    c.fillStyle = "rgba(255, 250, 240, .45)"; c.fill();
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
  // Palmiers (berge d'en face) : troncs courbes, palmes, buissons au pied
  palms(c, w, h, rnd) {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const x = (i + 0.25 + rnd() * 0.5) * w / 3, top = h * (0.12 + rnd() * 0.2), bend = (rnd() - 0.5) * w * 0.12;
      const hx = x + bend, hy = top + 20;
      c.beginPath(); c.moveTo(x - 7, h); c.quadraticCurveTo(x + bend * 0.2, h * 0.6, hx, hy);
      c.lineTo(hx + 7, hy); c.quadraticCurveTo(x + bend * 0.2 + 12, h * 0.6, x + 7, h); c.closePath();
      c.fillStyle = "#8a5a33"; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      for (let f = 0; f < 7; f++) { // palmes : feuilles en croissant qui retombent
        const a = -Math.PI + (f / 6) * Math.PI + (rnd() - 0.5) * 0.3, len = w * (0.09 + rnd() * 0.03);
        const ex = hx + Math.cos(a) * len, ey = hy + Math.sin(a) * len * 0.6 + len * 0.35;
        c.beginPath(); c.moveTo(hx, hy);
        c.quadraticCurveTo(hx + Math.cos(a) * len * 0.6, hy + Math.sin(a) * len * 0.9 - 14, ex, ey);
        c.quadraticCurveTo(hx + Math.cos(a) * len * 0.5, hy + Math.sin(a) * len * 0.5, hx, hy);
        c.fillStyle = f % 2 ? "#3f7a45" : "#4c8a4c"; c.fill(); c.lineWidth = 3.5; c.stroke();
      }
    }
    for (let i = 0; i < 6; i++) { // buissons
      const x = rnd() * w, r = 18 + rnd() * 16;
      c.beginPath(); c.arc(x, h - r * 0.5, r, Math.PI, 0); c.closePath();
      c.fillStyle = "#5f9150"; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    }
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
  // Sable de la berge : beige doré, rides de vent, petits cailloux et coquillages
  sand(c, w, h, rnd) {
    c.fillStyle = "#ecd5a4"; c.fillRect(0, 0, w, h);
    c.lineCap = "round";
    for (let i = 0; i < 9; i++) { // rides : un trait clair sur un trait sombre
      const y = (i + 0.5) * h / 9 + (rnd() - 0.5) * 8, x = rnd() * w, len = w * (0.25 + rnd() * 0.3);
      for (const [dy, col] of [[2, "rgba(176, 134, 78, .35)"], [-1, "rgba(255, 250, 240, .5)"]]) {
        c.beginPath(); c.moveTo(x, y + dy); c.quadraticCurveTo(x + len / 2, y + dy - 6, x + len, y + dy);
        c.lineWidth = 2.5; c.strokeStyle = col; c.stroke();
      }
    }
    for (let i = 0; i < 26; i++) {
      c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 2.5 + rnd() * 3, 1.8, rnd() * 3, 0, Math.PI * 2);
      c.fillStyle = i % 3 ? "#d8bd88" : "#c9a874"; c.fill();
    }
    for (let i = 0; i < 2; i++) pagneDot(c, rnd() * w, rnd() * h, 4, ["#f6e8d0", "#e7a77c"]); // coquillages
    grain(c, w, h, rnd, 700, 0.06);
  },
  // Sable mouillé au bord de l'eau : plus sombre vers l'eau (en haut), fondu vers la plage
  wetSand(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(150, 112, 64, .55)"); g.addColorStop(1, "rgba(150, 112, 64, 0)");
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
  // Rivière : rides claires (la couleur vient du dégradé de profondeur, voir capybara)
  water(c, w, h, rnd) {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(90, 190, 216, .65)"; c.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      const length = w * (0.08 + (i % 4) * 0.035);
      const x = 4 + rnd() * (w - length - 8), y = 10 + rnd() * (h - 24);
      c.lineWidth = i % 3 ? 5 : 8;
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + length * .45, y - 9, x + length, y); c.stroke();
      if (i % 3 === 0) {
        c.lineWidth = 4;
        c.beginPath(); c.moveTo(x + length * .4, y + 9); c.lineTo(x + length * .85, y + 9); c.stroke();
      }
    }
  },
  // Rive d'en face : herbe, roseaux, contour d'encre ; transparente au-dessus
  bank(c, w, h, rnd) {
    c.clearRect(0, 0, w, h);
    silhouette(c, w, h, 0.55, [[2, 0.03, 0]], "#6f9e4f", 5);
    c.lineCap = "round";
    for (let i = 0; i < 6; i++) { // roseaux
      const x = (i + 0.5) * w / 6 + (rnd() - 0.5) * 10, base = h * 0.6;
      c.strokeStyle = FOREST; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, base); c.lineTo(x + 3, base - h * 0.4); c.stroke();
      c.beginPath(); c.ellipse(x + 3, base - h * 0.42, 5, 13, 0.1, 0, Math.PI * 2);
      c.fillStyle = "#8a5a33"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    }
  },
  // Collines : proches (vert, trait d'encre), lointaines (plus pâles, sans trait : la brume les mange)
  hillsNear(c, w, h) { silhouette(c, w, h, 0.5, [[1, 0.16, 0.4], [3, 0.06, 1.3]], "#7fa863", 5); },
  hillsFar(c, w, h) { silhouette(c, w, h, 0.5, [[1, 0.18, 2.1], [2, 0.09, 0.2], [5, 0.03, 0]], "#a3b79b", 0); },
  // Touffes : herbe des dunes (berge), herbe fleurie (jardin), terrain (duel)
  dune(c, w, h, rnd) { tuft(c, w, h, rnd, ["#9bb46a", "#86a35c", "#b4c47c"]); },
  meadow(c, w, h, rnd) {
    tuft(c, w, h, rnd, ["#6fa352", "#5c9a4e", "#86b862"]);
    for (let i = 0; i < 3; i++) pagneDot(c, w * (0.3 + rnd() * 0.4), h * (0.15 + rnd() * 0.3), 9, [INK, CARD, SUN]);
  },
  // Roseaux au bord de notre rive (crossés, comme les touffes)
  reeds(c, w, h, rnd) {
    c.clearRect(0, 0, w, h);
    c.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const x = w * (0.2 + i * 0.15) + (rnd() - 0.5) * 12, top = h * (0.05 + rnd() * 0.2), lean = (rnd() - 0.5) * 30;
      c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x, h * 0.5, x + lean, top + 30);
      c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = FOREST; c.stroke();
      c.beginPath(); c.ellipse(x + lean, top + 22, 9, 24, lean / 120, 0, Math.PI * 2);
      c.fillStyle = "#8a5a33"; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    }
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
export const contactShadow = () => tex("contact", 128, 128, false);

// ---------- Construction ----------
// Le décor ajouté ne compte ni pour la hauteur du sol ni pour les touchers
function scenery(obj) {
  obj.traverse(o => { o.raycast = () => {}; });
  return obj;
}
// Les sols prennent la lumière ; ce qui est debout (mur, palissade, rive) reste en aplat,
// pour garder les couleurs exactes du thème (sinon la lumière rasante les grise)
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
// Sol plat, de `from` vers la caméra ; `tile` = taille d'un motif en unités
function floor(map, tile, from = BACK_Z, rot = 0) {
  const m = plane(SPAN, DEPTH, tiled(map, SPAN / tile, DEPTH / tile, rot));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0, from + DEPTH / 2);
  return m;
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
// Rocher taillé (facettes qui prennent la lumière), un peu enfoncé dans le sol
function rock(x, z, size, color = "#a89a86", squash = 0.6) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0),
    new THREE.MeshLambertMaterial({ color, flatShading: true }));
  m.scale.set(1, squash, 0.85);
  m.rotation.set(0.3, x * 1.7, 0.2);
  m.position.set(x, size * squash * 0.55, z);
  return scenery(m);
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
export const PERCH = { x: 1.62, y: 1.9, z: BACK_Z + 0.3, cushion: { x: -1.6, z: 1.2 }, spot: { x: 1.4, z: BACK_Z + 1.55 } };
const PALM_GREENS = ["#4c9a52", "#3f8648"];
function palmTree() {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.08, 1.1, 0.04),
    new THREE.Vector3(-0.35, 2.2, 0.1), new THREE.Vector3(-0.8, 3.15, 0.2),
  ]);
  const rings = [new THREE.MeshLambertMaterial({ color: "#9c7550", flatShading: true }),
    new THREE.MeshLambertMaterial({ color: "#83603f", flatShading: true })];
  const N = 11, up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) { // un anneau par tronçon, de plus en plus fin
    const a = curve.getPoint(i / N), b = curve.getPoint((i + 1) / N);
    const len = a.distanceTo(b);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.15 - i * 0.006, 0.19 - i * 0.006, len * 1.04, 9), rings[i % 2]);
    seg.position.copy(a).add(b).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    g.add(seg);
  }
  const top = curve.getPoint(1);
  // Palmes : un ruban qui monte, s'élargit puis retombe (deux bords + une nervure un peu relevée)
  const fronds = [];
  for (let f = 0; f < 8; f++) {
    const ang = (f / 8) * Math.PI * 2 + 0.3, L = 1.7 + (f % 3) * 0.2;
    const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), side = new THREE.Vector3(-dir.z, 0, dir.x);
    const pos = [], idx = [], S = 32;
    for (let i = 0; i <= S; i++) {
      const s = i / S, w = Math.pow(Math.sin(Math.PI * s), 0.7) * 0.35;
      const c = dir.clone().multiplyScalar(s * L).add(new THREE.Vector3(0, 0.45 * s - 1.25 * s * s, 0));
      for (const k of [-1, 0, 1]) {
        const notch = k && i > 5 && (i + k) % 5 === 0;
        const p = c.clone().addScaledVector(side, k * w * (notch ? .34 : 1));
        if (k === 0) p.y += 0.06;
        pos.push(p.x, p.y, p.z);
      }
      if (i) {
        const o = (i - 1) * 3;
        idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const leaf = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: PALM_GREENS[f % 2], side: THREE.DoubleSide, flatShading: true }));
    leaf.position.copy(top);
    fronds.push(leaf);
    g.add(leaf);
  }
  const nut = new THREE.MeshLambertMaterial({ color: "#6e4a2e", flatShading: true });
  for (const [dx, dz] of [[0.12, 0.08], [-0.1, 0.12], [0.02, -0.13]]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), nut);
    c.position.set(top.x + dx, top.y - 0.14, top.z + dz);
    g.add(c);
  }
  // Ombre des palmes sur le sable : là où l'on est à l'abri
  const shade = decal(tex("canopy", 256, 256, false), 3.8, 3.4, top.x, top.z, { y: .006, opacity: .16 });
  g.add(shade);
  g.userData.breeze = t => {
    shade.rotation.z = .045 * Math.sin(t * 1.6);
    for (let i = 0; i < fronds.length; i++) {
      fronds[i].rotation.z = .045 * Math.sin(t * 1.6 + i * .72) + .022 * Math.sin(t * 3);
      fronds[i].rotation.x = .035 * Math.cos(t * 2 + i);
    }
  };
  g.position.set(PALM.x, 0, PALM.z);
  return scenery(g);
}

const FOG = { color: HAZE, near: 13, far: 46 };
// Nuages (x, y, z, taille) : hauts, ils se montrent surtout dans les grands cadres
// derrière les collines lointaines, qui cachent leur bas
const SKY_CLOUDS = [[-4.2, 1.5, -25, 1.3], [3.8, 1.9, -26, 1.6], [10, 1.4, -24, 1.1], [-11, 1.7, -25, 1.2]];
// Ombre douce au premier plan : le bas du cadre s'assombrit un peu, le sol semble venir vers nous
function nearShade(g) {
  const d = decal(tex("shade", 16, 64), SPAN, 2.2, 0, 3.6, { y: 0.005, opacity: 0.55 });
  d.rotation.z = Math.PI; // le côté sombre vers la caméra
  g.add(d);
}

// La trajectoire reste dans le lit de la rivière. Deux ondes marquent la sortie et le retour.
function riverJump(g) {
  const fish = backdrop(tex("fish", 192, 96, false), .76, .38, -6.3);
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
      fish.position.set(dir * (-2.85 + 2.3*p), 4.2*p*(1-p) - .29, -6.3);
      fish.rotation.z = dir * Math.atan2(4.2*(1-2*p), 2.3);
      fish.scale.x = dir;
    }
    for (let i=0; i<2; i++) {
      const age = phase - (.06 + i*.74);
      const ring = rings[i];
      ring.visible = age >= 0 && age < 1;
      if (!ring.visible) continue;
      ring.position.set(dir * (-2.7 + 2*i), -.016, -6.3);
      ring.scale.setScalar(.12 + .66 * Math.sqrt(age));
      ring.material.opacity = .94 * (1-age);
    }
    const landing = phase >= .8;
    const u = (phase - (landing ? .8 : .06)) / .46;
    spray.visible = u >= 0 && u < 1;
    if (spray.visible) {
      spray.position.set(dir * (landing ? -.7 : -2.7), 0, -6.3);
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

const BUILD = {
  chat(g) {
    // Lames dans le sens de la profondeur : leurs lignes fuient vers le fond
    g.add(floor(tex("parquet"), 1.6, BACK_Z, Math.PI / 2));
    nearShade(g);
    const wall = plane(SPAN, 16, tiled(tex("wall"), SPAN / 2.4, 16 / 2.4), { flat: true });
    wall.position.set(0, 8, BACK_Z);
    g.add(wall);
    const frieze = plane(SPAN, 0.42, tiled(canvasTexture("frieze", 256, 128, DRAW.frieze), SPAN / 0.84, 1), { flat: true });
    frieze.position.set(0, 0.36, BACK_Z + 0.01);
    g.add(frieze);
    const base = new THREE.Mesh(new THREE.BoxGeometry(SPAN, 0.16, 0.08), new THREE.MeshLambertMaterial({ color: INK }));
    base.position.set(0, 0.08, BACK_Z + 0.04);
    g.add(base);
    // Ombre au pied du mur, sur le sol : le coin de la pièce se creuse
    g.add(decal(tex("shade", 16, 64), SPAN, 1.4, 0, BACK_Z + 0.7));
    g.add(decal(contactShadow(), 3.8, 1.35, 0, -5.06, { opacity: .42 }));
    const poster = plane(1.38, 1.08, tex("print", 256, 200, false), { flat: true });
    poster.position.set(0, 1.94, BACK_Z + .03);
    g.add(scenery(poster));
    const curtains = [];
    // Deux grandes fenêtres, leurs rideaux, et leurs taches de soleil au sol
    for (const x of [-2.6, 2.6]) {
      const win = plane(1.9, 2.15, canvasTexture("window", 256, 290, DRAW.window, false), { flat: true });
      win.position.set(x, 2.3, BACK_Z + 0.02);
      g.add(win);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.22), new THREE.MeshLambertMaterial({ color: CARD }));
      sill.position.set(x, 1.2, BACK_Z + 0.1);
      g.add(scenery(sill));
      for (const side of [-1, 1]) {
        const cur = plane(0.7, 2.7, tex("curtain", 128, 512, false), { transparent: true, flat: true });
        cur.position.set(x + side * 1.2, 2.25, BACK_Z + 0.12);
        curtains.push({ cur, anchor: cur.position.x });
        g.add(scenery(cur));
      }
      const patch = decal(tex("sunPatch", 128, 128, false), 1.9, 2.6, x * 1.15, BACK_Z + 2.6, { opacity: 0.5 });
      patch.rotation.z = x > 0 ? -0.25 : 0.25; // la lumière entre de biais
      g.add(patch);
    }
    g.userData.perch = PERCH;
    const plume = backdrop(tex("feather", 192, 96, false), .58, .29, -2);
    plume.visible = false;
    g.add(plume);
    g.userData.tick = t => {
      // Une plume portée par le courant d'air traverse le salon puis se pose.
      const p = (t % 13) / 6;
      plume.visible = p < 1;
      if (plume.visible) {
        const side = Math.floor(t / 13) % 2 ? -1 : 1;
        const sway = Math.sin(t * 3);
        plume.position.set(side * (2.6 - 4.3*p + .55*sway), 2.5*(1-p) + .1 + .14*sway*(1-p), -5 + 6*p);
        plume.rotation.z = Math.cos(t * 3) * .58;
        plume.scale.setScalar(Math.min(1, p*8, (1-p)*9));
      }
      g.userData.interest = plume.visible ? plume.position : null;
      for (const { cur, anchor } of curtains) {
        const angle = .028 * Math.sin(t * 1.55 + anchor) + .014 * Math.sin(t * 2.7);
        cur.rotation.z = angle;
        cur.position.x = anchor + 1.35 * Math.sin(angle);
      }
    };
  },
  chien(g) {
    g.add(floor(tex("grass"), 1.4, BACK_Z - 6));
    nearShade(g);
    // Pas japonais : un chemin qui part vers le fond, sur la gauche
    const stones = [[-2.9, 2.2], [-3.3, 1.0], [-3.5, -0.3], [-3.4, -1.6], [-3.0, -2.9], [-2.5, -4.1]];
    stones.forEach(([x, z], i) => {
      const s = decal(tex("stone", 128, 128, false), 0.75, 0.6, x, z, { y: 0.006 });
      s.rotation.z = i * 0.7;
      g.add(s);
    });
    g.add(decal(tex("shade", 16, 64), SPAN, 0.9, 0, BACK_Z + 0.45)); // ombre de la palissade
    g.add(decal(contactShadow(), 4.7, 1.5, -2.44, -5.12, { opacity: .35 }));
    g.add(decal(tex("canopy", 256, 256, false), 5.2, 4.7, 3.13, -4.25, { opacity: .15 }));
    const fence = plane(SPAN, 1.5, tiled(canvasTexture("fence", 256, 256, DRAW.fence), SPAN / 1.6, 1), { transparent: true, flat: true });
    fence.position.set(0, 0.75, BACK_Z);
    g.add(fence);
    const flowers = backdrop(tiled(tex("garden", 512, 128), SPAN / 4.2, 1), SPAN, 1.05, BACK_Z + .15);
    g.add(flowers);
    // Au-delà : la haie, des arbres, des collines, des nuages
    // (hauteurs calculées pour laisser une bande de ciel dans le cadre de l'accueil)
    g.add(backdrop(tiled(tex("hedge", 512, 128), SPAN / 3, 1), SPAN, 2.6, BACK_Z - 0.7));
    g.add(backdrop(tiled(tex("roundTrees", 512, 256), 50 / 7, 1), 50, 2.5, BACK_Z - 4));
    g.add(backdrop(tiled(tex("hillsNear", 512, 256), 60 / 14, 1), 60, 2.6, BACK_Z - 8.5));
    g.add(backdrop(tiled(tex("hillsFar", 512, 256), 90 / 24, 1), 90, 2.0, BACK_Z - 14.5));
    clouds(g, SKY_CLOUDS);
    // Premier plan : touffes fleuries dans les coins, un rocher sur le côté
    g.add(crossed(tex("meadow", 128, 128, false), 0.9, -2.5, 2.9));
    g.add(crossed(tex("meadow", 128, 128, false), 0.75, 2.6, 2.7, 1));
    g.add(crossed(tex("meadow", 128, 128, false), 0.8, 4.6, -2.6, 2));
    g.add(rock(5.2, -1.2, 0.5, "#a3a08f"));
    g.add(rock(-5.4, -3.2, 0.42, "#a3a08f"));
    const butterfly = new THREE.Group();
    const wings = [-1, 1].map(side => {
      const wing = plane(.22, .22, tex("wing", 128, 128, false), { flat: true, transparent: true });
      wing.material.side = THREE.DoubleSide;
      wing.geometry.translate(.11, .08, 0);
      wing.scale.x = side;
      butterfly.add(wing);
      return wing;
    });
    g.add(scenery(butterfly));
    g.userData.butterfly = butterfly;
    g.userData.tick = t => {
      const a = t * .57;
      flowers.position.x = .024 * Math.sin(t * 1.8);
      const visit = (.5 + .5*Math.sin(a)) ** 3;
      butterfly.position.set(2.15 * Math.cos(a), 1.07 + .24 * Math.sin(t * 3.2) + .35 * Math.cos(2*a) + 1.5*visit, -2.25 + .92 * Math.sin(2*a) + 3.45*visit);
      g.userData.interest = butterfly.visible && visit > .25 ? butterfly.position : null;
      butterfly.rotation.z = .38 * Math.sin(t * 2);
      butterfly.rotation.x = -.35;
      wings[0].rotation.y = .74 + Math.sin(23*t) * .67;
      wings[1].rotation.y = -wings[0].rotation.y;
    };
    g.userData.tick(0);
  },
  capybara(g) {
    const SHORE = BACK_Z + 0.5;     // bord de notre berge
    const FAR = BACK_Z - 3.5;       // rive d'en face
    g.add(floor(tex("sand"), 1.3, SHORE));
    nearShade(g);
    g.add(decal(tex("wetSand", 16, 64), SPAN, 1.3, 0, SHORE + 0.65)); // sable mouillé
    // La rivière : turquoise près de nous, plus profonde (plus bleue) vers l'autre rive
    const waterGeo = new THREE.PlaneGeometry(SPAN, SHORE - FAR, 1, 6);
    const colors = [];
    const near = new THREE.Color("#79c9dd"), deep = new THREE.Color("#3d86c4");
    for (let i = 0; i < waterGeo.attributes.position.count; i++) {
      const k = (waterGeo.attributes.position.getY(i) / (SHORE - FAR)) + 0.5; // 0 = près, 1 = loin
      const c = near.clone().lerp(deep, k);
      colors.push(c.r, c.g, c.b);
    }
    waterGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const waterMap = tiled(tex("water"), SPAN / 1.5, (SHORE - FAR) / 1.5);
    const water = new THREE.Mesh(waterGeo, new THREE.MeshLambertMaterial({ map: waterMap, vertexColors: true }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.03, (SHORE + FAR) / 2);
    g.add(water);
    // Écume qui va et vient sur le sable
    const foam = decal(tiled(tex("foam", 256, 32), SPAN / 2.2, 1), SPAN, 0.4, 0, SHORE + 0.05, { y: 0.008 });
    g.add(foam);
    const shore = new THREE.Mesh(new THREE.BoxGeometry(SPAN, 0.04, 0.06), new THREE.MeshLambertMaterial({ color: INK }));
    shore.position.set(0, 0, SHORE);
    g.add(scenery(shore));
    // Rive d'en face, puis palmiers, collines proches et lointaines, nuages
    const land = plane(SPAN * 2, 6, tiled(tex("grass"), SPAN * 2 / 1.4, 6 / 1.4));
    land.rotation.x = -Math.PI / 2;
    land.position.set(0, 0, FAR - 3);
    g.add(scenery(land));
    g.add(backdrop(tiled(canvasTexture("bank", 256, 256, DRAW.bank), SPAN / 2, 1), SPAN, 1.3, FAR, { y: -0.35 }));
    // (hauteurs calculées pour laisser une bande de ciel dans le cadre de l'accueil)
    g.add(backdrop(tiled(tex("palms", 512, 256), 40 / 6, 1), 40, 2.0, FAR - 1.8));
    g.add(backdrop(tiled(tex("hillsNear", 512, 256), 60 / 14, 1), 60, 2.4, FAR - 5));
    g.add(backdrop(tiled(tex("hillsFar", 512, 256), 90 / 24, 1), 90, 2.0, FAR - 11));
    clouds(g, SKY_CLOUDS);
    // Notre rive : roseaux aux deux bouts, bois flotté, rochers ; touffes d'herbe au premier plan
    g.add(crossed(tex("reeds", 128, 256, false), 1.4, -5.6, SHORE + 0.4));
    g.add(crossed(tex("reeds", 128, 256, false), 1.2, 5.9, SHORE + 0.3, 1));
    const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.6, 7), new THREE.MeshLambertMaterial({ color: "#b08a64", flatShading: true }));
    wood.rotation.set(0, 0.4, Math.PI / 2);
    wood.position.set(-4.9, 0.08, -3.2);
    g.add(scenery(wood));
    g.add(rock(5.3, -1.4, 0.55, "#b5a48a"));
    g.add(rock(5.9, -0.5, 0.3, "#c2b296"));
    g.add(rock(-5.2, -1.0, 0.35, "#b5a48a"));
    g.add(crossed(tex("dune", 128, 128, false), 1.0, -2.6, 2.9));
    g.add(crossed(tex("dune", 128, 128, false), 0.8, 2.5, 2.8, 1));
    g.add(crossed(tex("dune", 128, 128, false), 0.9, 4.7, -2.8, 2));
    // Galets tout devant (visibles surtout dans le grand cadre, qui voit plus près)
    for (const [x, z, r] of [[-1.9, 3.9, 0.16], [-1.6, 4.1, 0.1], [2.1, 3.7, 0.13], [0.6, 4.4, 0.09]]) g.add(rock(x, z, r, "#c2b296", 0.5));
    // Le palmier de notre côté : l'abri quand il pleut (son tronc est réservé dans la carte de marche)
    const palm = palmTree();
    g.add(palm);
    const boat = backdrop(tex("sail", 256, 192, false), 1.8, 1.35, -7.65, { x: -1.6, y: -.08 });
    const wake = decal(tex("foam", 256, 32), 2.3, .24, -1.6, -7.52, { y: -.019, opacity: .8 });
    g.add(boat, wake);
    g.userData.shelter = PALM;

    const jump = riverJump(g);
    g.userData.tick = t => {
      g.userData.interest = jump(t);
      const s = performance.now() / 1000; // horloge commune : la texture d'eau est partagée entre les scènes
      palm.userData.breeze(s);
      boat.position.x = wake.position.x = 5.4 * Math.sin(s * .085);
      boat.position.y = .595 + .025 * Math.sin(s * 2.1);
      boat.rotation.z = .04 * Math.sin(s * 1.7);
      wake.scale.x = 1 + .1 * Math.sin(s * 2.8);
      waterMap.offset.set(s * 0.012, s * 0.02);
      const wave = Math.sin(s * 0.9);
      foam.position.z = SHORE + 0.12 + wave * 0.1;      // l'écume monte et redescend sur le sable
      foam.material.opacity = 0.65 + 0.3 * Math.max(0, wave);
    };
  },
};

const FOGS = { chien: FOG, capybara: FOG, chat: null }; // le salon est fermé : pas de brume
// Même peinture mate que le village. Le matériau par défaut du glTF est métallique.
const paint = new THREE.MeshLambertMaterial({ vertexColors: true });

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
  let lamp, dark = false;
  // Ne pas retarder l'animal si le décor arrive plus tard ou si le réseau coupe.
  // Ces volumes partagés prennent la lumière, sans modification de leur matériau.
  cloneModel(`lieux/${sp}.glb`).then(model => {
    model.traverse(o => { if (o.isMesh) o.material = paint; });
    g.add(scenery(model));
    if (sp === "chat") {
      lamp = backdrop(tex("firefly", 64, 64, false), 1.4, 1.4, -4.84, { x: .78, y: .81 });
      lamp.material.color.setHex(0xffbf55);
      lamp.material.blending = THREE.AdditiveBlending;
      lamp.material.alphaTest = 0;
      lamp.material.depthWrite = false;
      lamp.material.opacity = .48;
      lamp.visible = dark;
      g.add(lamp);
    }
  }).catch(error => console.warn("Décor Blender indisponible", sp, error));
  g.userData.room = species;
  g.userData.fog = FOGS[sp];
  // Les matériaux appartiennent à cette pièce. Les textures, elles, sont en cache commun.
  const original = new Map();
  g.traverse(o => {
    const m = o.material;
    if (m?.isMeshBasicMaterial && !original.has(m)) original.set(m, m.color.clone());
  });
  let swarm;
  const animate = g.userData.tick;
  g.userData.tick = t => {
    animate(t);
    if (swarm?.lights.visible) {
      const visitor = swarm.drift(t);
      g.userData.interest ??= visitor;
    }
  };
  g.userData.setNight = night => {
    dark = night;
    if (lamp) lamp.visible = night;
    if (sp !== "chat" && night) swarm ??= fireflies(g);
    if (swarm) swarm.lights.visible = night;
    if (g.userData.butterfly) g.userData.butterfly.visible = !night;
    const tint = new THREE.Color(sp === "chat" ? 0xf2bc90 : 0x7393cc);
    for (const [m, color] of original) {
      if (sp === "chat" && (m.map === textures.get("window") || m.map === textures.get("moon"))) {
        m.map = night ? canvasTexture("moon", 256, 290, (c,w,h) => DRAW.window(c,w,h,null,true), false) : textures.get("window");
        continue;
      }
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
