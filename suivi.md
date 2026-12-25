# Suivi : Capy tracking (suivi d'usage et tableau de bord ; nom choisi par Glady)

Écrit le 25/12/2026 pour reprendre dans une nouvelle conversation. Lire `CLAUDE.md` (« Capy tracking »), puis ce
fichier, puis `docs/superpowers/specs/2026-12-25-usage-design.md`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\suivi-usage`, branche `suivi-usage`.**
Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler.
Le suivi du coach, qui portait ce nom, est dans `.worktrees/notes-carnet/suivi.md` (son étape 3 reste à faire).

## Ce que veut Glady
Savoir si les joueurs passent leur temps avec leur animal, dans les exercices, en révision ou ailleurs, par où ils
passent, et où ils perdent du temps. « Un truc du style PostHog », avec un joli tableau de bord détaillé, dans la charte
de Capy, « mais surtout très pratique et assez intuitif ».

Décisions prises avec lui :
- Suivi **maison**, dans notre base, pas PostHog.
- On voit **le prénom** de chacun (trois vrais testeurs), en le leur disant.
- Capy demande l'accord une fois, rien n'est noté sans un oui, ça se coupe dans le menu, effacé après 90 jours.
- Jamais les lettres, la voix ni ce qu'on tape. Le tableau reste sur son ordinateur, jamais dans l'app.

Précisé en voyant le tableau (25/12/2026), à respecter :
- **Simple d'abord** : « trop de choses partout », « je vais avoir les yeux partout ». Trois réponses à l'écran, le reste
  derrière « Plus de détails ». N'ajouter un bloc qu'en en retirant un.
- Ce qui l'intéresse : **ce qui plaît le plus à chacun**, qui fait quoi, ce qu'on ne fait pas, où ça bloque dans
  l'application, et pourquoi. **Pas les leçons** : « c'est les difficultés de chacun ».
- Graphiques refusés : colonnes empilées, barres dont le bord coupe le nom, rubans. Il a demandé l'animation du soleil et de
  la lune ; il n'a pas encore donné son avis sur les bulles, les chronos ni sur cette animation.

## Où on en est
| Morceau | État |
|---|---|
| Base : `supabase/migrations/050_usage.sql` (recopiée dans `schema.sql`), `supabase/cron/usage_purge.sql` | Écrit, **pas appliqué en ligne** |
| App : chronomètre `js/usage.js`, `src/lib/usage.ts`, fiche `UsageSheet`, « Aider Capy » au menu, page de confidentialité | Écrit, **pas en ligne** |
| Tableau de bord : `npm run usage`, dossier `tools/usage/` | Refait à sa demande ; marche avec l'exemple inventé |

Rien n'est poussé, tout est enregistré dans git sur la branche (le dernier commit de code est celui des barres du classement). La branche contenait tout
`origin/main` au début de la conversation du 25/12/2026 ; à revérifier avant la mise en ligne.

**Le tableau, fichier par fichier** : `analyse.mjs` (tous les calculs, purs, testés : `gouts`, `ignore`, `bloque`, `presence`,
`moments`), `main.tsx` (la page), `graphiques.tsx` (classement, colliers de perles, bulles, leçons, chronos, visites),
`ciel.tsx` (la course du soleil et de la lune, animée), `question.sql` (la lecture, avec `seul` : pas relié à quelqu'un),
`demo.mjs` (l'exemple), `essai.py` (le contrôle).

## À faire, dans l'ordre
1. **Attendre son oui pour la mise en ligne.** La question lui a été posée cinq fois, les quatre premières,
   il a demandé une retouche du tableau, puis de s'arrêter et d'écrire ce fichier : **ce n'est pas un accord**. Lui demander aussi si les
   graphiques lui vont.
2. Avec son oui : `git fetch`, fusionner `origin/main` si elle a avancé, vérifier que le numéro 050 est toujours libre,
   relancer les contrôles. Puis **dans cet ordre** : la migration 050, `usage_purge.sql`, l'app poussée sur `main`.
3. Vérifier en ligne avec le compte de test A : dire oui, ouvrir deux écrans, regarder que la visite est dans `app_visits`
   (le tableau écarte les comptes `@example.com`, donc lire la base), puis couper et voir qu'elle a disparu. Ouvrir aussi le
   tableau sans `?demo=1`.
4. Mettre « en ligne » dans `CLAUDE.md`, `FUTUR_FEATURES.md` et la mémoire. Rappeler à Glady de prévenir ses testeurs.

## Vérifié (25/12/2026)
- 545 tests, 9 tests SQL de la 050, types du tableau : relancés après la refonte (les tests avant le dernier réglage du ciel,
  qui ne touche que l'affichage).
- Style, leçons et construction de l'app : bons au début de la conversation ; l'app n'a pas changé depuis, seul le tableau.
- App (partie de test, `usage_check.py`) : tout bon sous WebKit, iPhone 15 (refait après les nouveaux calculs) et iPhone SE
  (avant). La fiche en espagnol tient sans défiler sur les deux.
- Tableau (`essai.py`, sous Chrome) : tous les gestes, tailles des perles, bulles qui ne se touchent pas, soleil et lune,
  rien ne dépasse sur ordinateur, tablette et téléphone. Le ciel seul a aussi été vu sous WebKit, au format téléphone.
- Menu sur petit Android (360 × 640) : tient en taille normale avec « Installer Capy », et à 130 % sans. Avec les deux à
  115 %, il défile de 9 px (8 px avant la ligne « Aider Capy »).

- Deuxième conversation du 25/12/2026 : tous les contrôles relancés, bons (545 + 9 tests, types, style, leçons, construction).
  Tableau essayé avec zéro, une et trois visites, sur téléphone et ordinateur : deux défauts corrigés (le bord des petites
  barres coupait le nom, une coche devant « Il faut quelques visites »), et `essai.py` contrôle maintenant les barres.
- Base en ligne lue (rien écrit) : prête, pg_cron présent, la 050 ne fait qu'ajouter ; `main` n'avait pas avancé.

## Pas vérifié
- Un vrai iPhone.
- `usage_purge.sql` : jamais exécuté, pg_cron n'existe pas dans la base de test.
- Le tableau avec la vraie base : elle répond aujourd'hui « la migration 050 est à appliquer », ce qui est normal.

## Commandes
- Tableau : `npm run usage` → http://127.0.0.1:5190/Capy/tools/usage/ (`?demo=1` : exemple). Peut-être déjà lancé.
- Essai du tableau : `python tools/usage/essai.py [--captures <dossier>]` (moins d'une minute). **Regarder aussi les captures** :
  des perles de 9 et 20 minutes de même taille passaient tous les contrôles d'alors.
- App : `npm run triche -- --port 5321`, puis `python tools/usage_check.py --port 5321 [--ecran se] [--moteur chromium]`.
- Tests : `npm test` et `node --test tools/sql_usage_test.mjs`. Types du tableau : `npx tsc -p tools/usage/tsconfig.json --noEmit`.
- Lire la base en ligne : `npx supabase db query --remote=mevnzobjecijiajkbjny --read-only -f <fichier>`. Y écrire :
  seulement avec l'accord de Glady pour cette mise à jour précise.

## Pièges
- En développement, rien n'est noté ni demandé sans `localStorage.usage_dev = 1`.
- Dans `.worktrees/`, le serveur de triche **ne voit pas les modifications** : le relancer après chaque changement. Le 5188
  est à Glady.
- Noter une chose de plus = la dire dans la fiche **et** dans `confidentialite.html`.
- Tableau : un « pourquoi » est toujours une question, Capy voit ce qu'on fait, pas ce qu'on pense. Le soleil et la lune
  suivent l'heure de l'ordinateur ; pour en voir une autre, glisser ou `#moments input`.
- Une ligne de plus dans le menu le fait vite défiler sur petit Android : le mesurer.
- L'inscription et la première leçon ne sont jamais mesurées (l'accord vient après) : ne rien en conclure.
- D'autres conversations travaillent en même temps sur le projet.

## Écrire à Glady
En français, simple et court, sans jargon. Il teste et décide. Capy est une application, jamais « un jeu ».
