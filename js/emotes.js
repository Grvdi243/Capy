// ============================================================
//  Bulles d'émotion au-dessus de la tête de l'animal (sprites Three.js).
//  Dessinées au canvas dans le style de l'app : rond papier, bord d'encre, symbole simple.
//  Pas d'emoji : chaque symbole est un tracé.
//  API : createEmotes(scene) → { show(kind, seconds), heart(), tick(t, dt, x, y, z), clear() }
// ============================================================
import * as THREE from "three";

const INK = "#1c2a22", PAPER = "#fffaf0";
const COLORS = { rose: "#e0654a", tomato: "#d9472f", sun: "#f2b53c", forest: "#1f5a44", sky: "#5aa9e6", brown: "#9a6a3c" };

// La police des titres (--font-display). Pas encore chargée au premier dessin : la bulle est redessinée dès qu'elle arrive.
const police = px => `800 ${px}px Gabarito, "Trebuchet MS", sans-serif`;

// ---------- Les symboles (dans un carré de 128 px, centre 64,58) ----------
const DRAW = {
  heart(c) { heartPath(c, 64, 60, 30); fillStroke(c, COLORS.rose); },
  zzz(c) {
    c.font = police(40); c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 6; c.strokeStyle = INK; c.fillStyle = COLORS.forest;
    for (const [x, y, s] of [[44, 74, 1], [66, 56, 0.8], [86, 40, 0.6]]) {
      c.save(); c.translate(x, y); c.scale(s, s); c.strokeText("z", 0, 0); c.fillText("z", 0, 0); c.restore();
    }
  },
  sad(c) { // une larme
    c.beginPath(); c.moveTo(64, 26); c.bezierCurveTo(84, 54, 90, 64, 90, 74); c.arc(64, 74, 26, 0, Math.PI); c.bezierCurveTo(38, 64, 44, 54, 64, 26);
    fillStroke(c, COLORS.sky);
    c.beginPath(); c.arc(56, 72, 6, 0, Math.PI * 2); c.fillStyle = "#ffffffcc"; c.fill();
  },
  hungry(c) { // une gamelle
    c.beginPath(); c.moveTo(28, 58); c.lineTo(100, 58); c.quadraticCurveTo(96, 92, 64, 92); c.quadraticCurveTo(32, 92, 28, 58); c.closePath();
    fillStroke(c, COLORS.tomato);
    c.beginPath(); c.ellipse(64, 58, 36, 9, 0, 0, Math.PI * 2); fillStroke(c, COLORS.brown);
    c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = "round";
    for (const x of [52, 64, 76]) { c.beginPath(); c.moveTo(x, 44); c.quadraticCurveTo(x - 6, 36, x, 28); c.stroke(); } // fumée
  },
  note(c) { // note de musique
    c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = "round";
    c.beginPath(); c.ellipse(50, 82, 14, 11, -0.4, 0, Math.PI * 2); fillStroke(c, COLORS.forest);
    c.beginPath(); c.moveTo(63, 80); c.lineTo(63, 30); c.quadraticCurveTo(80, 36, 90, 52); c.stroke();
  },
  question(c) { glyph(c, "?", COLORS.tomato); },
  quoi(c) { glyph(c, "?!", COLORS.tomato); }, // « hein ?! » (js/acteur.js)
  angry(c) { // veine de colère de dessin animé : quatre crochets autour d'un centre vide
    c.lineWidth = 13; c.strokeStyle = INK; c.lineCap = "round"; c.lineJoin = "round";
    const hooks = () => { for (let k = 0; k < 4; k++) { c.save(); c.translate(64, 60); c.rotate(k * Math.PI / 2 + Math.PI / 4); c.beginPath(); c.moveTo(-24, -10); c.quadraticCurveTo(-10, -10, -10, -24); c.stroke(); c.restore(); } };
    hooks(); c.lineWidth = 6; c.strokeStyle = COLORS.tomato; hooks();
  },
  huff(c) { // un « pfff » : petit nuage soufflé
    c.beginPath();
    for (const [x, y, r] of [[48, 66, 20], [70, 56, 24], [88, 70, 16], [66, 76, 18]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
    c.fillStyle = "#eef1f2"; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    c.fillStyle = "#eef1f2"; for (const [x, y, r] of [[48, 66, 17], [70, 56, 21], [88, 70, 13], [66, 76, 15]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    c.lineWidth = 5; c.lineCap = "round"; for (const y of [48, 62, 76]) { c.beginPath(); c.moveTo(18, y); c.lineTo(30, y); c.stroke(); }
  },
  dizzy(c) { // spirale du tournis
    c.lineWidth = 7; c.strokeStyle = COLORS.forest; c.lineCap = "round"; c.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.15) { const r = 4 + a * 2.4; c.lineTo(64 + Math.cos(a) * r, 60 + Math.sin(a) * r); }
    c.stroke();
  },
  bang(c) { glyph(c, "!", COLORS.tomato); },
  haha(c) { // il se moque : « HA HA » de biais (l'animal de l'autre)
    c.font = police(40); c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = "round"; c.fillStyle = COLORS.tomato;
    for (const [x, y, r] of [[46, 46, -0.25], [80, 76, 0.18]]) {
      c.save(); c.translate(x, y); c.rotate(r); c.strokeText("HA", 0, 0); c.fillText("HA", 0, 0); c.restore();
    }
  },
  sick(c) { // malade : un thermomètre penché, réservoir rouge, graduations, et un trait de chaleur
    c.save(); c.translate(64, 60); c.rotate(0.5);
    c.lineJoin = "round"; c.lineCap = "round";
    c.beginPath(); c.moveTo(-9, 20); c.lineTo(-9, -32); c.arc(0, -32, 9, Math.PI, 0); c.lineTo(9, 20); // tube
    c.arc(0, 30, 15, -Math.PI / 2 + 0.64, Math.PI * 1.5 - 0.64); c.closePath();                        // réservoir
    fillStroke(c, "#ffffff");
    c.beginPath(); c.arc(0, 30, 9, 0, Math.PI * 2); c.fillStyle = COLORS.tomato; c.fill();             // mercure
    c.fillRect(-3.5, -8, 7, 36);
    c.lineWidth = 4; c.strokeStyle = INK;
    for (const y of [-26, -16, -6]) { c.beginPath(); c.moveTo(9, y); c.lineTo(2, y); c.stroke(); }    // graduations
    c.restore();
    c.lineWidth = 5; c.strokeStyle = COLORS.tomato; c.lineCap = "round";
    for (const [x, y] of [[26, 36], [26, 56]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 7, y - 5, x, y - 10); c.stroke(); }
  },
  star(c) { // étoile à quatre branches
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? 12 : 36, a = (k * Math.PI) / 4 - Math.PI / 2;
      c.lineTo(64 + Math.cos(a) * r, 60 + Math.sin(a) * r);
    }
    c.closePath(); fillStroke(c, COLORS.sun);
  },
};

function heartPath(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.4);
  c.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  c.closePath();
}
function fillStroke(c, color) { c.fillStyle = color; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); }
function glyph(c, ch, color) {
  c.font = police(72); c.textAlign = "center"; c.textBaseline = "middle";
  c.lineWidth = 8; c.strokeStyle = INK; c.lineJoin = "round"; c.strokeText(ch, 64, 62);
  c.fillStyle = color; c.fillText(ch, 64, 62);
}

