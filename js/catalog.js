// ============================================================
//  Catalogue de la boutique, côté client : noms, images, modèles 3D.
//  Les PRIX et les conditions de déblocage viennent du serveur
//  (table shop_items, migrations 004, 005, 019 et 026) : mêmes id.
//  tests/shop.test.mjs vérifie que les deux listes correspondent, et que chaque jouet
//  a son modèle (public/models/jouets/<id>.glb) et son image (public/shop/<id>.webp).
// ============================================================
import { GARDE_ROBE } from "./garde-robe.js";
import { PLATS, platImage } from "./plats.js";

export const FOOD = "croquettes";
export const CURE_KIT = "trousse"; // la trousse de soins (kind "care", même id côté serveur)

const toy = (species, name, fr, es) => [`${species}-${name}`, { kind: "toy", species, toy: name, fr, es }];
// Déco : size = { height } ou { width } en unités 3D (l'animal adulte mesure 1,7) ; spot = sa place
// dans la pièce tant qu'on ne l'a pas choisie [x, z, rotation] : aucun meuble dans un autre, le milieu,
// l'abri et les portes dégagés (tests/places.test.mjs, avec les vraies tailles) ; use = ce que l'animal en fait (bed : il y dort, bowl : il y mange, et y boit si elle a de l'eau (eau),
// house : une maison ouverte devant, il y entre et y dort ; tree : il saute sur un plateau pour y dormir ;
// floor : un décor plat, on peut marcher et poser des meubles dessus)
const decor = (species, name, fr, es, size, spot, use = null, eau = false) =>
  [`${species}-${name}`, { kind: "decor", species, fr, es, size, spot, use, ...(eau && { eau }) }];

export const CATALOG = { ...PLATS, ...Object.fromEntries([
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
  decor("chat", "gamelles-pagne", "Gamelles en pagne", "Platos de tela africana", { width: 1.3 }, [-2.4, -2.2, 0.2], "bowl", true),
  decor("chat", "plante-grasse", "Plante grasse", "Suculenta", { height: 1.4 }, [3, -1.7, -0.2]),
  decor("chat", "panier-pagne", "Panier oreilles de chat", "Cama con orejas de gato", { width: 2 }, [-1.9, -4.6, 0.08], "bed"),
  decor("chat", "gamelles-plateau", "Gamelles sur plateau", "Platos en bandeja", { width: 1.4 }, [-4.8, -1.5, 0.9], "bowl", true),
  decor("chat", "grande-plante", "Grande plante", "Planta grande", { height: 2.4 }, [5.4, -0.7, -0.9]),
  decor("chat", "panier-osier", "Panier en osier", "Cama de mimbre", { width: 2.1 }, [1.6, -3.6, -0.08], "bed"),
  decor("chat", "arbre-a-chat", "Arbre à chat", "Rascador", { height: 3.2 }, [-4.7, -4.3, 0.25], "tree"),
  decor("chat", "arbre-maison", "Arbre à chat avec maison", "Rascador con casita", { height: 3.4 }, [4.6, -4.3, -0.25], "tree"),
  decor("chat", "pot-fleuri", "Pot fleuri", "Maceta con flores", { width: 0.92 }, [4.28, 1.6, -0.13]),
  decor("chat", "tapis-tisse", "Tapis tissé", "Alfombra tejida", { width: 4.26 }, [0, 0.29, 0], "floor"),
  decor("chat", "lampe", "Lampe champignon", "Lámpara de hongo", { width: 0.64 }, [-4.56, 0.52, 0.15]),
  decor("chat", "bibliotheque", "Bibliothèque", "Estantería de libros", { width: 2.17 }, [-0.75, -6, 0]),
  decor("chien", "gamelles", "Gamelles", "Platos", { width: 1.4 }, [-2.1, -2.1, 0.2], "bowl", true),
  decor("chien", "hibiscus", "Pot d'hibiscus", "Maceta de hibiscos", { height: 1.8 }, [2.4, -2.2, -0.2]),
  decor("chien", "coussin-pagne", "Coussin en pagne", "Cojín de tela africana", { width: 2.2 }, [-1.9, -4.3, 0.08], "bed"),
  decor("chien", "gamelles-bois", "Gamelles sur support", "Platos con soporte", { width: 1.5 }, [-5.9, -0.4, 0.9], "bowl", true),
  decor("chien", "tournesols", "Jardinière de tournesols", "Jardinera de girasoles", { width: 2 }, [6.2, 0.5, -0.9]),
  decor("chien", "lit-toile", "Lit en toile", "Cama de lona", { width: 2.3 }, [1.6, -4.3, -0.08], "bed"),
  decor("chien", "niche-rouge", "Niche au toit rouge", "Casita de techo rojo", { height: 3.45 }, [-5.1, -4.5, 0.25], "house"),
  decor("chien", "niche-bois", "Niche en bois", "Casita de madera", { height: 3.45 }, [5.1, -4.4, -0.25], "house"),
  decor("chien", "boite-lettres", "Boîte aux lettres", "Buzón", { width: 0.9 }, [4.28, 1.6, -0.13]),
  decor("chien", "arche-fleurie", "Arche fleurie", "Arco de flores", { width: 2.6 }, [0, -6, 0]),
  decor("chien", "pommier", "Pommier", "Manzano", { width: 2.7 }, [-6.36, 1.9, 0]),
  decor("capybara", "mangeoire", "Mangeoire", "Comedero", { width: 2 }, [-2.05, -2.1, 0.2], "bowl"),
  decor("capybara", "panier-fruits", "Panier de fruits", "Canasta de frutas", { width: 1.6 }, [0.1, -2.6, -0.2], "bowl"),
  decor("capybara", "parasol", "Parasol en pagne", "Sombrilla de tela africana", { height: 3.6 }, [5.1, 1.6, -0.9]),
  decor("capybara", "bain-yuzu", "Bain chaud au yuzu", "Baño caliente con yuzu", { width: 2.3 }, [-1.7, -4.75, 0.08], "bed"),
  decor("capybara", "hamac", "Hamac", "Hamaca", { width: 2.5 }, [-7, 0.9, 0.9], "bed"),
  decor("capybara", "hutte-paille", "Hutte en paille", "Choza de paja", { height: 3.7 }, [-5.6, -3.55, 0.35], "house"),
  decor("capybara", "bassin-pierres", "Bassin de pierres", "Estanque de piedras", { width: 2.4 }, [1.6, -4.8, -0.08]),
  decor("capybara", "hutte-bambou", "Hutte en bambou", "Choza de bambú", { height: 3.9 }, [5.9, -3.7, -0.35], "house"),
  decor("capybara", "bouee", "Bouée rayée", "Salvavidas de rayas", { width: 0.72 }, [-3.2, 3.3, -0.1]),
  decor("capybara", "nenuphars", "Nénuphars", "Nenúfares", { width: 1.35 }, [4.24, 2.1, 0], "floor"),
  decor("capybara", "ponton", "Ponton en bois", "Muelle de madera", { width: 1.95 }, [-4.5, 2, 0], "bed"),
  ...Object.entries(GARDE_ROBE), // les objets propres à chaque compagnon (look)
]) };

