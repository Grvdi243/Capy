# Coups de folie, étape 1 : plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** l'animal a des moments absurdes, chez soi et dans Espionner.
**Architecture:** `js/folies.js` (tirage et rythme purs, testés ; mise en scène posée après la caméra, retirée après le rendu) ; `js/animals.js` ne fait que le brancher (activité `folie`) ; React reçoit `onFolie(kind, phase)` pour la bulle et l'écran neigeux d'Espionner.
**Tech Stack:** Three.js 0.170, React 19, node --test.
**Spec:** docs/superpowers/specs/2026-12-22-coups-de-folie-design.md

## Global Constraints
Règles de la conception ; français partout (es en second) ; pas d'emoji ; rien côté serveur ; aucune lib ajoutée ; animaux tels que sur leurs photos.

## Review Focus
- Toucher pendant la tête géante : il reprend sa place, pas de caresse fantôme.
- Changer d'écran en plein coup de folie : au retour il est à sa place, taille et lumière normales.
- Urgence, maladie ou farce qui arrive en plein milieu : elle gagne tout de suite.
- Écran large ou couché : la tête tient dans le cadre, la carotte ne traverse pas un meuble.
- Neige de télé : ne reste jamais bloquée à l'écran.

### Task 1 : tirage et rythme (`js/folies.js`, `tests/folies.test.mjs`)
**Produces:** `FOLIES.chez|espion` (poids), `tireFolie({ ou, last, calm }, rnd) → kind | null`, `prochaine({ ou, premiere }, rnd) → secondes | Infinity`, `DUREE[kind]`, `couloir(solids, { zMin, zMax, r }) → z | null`.
- [ ] Tests : jamais deux fois le même ; calm → `coin` ; `cache` et `coupe` seulement chez l'autre, `drame` et `eternue` seulement chez soi ; délais dans les bornes ; couloir libre ou null. Rouge, code, vert, commit.

### Task 2 : mise en scène (`js/folies.js` `creerFolies`, `js/animals.js`)
**Produces:** options `folies: 'chez' | 'espion' | null`, `onFolie(kind, phase: 'debut' | 'noir' | 'image' | 'fin')` ; `animal.folie(kind)` pour les aperçus.
- [ ] Brancher : garde `foliePossible()`, tirage dans la boucle, pose de base, `avantRendu` / `apresRendu`, toucher = arrêt, `clearBazar`-like au démontage.
- [ ] Sons `sneeze`, `dundun`, `static` : `PROMPTS` + `SOUNDS`, `node tools/gen_sfx.mjs`.
- [ ] Aperçu `design/apercu-folies.html` ; regarder chaque coup de folie image par image, sur au moins un quadrupède et un oiseau, commit.

### Task 3 : écrans (`PetStage.tsx`, `Home.tsx`, `i18n.ts`, `Home.module.css`)
- [ ] `PetStage` : props `folies`, `onFolie`. Accueil et agrandi : `chez`. Espionner : `espion`, bulle `spyFolie[kind]`, neige + « Signal perdu » (retirée aussi par un délai de secours de 4 s).
- [ ] Vérifier connecté (app_shot, comptes a et b), Chromium et WebKit, 390x844 et 375x667.

### Task 4 : livrer
- [ ] tsc, oxlint, npm test, check_lessons, build ; CLAUDE.md et FUTUR_FEATURES.md ; commit ; lien local à Glady (ne pas pousser).