// ---------- Textures (dessinées une fois, partagées) ----------
const cache = new Map();
function texture(kind, bubble) {
  const k = kind + (bubble ? ":b" : "");
  if (cache.has(k)) return cache.get(k);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  const dessine = () => {
    if (bubble) { // rond papier avec une petite queue vers l'animal
      c.beginPath(); c.arc(64, 58, 50, 0.62 * Math.PI, 0.38 * Math.PI); c.lineTo(64, 124); c.closePath();
      c.fillStyle = PAPER; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
      c.save(); c.translate(64, 58); c.scale(0.72, 0.72); c.translate(-64, -58); DRAW[kind](c); c.restore();
    } else {
      DRAW[kind](c);
    }
  };
  dessine();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(k, tex);
  if (!document.fonts.check(police(40))) document.fonts.load(police(40)).then(() => { c.clearRect(0, 0, 128, 128); dessine(); tex.needsUpdate = true; }, () => {});
  return tex;
}

const sprite = (kind, bubble) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(kind, bubble), transparent: true, depthTest: false }));
  s.renderOrder = 10;
  s.userData.sharedMap = true;
  return s;
};

export function createEmotes(scene) {
  const bubble = sprite("heart", true);
  bubble.visible = false;
  scene.add(bubble);
  let shownAt = -10, until = -10, current = null;
  const floaters = []; // petits cœurs qui s'envolent
  let muet = false;

  return {
    // Une émotion dans la bulle pendant `seconds` (remplace la précédente)
    show(kind, seconds = 2, t = performance.now() / 1000) {
      if (muet) return;
      if (current !== kind) { bubble.material.map = texture(kind, true); bubble.material.needsUpdate = true; current = kind; shownAt = t; }
      until = Math.max(until, t + seconds);
    },
    // Un petit cœur qui s'envole (caresse)
    heart(t = performance.now() / 1000, large = 0.5) { // large : de quelle largeur ils s'éparpillent
      const s = sprite("heart", false);
      s.userData.born = t;
      s.userData.dx = (Math.random() - 0.5) * large;
      scene.add(s);
      floaters.push(s);
    },
    // À chaque image : la bulle suit la tête, apparaît en rebondissant, disparaît en douceur
    tick(t, x, y, z) {
      const on = t < until;
      if (on) {
        const p = Math.min(1, (t - shownAt) / 0.35);
        const pop = p < 1 ? 1 + Math.sin(p * Math.PI) * 0.25 : 1; // petit rebond à l'apparition
        const fade = Math.min(1, (until - t) / 0.3);
        const size = 0.8 * Math.min(1, p * 2) * pop * fade;
        bubble.visible = size > 0.01;
        bubble.scale.set(size, size, 1);
        bubble.position.set(x + 0.4, y + 0.25 + Math.sin(t * 3) * 0.04, z);
      } else {
        bubble.visible = false;
        current = null;
      }
      for (let i = floaters.length - 1; i >= 0; i--) {
        const s = floaters[i], age = t - s.userData.born;
        if (age > 1.2) { scene.remove(s); s.material.dispose(); floaters.splice(i, 1); continue; }
        const k = age / 1.2;
        s.position.set(x + s.userData.dx * k + Math.sin(age * 8) * 0.06, y + k * 0.9, z);
        const size = 0.32 * (1 - k * 0.4);
        s.scale.set(size, size, 1);
        s.material.opacity = 1 - k * k;
      }
    },
    clear() { until = -10; },
    get kind() { return current; },
    // Il parle : sa vraie bulle prend la place de celle-ci
    set muet(on) { muet = on; if (on) until = -10; },
  };
}
