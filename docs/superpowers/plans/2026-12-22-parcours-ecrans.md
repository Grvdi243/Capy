# Parcours des écrans : plan

> Exécution : par la session en cours (superpowers:executing-plans), sans pause (mode autonome de Glady).

**Goal:** brancher la vitrine du choix et améliorer l'enchaînement des écrans.
**Architecture:** aucune donnée nouvelle côté serveur. Le sens des transitions vient d'une fonction pure (`js/nav.js`). La vitrine garde la réponse du serveur jusqu'au nom, pour ne pas basculer trop tôt sur l'accueil.
**Tech Stack:** React 19, Motion, Three.js 0.170, node --test.
**Spec:** docs/superpowers/specs/2026-12-22-parcours-ecrans-design.md

## Global Constraints
- Textes en français et en espagnol (Équateur), pas d'emoji ; couleurs de l'interface par variables.
- Rien ne défile en 390 × 844 ; mouvements réduits respectés.
- Modèles des compagnons hors git.

## Review Focus
- Réseau coupé au moment de nommer : on reste sur l'écran, message d'erreur (tâche 1).
- Double toucher sur « Adopter » : un seul appel (tâche 1).
- « Leçon suivante » avant la réponse du serveur : bouton absent tant que le verdict n'est pas connu (tâche 3).
- Partager sans `navigator.share` ou annulé : pas de message d'erreur (tâche 5).
- Boutique ouverte depuis Duels : retour aux Duels (tâche 2).

### Task 1 : le choix dans l'app
Fichiers : `js/compagnons.js` (`COULEURS[famille]` = { fond, clair, sombre, trait }), `src/components/Pagne.tsx`, `src/screens/Choose.tsx` (`ChooseScreen`), `src/screens/Setup.tsx` (ancien écran retiré), `src/lib/i18n.ts`, `src/App.tsx`, `design/apercu-choix.*`. Test : `tests/compagnons.test.mjs` (une couleur par famille).
- [ ] Test, code, captures : nouveau compte, ancien animal, espagnol, adoption et nom (RPC simulées), commit.

### Task 2 : sens du retour et boutique par les pièces
Fichiers : `js/nav.js` (`depthOf(view) → number`, `directionOf(de, vers) → 1 | -1`), `tests/nav.test.mjs`, `src/app/context.tsx` (`navDir`, vue `shop` avec `from?: 'pet' | 'games' | 'spy'`), `src/components/ui.tsx`, `src/App.tsx`, `src/screens/Shop.tsx`.
- [ ] Tests : accueil → leçon = 1, boutique → animal = -1, fin → accueil = -1, fin → leçon suivante = 1. Code, commit.

### Task 3 : fin de leçon et exercices
Fichiers : `src/screens/Lesson.tsx`, `Lesson.module.css`, `src/components/Tiles.module.css`, `Say.tsx`. Captures en 390 × 844 et 375 × 667, commit.

### Task 4 : noms entiers dans la boutique
`Shop.module.css`. Capture, commit.

### Task 5 : inviter, duels, connexion
`Setup.tsx`, `Duel.tsx`, `Duel.module.css`, `i18n.ts`. Captures, commit.

### Task 6 : documentation et contrôle final
`CLAUDE.md`, `FUTUR_FEATURES.md` ; tsc, oxlint, npm test, check_lessons, build.
