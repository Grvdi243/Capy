# L'accueil « La pièce entière » : plan

> Exécution : directement dans la session, étape par étape (superpowers:executing-plans).

**But :** l'accueil de l'app identique à la maquette `design/accueil/index.html`.
**Architecture :** la scène 3D (`PetStage`) passe derrière tout l'écran ; menu, jauges, boutons, bandeau et leçon sont une colonne normale par-dessus. L'écran mesure la place qu'il prend et la donne à la scène (`marges`).
**Conception :** `docs/superpowers/specs/2026-12-24-piece-entiere-design.md`

## Contraintes
- Mêmes dessins, tailles et textes que la maquette. Français et espagnol. Aucun défilement (iPhone SE compris).
- Un seul bandeau : urgence > fièvre (avec trousse) > farce > fièvre sans trousse > défi.
- Rien ne change dans Espionner : sans `marges`, la scène se comporte comme avant.

## À surveiller
1. Flacon, coussin ou avion caché sous la carte. 2. Défi masqué par un autre bandeau. 3. Rechargement de l'app pendant Aménager. 4. Animal décentré quand le bandeau apparaît. 5. Écran couché : la carte à côté de la scène.

## Étapes
- [x] **1. Marges.** `js/marges.js` : `MARGES = { haut: 62, bas: 58 }`, `bordBas(px, h)`, `decalage(h, marges)`, `libre(marges, h)`. Tests `tests/marges.test.mjs`. Lues par `animals.js`, `visiteurs.js`, `lettres.js`, `rig.js` (`petInFrame`), via `camera.userData.marges`. `PetStage marges` → `setMarges`.
- [x] **2. Bandeau.** `js/bandeau.js` : `bandeauDe({ urgence, malade, trousses, farce, defi, etape, triste })` → nom ou null. Tests `tests/bandeau.test.mjs`.
- [ ] **3. Leçon du jour faite.** `noteLecon` / `leconFaite` (appareil, par compte et langue, jour local), notée à la réussite.
- [ ] **4. L’écran (commencé : `Home.tsx` écrit, ne compile pas encore).** `Home.tsx` + `Home.module.css` ; crayon du nom dans le menu ; `TopBar` accepte des boutons en plus.
- [ ] **5. Retirer `pet`** : `View`, `App.tsx`, `nav.js`, fin de leçon, `from`.
- [ ] **6. Contrôles** : neuf situations, petit iPhone, texte à 130 %, écran couché, ordinateur, WebKit, soin et urgence réellement jouables. Documents.
