// ============================================================
//  Allège les modèles 3D pour l'iPhone : textures JPEG redimensionnées.
//  Entrée : design/<animaux|lieux|jouets>/glb-originaux/*.glb (téléchargés de Higgsfield, hors git)
//  Sortie : public/models/… (ce que l'app charge)
//    node tools/optimize_models.mjs
// ============================================================
import fs from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { textureCompress, prune, dedup } from "@gltf-transform/functions";
import sharp from "sharp";

// Taille max des textures : petits objets à l'écran → plus petite texture
const SETS = [
  { src: "design/animaux/glb-originaux", out: "public/models", size: 1024 },
  { src: "design/lieux/glb-originaux", out: "public/models/lieux", size: 1024 },
  { src: "design/jouets/glb-originaux", out: "public/models/jouets", size: 512 },
];

const io = new NodeIO();
let before = 0, after = 0;
for (const { src, out, size } of SETS) {
  if (!fs.existsSync(src)) continue;
  fs.mkdirSync(out, { recursive: true });
  for (const file of fs.readdirSync(src).filter(f => f.endsWith(".glb"))) {
    const doc = await io.read(path.join(src, file));
    await doc.transform(
      dedup(),
      prune(),
      textureCompress({ encoder: sharp, targetFormat: "jpeg", resize: [size, size], quality: 82 }),
    );
    const dest = path.join(out, file);
    await io.write(dest, doc);
    const a = fs.statSync(path.join(src, file)).size, b = fs.statSync(dest).size;
    before += a; after += b;
    console.log(`${dest.padEnd(42)} ${(a / 1e6).toFixed(2)} Mo → ${(b / 1e6).toFixed(2)} Mo`);
  }
}
console.log(`Total : ${(before / 1e6).toFixed(1)} Mo → ${(after / 1e6).toFixed(1)} Mo`);
