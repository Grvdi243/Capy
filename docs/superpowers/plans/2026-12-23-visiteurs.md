# Coups de folie, les visiteurs : plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** six événements absurdes de plus dans la pièce de l'animal.
**Architecture:** `js/visiteurs.js` (`creerVisiteurs`) : modèles en code et mise en scène des six ; `js/folies.js` garde le tirage, l'horloge et la restauration, et lui délègue ; `js/animals.js` ne donne que `haut` et `objets` (déco et jouets) et ignore le toucher quand `sourd(t)`.
**Tech Stack:** Three.js 0.170, node --test. Aucune librairie ajoutée.
**Spec:** docs/superpowers/specs/2026-12-22-coups-de-folie-design.md, étape 4.

## Global Constraints
Rien côté serveur ; un toucher arrête ; aucun flash ; aucun texte sauf la bulle d'Espionner ; français (espagnol en second) ; pas d'emoji ; ne pas pousser.

## Review Focus
- Toucher la pièce vide pendant l'absence : rien, il revient par l'ovni.
- Interrompu en plein vol (repas, urgence, autre écran) : animal, meubles et jouets à leur vraie place, sons coupés, visiteur parti, lumière revenue.
- Pièce pleine : l'ascenseur ne traverse aucun meuble, sinon il est écarté.
- Cadre bas de l'accueil et écran large : la soucoupe, la pince et la boule tiennent dans l'image.
- Sans déco ni jouets : la gravité marche avec l'animal seul.

### Task 1 : tirage et trajets
- [ ] Tests (`tests/folies.test.mjs`) : les six chez soi, trois dans Espionner, plus de la moitié des tirages chez soi ; absence de 5 s (`OVNI.revient - OVNI.parti`) ; `file(e, demi)` : canards en ordre, l'intrus (dernier) s'arrête au milieu puis sort ; `placeAscenseur` : jamais dans un meuble, sinon null ; sons présents. Rouge, code, vert.
### Task 2 : modèles, mise en scène, branchement, sons (`tools/gen_sfx.mjs`, `js/sfx.js`)
- [ ] Regarder chacun image par image dans `design/apercu-folies.html`, cadre haut et bas, large, Espionner, chat et oiseau ; interrompre en plein milieu.
### Task 3 : écrans et livraison
- [ ] `i18n.ts` (`spyFolie.ovni`), noms dans l'aperçu et la fenêtre de triche, CLAUDE.md, FUTUR_FEATURES.md ; tsc, oxlint, tests, build ; lien local.
