// Le logo de Capy tracking (25/12/2026) : une empreinte, parce qu'on suit quelqu'un à la trace, dont les doigts grossissent comme
// les perles de temps du tableau. Blanc et pêche sur bleu : le contraire de l'icône de Capy, pour ne pas les confondre.
// Tout est fabriqué ici, dans design/logo/tracking/ : node tools/usage/logo.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { ico, TAILLES } from "../ico.mjs";

const racine = new URL("../../", import.meta.url), dossier = new URL("design/logo/tracking/", racine);
const css = readFileSync(new URL("src/styles/global.css", racine), "utf8").match(/:root\s*\{([^}]*)\}/)[1];
const couleur = nom => css.match(new RegExp(`--${nom}:\\s*(#[0-9a-f]{6})`))[1];
const bleu = couleur("forest"), peche = couleur("sun");

const PAUME = "M262 240C322 240 392 304 392 366C392 418 350 436 312 426C292 421 278 412 258 412C238 412 226 420 206 424C168 432 132 408 134 366C136 306 202 240 262 240Z";
const DOIGTS = [[84, 276, 32], [154, 180, 42], [268, 130, 52], [398, 190, 62]]; // x, y, rayon : du plus petit au plus grand
const dessin = (paume, doigts, fond) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Capy tracking">
${fond ? `<rect width="512" height="512" rx="116" fill="${fond}"/>\n` : ""}<path fill="${paume}" transform="translate(-14 4)" d="${PAUME}"/>
<g fill="${doigts}">${DOIGTS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>
</svg>
`;
const png = (svg, cote) => sharp(Buffer.from(svg), { density: 300 }).resize(cote, cote).png().toBuffer();

mkdirSync(dossier, { recursive: true });
const ecris = (nom, contenu) => writeFileSync(new URL(nom, dossier), contenu);
const icone = dessin("#ffffff", peche, bleu);
ecris("icone.svg", icone);
ecris("icone-256.png", await png(icone, 256));
ecris("icone-1024.png", await png(icone, 1024));
ecris("patte-sans-fond.svg", dessin(bleu, peche));

ecris("capy-tracking.ico", ico(await Promise.all(TAILLES.map(t => png(icone, t)))));
console.log("✓", fileURLToPath(dossier));
