// ============================================================
//  Les plats : 5 par animal (js/compagnons.js FAMILLES), accordés à son lieu.
//  3 plats simples (10 pièces, +25 ventre) et 2 plats de fête (20 pièces, +50) : mêmes id, prix et
//  effets que supabase/migrations/035_plats.sql (tests/plats.test.mjs).
//  Modèle public/models/plats/<animal>-<plat>.glb, image public/shop/plats/<animal>-<plat>.webp,
//  fabriqués par : bash tools/garderobe.sh plats [id…] (tools/garderobe/plats.py, mêmes noms).
//  Aperçu : design/apercu-plats.html
// ============================================================
import { FAMILLES } from "./compagnons.js";

// animal : nom | français | español | largeur dans la pièce (l'animal adulte mesure 1,55 à 1,9) | plat de fête
const LISTES = {
  chat: "croquettes|Croquettes poisson|Croquetas de pescado|.9;sardines|Sardines en boîte|Sardinas en lata|1;mousse|Mousse de thon|Mousse de atún|1.1;saumon|Pavé de saumon|Filete de salmón|1.1|fete;crevettes|Crevettes|Camarones|1|fete",
  renard: "baies|Fruits des bois|Frutos del bosque|1;oeufs|Nid aux trois œufs|Nido con tres huevos|1;champignons|Champignons|Hongos|1;poulet|Pilons de poulet|Muslos de pollo|1.05|fete;truite|Truite|Trucha|1.2|fete",
  alpaga: "foin|Botte de foin|Paca de heno|1.15;carottes|Botte de carottes|Atado de zanahorias|1.2;pommes|Pommes|Manzanas|1;mais|Maïs des Andes|Maíz de los Andes|1.1|fete;trefle|Trèfle en fleur|Trébol en flor|1.05|fete",
  lemur: "bananes|Régime de bananes|Racimo de bananas|1.1;papaye|Papaye|Papaya|1.15;figues|Figues|Higos|1;mangue|Mangue|Mango|1.1|fete;litchis|Litchis|Lichis|.9|fete",
  canard: "petits-pois|Petits pois|Arvejas|1;laitue|Salade|Lechuga|1;graines|Graines variées|Semillas variadas|1;pasteque|Pastèque|Sandía|1.1|fete;lentilles|Lentilles d'eau|Lentejas de agua|1|fete",
};

export const PLATS = Object.fromEntries(Object.entries(LISTES).flatMap(([animal, l]) => l.split(";").map(p => {
  const [nom, fr, es, largeur, fete] = p.split("|");
  return [`${animal}-${nom}`, { kind: "food", species: FAMILLES[animal].lieu, animal, fr, es, width: Number(largeur), fete: Boolean(fete) }];
})));

/** Les 5 plats d'un animal (« renard »), les simples d'abord. */
export const platsDe = animal => Object.keys(PLATS).filter(id => PLATS[id].animal === animal);
/** Ce qu'une portion rend de ventre (la portion ordinaire, « croquettes » : comme un plat simple). */
export const gainDe = id => (PLATS[id]?.fete ? 50 : 25);
export const platPath = id => `plats/${id}.glb`;
export const platImage = id => `shop/plats/${id}.webp`;
