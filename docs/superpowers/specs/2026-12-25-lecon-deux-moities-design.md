# La leçon en deux moitiés, avec tous les exercices mêlés

Date : 2026-12-25 · Demande et choix de Glady · Branche : `maquettes-reussite` · Étape 1 d'`ETAPES.md`

## Pourquoi
Glady : « 15 exercices à la suite, c'est pas un peu trop ? » et « qu'en une journée tu aies pu écrire, parler, écouter, compléter ».
Une leçon fait en vrai 26 à 28 cartes (phrases nouvelles et scène comprises), et on y reconnaît plus qu'on ne s'en sert.

**But** : une moitié suffit pour une journée, et fait tout pratiquer. **Pas un but** : changer la note sur 15, la réussite à 12, le contenu des
leçons, les duels. **À éviter** : une pause qui culpabilise, un exercice impossible dans le bus, une petite faute punie comme une grosse.

## Approches
- **A. En deux moitiés** (13 à 16 cartes chacune, note toujours sur 15). **Choisie par Glady** le 25/12/2026, après les avoir jouées.
- B. 10 exercices : n'enlève que 6 cartes, moins de pratique, note et fleur à refaire.
- C. Même longueur, seulement mieux mélangée : ne répond pas à « trop long ».

Référence à l'écran : `design/duree-lecon/` (https://claude.ai/artifact/CXMJgAnc1HCwic4RT7RYW3).

## Une leçon nouvelle
| | Découvrir | S'exercer (noté) | En plus |
|---|---|---|---|
| Moitié 1 | 5 ou 6 phrases, par 3 puis 2 ou 3 | 7 : écouter 2, compléter 1, paires 1, construire 1, retrouver 1, écrire 1 | parler 1 |
| Moitié 2 | le reste, puis la scène | 8 : écouter 1, compléter 1, paires 1, construire 2, traduire 1, grammaire 1, écrire 1 | parler 1 |

- **Jamais deux fois de suite la même sorte.** On ne pratique que ce qu'on a déjà découvert. Chaque phrase sert au moins une fois.
- Une phrase qui ne convient pas à une sorte (mot seul, « a / b », trop longue, pas de voix) : une autre phrase, sinon une autre sorte. Un test
  passe toutes les leçons des trois langues : 15 notés, chaque moitié fait écouter et écrire, jamais deux fois de suite la même sorte.
- Les deux exercices sur d'anciennes leçons disparaissent des leçons : la révision s'en charge.
- **Mots seuls** (nombres, couleurs…) : on peut dicter un mot seul ; les chiffres sont acceptés (« 20 » pour « veinte ») ; jamais seuls les mots anglais
  qui se confondent à l'oreille (one, two, four, eight). Cinq leçons n'ont que 2 phrases : ne pas enchaîner deux exercices sur la même.
- Écrire n'est jamais à côté de construire ni de retrouver : son remplaçant (voir plus bas) ferait deux fois la même sorte.
- **Une erreur revient avant la pause**, à la fin de sa moitié (aujourd'hui : fin de la file). Une moitié finie est vraiment finie. *(choix de Claude)*
- « Refaire la leçon » : exactement la même leçon, cartes « Nouveau », scène et pause comprises. *(Glady, le 25/12/2026 au soir : « je veux qu'il ait la
  même chose que tout le monde » ; la première version les enlevait.)*

## Les nouveaux exercices
Deux essais chacun, comme les autres ; la correction et la règle viennent du contenu.
- **Écouter** : la phrase n'est pas écrite ; bouton d'écoute, « Lentement », quatre sens. Juste : la phrase apparaît.
- **Compléter** : un mot manque, le sens reste affiché, trois mots au choix, pris dans la leçon, jamais un qui donnerait une réponse acceptée.
- **Écrire** ce qu'on entend : carte en haut, fleur dessous, pour que le clavier ne cache rien. Règles de `dictee.js` (démo), qui passe dans `js/`.
  Ce qu'on tape ne quitte jamais l'appareil.
- **« Je ne peux pas écouter maintenant »** : 15 minutes, comme pour le micro. Écouter devient « que veut dire », écrire devient « construire ».
  Pareil si la voix est coupée ou n'arrive pas (`js/voice.js` doit le signaler : il se tait aujourd'hui). Un mot seul à écrire devient « comment
  dit-on ». L'exercice est remplacé dans la file avant le premier essai, jamais après : la note dit ce qui a vraiment été fait.

