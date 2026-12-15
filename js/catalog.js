// ============================================================
//  Catalogue de la boutique, côté client : noms, images, modèles 3D.
//  Les PRIX et les conditions de déblocage viennent du serveur
//  (table shop_items, supabase/migrations/004_shop.sql) : mêmes id.
//  tests/shop.test.mjs vérifie que les deux listes correspondent, et que chaque jouet
//  a son modèle (public/models/jouets/<id>.glb) et son image (public/shop/<id>.webp).
// ============================================================
export const FOOD = "croquettes";

const toy = (species, name, fr, es) => [`${species}-${name}`, { kind: "toy", species, toy: name, fr, es }];

export const CATALOG = Object.fromEntries([
  [FOOD, { kind: "food", species: null, fr: "Croquettes", es: "Croquetas" }],
  toy("capybara", "pierres", "Pierres à empiler", "Piedras para apilar"),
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
]);

// Image de la boutique (public/shop/, produite par tools/shop_images.mjs) ; null = icône dessinée
export const itemImage = id => (CATALOG[id]?.kind === "toy" ? `shop/${id}.webp` : null);

/**
 * Ce qu'on peut faire d'un objet de la boutique.
 * @param {{ price: number, need_lessons: number, max_qty: number }} item  (ligne du serveur)
 * @param {{ coins: number, lessonsPassed: number, qty: number }} me
 * @returns {"locked" | "full" | "poor" | "buyable"}
 */
export function shopStatus(item, { coins, lessonsPassed, qty }) {
  if (lessonsPassed < item.need_lessons) return "locked";
  if (qty >= item.max_qty) return "full";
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
