# Suivi : la même leçon pour tout le monde, construite, contrôles à finir

Écrit le 25/12/2026 à 21 h 15, pour continuer dans une nouvelle conversation. Glady a arrêté la session pendant les derniers contrôles à l'écran.

## Où travailler
**`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`**, branche `maquettes-reussite`. `node_modules` et `public/models/compagnons` y sont des jonctions : jamais de `rm -rf`.
`origin/main` = `7375ede` ; la branche a en plus un commit de suivi et le chantier ci-dessous. **Rien de ce chantier n'est poussé ni en ligne.**

## Déjà en ligne
La leçon en deux moitiés : migration 053 appliquée, puis l'app (`7375ede`), le 25/12/2026 au soir, avec son accord (« Pousse »). Vérifié ensuite : version servie, notifications de 21 h (200).
Capy tracking connaît les nouveaux exercices (logiciel mis à jour sur son PC, commit `eb0d28e` là-bas, pas poussé).

## La demande en cours
Glady, après avoir comparé son compte de tous les jours et un nouveau compte : « je veux qu'il ait la même chose que tout le monde », dans les révisions comme quand on refait une leçon entière.
J'avais proposé une version sans cartes « Nouveau » ni dialogue pour qui a tout fini : **il a dit non**. Il n'y a donc plus de version à part.

## Ce qui est fait
- **« Refaire la leçon »** = exactement la leçon d'un nouveau compte : cartes « Nouveau », dialogue, 7 exercices, pause, 8 exercices.
- **« Réviser »** = la même forme : 7 exercices, pause, 8 exercices, les mêmes sortes, jamais deux fois de suite la même. Avant : 11 à 14 d'affilée, « compléter » absent d'environ 8 révisions sur 10.
  Le coach choisit toujours les phrases ; une phrase ratée revient avec son pire exercice s'il a une place.
- **Seule différence, mon choix, pas encore dit à Glady comme tel** : pas de cartes « Nouveau » ni de dialogue dans « Réviser » (la carte donnerait la réponse, et les phrases viennent de plusieurs leçons). À lui dire.
- Code : `compose` (moteur commun), `composeRevision`, `buildReview`, `FORCE` dans `js/course.js` ; `seance` dans `js/coach.js` ; `js/notes.js` importe `FORCE`.
- Une leçon refaite se garde 7 jours, dans sa propre case (`quiz_<langue>_refaite`, `src/lib/quizSave.ts`) : elle n'écrase plus la révision en cours. La révision reste « le jour même ». Une leçon refaite commencée
  avant cette version ne se reprend donc pas.
- Une révision déjà commencée le même jour, avant la mise à jour, se finit dans l'ancienne forme.
- Outils : `fleur_check.py --partie moities --vue refaite|revision` (depuis le carnet) ; `enchainements_check.py` suit la nouvelle case.

## Vérifié
- `tsc`, `oxlint`, 622 tests (dont : refaite = nouvelle sur toutes les leçons ; révision bien mêlée dans les trois langues).
- À l'écran, Chromium : `moities` pour les trois vues en espagnol (pause, +10, « question 8 sur 15 », +20, 11 contrôles chacune) ; révision en anglais (11) ; `enchainements_check` carnet (11).
- Un joueur qui a tout fini touche « Refaire la leçon » : 11 cartes, 1 dialogue, 1 pause ; puis « Réviser » : 1 pause, tout mêlé.

## Pas vérifié
- **`moities --vue refaite --moteur webkit` a échoué** : le carnet ne s'ouvre pas, bloqué par une fiche à bouton « Plus tard » sur l'accueil. Cause pas cherchée ; piste : l'outil ne pose pas `localStorage.notify = '0'`
  comme le font `notes_check.py` et `enchainements_check.py`. À rejouer seul avant de conclure.
- Interrompus sans résultat : `notes_check`, `habitudes_check --partie suite`, révision en lingala `--hors`.
- Pas relancés sur ce chantier : `npm run build`, `check_lessons`, `defilement_check`, tests SQL (aucun changement de base ici).

## À faire, dans l'ordre
1. Finir les contrôles ci-dessus (relancer les serveurs, voir Pièges).
2. Mettre à jour `CLAUDE.md`, qui décrit encore l'ancienne règle : la révision dans le Parcours (« ~11 exercices… 5 constructions au plus »), `seance` dans « Le coach », « Déroulé » dans « La leçon en deux moitiés »
   (« sans cartes Nouveau, ni scène, ni pause »), la ligne `js/course.js` ; et la conception `docs/superpowers/specs/2026-12-25-lecon-deux-moities-design.md` (« Refaire la leçon », « Révision : pas de pause »).
3. Donner un lien d'essai à Glady (je lui ai dit qu'il l'essaierait avant la mise en ligne) :
   `TRICHE_CACHE=node_modules/.vite-essai-moities-2 npx vite --config design/accueil/essai.config.mjs --port 5348 --strictPort`, puis `http://<adresse du PC>:5348/Capy/` (ce soir : 192.168.129.2).
4. Mise en ligne : seulement avec son oui pour ce chantier. L'app seule, pas de migration. `git fetch` et fusion d'`origin/main` juste avant.

## En attente de Glady
- Son avis sur iPhone : le clavier gêne-t-il à l'écrit, la voix part-elle seule, la longueur d'une moitié lui va-t-elle ?
- Supabase → Authentication → Email : longueur minimale du mot de passe à 8 (`securite_check` signale que 7 passe encore).
- Voix de lingala à écouter (ntuku, ntaba, nkama) ; quatre leçons de lingala à relire. Ensuite, `ETAPES.md` : conversation à voix haute, troisième chapitre.

## Limites connues
- Erreurs et demi-point refaits en partie : le carnet peut afficher un point de plus que la fleur (13 contre 12). Tout refait, les deux disent 15.
- Sept leçons ont trop peu de phrases à construire (les nombres…) : la même construction peut y revenir deux fois.
- Téléphone couché : l'explication de « Les jours et l'heure » défile de 21 px (ancien).

## Pièges
- **Le serveur de triche ne voit pas les modifications dans cette copie** : le relancer avant tout contrôle.
- Deux contrôles à la fois : `TRICHE_CACHE=node_modules/.vite-triche-1 npm run triche -- --port 5333 --strictPort`, et la même chose avec `-2` et 5334. Mes serveurs sont arrêtés. Pas à nous : 5188 (Glady), 5290, et 5347 (ancien serveur de cette copie).
- Un contrôle qui échoue quand l'ordinateur est chargé : le rejouer seul (`notes_check` ce soir : passé seul).
- Sous WebKit ici, aucun son : sans la fausse voix des outils, les exercices à l'oreille cèdent leur place.
- `securite_check` depuis cette copie : `node tools/securite_check.mjs C:/Users/Grvdi/Documents/Projets_Perso/Capy/.env`.
