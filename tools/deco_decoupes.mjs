// Découpe les planches de déco (design/deco/references/<espèce>-<A|B>.png, 4 objets en grille 2 × 2)
// en un objet par image (design/deco/decoupes/<id>.png, 1024 px, fond crème), pour la conversion 3D.
// Usage : node tools/deco_decoupes.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const NAMES = { // ordre de la grille : haut gauche, haut droite, bas gauche, bas droite
  "chat-A": ["panier-pagne", "arbre-a-chat", "gamelles-pagne", "plante-grasse"],
  "chat-B": ["panier-osier", "arbre-maison", "gamelles-plateau", "grande-plante"],
  "chien-A": ["niche-rouge", "coussin-pagne", "gamelles", "hibiscus"],
  "chien-B": ["niche-bois", "lit-toile", "gamelles-bois", "tournesols"],
  "capybara-A": ["bain-yuzu", "hutte-paille", "mangeoire", "parasol"],
  "capybara-B": ["bassin-pierres", "hutte-bambou", "panier-fruits", "hamac"],
};
const dir = p => fileURLToPath(new URL(`../design/deco/${p}`, import.meta.url));
mkdirSync(dir("decoupes"), { recursive: true });

// Repère les 4 objets d'une planche : masque « pas le fond » sur une image réduite, régions connexes
// (après un léger élargissement, pour souder les parties d'un même objet), les 4 plus grandes.
async function findObjects(src, background) {
  const S = 256;
  const { data, info } = await sharp(src).resize(S, S, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  let mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const d = Math.abs(data[i * 3] - background.r) + Math.abs(data[i * 3 + 1] - background.g) + Math.abs(data[i * 3 + 2] - background.b);
    mask[i] = d > 40 ? 1 : 0;
  }
  for (let pass = 0; pass < 3; pass++) { // élargissement
    const m2 = mask.slice();
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = y * S + x;
      if (mask[i - 1] || mask[i + 1] || mask[i - S] || mask[i + S]) m2[i] = 1;
    }
    mask = m2;
  }
  const label = new Int32Array(n).fill(-1), boxes = [];
  for (let i = 0; i < n; i++) {
    if (!mask[i] || label[i] >= 0) continue;
    const b = { x0: S, y0: S, x1: 0, y1: 0, size: 0 }, stack = [i];
    label[i] = boxes.length;
    while (stack.length) {
      const j = stack.pop(), x = j % S, y = (j / S) | 0;
      b.size++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for (const k of [j - 1, j + 1, j - S, j + S]) {
        if (k < 0 || k >= n || !mask[k] || label[k] >= 0) continue;
        if (Math.abs((k % S) - x) > 1) continue;
        label[k] = boxes.length; stack.push(k);
      }
    }
    boxes.push(b);
  }
  const top = boxes.sort((a, b) => b.size - a.size).slice(0, 4);
  // Ordre de lecture : ligne du haut puis du bas, de gauche à droite
  top.sort((a, b) => ((a.y0 + a.y1) / 2 < S / 2 ? 0 : 2) + ((a.x0 + a.x1) / 2 < S / 2 ? 0 : 1) - ((b.y0 + b.y1) / 2 < S / 2 ? 0 : 2) - ((b.x0 + b.x1) / 2 < S / 2 ? 0 : 1));
  return top.map(b => ({ x0: b.x0 / S, y0: b.y0 / S, x1: (b.x1 + 1) / S, y1: (b.y1 + 1) / S }));
}

for (const [sheet, names] of Object.entries(NAMES)) {
  const src = dir(`references/${sheet}.png`);
  const { width, height } = await sharp(src).metadata();
  const species = sheet.split("-")[0];
  const { data } = await sharp(src).extract({ left: 4, top: 4, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  const background = { r: data[0], g: data[1], b: data[2] };
  const objects = await findObjects(src, background);
  for (let i = 0; i < 4; i++) {
    const o = objects[i];
    const left = Math.max(0, Math.floor(o.x0 * width)), top = Math.max(0, Math.floor(o.y0 * height));
    const region = { left, top, width: Math.min(width, Math.ceil(o.x1 * width)) - left, height: Math.min(height, Math.ceil(o.y1 * height)) - top };
    await sharp(src).extract(region)
      .resize(880, 880, { fit: "contain", background })
      .extend({ top: 72, bottom: 72, left: 72, right: 72, background })
      .png()
      .toFile(dir(`decoupes/${species}-${names[i]}.png`));
    console.log("✓", `${species}-${names[i]}`);
  }
}
