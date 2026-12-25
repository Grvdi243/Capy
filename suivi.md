# Suivi : être reçu, sentir qu'on réussit (la rosace)

Écrit le 25/12/2026 pour qu'un autre Claude reprenne le travail. À lire dans cet ordre : `CLAUDE.md`, ce fichier, puis
`design/maquettes-reussite/`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`, branche
`maquettes-reussite`** (partie de `origin/main` 3167a13, jamais poussée). Le dossier principal `Capy` est sur une vieille
branche : ne pas y travailler. **Rien n'a été changé dans l'app** : il n'existe que des maquettes.

## À faire en premier
1. ~~Ralentir l'enchaînement des questions dans la maquette~~ : fait et mesuré le 25/12/2026, page privée à jour.
2. ~~Son avis sur le nouveau rythme~~ : « oui, c'est bien » (25/12/2026). Il précise : c'est l'enchaînement des questions qu'il fallait
   ralentir, **pas la rosace** ; son animation doit garder sa vitesse (elle n'a pas été touchée). Réglage : `REPOS` de `moteur.js`.
3. ~~Son avis sur la démo de la vraie leçon~~ : « C'est bon » (25/12/2026), animaux, moquerie et mouvements (`NERF` = 1,32) compris.
4. **Attendre son accord sur la conception** : `docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md` (relue contre le code).
5. Ensuite : le plan (skill writing-plans), puis le code. `origin/main` du 25/12/2026 est déjà fusionnée ici ; `memoire-scenes` doit
   être en ligne avant.

## La démo de la vraie leçon (25/12/2026)
Page privée : https://claude.ai/artifact/MhtX2v4zeMFQHt8MgYnYHX (slug `a7ac45e1-edab-4c67-acd0-aed11e0b19f2`) ; en local, `lecon.html`.
On choisit l'animal au centre et celui qui se moque (les dix compagnons), puis on joue la vraie leçon « estar » : 15 questions
notées, 4 cartes « Nouveau », 6 couronnes en 3, 3, 3, 2, 2 et 2 parts. Une question = une part ; ratée au premier essai, elle reste
en contour vide, et « Refaire mes erreurs » la remplit. Couronne entière = grande fête.
- **Choix de Claude, à valider** : la moquerie vient à chaque erreur (dans l'app : dès la 2e, puis pas toujours) ; il ne vient plus féliciter dans un coin ; la voix part toute seule sur les phrases espagnoles.
- **Son premier avis (25/12/2026)** : « c'est bien, mais je ne vois pas l'animal être vexé ». Refait : il sursaute vers le moqueur, grossit
  (×1,5) et nous fixe d'un œil noir, veine de colère, puis se détourne, « Pfff ! ». Le regard noir vient des paupières inclinées
  (`paupiere_G` / `_D`, rotation z ±0,55, `filmer-fluide.html`) : à ajouter à `js/squelette.js` dans l'app. À revalider.
- **Son deuxième avis (25/12/2026)** : « c'est trop dur, trop sec, trop mécanique », il veut plus fluide. Refait avec des **ressorts**
  (`mouvement.js` : chaque partie du corps a sa vivacité, la tête part, le corps suit), films à 25 images par seconde mélangées entre
  elles, attitudes fondues, passage du moqueur d'un seul tenant. `python mesure-fluide.py` : image figée 80 % du temps avant, 0 %
  après ; plus gros écart 15 → 2,8. **Règle pour l'app** : reprendre `mouvement.js`, jamais une pose posée d'un coup (`js/taunt.js`
  est à refaire de la même façon).
- **Son troisième avis** : « un peu trop adouci ». Entre les deux : `NERF` = 1,32 (haut de `mouvement.js` ; 1 = trop doux), seul nombre à
  changer, puis refilmer. Vexé en 3 s, moquerie en 2,7 s. À revalider.
- **Pas dans la démo** : la scène, le micro, la question ratée deux fois qui revient à la fin de la leçon dans l'app (à trancher :
  remplit-elle sa part ?), les trois thèmes et le mode sombre, l'âge et les habits de l'animal.
- **Refaire** : `python filmer-tous.py` (30 s, images hors git), `node donnees-lecon.mjs`, `bash paquet.sh`, puis `publish_files`.
- **Contrôler** (à lancer en parallèle, ~60 s) : `python controle-lecon.py <dossier> --pages`, `--jusqua 9`, `--depuis 9`.

## Ce que veut Glady
Il a essayé Duolingo et Praktika et trouve Capy « loin d'être bon ». Ses raisons, dans ses mots :
- **Les sens** : « ils utilisent nos 5 sens », vue, son, toucher, vibrations ; « tu te sens plus dedans ».
- **Être reçu** : chez Duolingo, le personnage « prend des notes sur tes réponses », « tu sens que t'es reçu ».
- **Qu'on s'occupe de lui** : Praktika pose des questions pour adapter les cours. « Toi, tu prends soin de l'animal, mais tu
  sais pas si on prend soin de ton apprentissage. »
- **La réussite** : des couleurs partout, « un vrai sentiment de réussite » et « l'envie de faire mieux la prochaine fois ».
  Il cite le casino, mais « je dis pas qu'on doit aller jusque-là ».

## Son choix : la rosace
Il a joué les cinq maquettes et choisi **la rosace**, « beaucoup plus captivante », « mes yeux étaient hypnotisés ». Ce qui
l'a pris : **à chaque bonne réponse, la fleur se colore**. C'est le cœur de l'idée, à ne pas affaiblir.

Son seul reproche : « les questions s'enchaînaient trop vite, des fois on avait encore l'audio de l'autre partie, ou bien ça
se coupait trop tôt ». Il demande de « calmer un peu l'enchaînement ».

## Le rythme, corrigé le 25/12/2026 (validé par lui le même jour)
La question suivante arrive quand l'animation **et** la voix sont finies, puis après 0,8 s de silence (`lecon()` de `moteur.js`,
`finVoix()` de `sons.js`). De la bonne réponse à la suite : 2,4 à 3 s ; 3,8 s à la troisième d'affilée (l'animation y est plus
longue) ; environ 5 s pour le dialogue, dont les deux répliques. Son coupé : on n'attend que l'animation et le repos. Voix
bloquée ou réseau en panne : 6 s au plus. Les mots touchés passent par la même voix unique, les voix sont chargées dès le début
de la leçon, et quitter fait taire la voix. À l'accueil, la réaction de l'animal reste selon sa longueur (`lecture` : 2,3 à 3,5 s).
**À lui proposer** : passer l'attente d'un toucher.

**Mesurer** : `python rythme.py rosace [--attente 100] [--muet]` (~30 s). Chromium seulement : le WebKit de Playwright sous
Windows n'a aucun son (il y vérifie juste que la leçon avance). Ni l'oreille ni un vrai iPhone ne sont remplacés.

## Pourquoi c'était trop rapide (avant la correction)
L'exercice suivant arrive après un délai fixe, sans attendre la fin de la voix. Dans la rosace, ce délai est d'environ
**1,5 s** (`juste` de `scenes.js` : inondation 330 + 90 + 430 ms, puis 640 ms), alors que la voix part au moment du toucher :

| Exercice | Voix entendue | Délai | Résultat |
|---|---|---|---|
| `enfermo` (mot manquant) | 2,08 s | 1,5 s | déborde sur la question suivante |
| `comida` (phrase à construire) | 1,92 s | 1,5 s | déborde |
| `estudiante` (mot manquant) | 1,44 s | 1,5 s | aucun répit |
| `como` (dernière réplique de Gabriela) | 2,56 s | 2,2 s | déborde |
| Réussi au deuxième essai | jusqu'à 2,08 s | 1,1 s | déborde le plus |

Ensuite, les exercices `casa` et `como` lancent leur propre voix 480 ms après leur arrivée, et `voix()` de `sons.js` arrête la
précédente : c'est la coupure qu'il entend. La troisième réussite d'affilée attend 1,3 s de plus et n'a pas ce défaut.

## Les maquettes
Page privée : https://claude.ai/artifact/MqacM7NeLfDe7TyBSohztL (slug `a8bf2fcb-dfe0-4162-b0c1-793fb43cf8e5`).

Parcours commun : l'animal se présente, pose quatre questions et note les réponses, montre un plan, puis six exercices, la
fête, la comparaison avec la dernière fois et « Plus que 1 pour le sans-faute ».

| Fichier (`design/maquettes-reussite/`) | Rôle |
|---|---|
| `moteur.js` | le déroulé, les exercices, l'écran de fin |
| `scenes.js` | les cinq mises en scène ; la rosace est `export const rosace` |
| `contenu.js` | questions, phrases, ordre des exercices selon la peur choisie |
| `sons.js`, `fx.js` | sons, voix, vibrations ; éclats, ronds et pièces |
| `animal.js`, `filmer.html`, `filmer.py` | le renard, filmé en images depuis la vraie 3D |
| `controle.py` | joue une maquette en entier, erreur comprise, et la photographie (~70 s) |
| `rythme.py` | mesure les voix et le silence avant chaque question suivante |

- **Lancer**, depuis la racine de la copie : `npx vite --port 5313 --host 0.0.0.0 --config tools/vite-apercu.config.mjs`, puis
  `/Capy/design/maquettes-reussite/index.html`. Un serveur tourne peut-être déjà sur 5313.
- **Contrôler**, depuis `design/maquettes-reussite` : `python controle.py rosace <dossier> --ecran 390x664 --moteur webkit`.
  Il ne contrôle ni le rythme ni les voix : c'est `rythme.py`.
- **Mettre à jour la page privée** : `publish_files` sur le même slug, avec `base_version` lu par `get_artifact`, et seulement
  les fichiers changés.
- **Vérifié le 25/12/2026** : les cinq jouées en entier sans défaut (WebKit en 390 × 844 et 390 × 664, Chromium en 360 × 640),
  43 sons lisibles. **Pas vérifié** : un vrai iPhone, le rendu sonore à l'oreille, la page privée elle-même.

## Décidé, supposé, ouvert
**Décidé par Glady** : la rosace, à sa vitesse actuelle ; l'enchaînement des questions ralenti.
**6 grandes couronnes remplies petit à petit** (choix du 25/12/2026) : chaque bonne réponse colore une partie de la couronne en
cours, qui s'ouvre en entier toutes les 2 ou 3 bonnes réponses avec une fête plus forte. Pas une couronne par question.

**Proposé par Claude, sans objection mais jamais confirmé** :
- C'est **son animal** qui le reçoit, après l'avoir nommé, pas le renard de la connexion (les modèles 3D ne s'ouvrent qu'une
  fois connecté).
- Aucune question dont la réponse ne change rien. Les quatre : pourquoi cette langue, niveau, ce qui fait peur, moment du rappel.
- Du casino, le spectacle seulement : ni gain au hasard, ni peur de perdre, ni série de jours.
- La fête d'abord, l'accueil ensuite : la leçon se voit chaque jour, l'accueil une seule fois.

**À trancher avec lui, une question à la fois** :
- Veut-il aussi les notes du renard et le plan tels que dans la maquette ? Il n'en a rien dit.
- Les comptes déjà créés : l'animal leur pose-t-il ses questions une fois ?
- L'animal de l'autre vient-il se moquer devant la fleur ? Montré dans la démo, son avis est attendu.

## À savoir avant de toucher à l'app
- **Leçon** : `src/screens/Lesson.tsx` (`answer`, `EndScreen`). Son délai actuel après une bonne réponse est de 950 ms, 1 800 ms
  pour les étiquettes, 2 100 ms pour la fête : le même défaut de rythme peut s'y trouver.
- **Animal** : la maquette n'a que des images du renard. Dans l'app, il faut l'animal de chacun, avec son âge et sa tenue ;
  `js/taunt.js` affiche déjà un animal 3D pendant la leçon. Attention à la mémoire sur iPhone : une autre branche,
  `memoire-scenes`, corrige des scènes 3D jamais rendues par Safari.
- **Rosace** : `src/components/Pagne.tsx` existe déjà. Règle du projet : jamais derrière un texte à lire ou un exercice. Les
  trois thèmes (Falaise, Rose, Corail) doivent marcher, ainsi que les mouvements réduits.
- **Réponses de l'accueil** : elles demandent une migration (la dernière est `051_usage_lieu.sql`, vérifier le numéro au
  dernier moment), une ligne dans `confidentialite.html`, et pour l'heure du rappel `claim_pushes` (dernière version : 044).
- **Coach** : `js/coach.js` connaît déjà le point faible de chacun, mais l'app ne le montre plus. Glady a fait retirer les
  analyses du carnet (« trop de choses ») : l'animal peut dire une phrase, pas afficher des chiffres.
- **Vibrations** : possibles sur Android. Sur iPhone, une app web ne peut plus depuis iOS 26.5, d'après la documentation de la
  bibliothèque `ios-haptics`, pas d'après Apple. À vérifier.
- **Lien `node_modules` et `public/models/compagnons`** : dans cette copie, ce sont des jonctions vers
  `.worktrees/suivi-usage`. Ne jamais effacer ce dossier avec `rm -rf`, qui pourrait vider l'original : retirer d'abord les
  jonctions (`cmd /c rmdir`).

## Ensuite, après la rosace
Proposé à Glady le même jour, pas encore validé : des exercices pour **écouter et écrire** (en partie conçus dans
`docs/superpowers/specs/2026-12-24-apprendre-design.md`), puis une **vraie conversation** à voix haute en espagnol et en
anglais, avec une limite par jour car chaque échange coûte. La reconnaissance vocale ne connaît pas le lingala.

## Travailler avec Glady
Réponses en français, courtes, sans termes techniques. Il juge en essayant : lui donner un lien, jamais une longue description.
Capy est une application, pas « un jeu ». Ne jamais pousser ni toucher à la base en ligne sans son oui explicite. D'autres
sessions travaillent en parallèle : comparer à `origin/main` avant toute fusion.
