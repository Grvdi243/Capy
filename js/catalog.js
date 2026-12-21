// ============================================================
//  Catalogue de la boutique, côté client : noms, images, modèles 3D.
//  Les PRIX et les conditions de déblocage viennent du serveur
//  (table shop_items, supabase/migrations/004_shop.sql et 005_deco.sql) : mêmes id.
//  tests/shop.test.mjs vérifie que les deux listes correspondent, et que chaque jouet
//  a son modèle (public/models/jouets/<id>.glb) et son image (public/shop/<id>.webp).
// ============================================================
export const FOOD = "croquettes";
export const CURE_KIT = "trousse"; // la trousse de soins (kind "care", même id côté serveur)

const toy = (species, name, fr, es) => [`${species}-${name}`, { kind: "toy", species, toy: name, fr, es }];
// Déco : size = { height } ou { width } en unités 3D (l'animal adulte mesure 1,7) ; spot = sa place dans
// la pièce (DECOR_SPOTS) ; use = ce que l'animal en fait (bed : il y dort, bowl : il y mange,
// house : une maison ouverte devant, il y entre et y dort ; tree : il saute sur un plateau pour y dormir)
const decor = (species, name, fr, es, size, spot, use = null) =>
  [`${species}-${name}`, { kind: "decor", species, fr, es, size, spot, use }];

// Places de la déco dans la pièce (x, z, rotation) : le long du fond et sur les côtés,
// loin des jouets (TOY_SPOTS de js/animals.js) et de la zone où l'animal se tient
export const DECOR_SPOTS = [
  [-3.8, -4.3, 0.25], [-1.3, -4.5, 0.08], [1.3, -4.5, -0.08], [3.8, -4.3, -0.25],
  [-4.8, -1.5, 0.9], [4.8, -1.5, -0.9],
  [-2.4, -2.6, 0.2], [2.9, -2.8, -0.2], // gamelles (6) et petite déco (7) : en vue, derrière l'animal
];

export const CATALOG = Object.fromEntries([
  [FOOD, { kind: "food", species: null, fr: "Croquettes", es: "Croquetas" }],
  [CURE_KIT, { kind: "care", species: null, fr: "Trousse de soins", es: "Botiquín" }],
  toy("capybara", "balle", "Balle", "Pelota"),
  toy("capybara", "pasteque", "Pastèque", "Sandía"),
  toy("capybara", "ballon-pagne", "Ballon en pagne", "Pelota de tela africana"),
  toy("capybara", "bateau", "Petit bateau", "Barquito"),
  toy("chat", "balle-grelot", "Balle à grelot", "Pelota con cascabel"),
  toy("chat", "poisson", "Poisson en tissu", "Pez de tela"),
  toy("chat", "ressort", "Ressort", "Resorte"),
  toy("chat", "tunnel", "Tunnel", "Túnel"),
  toy("chien", "baton", "Bâton", "Palo"),
  toy("chien", "mandarine", "Mandarine", "Mandarina"),
  toy("chien", "ballon-pagne", "Ballon en pagne", "Pelota de tela africana"),
  toy("chien", "poulet", "Poulet en peluche", "Pollo de peluche"),
  decor("chat", "gamelles-pagne", "Gamelles en pagne", "Platos de tela africana", { width: 1.3 }, 6, "bowl"),
  decor("chat", "plante-grasse", "Plante grasse", "Suculenta", { height: 1.4 }, 7),
  decor("chat", "panier-pagne", "Panier oreilles de chat", "Cama con orejas de gato", { width: 2 }, 1, "bed"),
  decor("chat", "gamelles-plateau", "Gamelles sur plateau", "Platos en bandeja", { width: 1.4 }, 4, "bowl"),
  decor("chat", "grande-plante", "Grande plante", "Planta grande", { height: 2.4 }, 5),
  decor("chat", "panier-osier", "Panier en osier", "Cama de mimbre", { width: 2.1 }, 2, "bed"),
  decor("chat", "arbre-a-chat", "Arbre à chat", "Rascador", { height: 3.2 }, 0, "tree"),
  decor("chat", "arbre-maison", "Arbre à chat avec maison", "Rascador con casita", { height: 3.4 }, 3, "tree"),
  decor("chien", "gamelles", "Gamelles", "Platos", { width: 1.4 }, 6, "bowl"),
  decor("chien", "hibiscus", "Pot d'hibiscus", "Maceta de hibiscos", { height: 1.8 }, 7),
  decor("chien", "coussin-pagne", "Coussin en pagne", "Cojín de tela africana", { width: 2.2 }, 1, "bed"),
  decor("chien", "gamelles-bois", "Gamelles sur support", "Platos con soporte", { width: 1.5 }, 4, "bowl"),
  decor("chien", "tournesols", "Jardinière de tournesols", "Jardinera de girasoles", { width: 2 }, 5),
  decor("chien", "lit-toile", "Lit en toile", "Cama de lona", { width: 2.3 }, 2, "bed"),
  decor("chien", "niche-rouge", "Niche au toit rouge", "Casita de techo rojo", { height: 3.45 }, 0, "house"),
  decor("chien", "niche-bois", "Niche en bois", "Casita de madera", { height: 3.45 }, 3, "house"),
  decor("capybara", "mangeoire", "Mangeoire", "Comedero", { width: 2 }, 6, "bowl"),
  decor("capybara", "panier-fruits", "Panier de fruits", "Canasta de frutas", { width: 1.6 }, 7, "bowl"),
  decor("capybara", "parasol", "Parasol en pagne", "Sombrilla de tela africana", { height: 3.6 }, 5),
  decor("capybara", "bain-yuzu", "Bain chaud au yuzu", "Baño caliente con yuzu", { width: 2.3 }, 1, "bed"),
  decor("capybara", "hamac", "Hamac", "Hamaca", { width: 2.5 }, 4, "bed"),
  decor("capybara", "hutte-paille", "Hutte en paille", "Choza de paja", { height: 3.7 }, 0, "house"),
  decor("capybara", "bassin-pierres", "Bassin de pierres", "Estanque de piedras", { width: 2.4 }, 2),
  decor("capybara", "hutte-bambou", "Hutte en bambou", "Choza de bambú", { height: 3.9 }, 3, "house"),
]);