## La pause
- Après les 7 premiers exercices : la fleur est à moitié ouverte, l'animal danse, on voit ce qu'on a pratiqué. « On continue » ou « Finir plus tard ».
- C'est une étape du déroulé (`kind: "pause"`, non notée). La reprise existante sert (accueil « Reprendre · question 8 sur 15 », 7 jours), **à condition**
  d'apprendre `pause` et les trois sortes à `runFits`, sinon la moitié faite serait perdue. « Finir plus tard » enregistre la place après la pause.
- **Pièces** : la première moitié est payée tout de suite, la fin paie le reste, **20 au plus en tout, comme aujourd'hui**. `feed` ne change pas.
  Première part = au plus 5 unités, calculée sur 15 ; reste = total moins cette part, jamais négatif. Reste nul : l'écran doit quand même conclure.
  « Payé » est noté dans le déroulé avant l'envoi ; la moitié part sans l'id de la leçon (sinon 7 sur 7 la déclarerait réussie). La pause montre
  ses pièces, la fin montre le total des deux. « Recommencer depuis le début » repaie, comme refaire une leçon aujourd'hui.
- **Une moitié compte comme la leçon du jour** pour le rappel du soir (053 : `claim_pushes`, repartir de la version 044, une récompense du jour suffit).
- La leçon n'est réussie, et la suivante ouverte, qu'à la fin. Quitter avant la pause ne paie rien, comme aujourd'hui.

## Le demi-point
- Petite faute à l'écrit du premier coup = un demi-point ; un pétale sur deux s'ouvre.
- Note = total arrondi en sa faveur, mais 15 reste le sans-faute (14,5 donne 14 ; 11,5 donne 12, donc réussie). *(choix de Claude, joué dans la démo)*
- **Une seule fonction calcule la note**, pour le serveur, l'écran de fin, la fleur et le carnet : des nombres entiers partout. `run.first` reste vrai ou
  faux ; les demi-points vont à part (`run.demis`).
- Elle figure dans « Refaire mes erreurs ». En révision ou en refaisant ses erreurs, un demi-point n'enlève ni n'ajoute d'erreur.
- Mémoire de la phrase : l'échéance avance comme une réussite, la trace dit « moyen » (`ok: true, r: 1`). Un accent oublié ne fait pas redescendre.

## Mémoire, note et coach
- Nouvelles sortes : `ecouter` (trace `e`), `completer` (`m`), `ecrire` (`w`). Écouter et compléter font reconnaître (niveau 2 au plus), écrire vaut
  construire (niveau 5). Ajoutées à toutes les fonctions qui trient par sorte (`js/course.js`, `js/notes.js`,
  `js/memoire.js`, `js/coach.js`) ; **un test passe chaque sorte dans chacune**, car une sorte oubliée ne fait aucune erreur visible.
- **Migration 053, avant l'app** : `note_lessons` et `note_phrases` acceptent ces sortes. Sans elle, les notes de leçon seraient **perdues sans message**.
- **Révision** : mêmes phrases choisies par le coach, dans la forme d'une leçon : 7 exercices, la pause, 8 exercices, tous mêlés *(Glady, même demande ;
  avant : 13 environ, sans pause)*. Une phrase ratée revient avec son pire exercice s'il a une place. Ni cartes « Nouveau » ni scène : la carte
  donnerait la réponse, et les phrases viennent de plusieurs leçons *(choix de Claude)*.

## Ce qui doit continuer à marcher
Une leçon commencée avant la mise à jour se termine comme avant. Mouvements réduits, mode sombre, trois thèmes, iPhone SE, Android, touche Retour.
Rien ne défile. Page de confidentialité : à relire, aucune nouvelle donnée envoyée. Capy tracking : trois noms d'exercice à ajouter chez lui.

## Étapes
0. Intégrer `main`. 1. Logique et tests (`js/course.js`, `js/dictee.js`, notes, mémoire, coach). 2. Migration 053 et `schema.sql`. 3. Les trois cartes.
4. La pause, les pièces, la fin. 5. La révision. 6. Contrôles, essai de Glady sur iPhone, puis mise en ligne avec son accord.

## Laissé à celui qui construit
Noms des fonctions, place exacte des cartes, textes dans le ton de Capy, animation de la pause (règles de cinetic, démo comme référence).
