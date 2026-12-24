# Objets utiles, étape 1 : plan

**Goal:** gamelle, lit et traversées, d'après `docs/superpowers/specs/2026-12-24-objets-utiles-design.md`.
**Architecture:** les règles sont pures et testées (`js/objets.js`, `js/envies.js`, `js/folies.js`, `js/behavior.js`) ; `js/animals.js` les joue.
**Contraintes:** aucun modèle, prix, jauge, migration ; français ; rien ne passe avant urgences, farces, soins.

## Review Focus
- Meuble enregistré dans un massif : montré à côté, sans réécrire sa place.
- Seul lit inaccessible : par terre, pas d'attente sans fin.
- Gamelle collée au mur ou entourée : repas par terre.
- Malade au lit ou dans la niche : le flacon l'atteint, il sort guéri.
- Meuble posé sur le papillon : il en sort par le haut.

### Tâche 1 : le vol évite les meubles (`js/envies.js`, `tests/envies.test.mjs`)
`createPrey({ bounds, floor, obstacles: () => solides })`. Test : 60 s de vol libre, chasse et fuites à travers des meubles de 0,5 à 3,4 de haut et un tronc (`top` 9) → jamais dedans, vitesse ≤ `PREY_SPEED`, la fuite finit toujours.

### Tâche 2 : premier plan (`js/rooms.js` `PREMIER_PLAN`, `js/animals.js`, `tests/places.test.mjs`)
Rectangles par lieu ; test : ils couvrent les points du modèle entre z 4,4 et 6,6, au-dessus de 0,15. Branchés dans `solids`, `arrange`, `overlaps`.

### Tâche 3 : la rangée des canards (`js/folies.js` `rangee`, `js/visiteurs.js`, `tests/folies.test.mjs`)
`rangee(solides, { ideal, min, x, demi, r }) → z | null` : la plus proche d'`ideal`, sans la dépasser.

### Tâche 4 : gamelle (`js/catalog.js` `eau`, `js/objets.js`, `js/animals.js`, `js/behavior.js`, tests)
`coteDe(item, solide, "manger" | "boire") → { x, z }` ; activité `drink` ; poids `drink` si `water`.

### Tâche 5 : lit (`js/animals.js`), puis découverte des objets
`couchage()` essaie tous les couchages au hasard ; `sleep` facultatif ; malade : il reste au lit. `decouverte` jouée par `nextAction`.

### Tâche 6 : contrôle
Mesures d'avant refaites, vraie app (`npm run triche`), WebKit, tests, `tsc`, `oxlint`, build ; `CLAUDE.md` et `FUTUR_FEATURES.md`.
