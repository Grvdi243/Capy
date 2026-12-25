// Le logo officiel (choix de Glady, 25/12/2026) : le mot « Capy » en bleu sur fond blanc. Ce script en tire tout le reste,
// depuis une seule forme (design/logo/capy-logo.svg) et les couleurs de src/styles/global.css :
//   - public/icons/<thème>-{180,192,512}.png et public/manifest[-<thème>].json : l'icône de l'app, une série par thème
//     ([data-swatch=…]), le mot à la couleur du thème sur blanc (Falaise : bleu sur blanc) ;
//   - public/icons/badge.png : petite icône des notifications (Android n'en garde que la forme : blanche, sans fond) ;
//   - design/logo/officiel/ : le logo et ses versions aux couleurs de la palette, en SVG et en PNG, et l'image du dépôt GitHub.
// À relancer après un changement de logo, de couleur ou un nouveau thème : node tools/icons.mjs
import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ico, TAILLES } from "./ico.mjs";

const root = new URL("../", import.meta.url);
const read = p => readFileSync(new URL(p, root), "utf8");
const chemin = p => fileURLToPath(new URL(p, root));
const css = read("src/styles/global.css");
const d = read("design/logo/capy-logo.svg").match(/\sd="([^"]+)"/)[1];
const [x, y, w, h] = read("src/components/logoPaths.ts").match(/VIEWBOX = '([^']+)'/)[1].split(" ").map(Number);
const BLANC = "#ffffff";
const WIDTH = .74; // largeur du logo dans l'icône : reste dans le cercle sûr d'Android (80 %)

// Le mot dans un cadre de largeur × hauteur (en unités du dessin), centré ; fond : une couleur, ou rien
const dessin = (encre, fond, W, H, coins = 0) => {
  const X = x - (W - w) / 2, Y = y - (H - h) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X} ${Y} ${W} ${H}" role="img" aria-label="Capy">
${fond ? `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="${coins}" fill="${fond}"/>\n` : ""}<path fill="${encre}" fill-rule="evenodd" d="${d}"/>
</svg>
`;
};
const png = (svg, largeur, sortie) => sharp(Buffer.from(svg), { density: 200 }).resize(largeur).png().toFile(chemin(sortie));

await png(dessin("#fff", null, w, w), 96, "public/icons/badge.png");

const cote = w / WIDTH;
for (const [, theme, block] of css.matchAll(/\[data-swatch="(\w+)"\]\s*\{([^}]*)\}/g)) {
  const color = name => block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))[1];
  const paper = color("paper"), ink = color("forest");
  // Pas d'arrondi ni de transparence : l'iPhone et Android découpent eux-mêmes les coins
  for (const size of [180, 192, 512])
    await sharp(Buffer.from(dessin(ink, BLANC, cote, cote)), { density: 200 }).resize(size, size).flatten({ background: BLANC }).png()
      .toFile(chemin(`public/icons/${theme}-${size}.png`));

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

// Le dossier officiel. Marge : la moitié de la hauteur du mot, tout autour
const base = css.match(/:root\s*\{([^}]*)\}/)[1], de = nom => base.match(new RegExp(`--${nom}:\\s*(#[0-9a-f]{6})`))[1];
const bleu = de("forest"), encre = de("ink"), peche = de("sun"), brique = de("contrast");
const OFFICIEL = "design/logo/officiel/";
mkdirSync(new URL(OFFICIEL, root), { recursive: true });
const versions = {
  "capy": [bleu, BLANC],              // le logo officiel
  "capy-blanc-sur-bleu": [BLANC, bleu],
  "capy-bleu-sur-peche": [bleu, peche],
  "capy-peche-sur-bleu": [peche, bleu],
  "capy-blanc-sur-brique": [BLANC, brique],
  "capy-encre-sur-blanc": [encre, BLANC],
  "capy-bleu-sans-fond": [bleu, null],
  "capy-blanc-sans-fond": [BLANC, null],
};
for (const [nom, [trait, fond]] of Object.entries(versions)) {
  const svg = fond ? dessin(trait, fond, w + h, h * 2, h / 4) : dessin(trait, null, w, h);
  writeFileSync(new URL(`${OFFICIEL}${nom}.svg`, root), svg);
  await png(svg, 1600, `${OFFICIEL}${nom}.png`);
}
await png(dessin(bleu, BLANC, cote, cote), 1024, `${OFFICIEL}icone-1024.png`);
// Sur un ordinateur, l'icône est petite et Windows ne l'arrondit pas : coins ronds, et le mot presque d'un bord à l'autre
const bureau = Buffer.from(dessin(bleu, BLANC, w / .88, w / .88, w / 4));
writeFileSync(new URL(`${OFFICIEL}capy.ico`, root), ico(await Promise.all(TAILLES.map(t => sharp(bureau, { density: 200 }).resize(t, t).png().toBuffer()))));
await png(dessin(bleu, BLANC, w * 2, w), 1280, `${OFFICIEL}apercu-github.png`); // 1280 × 640 : Settings → Social preview
console.log("✓ design/logo/officiel :", Object.keys(versions).join(", "));
