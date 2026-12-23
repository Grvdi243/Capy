// Icônes de l'app, une série par thème : le logo (design/logo/capy-logo.svg) couleur papier
// sur l'encre du thème. Couleurs lues dans src/styles/global.css ([data-swatch=…]).
// Écrit public/icons/<thème>-{180,192,512}.png et public/manifest[-<thème>].json, et public/icons/badge.png
// (petite icône des notifications : Android n'en garde que la forme, donc blanche sur fond transparent).
// À relancer après un changement de logo, de couleur ou un nouveau thème : node tools/icons.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const read = p => readFileSync(new URL(p, root), "utf8");
const css = read("src/styles/global.css");
const d = read("design/logo/capy-logo.svg").match(/\sd="([^"]+)"/)[1];
const [x, y, w, h] = read("src/components/logoPaths.ts").match(/VIEWBOX = '([^']+)'/)[1].split(" ").map(Number);
const WIDTH = .74; // largeur du logo dans l'icône : reste dans le cercle sûr d'Android (80 %)

const badge = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="${x} ${y - (w - h) / 2} ${w} ${w}"><path fill="#fff" fill-rule="evenodd" d="${d}"/></svg>`;
await sharp(Buffer.from(badge)).resize(96, 96).png().toFile(fileURLToPath(new URL("public/icons/badge.png", root)));

for (const [, theme, block] of css.matchAll(/\[data-swatch="(\w+)"\]\s*\{([^}]*)\}/g)) {
  const color = name => block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))[1];
  const paper = color("paper"), ink = color("forest");
  const side = w / WIDTH;
  const box = [x - (side - w) / 2, y - (side - h) / 2, side, side];
  // Pas d'arrondi ni de transparence : l'iPhone et Android découpent eux-mêmes les coins
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="${box.join(" ")}">
    <rect x="${box[0]}" y="${box[1]}" width="${side}" height="${side}" fill="${ink}"/>
    <path fill="${paper}" fill-rule="evenodd" d="${d}"/></svg>`;
  for (const size of [180, 192, 512])
    await sharp(Buffer.from(svg)).resize(size, size).flatten({ background: ink }).png()
      .toFile(fileURLToPath(new URL(`public/icons/${theme}-${size}.png`, root)));

  const icon = (size, purpose) => ({ src: `icons/${theme}-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose });
  writeFileSync(new URL(`public/manifest${theme === "carnet" ? "" : `-${theme}`}.json`, root), JSON.stringify({
    name: "Capy",
    short_name: "Capy",
    description: "Apprendre le lingala, l'espagnol et l'anglais en prenant soin de son compagnon.",
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: paper, // même fond que l'ouverture (Splash.tsx)
    theme_color: paper,
    icons: [icon(192, "any"), icon(512, "any"), icon(512, "maskable")],
  }, null, 2) + "\n");
  console.log("✓", theme, ink);
}
