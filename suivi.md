# Suivi : le coach de Capy

Écrit le 24/12/2026 pour reprendre dans une nouvelle conversation. Glady a arrêté la précédente parce que le contexte
devenait trop long, pas à cause du travail. Lire `CLAUDE.md`, puis ce fichier, puis
`docs/superpowers/specs/2026-12-24-coach-design.md`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\notes-carnet`, branche `coach`.**
Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler.

## Ce que veut Glady
« Un système intelligent qui garde les notes après chaque exercice, qui calcule et trouve les forces et faiblesses, qui
pousse vers l'amélioration continue, que rien ne reste figé, un genre d'algorithme qui connaît son utilisateur. »

Décisions prises avec lui :
- Note d'une leçon sur 15 : **12 et plus solide, 10 ou 11 fragile, moins de 10 à revoir**. Sa règle, ne pas la remplacer
  par un calcul de mémorisation.
- La note n'est jamais définitive : elle remonte en refaisant ses erreurs ou la leçon, elle baisse après une erreur en
  révision. Une leçon ouverte ne se referme jamais ; arriver à 12 ouvre la suivante.
- Le temps fait perdre des points doucement, jamais sous 10.
- Séance du jour en trois parts : point faible, ce qu'on risque d'oublier, plus facile.
- Des règles de calcul, pas d'IA payante.
- Le même calcul pour tous les utilisateurs, à partir de leurs propres notes.

## Où on en est
| Étape | État |
|---|---|
| 1. Note sur 15, erreurs à refaire, anciennes notes reprises | **En ligne** (87e7c14). Migrations 042 et 046 appliquées. App en ligne ouverte avec le compte de test, sans erreur |
| 2. Le coach : mémoire de chaque exercice, profil, séance du jour, leçons qui s'effacent | **Codé en local, contrôles à finir.** Rien en ligne, migration 047 **pas appliquée** |
| 3. Difficulté qui s'adapte (compléter, écrire sans aide), courbe de progrès | Pas commencée |

### Ce que fait l'étape 2
- `supabase/migrations/047_coach.sql`, recopiée dans `schema.sql` : colonne `hist`, les 12 dernières réponses de chaque
  phrase (`c2:1766600000` = construire, juste du premier coup, à cette seconde).
- `js/memoire.js` : la même règle en JS (`trace`, `fixOf`). Une bonne réponse moins d'une heure après une erreur ne
  repousse pas l'échéance.
- `js/coach.js` : `profil`, `seance`, `erosion`. Seuil du point faible : sous 90 %, et 10 points sous le meilleur.
- `src/screens/Lesson.tsx` et `src/screens/Savoir.tsx` : branchés. `analyse` a disparu de `js/notes.js`.

## Vérifié, et pas encore
Vérifié : 473 tests, plus les 14 du SQL de la mémoire (mêmes résultats en JS et en base) ; le parcours complet du carnet
sur iPhone 15, un mois d'absence compris.

**Arrêté en plein milieu.** Les dernières retouches sont écrites mais **n'ont pas été recontrôlées** : ligne de la séance
raccourcie (« 5 à travailler · 4 à garder · 4 faciles »), petits écrans resserrés dans `Savoir.module.css`.
Avant elles, le carnet dépassait de 4 px sur iPhone SE, 33 px sur petit Android, 19 px téléphone couché.

## À faire, dans l'ordre
1. Relancer `tools/notes_check.py` : en entier, puis `--vues` sur `se`, `couche`, `android-petit`, `ordinateur`.
   Plus rien ne doit dépasser.
2. Relancer `tools/habitudes_check.py`, `--partie lecon` puis `suite`, avec `--ecran se` : **pas rejoué depuis le coach**,
   alors que refaire ses erreurs s'écrit maintenant dans la mémoire des phrases.
3. `npx tsc -b`, `npx oxlint src js`, `node --test tests/*.mjs`, `node --test tools/sql_memoire_test.mjs`,
   `node --test tools/sql_notes_test.mjs`, `node tools/check_lessons.mjs`, `npm run build`.
4. Mettre à jour `CLAUDE.md` (niveau d'une leçon : `analyse` remplacée par `js/coach.js` ; mémoire des phrases : 047,
   transformations et erreurs refaites maintenant notées, ne plus rejouer 042 seule) et `FUTUR_FEATURES.md`.
5. Montrer à Glady en local (lien), puis lui demander son accord pour la migration 047 et la publication.
   **Il ne l'a pas encore donné** : son accord précédent couvrait 042, 046 et l'étape 1.
6. Mise en ligne : `git fetch`, vérifier que 047 est toujours libre, migration **avant** l'app, contrôle, puis push.
7. Ensuite seulement, l'étape 3.

## Commandes
- Partie de test : `npm run triche -- --port 5297` → http://127.0.0.1:5297/Capy/. « Notes variées » prépare un carnet,
  « Mémoire : + 3 jours » fait passer le temps.
- `python tools/notes_check.py --port 5297 [--anciens] [--vues --ecran se] [--sans-preparer] [--captures <dossier>]`
- Lire la base en ligne : `npx supabase db query --remote=mevnzobjecijiajkbjny --read-only -f <fichier>`. Écrire demande
  `--yes`, seulement avec l'accord de Glady pour cette mise à jour précise.

## Pièges
- Dans `.worktrees/`, le serveur de triche **ne voit pas les modifications** : l'arrêter et le relancer après chaque
  changement, sinon on contrôle l'ancienne version. Le 5188 est à Glady.
- La partie de test est partagée : un seul contrôle qui la prépare à la fois. Avec `--sans-preparer`, plusieurs `--vues`
  peuvent tourner ensemble ; « Plus tard » qui disparaît est alors un raté du script, pas de l'app.
- Une règle écrite en JS et en SQL se change des deux côtés, et `schema.sql` recopie la migration.
- D'autres conversations travaillent en même temps sur le projet.

## Écrire à Glady
En français, simple et court, sans jargon. Il teste et décide.
