# Suivi : la leçon dans la fleur

Mis à jour le 25/12/2026 dans la nuit (étape 10 terminée, relue, `main` intégrée), pour continuer dans une nouvelle conversation. À lire dans cet ordre : `CLAUDE.md`, ce fichier, le plan
`docs/superpowers/plans/2026-12-25-lecon-dans-la-fleur.md` (étape 10), puis la conception
`docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md` (l'encadré du haut remplace ce qui parle d'inondation et de couleurs).

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`** (attention à la barre avant `.worktrees`), branche
`maquettes-reussite`. Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler. **La fleur est en ligne depuis le 25/12/2026** (63b0d1a, « pousse » de Glady ; vérifiée sur le site avec le compte de test).

## Où on en est
Glady a demandé de « tout refaire » avec cinetic. La nouvelle mise en scène, **« ta réponse devient un pétale »**, est **validée** (« C'est bon ça »), couleurs
comprises (or, ciel, pêche : « la couleur, on n'y touche pas »). Démo : https://claude.ai/artifact/VpofHmVrEtwhW9o6UiLjWf
- **L'exercice** est dans l'app depuis 1a96bc4 (étapes 5 à 8).
- **La fin de leçon et « Refaire mes erreurs »** (étape 9) y sont depuis 99ddee9, construites et contrôlées sur ordinateur. **Glady ne les a pas encore vues.**

**Il n'a encore rien dit de son essai sur iPhone** : http://192.168.129.2:5348/Capy/ (même Wi-Fi, PC allumé), à jour (exercice et fin). Questions posées, sans réponse : est-ce
que ça chauffe, est-ce fluide quand le pétale vole, est-ce que la voix part seule et que les mots s'allument en même temps qu'elle, la fin lui plaît-elle.

## La fin de leçon, telle qu'elle est faite
- **La fête** : la fleur se referme et se rejoue part après part, de plus en plus vite, un grand chiffre compte dessous, puis « Encore 2 pétales à ouvrir ».
  Un toucher la passe. Mouvements réduits ou téléphone couché : la fiche tout de suite.
- **Quatre fins** (`bilan` de `js/fleur.js`, testé), d'après la règle de Glady (sans faute il danse, dès 2/3 il est fier, en dessous il encourage) : `entiere` (danse, pluie de
  pétales, grand jour), `reussie` (8/10 ou plus : fier, éclats, grand jour), `presque` (dès 2/3 : fier, quelques éclats, la nuit reste), `encourage` (attentif, tête penchée,
  ni éclats ni jour). Séparer `reussie` et `presque` est un choix de Claude : à 10 ou 11 sur 15 la leçon n'est pas réussie, une grande fête aurait menti.
- **La fiche** : la note et ce que dit l'animal ; « La dernière fois / Aujourd'hui » (leçon entière déjà notée, une case par question) ; deux ou trois phrases qu'on sait dire ;
  verdict et pièces ; boutons. La fleur prend toute la place que la fiche laisse.
- **Refaire mes erreurs** juste après la leçon : la même fleur revient avec ses trous, ils se remplissent, et la note devient celle de la leçon (15/15). Depuis le carnet ou après
  une révision : fleur neuve. Les pièces et `good` / `total` restent ceux des erreurs.
- **Code** : `finale` et `passe` de `moteurFleur.ts` ; `EndScreen` et `finish` de `Lesson.tsx` ; `FleurFinie` (`context.tsx`) passe la fleur, ses trous et la note d'avant d'une
  vue à l'autre ; `vide` de `fleur-vue.js` ; `<PlaceFleur grande />` ; `Screen deja` (pas de fondu entre deux écrans d'une séance) ; couleurs `--fleur-aube-*` par thème.
- **Réparé au passage** : en développement (donc aussi à l'essai Wi-Fi) l'arrivée d'une question se jouait deux fois et ce qui tombait remontait (`enchaine.ts`) ; le Retour
  d'Android pendant la fête de la dernière question termine la leçon, comme la croix (pas essayé sur Android).

## La suite, dans l'ordre
1. L'avis de Glady sur iPhone. Si ça peine : la fleur est dans `js/fleur-vue.js` (`finesse` : points par pixel ; 60 images par seconde en mouvement, 30 au repos).
2. Regarder `app_stops` dans quelques jours (arrêts brutaux sur iPhone : la correction de mémoire est partie avec la fleur).
3. Ensuite : « Écouter et écrire », voir la fin de ce fichier.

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

## Vérifié (sur ordinateur seulement)
- types, 584 tests, construction, `check_lessons` ; tous les parcours (`fleur_check` lecon, quitter, vues, dire, lent, fin ; `notes_check` ; `habitudes_check` ; `enchainements_check`) ;
- la fin avec les dix compagnons, un animal malade, sans réseau ; « À toi de dire » ; iPad et téléphone couché regardés image par image ;
- hauteur : cartes 10 à 18, lingala sur iPhone SE et anglais sur petit Android en texte agrandi ;
- mémoire sous WebKit : dix leçons, +199 Mo (limite 500).

**Premier retour de Glady sur iPhone (« Tout est bon, mais… »), en ligne le même soir (e43da29)** : fleur trop haute, trop d'espace entre la consigne et les réponses. L'exercice est un seul bloc en bas,
la fleur prend le reste et s'y centre. À surveiller : une page de Chrome a planté une fois à la fin d'une leçon, PC chargé ; pas reproduit en deux essais.

**Trouvé et corrigé pendant l'étape 10** : après une erreur sur une longue phrase (petit Android, texte agrandi), « Vérifier » sortait de l'écran ; « ! » seul à la ligne ; le grand
chiffre passait par-dessus la fiche. Par la relecture : réseau faible (jusqu'à 6,8 s d'attente, maintenant 1,5 s au plus pour une voix qui ne part pas), une voix mise en pause par un
appel ralentissait toutes les questions, le livre à la dernière réponse perdait la fin, des images non rendues sous Safari.

**Connu, laissé tel quel** : app tuée pendant la fête de la toute dernière réponse : la dernière question est reposée. iOS retire le contexte 3D : l'animal disparaît jusqu'à la fin de la
séance, la leçon continue.

**Pas fait :** le son de la fin, jamais écouté. **Rien n'a jamais été mesuré sur un vrai iPhone.**

## Pièges
- Dans les outils : attendre 1 s après l'arrivée d'un exercice (les mots roulent, l'ancien texte est encore là). Playwright attend qu'un bouton soit immobile avant de toucher.
- Le WebKit de Playwright sous Windows n'a pas de son : le rythme ne se mesure que sous Chromium.
- Toute nouvelle vue `end` doit recevoir `fleur` (obligatoire) ; la note à l'écran se lit dans `[data-note]` (outils).
- Pas de micro à l'essai au Wi-Fi : l'iPhone ne le permet que sur une adresse sécurisée.
- `node_modules` et `public/models/compagnons` sont ici des jonctions vers `.worktrees/suivi-usage`. Ne jamais effacer ce dossier avec `rm -rf` : retirer d'abord les
  jonctions (`cmd /c rmdir`).

## Serveurs et contrôles
- Essai au Wi-Fi (5348, lancé) : `TRICHE_CACHE=node_modules/.vite-essai-petale npx vite --config design/accueil/essai.config.mjs --port 5348 --strictPort`.
  Il ne voit pas les modifications : le relancer. 5346 et 5347 sont d'anciens essais (l'orange, les couleurs), plus utiles.
- **Aucun bruit pendant le travail** (Glady, 25/12/2026, il suivait une formation) : `import silence` (`tools/silence.py`) dans tout outil qui ouvre l'app ; ceux de `design/` ne
  l'ont pas. Ne jamais ouvrir une page sonore dans son navigateur.
- `fleur_check.py --partie fin --note 13 [--avant] [--refaire] [--film] [--passe] [--calme] [--langue …] [--texte 130]` : la fête et la fiche.
- `bash .superpowers/sdd/srv.sh 5341 5342` (hors git) lance ou relance deux serveurs de contrôle, arrêtés le 25/12 au soir. Un serveur par contrôle, chacun avec son `TRICHE_CACHE`, **deux
  navigateurs à la fois au plus** : le PC a peu de mémoire libre. Options courtes : `fleur_check.py --partie vues`, `defilement_check.py --cartes 9-14`.
- La démo : `bash design/maquettes-reussite/paquet-cinetic.sh` prépare la page à publier, `controle-cinetic.py` la joue.

## Git
- `main` est à jour avec cette branche au 25/12/2026. Ne rien pousser de plus sans son oui.
- **Une autre session enregistre sur cette même branche** (`design/ecouter-ecrire/`, `ETAPES.md`, ce fichier) : regarder `git log` avant de commencer, enregistrer fichier par fichier.

## Travailler avec Glady
Réponses en français, courtes, sans termes techniques. Il juge en essayant : lui donner un lien. Capy est une application, pas « un jeu ». Une fois un plan validé, avancer
seul et ne le solliciter que pour l'important. **Ne jamais pousser ni toucher à la base en ligne sans son oui explicite.**

## La leçon en deux moitiés : choisie par Glady (25/12/2026), conception écrite, son accord attendu
Conception : `docs/superpowers/specs/2026-12-25-lecon-deux-moities-design.md` (relue par `devils-advocate`, corrigée). Ensuite : le plan, puis la construction.
Il trouve 15 exercices peut-être trop longs et veut que chaque jour mêle écouter, compléter, écrire, parler. Démo des trois propositions : https://claude.ai/artifact/CXMJgAnc1HCwic4RT7RYW3 (sources `design/duree-lecon/`).
Claude recommande **les deux moitiés** : une pause au milieu, fleur à moitié ouverte, la note reste sur 15. Mélange proposé (15) : écouter 3, construire 3, compléter 2, écrire 2, paires 2, retrouver 1,
traduire 1, grammaire 1, plus une carte « À toi de dire » par moitié, hors note. Demi-point : note arrondie en sa faveur, 15 réservé au sans-faute. Après son choix : conception courte, plan, construction.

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
