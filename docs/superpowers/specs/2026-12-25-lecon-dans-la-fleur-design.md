# La leçon dans la fleur

Demande de Glady (25/12/2026), après avoir essayé Duolingo et Praktika. Statut : **conception à valider**, rien n'est dans l'app.
Référence à l'écran : la démo https://claude.ai/artifact/MhtX2v4zeMFQHt8MgYnYHX (`design/maquettes-reussite/lecon.html`), validée
par lui (« C'est bon »). En cas de doute, la démo a raison.

> **Mise en scène refaite le 25/12/2026, validée par Glady (« C'est bon ça »)**, d'après les règles de cinetic. Elle remplace plus bas tout ce
> qui parle d'inondation, de rosace en SVG et des couleurs. Référence : `design/maquettes-reussite/cinetic.html`
> (https://claude.ai/artifact/VpofHmVrEtwhW9o6UiLjWf).
> - **La réponse devient un pétale** : sa couleur part du doigt (0,23 s), se décolle, contourne la carte par le bord (0,56 s) et ouvre sa part en
>   éventail ; l'onde, le saut et l'accord tombent sur la même image. Plus d'écran recouvert. Couronne complète : la fleur se ramasse puis éclot.
> - **Le ciel** passe de la nuit au petit matin avec la part de bonnes réponses (`--jour`) ; grand jour à la fin d'une leçon réussie (étape 9).
> - **D'une question à l'autre** la carte reste, les mots roulent (0,56 s) ; ce qui ne sert plus tombe, le nouveau monte.
> - **Chaque mot s'allume** quand la voix le dit. La voix part seule 0,7 s après l'arrivée.
> - Couleurs : or, ciel, pêche ; la réponse prend celle de la couronne qu'elle ouvre. Une erreur laisse un contour vide.
> - La fleur est un seul canvas (`js/fleur-vue.js`). Inchangé : une part = le premier essai, 6 couronnes, la voix puis 0,8 s, la moquerie.
> - Fin de leçon (demande du même jour) : sous 2/3, l'animal encourage, ni fête ni tristesse.

## Pourquoi
Il veut sentir qu'il réussit, avec de la couleur, du son, du mouvement, et avoir envie de faire mieux la fois d'après. Ce qui l'a
pris : **à chaque bonne réponse, la fleur se colore**. C'est le cœur ; aucun compromis ne doit l'affaiblir.

## Ce qu'on fait
Le même écran sert aux leçons, aux révisions et aux erreurs refaites (`QuizScreen`), et à leur fin (`EndScreen`).

1. **L'écran.** Fond nuit bleu (couleur du thème), la fleur en haut, son animal au centre avec son âge et ses habits, l'exercice en
   dessous. La fleur a une part par question notée, réparties sur 6 couronnes.
2. **Bonne réponse du premier coup.** La couleur part du doigt, couvre l'écran, se retire dans la fleur et colore sa part ; l'animal
   saute de joie. Dernière part d'une couronne sans trou : grande fête (fleur qui accélère, éclats, son plus riche).
3. **Erreur.** La part reste en contour vide. Celui de l'autre vient parfois se moquer, le sien se vexe.
4. **Le rythme.** La question suivante attend la fin de l'animation **et** de la voix, puis 0,8 s.
5. **La fin.** La fleur se rejoue part après part jusqu'à la note, puis la fête : grande à 8/10 ou plus, douce en dessous (la fleur
   se pose, ni éclats ni jingle de victoire). Ensuite, de haut en bas : la note et « La dernière fois / Aujourd'hui », le verdict du
   serveur, les phrases qu'on sait dire (leçon réussie), les pièces et la prononciation, les boutons d'aujourd'hui.

## Règles
- **Une part = le premier essai**, comme la note : la fleur ne dit jamais autre chose que le score. Réussie au deuxième essai, ou
  revenue en fin de leçon : la part reste vide, « Refaire mes erreurs » la remplit.
- **« Refaire mes erreurs »** juste après une leçon : la même fleur revient avec ses trous, et la note affichée à la fin est celle de
  la leçon (14/15, pas 3/4). Depuis le carnet, ou après une révision, on ne connaît pas la fleur d'origine : fleur neuve, une part
  par erreur.
- **« La dernière fois »** : seulement pour une leçon entière qui a déjà une note. Première leçon, révision : pas de comparaison.
- **Quitter juste après une réponse** ne la perd pas : elle est enregistrée au moment du toucher, pas à la question suivante.
- **N questions, 6 couronnes** : parts réparties le plus également possible, les couronnes du centre servies d'abord (15 → 3, 3, 3,
  2, 2, 2 ; 11 → 2, 2, 2, 2, 2, 1). Moins de 6 questions : autant de couronnes que de questions, le reste de la fleur en filigrane.
- **Ni notés ni colorés** : cartes « Nouveau », scène, « À toi de dire ».
- **Leçon reprise** : la fleur revient avec ses parts et ses trous (`run.first`), sans rejouer d'animation.
- **Moquerie** : la règle actuelle (`tauntDue`, dès la 2e erreur puis de temps en temps), pas à chaque erreur comme dans la démo.
  Seul, ou autre malade : personne ne vient. Quand personne ne vient, son animal est simplement désolé, sans se vexer.
- **Son animal malade** : il reste au centre, couché, sans saut ni colère. La fleur et la fête restent.
- **Il ne vient plus féliciter dans un coin** toutes les 3 réponses : il est au centre. La série de 3 garde son carillon.
- **La voix part seule** sur une phrase de la langue apprise (0,48 s après l'arrivée), si la voix n'est pas coupée. Jamais sur
  « À toi de dire » ni dans la scène, et le départ est annulé dès qu'on répond, touche le micro ou quitte : rien n'entre dans le micro.
- **Mouvements réduits** : pas d'inondation, pas de rotation, l'animal ne bouge pas ; la part se colore en fondu.
- **Aucun écran ne défile.** La fleur cède la place : elle rétrécit et remonte quand l'exercice est haut (paires, étiquettes sur
  2 lignes, correction, texte agrandi), sans descendre sous une taille où l'animal se reconnaît (88 px). Pas de fleur pendant la
  scène à deux voix (la conversation prend tout l'écran) ni sur un téléphone couché : la barre de progression suffit.
- **Hors ligne** : tout marche, le résultat part plus tard comme aujourd'hui.
- Vibrations sur Android (`navigator.vibrate`), rien sur iPhone.

## Ce qui ne change pas
Contenu, notes, pièces, xp, mémoire des phrases, deux essais, correction expliquée, reprise, envoi hors ligne. Aucune migration.

## Pas dans cette étape
- L'accueil où l'animal pose ses questions et montre un plan (étape suivante, avec une migration et la page de confidentialité).
- La page d'explication, le carnet, les duels : inchangés.
- Écouter et écrire, conversation à voix haute.

## Approches
| | Pour | Contre |
|---|---|---|
| **1. Une scène 3D transparente posée sur une fleur en SVG** (retenue) | vrais animaux, âge, habits, mouvement à 60 images par seconde ; remplace le cadre 3D de `js/taunt.js`, pas un de plus | la 3D tourne toute la leçon et plus seulement 3 s |
| 2. Des films, comme la démo | aucun contexte 3D | impossible avec 200 habits, 4 âges et 10 animaux ; 4 à 6 Mo par animal |
| 3. Tout en 3D, fleur comprise | effets de lumière | la fleur validée est un dessin plat ; plus lourd sans rien apporter |

## Comment
- **`js/fleur.js`** (pur, testé) : `couronnes(n)`, place de la question `i`, couronne entière ou non.
- **`js/mouvement.js`** (pur, testé) : celui de la démo, déplacé ; `NERF` = 1,32 validé. Le passage d'une attitude à l'autre, un
  fondu d'images dans la démo, devient ici un mélange des commandes du squelette sur 0,13 s : jamais une pose posée d'un coup.
- **`js/scene-fleur.js`** : remplace `js/taunt.js`. Un cadre transparent sur la zone de la fleur, les deux animaux dedans ;
  `coeur(attitude)`, `moque()`, `place({ x, y, taille })`, `dispose()`. 30 images par seconde au repos, 60 en mouvement, arrêt quand
  l'app passe en arrière-plan. L'autre animal est chargé après le premier exercice, pour ne pas retarder l'arrivée. Les deux animaux
  sont **figés à l'ouverture** : le paiement change l'xp, donc l'âge, et recréerait la scène en pleine fête (défaut actuel de `Taunt`).
- **Une seule scène du premier exercice à la fin** : l'exercice et la fin sont deux écrans qui se remplacent (`App.tsx`) ; la fleur et
  les animaux vivent au-dessus d'eux, dans un composant commun, et ne sont pas rechargés.
- **`js/squelette.js`** : nouvelle commande `fache` (paupières inclinées de 0,55 vers le nez).
- **`src/components/Fleur.tsx`** : le SVG, l'inondation, les éclats ; sa hauteur est réservée dans le flux de l'écran et suit
  `data-serre`, car `ajuste` ne voit pas ce qui est en position absolue ; `src/components/Taunt.tsx` disparaît.
- **`js/voice.js`** : `voiceEnd()`, promesse tenue à la fin de la voix, à son arrêt, en cas d'échec, ou après 6 s, liée au
  jeton `seq` : une voix remplacée ne libère pas l'attente de la suivante. Le lecteur est débloqué au toucher de « Commencer » ou
  « Reprendre », sinon l'iPhone peut refuser une voix qui part seule.
- **`Lesson.tsx`** : `answer` attend `Promise.all([animation, voiceEnd()])` puis 0,8 s, au lieu des délais de 950, 1 800 et 2 100 ms
  (et 1 600 ms pour des paires ratées) ; `noteFirst(run, ok)` dès la réponse. La vue `end` et la vue des erreurs reçoivent
  `fleur: { n, justes, places }` et l'ancienne note, lue **avant** `noteSeance`. Quitter ou répondre annule l'attente.
- **Les cartes** : celles de la démo, posées sur le fond nuit (une carte blanche, la consigne en haut, les réponses dessous). Le
  paquet, l'onglet, l'envol et le tampon s'en vont pendant l'exercice : l'inondation les remplace. La carte « Nouveau » **garde** son
  dos par thème et son retournement (validés le 25/12/2026).
- **Couleurs** : variables `--fleur-*` par thème dans `global.css` (Falaise = celles de la démo), les mêmes en clair et en sombre.
  Contrastes vérifiés par `tests/palette.test.mjs`.

## Risques
- **Mémoire et chaleur sur iPhone** : préalable, la branche `memoire-scenes` (fermer une scène rend sa mémoire) doit être en ligne.
  La scène de l'accueil reste gardée pendant la leçon, comme aujourd'hui (la fermer coûterait 1 à 5 s à chaque retour). Mesurer avant
  et après, 10 leçons de suite ; si la mémoire monte trop, la fermer à l'entrée (`libererScene`), comme les duels.
- **Fluidité de la fleur** : 146 formes qui tournent, plus l'inondation. Si un vrai iPhone peine, dessiner la fleur dans un canvas.
- **Contradiction avec une règle du projet** : « la rosace, jamais derrière un exercice ». Ici elle est au-dessus, jamais derrière un
  texte à lire ; la règle est à préciser dans `CLAUDE.md`.

## Étapes
1. Règles pures et tests (`fleur.js`, `mouvement.js`, `voiceEnd`).
2. La scène des deux animaux et `fache`, sur une page d'aperçu sans compte ; hauteurs essayées tout de suite (iPhone SE, texte à 130 %).
3. L'exercice dans la fleur, tous les types. **Glady l'essaie sur son iPhone** (chaleur, fluidité, voix) avant la suite.
4. La fin de leçon et « Refaire mes erreurs ».
5. Thèmes, mode sombre, mouvements réduits, mémoire, `CLAUDE.md`. Puis il décide de la mise en ligne : rien ne part à moitié fait.

## Vérifier
`npm test`, `npx tsc -b`, `npx oxlint src`, `tools/check_lessons.mjs`, `npm run build` ; dans la vraie app (`npm run triche`) :
`tools/defilement_check.py` (iPhone SE, iPhone 15, petit Android, texte à 130 %), le rythme (mesure de `rythme.py` branchée sur
l'app : jamais une question avant la fin de la voix + 0,6 s), `tools/memoire_check.py`. Ces deux derniers outils sont à adapter :
`memoire_check` ne mesure qu'accueil ↔ Espionner, et `defilement_check` compte sur le délai de 950 ms. Jamais essayé sur un vrai iPhone avant Glady :
le dire.
