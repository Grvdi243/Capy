# Suivi : la leçon dans la fleur

Mis à jour le 25/12/2026 au soir, pour continuer dans une nouvelle conversation. À lire dans cet ordre : `CLAUDE.md`, ce fichier, le plan
`docs/superpowers/plans/2026-12-25-lecon-dans-la-fleur.md` (étapes 9 et 10), puis la conception
`docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md` (l'encadré du haut remplace ce qui parle d'inondation et de couleurs).

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`** (attention à la barre avant `.worktrees`), branche
`maquettes-reussite`. Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler. **Rien de la fleur n'est en ligne.**

## Où on en est
Glady a demandé de « tout refaire » avec cinetic. La nouvelle mise en scène, **« ta réponse devient un pétale »**, est **validée** (« C'est bon ça »), couleurs
comprises (or, ciel, pêche : « la couleur, on n'y touche pas »). Démo : https://claude.ai/artifact/VpofHmVrEtwhW9o6UiLjWf
Elle est **dans l'app pour l'exercice** (étapes 5 à 8, enregistrement 1a96bc4). La fin de leçon et « Refaire mes erreurs » ont encore l'ancien écran sur papier.

**On attend son essai sur iPhone** : http://192.168.129.2:5348/Capy/ (même Wi-Fi, PC allumé). Trois questions posées, pas encore de réponse :
est-ce que ça chauffe, est-ce fluide quand le pétale vole, est-ce que la voix part seule et que les mots s'allument en même temps qu'elle.

## La suite, dans l'ordre
1. Son avis sur iPhone. Si ça peine : la fleur est dans `js/fleur-vue.js` (`finesse` : points par pixel ; 60 images par seconde en mouvement, 30 au repos).
2. **Étape 9 : la fin et « Refaire mes erreurs » dans la fleur.** Modèle : `fete` et `lecon(reste, …)` de `design/maquettes-reussite/cinetic.js`. La fleur se rejoue
   part après part jusqu'à la note, puis le grand jour (fond d'aube) ; les trous se remplissent quand on refait ses erreurs. Voir « Pièges ».
   **Règle de Glady, plus récente que la démo et le plan** (eux fêtent dès 8/10 et montrent toujours un animal fier) : sans faute, il danse ; dès 2/3, il est fier ;
   **en dessous, il encourage**, attentif, tête penchée, ni triste ni en fête, sans confettis, et propose de réessayer. Modèle : `humeur` dans
   `design/ecouter-ecrire/ecoute.js`. Les deux premiers paliers sont un choix de Claude.
3. **Étape 10** : finitions, contrôles pas encore refaits (voir plus bas), `CLAUDE.md` (anciennes cartes, `js/taunt.js` et `Taunt.tsx` supprimés, règle de la rosace,
   `Seance.tsx`, options des outils), `FUTUR_FEATURES.md`.
4. Fusionner `origin/main`, tout recontrôler, puis demander à Glady son accord pour la mise en ligne. Un envoi sur `main` publie l'app.
5. Ensuite : « Écouter et écrire », voir la fin de ce fichier.

## Ce que veut Glady (décidé)
- **Toujours charger cinetic** (skill `cinetic:cinetic-studio`, module installé pour tous les projets) pour tout mouvement, animation, transition ou film. C'est un outil
  de films : pour un écran, on en reprend les règles, et on juge image par image.
- Une part de fleur = le premier essai, comme la note. 6 couronnes remplies petit à petit ; la fleur garde sa vitesse.
- La question suivante attend la fin de l'animation et de la voix, puis 0,8 s.
- Mouvements des animaux : `NERF` = 1,32, jamais une pose posée d'un coup. Moquerie dès la 2e erreur, puis de temps en temps.
- « Nouveau » garde son dos et son retournement ; pas de fleur pendant la scène à deux voix ni sur un téléphone couché.
- Refusés : l'orange, l'écran entier recouvert de couleur.

## Comment c'est fait
- `App.tsx` : une seule clé `seance` pour les vues `quiz` et `end` → `SeanceScreen` (`view` en propriété, animaux figés à l'ouverture) → `<Fleur>` → `QuizScreen` ou `EndScreen`.
- `js/fleur.js` : quelle part pour quelle question. `js/fleur-vue.js` : la fleur (un canvas), `cible`, `ouvre`, `rate`, `onde`, `eclot`, et le vol (`trajet`, `creeVol`).
- `src/components/moteurFleur.ts` : le déroulé. `useFleur()` donne `montre`, `juste(parts, source, doigt)` (promesse tenue à la fin de la fête), `ratee`, `erreur(moquerie)`,
  `calme`, `question`, `cadre`. `source` est ce qui s'envole : le bouton touché, ou la ligne construite (`data-ligne`). `data-parti` : la couleur s'en est décollée.
- `--jour` (0 à 1, part de bonnes réponses) éclaire le ciel ; couleurs `--fleur-*` et `--fleur-matin-*` dans `global.css`, une série par thème.
- `src/lib/enchaine.ts` : d'une question à l'autre, on anime une copie de l'ancien exercice (la carte reste, les mots roulent, le reste tombe).
- `src/components/Dits.tsx` : les mots s'allument ; prévenu par `onVoix` de `js/voice.js`, il reconnaît sa voix au nom du fichier.
- `Lesson.tsx` : `answer` enregistre tout de suite, `enchaine` attend la fête et la voix puis `REPOS` = 800 ms ; `tour` annule tout en quittant.
- `<PlaceFleur />` réserve la hauteur ; crans de `ajuste.ts`, puis `data-nu` : la fleur disparaît plutôt que de faire défiler.
- `<CartesSimples>` autour de l'exercice : carte blanche, sans paquet ni onglet. L'explication et le carnet ne changent pas.

## Vérifié après le portage (sur ordinateur seulement)
- 580 tests, types, construction, `check_lessons`.
- `fleur_check.py` : leçon entière, la note est celle de la fleur, quitter et reprendre, rien ne parle dans le micro ; vues en Rose, Corail sombre, WebKit, mouvements réduits.
- `defilement_check.py --quoi lecon` en espagnol : iPhone SE et iPhone 15 (cartes 1 à 9), petit Android en texte à 130 % (1 à 14).
- `habitudes_check.py` (partie `lecon`), `enchainements_check.py --partie lecon`, `notes_check.py`, `memoire_check.py --quoi lecon` (dix leçons : +160 Mo, limite 500).
- **Pas refait depuis le portage** : iPad, téléphone couché, les dix compagnons, anglais et lingala, cartes « Scène » et « À toi de dire », `habitudes_check --partie suite`,
  `enchainements_check --partie carnet`. **Jamais mesuré sur un vrai iPhone.** La fluidité n'a été mesurée que sur la démo (environ 59 images par seconde sur ce PC).

## Pièges
- « Refaire mes erreurs » : `placesDe` (`js/fleur.js`) existe et est testé, mais n'est pas branché ; `partsDe(run, ex)` et `etat(run)` sont appelés sans la fleur d'origine.
  Note, verdict et son de la fin devront venir de la fleur, `good` / `total` restant ceux des erreurs pour les pièces.
- `noteSeance` remplace la note avant l'écran de fin : lire « la dernière fois » avant.
- Une bonne réponse à la toute dernière question, quittée par la touche Retour d'Android (pas par la croix) : elle sera reposée. Pas traité.
- Dans les outils : attendre 1 s après l'arrivée d'un exercice (les mots roulent, l'ancien texte est encore là). Playwright attend qu'un bouton soit immobile avant de toucher.
- Le WebKit de Playwright sous Windows n'a pas de son : le rythme ne se mesure que sous Chromium.
- Pas de micro à l'essai au Wi-Fi : l'iPhone ne le permet que sur une adresse sécurisée.
- `node_modules` et `public/models/compagnons` sont ici des jonctions vers `.worktrees/suivi-usage`. Ne jamais effacer ce dossier avec `rm -rf` : retirer d'abord les
  jonctions (`cmd /c rmdir`).

## Serveurs et contrôles
- Essai au Wi-Fi (5348, lancé) : `TRICHE_CACHE=node_modules/.vite-essai-petale npx vite --config design/accueil/essai.config.mjs --port 5348 --strictPort`.
  Il ne voit pas les modifications : le relancer. 5346 et 5347 sont d'anciens essais (l'orange, les couleurs), plus utiles.
- `bash .superpowers/sdd/srv.sh 5341 5342` (hors git) lance deux serveurs de contrôle, arrêtés pour l'instant. Un serveur par contrôle, chacun avec son `TRICHE_CACHE`, **deux
  navigateurs à la fois au plus** : le PC a peu de mémoire libre. Options courtes : `fleur_check.py --partie vues`, `defilement_check.py --cartes 9-14`.
- La démo : `bash design/maquettes-reussite/paquet-cinetic.sh` prépare la page à publier, `controle-cinetic.py` la joue.

## Git
- Poussée sur GitHub jusqu'à d5ce877 seulement, à la demande de Glady ; **le reste n'est qu'ici**. Ne rien pousser sans son oui.
- `origin/main` a deux enregistrements absents d'ici, dfc29de et 90a5bc2 (la voix « tango » et le carnet de lingala). Les mêmes corrections sont déjà ici sous d'autres
  numéros : regarder les différences au moment de fusionner.
- La correction de mémoire (`memoire-scenes`, déjà dans cette branche) pourrait partir seule, avant la fleur : proposé, pas de réponse.
- **Une autre session enregistre sur cette même branche** (`design/ecouter-ecrire/`, `ETAPES.md`, ce fichier) : regarder `git log` avant de commencer, enregistrer fichier par fichier.

## Travailler avec Glady
Réponses en français, courtes, sans termes techniques. Il juge en essayant : lui donner un lien. Capy est une application, pas « un jeu ». Une fois un plan validé, avancer
seul et ne le solliciter que pour l'important. **Ne jamais pousser ni toucher à la base en ligne sans son oui explicite.**

## Ensuite : écouter et écrire
Voir `ETAPES.md` : écouter et écrire, une vraie conversation, plus de leçons. **Étape 1, démo validée le 25/12/2026 (« c'est parfait »)** :
https://claude.ai/artifact/CE2NRQzTuNT6Y7rs26XZ23 (sources `design/ecouter-ecrire/`). Reste une conception courte, un plan, puis la construction, **après** la fin de la
leçon dans la fleur (mêmes fichiers : `js/course.js`, `Lesson.tsx`).
- Pour écrire, la carte passe en haut et la fleur dessous (le clavier la couvre, rien ne bouge). La démo est restée en Menthe : dans l'app, prendre la fleur or, ciel, pêche et
  son pétale qui vole.
- Petite faute (mots collés, accent, apostrophe, lettre) = **un demi-point**, sa demande. À régler : comment il entre dans la note sur 15 (`js/notes.js`, 12 = réussie), les
  pièces et « Refaire mes erreurs ».
- À prévoir : une sortie « je ne peux pas écouter maintenant », et la mémoire des phrases (sortes d'exercice, traces du coach).
- Voix de lingala : « tango » validé et sur `main`. Glady doit encore écouter ntuku, ntaba et nkama.