// La nourriture dépend de l'animal : le capybara ne mange pas de croquettes (même article côté serveur)
const FOOD_NAMES = { capybara: { fr: "Fruits et légumes", es: "Frutas y verduras" } };
export const itemName = (id, species, lang) =>
  (id === FOOD && FOOD_NAMES[species]?.[lang]) || CATALOG[id]?.[lang] || id;

// Image de la boutique (public/shop/, produite par tools/shop_images.mjs) ; null = icône dessinée
export const itemImage = id => (CATALOG[id] && CATALOG[id].kind !== "food" ? `shop/${id}.webp` : null);

/**
 * Ce qu'on peut faire d'un objet de la boutique.
 * @param {{ price: number, need_lessons: number, max_qty: number }} item  (ligne du serveur)
 * @param {{ coins: number, lessonsPassed: number, qty: number }} me
 * @returns {"locked" | "full" | "poor" | "buyable"}
 */
export function shopStatus(item, { coins, lessonsPassed, qty }) {
  if (qty >= item.max_qty) return "full"; // déjà à moi (même gagné avant d'être débloqué)
  if (lessonsPassed < item.need_lessons) return "locked";
  if (coins < item.price) return "poor";
  return "buyable";
}

// Les jouets possédés (noms de modèles, dans l'ordre d'achat), pour la scène 3D
export function ownedToys(itemIds, species) {
  return itemIds
    .map(id => CATALOG[id])
    .filter(c => c && c.kind === "toy" && c.species === species)
    .map(c => c.toy);
}

// La déco possédée (ids du catalogue) de mon espèce, pour la scène 3D
export function ownedDecor(itemIds, species) {
  return itemIds.filter(id => CATALOG[id]?.kind === "decor" && CATALOG[id].species === species);
}

// La déco de mon espèce avec sa place (lignes d'inventaire, ou simples ids : place par défaut)
export function decorLayout(lines, species) {
  return lines
    .map(l => (typeof l === "string" ? { id: l } : l))
    .filter(l => CATALOG[l.id]?.kind === "decor" && CATALOG[l.id].species === species)
    .map(({ id, x = null, z = null, rot = null }) => ({ id, x, z, rot }));
}
