# Suivi : la leçon dans la fleur

Mis à jour le 25/12/2026 à 15 h 30, pour continuer dans une nouvelle conversation. À lire dans cet ordre : `CLAUDE.md`, ce fichier, le plan
`docs/superpowers/plans/2026-12-25-lecon-dans-la-fleur.md` (étapes 9 et 10), puis la conception
`docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`, branche `maquettes-reussite`.** Le dossier
principal `Capy` est sur une vieille branche : ne pas y travailler. **Rien de la fleur n'est en ligne.**

## À lire d'abord : « ta réponse devient un pétale » (25/12/2026, le soir)
Mise en scène refaite avec les règles de cinetic, **validée par Glady** (« C'est bon ça »), et **portée dans l'app pour l'exercice** (étapes 5 à 8 refaites).
Rien n'est en ligne. Le choix de couleur demandé plus bas n'a plus lieu d'être. Démo : https://claude.ai/artifact/VpofHmVrEtwhW9o6UiLjWf
- **Règle de Glady : toujours charger cinetic** (`cinetic:cinetic-studio`, module installé pour tous les projets) pour tout mouvement, animation ou film.
- **On attend son essai sur iPhone** (chaleur, fluidité, voix) : http://192.168.129.2:5348/Capy/ (même Wi-Fi). Relancer :
  `TRICHE_CACHE=node_modules/.vite-essai-petale npx vite --config design/accueil/essai.config.mjs --port 5348 --strictPort`
- Fichiers : `js/fleur-vue.js` (la fleur, le vol), `moteurFleur.ts` (le déroulé), `src/lib/enchaine.ts` (d'une question à l'autre), `Dits.tsx` (mots qui
  s'allument, prévenus par `onVoix` de `js/voice.js`), `--fleur-*` et `--fleur-matin-*` de `global.css`.
- Vérifié : 580 tests, types, construction ; `fleur_check` (lecon, quitter, vues : 3 thèmes, sombre, WebKit, mouvements réduits), `defilement_check` (SE,
  iPhone 15, petit Android à 130 %), `habitudes_check`, `enchainements_check --partie lecon`, `notes_check`, `memoire_check --quoi lecon`.
- **Reste, étape 9** : la fin et « Refaire mes erreurs » dans la fleur, comme `fete` et `lecon(reste)` de `design/maquettes-reussite/cinetic.js` (aujourd'hui
  l'ancien écran sur papier) ; puis l'étape 10. Dans les outils, attendre 1 s après l'arrivée d'un exercice (les mots roulent).

## Où on en est
Étapes 0 à 8 faites et contrôlées : l'exercice dans la fleur se joue en entier dans la vraie app (partie de test).
**On attend un choix de Glady, la couleur.** Son avis après essai : « L'affaire elle est bien », mais l'orange ne lui plaît pas, ni pour la réponse
sélectionnée ni quand l'écran entier devient orange. Pas encore de réponse sur la chaleur, la fluidité et la voix sur iPhone : à redemander.

Page d'essai : **http://192.168.129.2:5347/Capy/design/couleurs-fleur/** (même Wi-Fi, PC allumé). Menthe, Ciel, Pêche, Soleil, et l'orange pour comparer ;
chacune en « écran plein » (tout se couvre) ou « écran discret » (la nuit se teinte à peine). Conseil donné : Menthe, écran discret.

## La suite, dans l'ordre
1. **La couleur choisie**, dans le thème Falaise de `src/styles/global.css` : `--fleur-1` à `--fleur-6`, `--fleur-anneau`, et `--fleur-flot` (l'écran qui se
   couvre : une seule couleur, la même que la bonne réponse ; écran discret = la couleur suivie de `4d`). Les valeurs sont dans
   `design/couleurs-fleur/couleurs.js`. `--fleur-flot` n'existe encore dans aucun thème : sans elle, `moteurFleur.ts` prend la couleur de la couronne.
   Décider aussi pour Rose et Corail (bonne réponse jaune et orange clair). Le bouton principal et la barre suivent `--fleur-1`.
   Puis `tests/palette.test.mjs`, et les captures : `fleur_check.py --partie vues --captures <dossier>`.
2. **Étape 9** (règle de Glady, 25/12/2026 : à la fin, l'animal n'est content que si la note le mérite. Sans faute, il danse ; dès 2/3, il est fier ; **en dessous, il encourage**,
   attentif, tête penchée, ni triste ni en fête, sans confettis, et propose de réessayer ; modèle dans `design/ecouter-ecrire/ecoute.js`, `humeur`) : la fin de leçon et « Refaire mes erreurs » dans la fleur (aujourd'hui, l'ancien écran sur papier). Voir « Pièges ».
3. **Étape 10** : finitions, contrôles, `CLAUDE.md` (pas encore à jour : `js/taunt.js` et `Taunt.tsx` supprimés, cartes, règle de la rosace, `js/fleur.js`,
   `Seance.tsx`, options des outils), `FUTUR_FEATURES.md`.
4. Fusionner `origin/main`, tout recontrôler, puis demander à Glady son accord pour la mise en ligne.

## Git
- Branche poussée sur GitHub à la demande de Glady (« Pousse ») jusqu'à d5ce877 ; les enregistrements suivants ne le sont pas. **Pas sur `main`** : la question
  « la mettre en ligne maintenant ? » est restée sans réponse, et mon conseil était d'attendre la nouvelle fin. Un envoi sur `main` publie l'app.
- `origin/main` a un enregistrement de plus (7 leçons de lingala, 5d5cd86) : à fusionner, aucun conflit à l'essai.
- La correction de mémoire (`memoire-scenes`, déjà dans cette branche) pourrait partir seule, avant la fleur : proposé, pas de réponse.
- **Une autre session enregistre sur cette même branche** (`ETAPES.md`, le 25/12 à 15 h 24) : regarder `git log` avant de commencer.

## Serveurs lancés (ils s'arrêtent seuls au bout de quelques heures)
- 5347 : les couleurs, au Wi-Fi. Relancer : `TRICHE_CACHE=node_modules/.vite-essai-couleurs npx vite --config design/accueil/essai.config.mjs --port 5347 --strictPort`
- 5346 : l'essai précédent, à l'orange (même commande, `.vite-essai-fleur`, port 5346). Peut être arrêté.
- 5331 : les aperçus. Pas de micro au Wi-Fi : l'iPhone ne le permet que sur une adresse sécurisée. Les autres ports sont à d'autres sessions.

## Vérifié le 25/12/2026 (l'après-midi)
- 577 tests, types, lint, leçons, construction : tout passe.
- `fleur_check.py` : leçon jouée en entier, la note est celle de la fleur, au moins 1,16 s entre la fin de la voix et la question suivante ; quitter et reprendre.
- `defilement_check.py --quoi lecon` : iPhone SE, iPhone 15 (anglais), petit Android en texte à 130 %. Reste 4 px pendant une image, dans ce dernier cas seulement : accepté.
- `habitudes_check.py` (deux parties), `enchainements_check.py` (carnet, lecon), `notes_check.py`, `memoire_check.py --quoi lecon` (dix leçons : +168 Mo, stable).
- Regardé : trois thèmes, sombre, mouvements réduits, iPad, téléphone couché, WebKit, les dix compagnons.
- Corrigé : « Contexte » (bulles trop étroites, la durée passait sur l'onde), correction trop haute en texte agrandi, éclats en mouvements réduits.
- Depuis, `moteurFleur.ts` a reçu `--fleur-flot` : types vérifiés et page d'essai regardée, le reste pas relancé.
- Sur un vrai iPhone : seulement l'essai de Glady, sans mesure. Le micro dans la fleur n'a été vu que sous Chromium.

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
`.superpowers/sdd/` (hors git) garde mes petits scripts : `srv.sh` relance 5341 et 5342, `run.sh` joue une file de contrôles, `planche.py` assemble les captures.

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
Voir `ETAPES.md` : écouter et écrire, une vraie conversation, plus de leçons.

**Étape 1, démo validée par Glady le 25/12/2026 (« c'est parfait »)** : https://claude.ai/artifact/CE2NRQzTuNT6Y7rs26XZ23 (sources `design/ecouter-ecrire/`, à part de l'app). Puis : conception courte,
plan, construction, **après** la fin de la leçon dans la fleur (mêmes fichiers : `js/course.js`, `Lesson.tsx`). Pour écrire, la carte passe
en haut et la fleur dessous (le clavier la couvre, rien ne bouge) ; petite faute (mots collés, accent, apostrophe, lettre) = **un demi-point**, sa demande.
À régler dans la conception : comment un demi-point entre dans la note sur 15 (`js/notes.js`, 12 = réussie), les pièces et « Refaire mes erreurs ».
Voix : « tango » validé à l'oreille par Glady ; branche `voix-tango` (partie d'`origin/main`, testée), à mettre sur `main` avec son oui. Reste à écouter : ntuku, ntaba, nkama. À prévoir dans l'app : une sortie « je ne peux pas
écouter maintenant », et la mémoire des phrases (sortes d'exercice, traces du coach). La démo est restée en Menthe : dans l'app, prendre la fleur or, ciel, pêche (Glady : « la couleur, on n'y touche pas ») et son pétale qui vole.
