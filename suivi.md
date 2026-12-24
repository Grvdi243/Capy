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
| 2. Le coach : mémoire de chaque exercice, profil, séance du jour, leçons qui s'effacent | **En ligne** (1c94a50, 24/12/2026), carnet allégé compris. Migration 047 appliquée. Vérifié en ligne avec le compte de test A |
| 3. Difficulté qui s'adapte (compléter, écrire sans aide), courbe de progrès | Pas commencée |

### Ce que fait l'étape 2
- `supabase/migrations/047_coach.sql`, recopiée dans `schema.sql` : colonne `hist`, les 12 dernières réponses de chaque
  phrase (`c2:1766600000` = construire, juste du premier coup, à cette seconde).
- `js/memoire.js` : la même règle en JS (`trace`, `fixOf`). Une bonne réponse moins d'une heure après une erreur ne
  repousse pas l'échéance.
- `js/coach.js` : `profil`, `seance`, `erosion`. Seuil du point faible : sous 90 %, et 10 points sous le meilleur.
- `src/screens/Lesson.tsx` et `src/screens/Savoir.tsx` : branchés. `analyse` a disparu de `js/notes.js`.

## Vérifié le 24/12/2026
471 tests, 22 tests SQL (mémoire et notes), types, style, leçons, construction. À l'écran (WebKit) : parcours complet du
carnet sur iPhone 15, un mois d'absence compris ; carnet sur iPhone SE, téléphone couché, petit Android, ordinateur : plus
rien ne dépasse ; joueur d'avant ; leçon et habitudes (`lecon`, `suite`) sur iPhone SE. Pas essayé sur un vrai iPhone.

**Carnet allégé** (demande de Glady, même jour ; spec `2026-12-24-carnet-allege-design.md`) : un bouton « Réviser », les
chapitres à dérouler, plus de cadre de chiffres ni de « Juste 3 phrases ». Contrôlé pareil (`notes_check.py --chapitres`),
plus `defilement_check.py --quoi ecrans` (petit Android à 130 %, téléphone couché). Connu, hors sujet : le menu dépasse
de 50 px sur petit Android avec le texte à 130 %.

**Enchaînements entre les pages** (demande de Glady, même jour) : on revient d'où l'on vient (`from`, `js/nav.js`), leçon
ratée = « Refaire mes erreurs » en premier, « Reprendre » quand une révision était commencée, Aménager sans déco ouvre la
déco de la boutique. Contrôle : `tools/enchainements_check.py`. **En fusionnant avec `accueil-propositions`** : la vue `pet`
n'y existe plus, tout `from: { kind: 'pet' }` est à revoir.

## À faire, dans l'ordre
1. « Enchaînements » (347869f, autre conversation) est sur cette branche mais **pas en ligne** : Glady a validé la
   publication jusqu'à 1c94a50 seulement. À publier par la conversation qui l'a fait, avec son accord.
2. L'étape 3 : difficulté qui s'adapte et courbe de progrès (`profil` de `js/coach.js` est gardé pour elle).
3. Question laissée à Glady : écrire « 8/15 » plutôt que « 8 » dans la liste du carnet ?

## Commandes
- Partie de test : `npm run triche -- --port 5297` → http://127.0.0.1:5297/Capy/. « Notes variées » prépare un carnet,
  « Mémoire : + 3 jours » fait passer le temps.
- `python tools/notes_check.py --port 5297 [--anciens] [--chapitres] [--vues --ecran se] [--sans-preparer] [--captures <dossier>]`
- Lire la base en ligne : `npx supabase db query --remote=mevnzobjecijiajkbjny --read-only -f <fichier>`. Écrire demande
  `--yes`, seulement avec l'accord de Glady pour cette mise à jour précise.

## Pièges
- Dans `.worktrees/`, le serveur de triche **ne voit pas les modifications** : l'arrêter et le relancer après chaque
  changement, sinon on contrôle l'ancienne version. Le 5188 est à Glady.
- Deux contrôles qui préparent chacun leur partie : un second serveur, `TRICHE_CACHE=node_modules/.vite-triche-2` et un
  autre port.
- La partie de test est partagée : un seul contrôle qui la prépare à la fois. Avec `--sans-preparer`, plusieurs `--vues`
  peuvent tourner ensemble.
- Une règle écrite en JS et en SQL se change des deux côtés, et `schema.sql` recopie la migration.
- D'autres conversations travaillent en même temps sur le projet.

## Écrire à Glady
En français, simple et court, sans jargon. Il teste et décide.
