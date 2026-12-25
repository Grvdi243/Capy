# Suivi : la leçon dans la fleur

Mis à jour le 25/12/2026 (après-midi) pour qu'une nouvelle conversation reprenne le travail. À lire dans cet ordre : `CLAUDE.md`,
ce fichier, le plan `docs/superpowers/plans/2026-12-25-lecon-dans-la-fleur.md`, puis la conception
`docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`, branche `maquettes-reussite`**
(jamais poussée ; au début de cette séance, rien de nouveau dans `origin/main`). Le dossier principal `Capy` est sur une vieille
branche : ne pas y travailler. **Rien n'est en ligne.**

## Où on en est
Étapes 0 à 8 faites et contrôlées. **On attend l'avis de Glady sur son iPhone (chaleur, fluidité, voix) avant l'étape 9**, comme prévu dans la conception.
L'essai : http://192.168.129.2:5346/Capy/ (même Wi-Fi, PC allumé ; partie de test, sans micro car l'adresse n'est pas en https). Le relancer :
`TRICHE_CACHE=node_modules/.vite-essai-fleur npx vite --config design/accueil/essai.config.mjs --port 5346 --strictPort`.

**Son premier avis (25/12/2026) : « elle est bien », mais l'orange ne lui plaît pas**, ni pour la bonne réponse ni quand l'écran se couvre. Quatre couleurs à
l'essai (menthe, ciel, pêche, soleil), écran plein ou discret : http://192.168.129.2:5347/Capy/design/couleurs-fleur/ (`design/couleurs-fleur/`, posées par
`essai.config.mjs`, jamais dans l'app). Une fois choisie : `--fleur-1` à `6`, `--fleur-anneau` et `--fleur-flot` (l'écran, une seule couleur) de Falaise dans
`global.css`, puis voir si Rose et Corail suivent. Il n'a encore rien dit de la chaleur, de la fluidité ni de la voix.
Branche poussée sur GitHub à sa demande le 25/12/2026 (d5ce877) ; pas sur `main`.

Restent : étape 9 (la fin et « Refaire mes erreurs » dans la fleur ; aujourd'hui, l'ancien écran sur papier) et étape 10 (finitions, `CLAUDE.md`).

## Vérifié le 25/12/2026 (l'après-midi)
- 577 tests, types, lint, leçons, construction : tout passe.
- `fleur_check.py` : leçon jouée en entier, la note est celle de la fleur, au moins 1,16 s entre la fin de la voix et la question suivante ; quitter et reprendre.
- `defilement_check.py --quoi lecon` : iPhone SE, iPhone 15 (anglais), petit Android en texte à 130 %. Reste 4 px pendant une image, dans ce dernier cas seulement : accepté.
- `habitudes_check.py` (deux parties), `enchainements_check.py` (carnet, lecon), `notes_check.py`, `memoire_check.py --quoi lecon` (dix leçons : +168 Mo, stable).
- Regardé : trois thèmes, sombre, mouvements réduits, iPad, téléphone couché, WebKit, les dix compagnons.
- Corrigé : « Contexte » (bulles trop étroites, la durée passait sur l'onde), correction trop haute en texte agrandi, éclats en mouvements réduits.
- **Jamais essayé** : un vrai iPhone. Le micro dans la fleur n'a été vu que sous Chromium.

## Comment c'est fait
- `App.tsx` : une seule clé `seance` pour les vues `quiz` et `end` → `SeanceScreen` (reçoit `view` en propriété, animaux figés à l'ouverture)
  → `<Fleur>` (fond de nuit, rosace, scène 3D, bulles) → `QuizScreen` ou `EndScreen`.
- `useFleur()` : `montre`, `juste(parts, doigt)` (promesse tenue à la fin de la fête), `ratee`, `erreur(moquerie)`, `calme`, `question`, `cadre`.
- `<PlaceFleur />` réserve la hauteur dans l'écran ; crans de `ajuste.ts`, puis `data-nu` : la fleur disparaît plutôt que de faire défiler.
- `Lesson.tsx` : `answer` enregistre tout de suite, `enchaine` attend la fête et la voix puis `REPOS` = 800 ms ; `tour` annule tout en quittant.
- `<CartesSimples>` autour de l'exercice : `Carte` devient blanche, sans paquet ni onglet. Ailleurs (explication, carnet), rien ne change.

## Pièges
- Dans un aperçu, `createSceneFleur` a besoin de `place(…)` avant de dessiner. Aperçu : `/Capy/design/apercu-fleur.html?moi=chat-gris&autre=renard-roux`.
- « Refaire mes erreurs » : `placesDe` (`js/fleur.js`) existe et est testé, mais n'est pas branché ; `partsDe(run, ex)` et `etat(run)` sont appelés sans
  la fleur d'origine. Note, verdict et son de la fin devront venir de la fleur, `good` / `total` restant ceux des erreurs pour les pièces.
- `noteSeance` remplace la note avant l'écran de fin : lire « la dernière fois » avant.
- Une bonne réponse à la toute dernière question, quittée par la touche Retour d'Android (pas par la croix) : elle sera reposée. Pas traité.
- `node_modules` et `public/models/compagnons` sont ici des jonctions vers `.worktrees/suivi-usage`. Ne jamais effacer ce dossier avec
  `rm -rf` : retirer d'abord les jonctions (`cmd /c rmdir`).
- Le WebKit de Playwright sous Windows n'a pas de son : le rythme ne se mesure que sous Chromium.

## Contrôler vite
Un serveur par contrôle (la partie de test est partagée), chacun avec son `TRICHE_CACHE`, **deux navigateurs à la fois au plus** : le PC a peu de mémoire libre.
Les serveurs ne voient pas les modifications ici : les relancer. Options courtes : `fleur_check.py --partie vues`, `defilement_check.py --cartes 9-14`.

## Ce que veut Glady (décidé)
- **La rosace** : à chaque bonne réponse, la fleur se colore ; elle garde sa vitesse ; 6 couronnes remplies petit à petit.
- **Le rythme** : la question suivante attend la fin de l'animation et de la voix, puis 0,8 s.
- **Les mouvements** : `NERF` = 1,32, « C'est bon ». Jamais une pose posée d'un coup.
- La moquerie dès la 2e erreur puis de temps en temps ; les cartes de la démo, « Nouveau » garde son dos ; pas de fleur pendant la scène à deux
  voix ni sur un téléphone couché.
- La démo validée : https://claude.ai/artifact/MhtX2v4zeMFQHt8MgYnYHX (en local, `design/maquettes-reussite/lecon.html`).

## Travailler avec Glady
Réponses en français, courtes, sans termes techniques. Il juge en essayant : lui donner un lien. Capy est une application, pas « un jeu ». Une fois un
plan validé, avancer seul et ne le solliciter que pour l'important. **Ne jamais pousser ni toucher à la base en ligne sans son oui explicite.** D'autres
sessions travaillent en parallèle : comparer à `origin/main` avant toute fusion.

## Ensuite, après la leçon
L'accueil où l'animal pose quatre questions et montre un plan (migration et page de confidentialité à prévoir), puis écouter et écrire, puis une
conversation à voix haute. Proposés, pas validés.
