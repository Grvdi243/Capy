// ============================================================
//  Les plats : 5 par animal (js/compagnons.js FAMILLES), accordés à son lieu.
//  Modèle public/models/plats/<animal>-<plat>.glb, image public/shop/plats/<animal>-<plat>.webp,
//  fabriqués par : bash tools/garderobe.sh plats [id…] (tools/garderobe/plats.py, mêmes noms).
//  Pas encore dans la boutique : ni prix, ni ligne SQL. Aperçu : design/apercu-plats.html
// ============================================================
// animal : nom | français | español | largeur dans la pièce (l'animal adulte mesure 1,55 à 1,9)
const LISTES = {
  chat: "croquettes|Croquettes poisson|Croquetas de pescado|.9;sardines|Sardines en boîte|Sardinas en lata|1;saumon|Pavé de saumon|Filete de salmón|1.1;crevettes|Crevettes|Camarones|1;mousse|Mousse de thon|Mousse de atún|1.1",
  renard: "baies|Fruits des bois|Frutos del bosque|1;oeufs|Nid aux trois œufs|Nido con tres huevos|1;poulet|Pilons de poulet|Muslos de pollo|1.05;champignons|Champignons|Hongos|1;truite|Truite|Trucha|1.2",
  alpaga: "foin|Botte de foin|Paca de heno|1.15;carottes|Botte de carottes|Atado de zanahorias|1.2;mais|Maïs des Andes|Maíz de los Andes|1.1;pommes|Pommes|Manzanas|1;trefle|Trèfle en fleur|Trébol en flor|1.05",
  lemur: "bananes|Régime de bananes|Racimo de bananas|1.1;mangue|Mangue|Mango|1.1;papaye|Papaye|Papaya|1.15;litchis|Litchis|Lichis|.9;figues|Figues|Higos|1",
  canard: "petits-pois|Petits pois|Arvejas|1;laitue|Salade|Lechuga|1;pasteque|Pastèque|Sandía|1.1;graines|Graines variées|Semillas variadas|1;lentilles|Lentilles d'eau|Lentejas de agua|1",
};

export const PLATS = Object.fromEntries(Object.entries(LISTES).flatMap(([animal, l]) => l.split(";").map(p => {
  const [nom, fr, es, largeur] = p.split("|");
  return [`${animal}-${nom}`, { animal, fr, es, width: Number(largeur) }];
})));

/** Les 5 plats d'un animal (« renard »). */
export const platsDe = animal => Object.keys(PLATS).filter(id => PLATS[id].animal === animal);
export const platPath = id => `plats/${id}.glb`;
export const platImage = id => `shop/plats/${id}.webp`;
