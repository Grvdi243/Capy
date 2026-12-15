// Images de la boutique : chaque jouet et objet de déco découpé (design/{jouets,deco}/decoupes/<id>.png)
// → public/shop/<id>.webp (256 px, recadré autour de l'objet). À relancer après un nouveau jouet.
// Usage : node tools/shop_images.mjs
import sharp from "sharp";
import { mkdirSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SOURCES = ["../design/jouets/decoupes/", "../design/deco/decoupes/"].map(p => new URL(p, import.meta.url));
const OUT = new URL("../public/shop/", import.meta.url);
mkdirSync(OUT, { recursive: true });

for (const SRC of SOURCES) for (const f of readdirSync(SRC).filter(f => /^[a-z]+-[a-z-]+\.png$/.test(f))) {
  const id = f.replace(/\.png$/, "");
  const src = fileURLToPath(new URL(f, SRC));
  // Fond crème uni (couleur du coin haut gauche) : trim l'enlève, puis on remet une marge régulière de ce fond
  const { data } = await sharp(src).extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  const background = { r: data[0], g: data[1], b: data[2] };
  await sharp(src)
    .trim({ threshold: 18 })
    .resize(220, 220, { fit: "contain", background })
    .extend({ top: 18, bottom: 18, left: 18, right: 18, background })
    .webp({ quality: 80 })
    .toFile(fileURLToPath(new URL(`${id}.webp`, OUT)));
  console.log("✓", id);
}
