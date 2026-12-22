# Fin des farces : plan

> Exécuté dans la session (superpowers:executing-plans), en autonomie à la demande de Glady.

**Goal:** chaque farce se termine par une scène de 4 à 6 s, et l'app dit « arrêter la farce ».

**Architecture:** `createBazar` reçoit une deuxième horloge (`stop()` la démarre). Les scènes lisent `out(a, b)` (0 avant l'arrêt, 0 → 1 entre a et b secondes après). Le retour des meubles est commun. `js/animals.js` garde la farce jusqu'à `done`, puis lance l'ébrouement et prévient l'écran (`onEnd`).

**Spec:** `docs/superpowers/specs/2026-12-22-fin-des-farces-design.md`

## Contraintes
- Aucune migration, identifiants internes inchangés, rien d'alloué par image.
- Entre deux images, `restore()` rend la pièce exacte, pendant la fin aussi.

## Points à surveiller (un test chacun)
- Arrêt à n'importe quel instant : pas de saut de position de l'animal ni des meubles.
- Arrêt avant que la farce soit visible : fin immédiate, `onEnd` appelé quand même.
- Accessoires jamais chargés (hors ligne) : fin immédiate.
- Sons : aucun nouveau cri de panique après l'arrêt, plus aucune boucle à la fin.
- Mouvements réduits : pas de scène, un fondu.

## Tâches
- [ ] 1. `js/bazar.js` : `stop()`, `hurry()`, `done`, neuf fins ; `tests/fin-farces.test.mjs`
- [ ] 2. `js/bazar-sons.js` : `end()` et sons de fin ; `tests/farces-sons.test.mjs`
- [ ] 3. `js/animals.js`, `PetStage`, `Home`, `Social` : `setMess(m, { onEnd })`, toucher = accélérer, message à la fin
- [ ] 4. Textes fr / es, aperçu, `AGENTS.md`, `CLAUDE.md`, `FUTUR_FEATURES.md`
- [ ] 5. Contrôle image par image des neuf fins, puis compte de test, puis tests, types, lint, build
