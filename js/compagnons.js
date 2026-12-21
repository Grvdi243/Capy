// ============================================================
//  Les compagnons : 5 animaux, chacun en deux versions.
//  Un compagnon habite un des trois lieux (species : chat = salon, chien = prairie, capybara = lagune) :
//  il en a la pièce, la boutique, les jouets, les urgences et les farces. Seule son apparence change (look).
//  Modèles : public/models/compagnons/<look>.glb (tools/compagnons_blender.py), mouvements : js/squelette.js.
// ============================================================

// corps : la façon de bouger ; tall : hauteur adulte dans la pièce (unités 3D)
export const FAMILLES = {
  chat:   { fr: "Chat", es: "Gato", lieu: "chat", corps: "quatre", looks: ["chat-blanc", "chat-gris"], tall: 1.85 },
  renard: { fr: "Renard", es: "Zorro", lieu: "chien", corps: "quatre", looks: ["renard-vanille", "renard-roux"], tall: 1.6 },
  alpaga: { fr: "Alpaga", es: "Alpaca", lieu: "chien", corps: "quatre", looks: ["alpaga-beige", "alpaga-noir"], tall: 1.9 },
  agneau: { fr: "Agneau", es: "Cordero", lieu: "chien", corps: "debout", looks: ["agneau-rose", "agneau-boucle"], tall: 1.75 },
  canard: { fr: "Canard", es: "Pato", lieu: "capybara", corps: "oiseau", looks: ["cygne", "caneton"], tall: 1.55 },
};

const NOMS = {
  "chat-blanc": ["Angora blanc", "Angora blanco"], "chat-gris": ["Chat gris", "Gato gris"],
  "renard-vanille": ["Renard vanille", "Zorro vainilla"], "renard-roux": ["Renard roux", "Zorro rojo"],
  "alpaga-beige": ["Alpaga beige", "Alpaca beige"], "alpaga-noir": ["Alpaga noir", "Alpaca negra"],
  "agneau-rose": ["Agneau rose", "Cordero rosado"], "agneau-boucle": ["Agneau pastel", "Cordero pastel"],
  "cygne": ["Petit cygne", "Cisne pequeño"], "caneton": ["Caneton", "Patito"],
};

// Correction de couleur (rouge, vert, bleu) pour retrouver celles des photos sous nos lumières
const TEINTES = {
  "chat-blanc": [.93, .93, .97], "chat-gris": [.92, .82, 1.02], "renard-roux": [1, .92, .78], "renard-vanille": [1.12, 1.16, 1.34],
  "alpaga-beige": [.76, .73, .72], "alpaga-noir": [.22, .22, .25], "agneau-rose": [.76, .68, .74], "agneau-boucle": [.76, .74, .82],
  "cygne": [.9, .89, .98], "caneton": [.92, .8, .76],
};
// Mèches épaisses et bien séparées (1 : pelage lisse)
const MECHES = { "agneau-rose": 2.1, "agneau-boucle": 1.25 };

// La première version est la femelle, la seconde le mâle
export const COMPAGNONS = Object.fromEntries(Object.entries(FAMILLES).flatMap(([famille, f]) =>
  f.looks.map((look, i) => [look, { look, famille, species: f.lieu, corps: f.corps, sexe: i ? "m" : "f", fr: NOMS[look][0], es: NOMS[look][1], tall: f.tall, teinte: TEINTES[look], meches: MECHES[look] ?? 1, fruits: f.lieu === "capybara" || ["alpaga", "agneau"].includes(famille) }])));

// Qui habite un lieu quand rien n'est encore choisi (accueil de l'app, compte d'avant les compagnons)
export const HABITANT = { chat: "chat-blanc", chien: "renard-roux", capybara: "caneton" };
export const lookDe = (species, look) => COMPAGNONS[look] ? look : HABITANT[species] ?? HABITANT.capybara;

/** L'animal d'une fiche du serveur, pour les textes et la voix : « renard ». */
export const animalDe = pet => COMPAGNONS[lookDe(pet.species, pet.look)].famille;
/** Mange-t-il des fruits et légumes (ou des croquettes) ? */
export const mangeFruits = (species, look) => COMPAGNONS[lookDe(species, look)].fruits;
/** Sa hauteur adulte dans la pièce. */
export const tailleDe = look => COMPAGNONS[look].tall;
