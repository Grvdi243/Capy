// Allège public/models/voisins/ : normales et couleurs sur 8 bits (les positions restent exactes, le grain des matières s'y accroche).
// À lancer après tools/voisins_blender.py : node tools/voisins_alleger.mjs
import { statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { KHRONOS_EXTENSIONS } from "@gltf-transform/extensions";
import { quantize, weld } from "@gltf-transform/functions";

const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
for (const lieu of ["chien", "capybara"]) {
  const f = `public/models/voisins/${lieu}.glb`, avant = statSync(f).size, doc = await io.read(f);
  await doc.transform(quantize({ pattern: /^(NORMAL|COLOR_0)$/, quantizeNormal: 8, quantizeColor: 8 }), weld());
  await io.write(f, doc);
  console.log(f, Math.round(avant / 1e3), "→", Math.round(statSync(f).size / 1e3), "Ko");
}
