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
  lemur:  { fr: "Lémur", es: "Lémur", lieu: "chien", corps: "quatre", looks: ["lemur-cendre", "lemur-roux"], tall: 1.75 },
  canard: { fr: "Canard", es: "Pato", lieu: "capybara", corps: "oiseau", looks: ["cygne", "caneton"], tall: 1.55 },
};

// Le pagne derrière chacun (choix du compagnon, duels) ; trait : contour du grand nom
export const COULEURS = {
  chat:   { fond: "#d9573f", clair: "#e97a5f", sombre: "#b53d29", trait: "#7d2517" },
  renard: { fond: "#2f7f69", clair: "#4b9c83", sombre: "#1f5f4d", trait: "#123a2b" },
  alpaga: { fond: "#d46a8c", clair: "#e58ea9", sombre: "#b24a6d", trait: "#74203f" },
  lemur:  { fond: "#eeb03a", clair: "#f8cb70", sombre: "#d3911c", trait: "#7a4a08" },
  canard: { fond: "#3f8fb5", clair: "#66acce", sombre: "#2b6f92", trait: "#163f56" },
};

const NOMS = {
  "chat-blanc": ["Angora blanc", "Angora blanco"], "chat-gris": ["Chat gris", "Gato gris"],
  "renard-vanille": ["Renard vanille", "Zorro vainilla"], "renard-roux": ["Renard roux", "Zorro rojo"],
  "alpaga-beige": ["Alpaga beige", "Alpaca beige"], "alpaga-noir": ["Alpaga noir", "Alpaca negra"],
  "lemur-cendre": ["Lémur cendré", "Lémur ceniza"], "lemur-roux": ["Lémur roux", "Lémur rojo"],
  "cygne": ["Petit cygne", "Cisne pequeño"], "caneton": ["Caneton", "Patito"],
};

// Correction de couleur (rouge, vert, bleu) pour retrouver celles des photos sous nos lumières
const TEINTES = {
  "chat-blanc": [.93, .93, .97], "chat-gris": [.92, .82, 1.02], "renard-roux": [1, .92, .78], "renard-vanille": [1.12, 1.16, 1.34],
  "alpaga-beige": [.76, .73, .72], "alpaga-noir": [.22, .22, .25], "lemur-cendre": [.9, .86, .87], "lemur-roux": [.8, .74, .74],
  "cygne": [.9, .89, .98], "caneton": [.92, .8, .76],
};
// Mèches épaisses et bien séparées (1 : pelage lisse)
const MECHES = {};

// La première version est la femelle, la seconde le mâle
export const COMPAGNONS = Object.fromEntries(Object.entries(FAMILLES).flatMap(([famille, f]) =>
  f.looks.map((look, i) => [look, { look, famille, species: f.lieu, corps: f.corps, sexe: i ? "m" : "f", fr: NOMS[look][0], es: NOMS[look][1], tall: f.tall, teinte: TEINTES[look], meches: MECHES[look] ?? 1, fruits: f.lieu === "capybara" || ["alpaga", "lemur"].includes(famille) }])));

// Qui habite un lieu quand rien n'est encore choisi (accueil de l'app, compte d'avant les compagnons)
export const HABITANT = { chat: "chat-blanc", chien: "renard-roux", capybara: "caneton" };
export const lookDe = (species, look) => COMPAGNONS[look] ? look : HABITANT[species] ?? HABITANT.capybara;

/** L'animal d'une fiche du serveur, pour les textes et la voix : « renard ». */
export const animalDe = pet => COMPAGNONS[lookDe(pet.species, pet.look)].famille;
/** Mange-t-il des fruits et légumes (ou des croquettes) ? */
export const mangeFruits = (species, look) => COMPAGNONS[lookDe(species, look)].fruits;
/** Sa hauteur adulte dans la pièce. */
export const tailleDe = look => COMPAGNONS[look].tall;
