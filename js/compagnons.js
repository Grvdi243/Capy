// ============================================================
//  Les compagnons : 8 animaux, chacun en deux versions.
//  Un compagnon habite un des trois lieux (species : chat = salon, chien = prairie, capybara = lagune) :
//  il en a la pièce, la boutique, les jouets, les urgences et les farces. Seule son apparence change (look).
//  Modèles : public/models/compagnons/<look>.glb (tools/compagnons_blender.py), mouvements : js/squelette.js.
// ============================================================

// corps : la façon de bouger ; tall : hauteur adulte dans la pièce (unités 3D)
export const FAMILLES = {
  chat:    { fr: "Chat", es: "Gato", lieu: "chat", corps: "quatre", looks: ["chat-blanc", "chat-gris"], tall: 1.75 },
  lapin:   { fr: "Lapin", es: "Conejo", lieu: "chat", corps: "debout", looks: ["lapin-blanc", "lapin-brun"], tall: 1.75 },
  renard:  { fr: "Renard", es: "Zorro", lieu: "chien", corps: "quatre", looks: ["renard-vanille", "renard-roux"], tall: 1.6 },
  alpaga:  { fr: "Alpaga", es: "Alpaca", lieu: "chien", corps: "quatre", looks: ["alpaga-beige", "alpaga-noir"], tall: 1.9 },
  vache:   { fr: "Vache des Highlands", es: "Vaca de las Highlands", lieu: "chien", corps: "quatre", looks: ["vache-blanche", "vache-rousse"], tall: 1.6 },
  phoque:  { fr: "Phoque", es: "Foca", lieu: "capybara", corps: "phoque", looks: ["phoque-blanc", "phoque-gris"], tall: 1.0 },
  tortue:  { fr: "Tortue de mer", es: "Tortuga marina", lieu: "capybara", corps: "tortue", looks: ["tortue-bleue", "tortue-brune"], tall: 1.3 },
  canard:  { fr: "Petit oiseau d'eau", es: "Pajarito de agua", lieu: "capybara", corps: "oiseau", looks: ["cygne", "caneton"], tall: 1.5 },
};

const NOMS = {
  "chat-blanc": ["Angora blanc", "Angora blanco"], "chat-gris": ["Chat gris", "Gato gris"],
  "lapin-blanc": ["Lapin rose", "Conejo rosado"], "lapin-brun": ["Lapin brun", "Conejo café"],
  "renard-vanille": ["Renard vanille", "Zorro vainilla"], "renard-roux": ["Renard roux", "Zorro rojo"],
  "alpaga-beige": ["Alpaga beige", "Alpaca beige"], "alpaga-noir": ["Alpaga noir", "Alpaca negra"],
  "vache-blanche": ["Vache blanche", "Vaca blanca"], "vache-rousse": ["Vache rousse", "Vaca rojiza"],
  "phoque-blanc": ["Phoque blanc", "Foca blanca"], "phoque-gris": ["Phoque gris", "Foca gris"],
  "tortue-bleue": ["Tortue bleue", "Tortuga azul"], "tortue-brune": ["Tortue brune", "Tortuga café"],
  "cygne": ["Petit cygne", "Cisne pequeño"], "caneton": ["Caneton", "Patito"],
};

// La première version est la femelle, la seconde le mâle
export const COMPAGNONS = Object.fromEntries(Object.entries(FAMILLES).flatMap(([famille, f]) =>
  f.looks.map((look, i) => [look, { look, famille, species: f.lieu, corps: f.corps, sexe: i ? "m" : "f", fr: NOMS[look][0], es: NOMS[look][1],
    tall: f.tall * (look === "vache-blanche" ? 1.1 : 1) }]))); // cornes plus hautes : même corps

export const tailleDe = look => COMPAGNONS[look]?.tall;
