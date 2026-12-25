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
**Tout est en ligne depuis le 25/12/2026**, avec l'accord de Glady : la 050 et `usage_purge.sql` dans la base, l'app sur `main`
(fa70500). Vérifié en ligne avec le compte de test A sous WebKit : question posée, oui, visite dans la base, coupure, tout effacé.
Le tableau lit la vraie base et montre les trois vrais comptes ; personne n'avait encore dit oui.

Précisé par Glady ce jour-là : **Capy tracking est un logiciel à part**, pas une partie de l'app ; et les **vrais utilisateurs**
y figurent tous. Sans un oui, seulement le prénom et l'animal (`accord: false`). Aucun vrai prénom dans le code : dépôt public.

**Le tableau, fichier par fichier** : `analyse.mjs` (tous les calculs, purs, testés : `gouts`, `ignore`, `bloque`, `presence`,
`moments`), `main.tsx` (la page), `graphiques.tsx` (classement, colliers de perles, bulles, leçons, chronos, visites),
`ciel.tsx` (la course du soleil et de la lune, animée), `question.sql` (la lecture, avec `seul` : pas relié à quelqu'un),
`demo.mjs` (l'exemple), `essai.py` (le contrôle).

## À faire
0. **Mettre en ligne « où, quand et sur quoi »** (écrit et essayé le 25/12/2026, branche `suivi-usage`), avec l'accord de Glady, dans cet ordre : `051_usage_lieu.sql`, la fonction `lieu`, l'app, `npm run usage:installer`. Vérifier aussitôt avec le compte de test A que `x-forwarded-for` porte bien l'adresse de la personne : pas pu être essayé sans déployer (journal « lieu: pas d'adresse » sinon). Pas essayé non plus : un vrai Android (modèle).
1. Attendre l'avis de Glady sur les graphiques (perles, bulles, chronos, course du soleil), jamais donné.
2. Dans quelques jours, regarder le tableau avec de vraies visites : c'est le premier cas réel.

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
- L'effacement de chaque nuit (3 h 17 UTC) : programmé et actif, pas encore passé.
- Le tableau avec de vraies visites : il n'y en avait pas encore.

## Logo et installation (25/12/2026, demande de Glady)
- **Logo** : une empreinte dont les doigts grossissent comme les perles du tableau, blanc et pêche sur bleu (`design/logo/tracking/`,
  fabriqué par `node tools/usage/logo.mjs`). Avis de Glady attendu.
- **Installé sur son ordinateur** : icône sur le Bureau et dans le menu Démarrer. `npm run usage:installer` pour le mettre à jour,
  fenêtre fermée. Dans `%LOCALAPPDATA%\Programs\Capy tracking`, indépendant des dossiers de travail, port 5191.
- **Capy** aussi : raccourci vers la version en ligne, dans une fenêtre à elle (icône `design/logo/officiel/capy.ico`). L'ancienne
  « Capy » de Chrome (menu Démarrer, « Applications Chrome », icône capybara) ouvre une vieille version de test : lui demander avant
  de l'enlever.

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