// La nourriture dépend de l'animal : le capybara ne mange pas de croquettes (même article côté serveur)
const FOOD_NAMES = { capybara: { fr: "Fruits et légumes", es: "Frutas y verduras" } };
export const itemName = (id, species, lang) =>
  (id === FOOD && FOOD_NAMES[species]?.[lang]) || CATALOG[id]?.[lang] || id;

// Vignettes de public/shop/ produites par tools/shop_images.mjs ou tools/objets_blender.py.
export const itemImage = id => (PLATS[id] ? platImage(id) : (CATALOG[id] && CATALOG[id].kind !== "food" ? `shop/${CATALOG[id].look ? "garde-robe/" : ""}${id}.webp` : null));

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

// Un objet à soi se met ou se range ; la nourriture et les soins se consomment, donc se rachètent (comme use_item, 033)
export const seRange = kind => kind !== "food" && kind !== "care";

/**
 * « Mes affaires » (Aménager) : ce qu'on possède et qui se met ou se range, par sorte ; les sortes vides n'y sont pas.
 * @param {{ id: string, qty: number, used?: boolean }[]} lines  (inventaire du serveur)
 * @param {string} species @param {string | null} look
 */
export function mesAffaires(lines, species, look) {
  return ["decor", "toy", "wear", "jewel"].map(kind => ({
    kind,
    items: lines.filter(l => {
      const c = CATALOG[l.id];
      return l.qty > 0 && l.used !== undefined && c?.kind === kind && (c.look ? c.look === look : c.species === species);
    }).map(l => ({ id: l.id, used: Boolean(l.used) })),
  })).filter(g => g.items.length > 0);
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

// Limites des centres, identiques à public.place_item (migration 026).
export const DECOR_AREA = { side: 8, back: -6, front: 4.5 };

// L'empreinte change à chaque huitième de tour. Le meuble ne doit traverser
// ni les murs du salon, ni la ligne d'eau sur la berge.
export function decorPosition(x, z, species, back, half, rot) {
  const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
  const width = half.x*c + half.z*s;
  const depth = half.x*s + half.z*c;
  const side = species === "chat" ? Math.min(DECOR_AREA.side, 9.05-width) : DECOR_AREA.side;
  const front = species === "chat" ? Math.min(DECOR_AREA.front, 6.6-depth) : DECOR_AREA.front;
  return {
    x: Math.max(-side, Math.min(side, x)),
    z: Math.max(DECOR_AREA.back, back + depth, Math.min(front, z)),
  };
}
