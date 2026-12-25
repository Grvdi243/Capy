# Suivi : la même leçon pour tout le monde, prête, l'essai de Glady attendu

Écrit le 25/12/2026 au soir, pour continuer dans une nouvelle conversation.

## Où travailler
**`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`**, branche `maquettes-reussite`. `node_modules` et `public/models/compagnons` y sont des jonctions : jamais de `rm -rf`.
`origin/main` = `7375ede`. **Rien de ce chantier n'est poussé ni en ligne.**

## Déjà en ligne
La leçon en deux moitiés : migration 053, puis l'app (`7375ede`), le 25/12/2026 au soir. Capy tracking connaît les nouveaux exercices (commit `eb0d28e` là-bas, pas poussé).

## Le chantier
Demande de Glady : « je veux qu'il ait la même chose que tout le monde », dans les révisions comme en refaisant une leçon. Une version allégée pour qui a tout fini : **il a dit non**.
- **« Refaire la leçon »** = exactement la leçon d'un nouveau compte : cartes « Nouveau », dialogue, 7 exercices, pause, 8 exercices. Gardée 7 jours dans sa propre case.
- **« Réviser »** = la même forme : 7 exercices, pause, 8 exercices, tous mêlés. Seule différence, choix de Claude, dite à Glady le 25/12/2026 : ni cartes « Nouveau » ni dialogue.
- Une leçon refaite commencée avant cette version ne se reprend pas ; une révision commencée le jour même se finit dans l'ancienne forme.
- `CLAUDE.md` et la conception sont à jour.

## Vérifié
- `tsc`, `oxlint`, 622 tests, `npm run build`, `check_lessons`, 28 tests SQL (erreurs, notes, mémoire, révisions).
- À l'écran : `moities` en leçon refaite (WebKit, petit Android) et en révision (iPhone SE sous WebKit, lingala réseau coupé) ; `notes_check` ; `habitudes_check --partie suite` ; `enchainements_check` carnet et leçon ; `defilement_check --quoi lecon` sur iPhone SE et petit Android.
- L'échec noté avant venait des outils, pas de l'app : la fiche des notifications apparaît un instant pendant que l'accueil s'en va, et l'outil attendait son bouton. `fleur_check` et `habitudes_check` la coupent maintenant.
  `defilement_check` a reçu un faux micro (sans lui, WebKit cachait celui des cartes « Nouveau ») et laisse la pause à `fleur_check`.

## À faire
1. Essai de Glady : `TRICHE_CACHE=node_modules/.vite-essai-moities-2 npx vite --config design/accueil/essai.config.mjs --port 5348 --strictPort`, puis `http://<adresse du PC>:5348/Capy/`.
2. Mise en ligne : seulement avec son oui pour ce chantier. L'app seule, pas de migration. `git fetch` et fusion d'`origin/main` juste avant.

## En attente de Glady
- Son avis sur iPhone : le clavier gêne-t-il à l'écrit, la voix part-elle seule, la longueur d'une moitié lui va-t-elle ?
- Supabase → Authentication → Email : longueur minimale du mot de passe à 8 (`securite_check` signale que 7 passe encore).
- Voix de lingala à écouter (ntuku, ntaba, nkama) ; quatre leçons de lingala à relire. Ensuite, `ETAPES.md` : conversation à voix haute, troisième chapitre.

## Limites connues
- Un toucher sur l'accueil juste à la fin de l'arrivée (l'interface est touchable avant d'être visible) : la fiche des notifications peut clignoter sur l'accueil qui s'efface. Vu sur un processeur très ralenti ; sans suite, pas corrigé.
- Erreurs et demi-point refaits en partie : le carnet peut afficher un point de plus que la fleur (13 contre 12). Tout refait, les deux disent 15.
- Sept leçons ont trop peu de phrases à construire (les nombres…) : la même construction peut y revenir deux fois.
- Téléphone couché : l'explication de « Les jours et l'heure » défile de 21 px (ancien).

## Pièges
- **Le serveur de triche ne voit pas les modifications dans cette copie** : le relancer avant tout contrôle.
- Deux contrôles à la fois : `TRICHE_CACHE=node_modules/.vite-triche-1 npm run triche -- --port 5333 --strictPort`, et la même chose avec `-2` et 5334. Pas à nous : 5188 (Glady), 5290, et 5347 (ancien serveur de cette copie).
- `defilement_check` en deux fois, une minute chacune : `--cartes 0-11`, puis `--cartes 12-40` (une partie ne peut pas commencer par la carte du micro, la 10 ou la 11 : sa fiche couvre l'écran).
- Sous WebKit ici, aucun son : sans la fausse voix des outils, les exercices à l'oreille cèdent leur place.
- `securite_check` depuis cette copie : `node tools/securite_check.mjs C:/Users/Grvdi/Documents/Projets_Perso/Capy/.env`.
