# 02 · Recherches, inspirations et références

[Sommaire](../README.md) · [Le chemin parcouru](../01-parcours/README.md) · [Le jeu](../03-presentation-du-jeu/README.md)

Le point de départ vient d’une difficulté formulée par Glady. On peut retenir une phrase pendant un exercice et ne pas savoir à quel moment s’en servir. Dans Capy, Lina te demande un service sur la place. Quelques minutes plus tard, c’est à toi de trouver les mots devant le vendeur.

Cette page distingue les références citées pendant la conception, les travaux pédagogiques consultés et les hypothèses que la démo doit encore mettre à l’épreuve.

## Ce qui a inspiré le jeu

| Référence citée par Glady | Idée retenue | Traduction dans Capy |
| --- | --- | --- |
| [Cybear World](https://www.cybear.it/world/) et la capture fournie | Le rendu 3D illustré, la caméra derrière le personnage et le plaisir d’aller voir un lieu | Une vallée originale avec deux rives, des détours et une place décentrée. La géographie et les personnages appartiennent au projet. |
| Duolingo et les leçons de Capy V1 | Un ordre lisible et des activités de difficulté progressive | Alma présente des thèmes. La phrase étudiée sert ensuite dans une rencontre. |
| GTA VI, cité comme analogie de structure | Une histoire principale et des événements que l’on peut croiser en chemin | Le fil de la tarte et de la cloche cohabite avec la rencontre facultative de Lina. |
| Questions pour un champion | Le plaisir de trouver une réponse parmi plusieurs propositions | Les répliques jouées à voix haute peuvent aussi être saisies au clavier. On peut réessayer à son rythme. |
| Zelda, évoqué pour le jeu à deux | La possibilité de se rejoindre et d’agir ensemble | Une piste pour plus tard. Le village actuel se joue en solo. |

Les quatre dernières lignes rapportent des analogies de conception exprimées dans les échanges avec Glady. Elles ne décrivent pas une analyse comparative des mécanismes de ces titres. Le [document de direction](../../DIRECTION.md) cite aussi Noun Town, Second Language RPG et Lingotopia. Leurs qualités, leur audience et les raisons de leur succès éventuel n’ont pas été évaluées ici.

## Sur quoi s’appuie le parcours débutant

### 1. Savoir entrer dans un échange et le faire ralentir

Le [Conseil de l’Europe, CECR, tableau 3](https://www.coe.int/fr/web/common-european-framework-reference-languages/table-3-cefr-3.3-common-reference-levels-qualitative-aspects-of-spoken-language-use) décrit au niveau A1 un répertoire élémentaire adapté à des situations concrètes. La répétition et un débit plus lent peuvent rendre l’interaction possible. Le [volume complémentaire, p. 78](https://rm.coe.int/cadre-europeen-de-reference-pour-les-langues-apprendre-enseigner-evalu/1680a526ab.pdf#page=78) précise la place des contacts sociaux simples.

**Décision de jeu.** Dès les premières rencontres, on salue, on donne son prénom et on peut demander de répéter. Au café, Junior peut redire la même question puis la reprendre à 75 % du débit. Le réglage de vitesse est un choix de la démo.

### 2. Organiser l’espagnol autour d’actions

Le [Plan curricular de l’Instituto Cervantes, fonctions A1–A2](https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/niveles/05_funciones_inventario_a1-a2.htm) recense des actes de communication. Ses [objectifs généraux](https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/niveles/01_objetivos_relacion_a1-a2.htm) relient la langue aux besoins immédiats et aux situations de la vie quotidienne.

**Décision de jeu.** Les trois premières leçons permettent de faire connaissance. Les suivantes introduisent une offre, un objet et une quantité. Les trois dernières conduisent à aider, commander et demander un prix. Cet ordre suit le récit. Neuf leçons constituent une initiation et ne valent pas une certification A1.

### 3. Faire revenir les expressions

S. K. Kim et S. Webb ont étudié les effets de la pratique espacée en langue seconde dans [*The Effects of Spaced Practice on Second Language Learning*, Language Learning, 72, 269–319, 2022](https://doi.org/10.1111/lang.12479). Leur synthèse rapporte un bénéfice de l’espacement. L’effet dépend notamment du délai avant lequel on évalue la rétention.

**Décision de jeu.** Un court rappel réactive une expression antérieure. Plus tard, une tournure change de contexte. « ¿Qué necesitas? » peut venir du joueur devant Lina, puis du vendeur à la boutique. La durée réelle entre les rencontres dépend du joueur. Le projet prévoit à terme trois réapparitions par tournure dans différents lieux. La couverture complète reste à vérifier.

## Ce qu’on a construit nous-mêmes

- **La mémoire des choix.** Merveille réagit à un refus volontaire et peut accueillir des excuses. Une faute de langue ouvre un nouvel essai. Voir les [décisions du récit](../../arrival.js).
- **Les variantes de situation.** Le nombre de pommes manquantes et le besoin de Lina sont conservés dans la partie. Le but est de distinguer la compréhension du souvenir de la position d’un bouton. Voir les [variantes](../../situations.js).
- **L’aide progressive.** Le texte espagnol reste visible. Une réécoute, un mot expliqué ou une erreur ouvre la traduction. Les sens sont attachés à chaque réplique pour tenir compte du contexte. Voir [les gloses et les règles d’aide](../../help.js).

![Un mot dans son contexte, canasta signifie panier](mot-en-contexte.png)

## Ce que les cinq essais pourront nous apprendre

| Hypothèse | Observation utile | Limite de l’interprétation |
| --- | --- | --- |
| L’histoire donne envie de revenir. | Le jeu est rouvert le lendemain. Demander ensuite ce que la personne voulait retrouver. | Une réouverture ne donne pas sa motivation. |
| Le joueur comprend la commande. | Il peut expliquer, avec ses mots, pourquoi il a choisi cet article. | Un bon choix isolé peut être dû au hasard. |
| Les mots expliqués suffisent parfois. | Comparer les répliques où le joueur s’arrête au mot avec celles qu’il traduit en entier. | Un niveau d’aide élevé peut signaler de la curiosité, une voix peu claire ou une phrase difficile. |

Le [protocole d’essai](../03-presentation-du-jeu/essais.md) sépare observation et interprétation. Les cinq premiers essais serviront à repérer les difficultés. Aucune mesure d’efficacité pédagogique de Capy n’est encore disponible.
