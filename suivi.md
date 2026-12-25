# Suivi : la leçon dans la fleur

Mis à jour le 25/12/2026 au soir (fin de leçon construite), pour continuer dans une nouvelle conversation. À lire dans cet ordre : `CLAUDE.md`, ce fichier, le plan
`docs/superpowers/plans/2026-12-25-lecon-dans-la-fleur.md` (étape 10), puis la conception
`docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md` (l'encadré du haut remplace ce qui parle d'inondation et de couleurs).

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`** (attention à la barre avant `.worktrees`), branche
`maquettes-reussite`. Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler. **Rien de la fleur n'est en ligne.**

## Où on en est
Glady a demandé de « tout refaire » avec cinetic. La nouvelle mise en scène, **« ta réponse devient un pétale »**, est **validée** (« C'est bon ça »), couleurs
comprises (or, ciel, pêche : « la couleur, on n'y touche pas »). Démo : https://claude.ai/artifact/VpofHmVrEtwhW9o6UiLjWf
- **L'exercice** est dans l'app depuis 1a96bc4 (étapes 5 à 8).
- **La fin de leçon et « Refaire mes erreurs »** (étape 9) y sont depuis 99ddee9, construites et contrôlées sur ordinateur. **Glady ne les a pas encore vues.**

**Il n'a encore rien dit de son essai sur iPhone** : http://192.168.129.2:5348/Capy/ (même Wi-Fi, PC allumé). Ce serveur montre encore l'**ancienne** fin : le relancer
(commande plus bas) avant de lui redonner le lien. Questions posées, sans réponse : est-ce que ça chauffe, est-ce fluide quand le pétale vole, est-ce que la voix part seule
et que les mots s'allument en même temps qu'elle. À ajouter : la fin lui plaît-elle ?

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
1. Relancer le serveur du Wi-Fi, donner le lien à Glady, écouter son avis (exercice **et** fin). Si ça peine : la fleur est dans `js/fleur-vue.js` (`finesse` : points par
   pixel ; 60 images par seconde en mouvement, 30 au repos).
2. **Étape 10**, finitions :
   - contrôles qui restent (liste plus bas) ;
   - `CLAUDE.md` : décrit encore l'ancienne leçon et l'ancienne fin (cartes en paquet, animal qui vient dans un coin, `js/taunt.js` et `Taunt.tsx` supprimés, note dans la
     rosace, règle de la rosace), et ne dit rien de `Seance.tsx`, de la fin, de `tools/silence.py` ni des options des outils ;
   - `FUTUR_FEATURES.md` ; cocher l'étape 9 dans le plan.
3. Relecture d'ensemble de la branche, puis fusionner `origin/main`, tout recontrôler, et demander à Glady son accord pour la mise en ligne. Un envoi sur `main` publie l'app.
4. Ensuite : « Écouter et écrire », voir la fin de ce fichier.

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
Après la fin de leçon (99ddee9 ; le code de l'app n'a pas bougé depuis) :
- types ; 581 tests, passés avant les dernières retouches (`enchaine.ts`, `Screen deja`, textes) : **à relancer**, avec `npm run build` et `check_lessons`, pas refaits ;
- `fleur_check.py --partie fin` : notes 6, 7, 8, 11, 12, 13, 14, 15 ; iPhone SE, 15, Safari, petit Android (texte 130 %), iPad, couché ; Rose, Corail, sombre ; WebKit ; mouvements
  réduits ; erreurs refaites en espagnol et en anglais ; vidéo regardée image par image. `--partie lecon` aussi ;
- `notes_check.py`, `habitudes_check.py` (lecon et suite), `enchainements_check.py` (lecon et carnet) ;
- `defilement_check.py` : lingala sur iPhone SE et anglais sur petit Android, cartes 1 à 9 ; `fleur_check --partie vues` sur iPad et couché, sans défaut.

**Pas fait :**
- captures de l'exercice sur iPad et couché prises mais **pas regardées** (Glady a arrêté là) : `--partie vues --ecran ipad|couche` ;
- `defilement_check` cartes 10 à 17, lingala (SE) et anglais (petit Android, 130 %) : interrompu, aucun résultat ;
- `memoire_check.py --quoi lecon` depuis la nouvelle fin (avant : dix leçons, +160 Mo, limite 500) ; cet outil quitte les leçons sans aller jusqu'à la fin ;
- les dix compagnons à la fin (seul le chat gris a été vu), un animal malade, une fin sans réseau **à l'œil** (`habitudes_check` la joue), la carte « À toi de dire » ;
- le son de la fin, jamais écouté. **Rien n'a jamais été mesuré sur un vrai iPhone.**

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
