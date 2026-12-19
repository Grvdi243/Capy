# Brief pour le codeur : où va le jeu et quoi construire maintenant

À lire après [AGENTS.md](AGENTS.md) et [VISION.md](VISION.md). Ce brief ne les remplace pas : il fixe **l'intention de Glady**, les **principes** à respecter dans chaque décision, et les **chantiers prioritaires** avec leurs critères de réussite. En cas de conflit avec AGENTS.md sur une règle technique (fichiers, clés, tests), AGENTS.md l'emporte. Sur l'intention de jeu, c'est ce brief qui l'emporte.

Version lisible par Glady, avec le pourquoi : [DIRECTION.md](DIRECTION.md).

---

## 1. Ce que Glady construit

> **Un roman qu'on habite.** Le joueur arrive dans une vallée où tout le monde parle la langue qu'il apprend. Les habitants ont des secrets, des histoires et des liens entre eux. **La langue est la clé qui ouvre cette histoire.** Plus il comprend, plus le monde s'ouvre.

Ce n'est **ni** une application de langue avec un décor autour, **ni** un jeu avec des exercices ajoutés. Les trois piliers sont indissociables :

- **L'histoire** donne envie de revenir : savoir la suite, retrouver les habitants.
- **L'exploration** nourrit la curiosité : sentiers, détours, conversations surprises, lieux à découvrir.
- **La langue** sert à agir : comprendre et se faire comprendre, et ça change la scène.

Ce qui distingue ce jeu des autres (Noun Town, Second Language RPG, Lingotopia), c'est **une vraie histoire, des personnages qui comptent et un soin visuel réel**. Ne jamais sacrifier le récit, le ton ou la qualité visuelle pour ajouter des exercices plus vite.

---

## 2. Les principes, à appliquer à chaque décision

### P1. La compréhension fait avancer l'histoire
**Chaque secret de la vallée se gagne en comprenant quelque chose.** Une bonne réponse doit dépendre de **ce qui vient d'être dit dans la langue apprise**, jamais de la consigne en français ni d'un simple mot repéré.

Bon exemple déjà dans le code : l'étape `news` d'[arrival.js](arrival.js). Junior demande « ¿quién acaba de cruzar el puente…? » et la bonne réponse est « Yo ». Il faut avoir compris la question pour répondre. **C'est le modèle à suivre.**

### P2. Les mauvais choix ressemblent à la bonne réponse
Les mauvais choix doivent avoir **la même forme** que la bonne réponse (même structure, même longueur, même champ de sens). Ainsi, seul le sens les départage. Contre-exemple actuel : « ¡Muchas gracias! / ¡Hola, Merveille! / ¡Hasta luego! » pour « salue Merveille », où repérer « Hola » suffit.

### P3. Une erreur ne bloque jamais et n'est jamais punie
C'est déjà la règle du projet, et elle reste : seuls les **choix volontaires** changent les souvenirs des habitants. Après une erreur, le personnage **reformule, montre un objet ou fait un geste**, puis on réessaie. Le compagnon et les indices (`hint`, `aid`) restent des aides facultatives.

### P4. Écouter d'abord, traduire en dernier
L'aide se donne **par marches** (voir le chantier C2), jamais par un raccourci immédiat vers le français.

### P5. Pratiquer dans le monde, pas dans un menu
La pratique doit avoir lieu **dans la vallée**, dans des scènes. Le carnet garde les souvenirs et sert à revoir ce qu'on a vécu. Il ne doit pas devenir le lieu principal des exercices.

### P6. Chaque phrase apprise revient
Une tournure apprise doit **revenir au moins trois fois, dans des lieux différents** : entendue, réutilisée, retrouvée (enseigne, affiche, autre habitant). C'est la révision espacée, cachée dans l'histoire.

### P7. Le niveau change l'aide avant de changer le texte
Pour que le contenu reste tenable avec plusieurs langues : **une seule histoire**. Le niveau joue d'abord sur l'aide (texte affiché ou non, mot à mot disponible ou non, réécoute), et seulement ensuite sur le texte (une version simple pour les répliques dont dépend l'histoire).

### P8. Tout reste indépendant de la langue
Ce qui est déjà en place reste obligatoire : les décisions passent par les **identifiants** des répliques, jamais par les mots affichés. Toute nouvelle donnée (variantes, mots, gloses) s'attache aux identifiants et doit pouvoir exister pour une autre langue que l'espagnol.

---

## 3. Chantiers prioritaires (dans l'ordre)

Un chantier à la fois. On ne passe au suivant qu'une fois le précédent **testé (`node --test *.test.mjs`) et vérifié en jeu au format téléphone à l'horizontale**, puis montré à Glady.

### C1. Faire en sorte qu'il faille comprendre (chapitre 1 et « Mon espagnol »)

**Fichiers concernés** : [exercises.js](exercises.js), [arrival.js](arrival.js) (étapes `hello`, `market`), [lina.js](lina.js), [es.js](es.js) et [fr.js](fr.js) pour les nouvelles répliques, plus leurs voix.

À faire :
1. **Les consignes ne donnent plus la réponse.** Une consigne dit la situation ou le but dans l'histoire, pas la phrase à produire.
   - Avant : « Demande le prix du fauteuil vert. »
   - Après : « Le fauteuil vert te plaît, mais ta bourse est légère. »
2. **Les mauvais choix ressemblent à la bonne réponse** (P2). Exemple pour le prix : « ¿Cuánto cuesta? / ¿Cuántos tienes? / ¿Cuál es? ».
3. **Au moins deux situations du chapitre 1 ont une réponse qui dépend de ce qui est dit.** Exemple avec Lina : elle dit selon un tirage qu'elle a **soif** ou qu'elle a **faim**, et ce qu'il faut commander change. Le tirage est enregistré dans la sauvegarde pour rester stable si on recharge. Il change les répliques, jamais la récompense ni la suite de l'histoire.
4. Les réponses écrites (`accepts`) suivent la même logique : elles acceptent tout ce qui est juste, et seulement ce qui est juste.

Critères de réussite :
- Un testeur qui **lit seulement les consignes en français** et choisit au hasard parmi des choix de même forme ne réussit pas mieux que le hasard.
- Un test automatique vérifie, pour chaque exercice et chaque étape à choix, que la consigne (`goal`) ne contient ni la bonne réponse ni sa traduction (`answer.t`, `answer.fr`).
- Les nouvelles répliques ont leurs voix, et les tests existants passent.

### C2. Une échelle d'aide à la place du seul bouton « Traduire »

**Fichiers concernés** : [main.js](main.js) (`translate()` et l'affichage des répliques), [practice.js](practice.js), [story.js](story.js) si besoin, [arrival.css](arrival.css).

Les marches, dans l'ordre :
1. **Réécouter** la réplique.
2. **Lire** le texte dans la langue apprise. Pour l'instant, il reste affiché d'office : les niveaux n'existent pas encore.
3. **Mot à mot** : toucher un mot pour voir son sens. Les gloses sont des données attachées à l'identifiant de la réplique (P8). On commence par **les répliques dont dépend l'histoire**, pas par toutes.
4. **Traduire** : la phrase entière en français, en dernier recours. Le bouton n'apparaît qu'après avoir réécouté ou consulté au moins un mot, ou après une erreur.

Critères de réussite :
- Personne n'est jamais bloqué : la traduction reste atteignable en deux gestes au plus.
- Le jeu **retient localement** la marche la plus haute utilisée pour chaque réplique : seulement l'identifiant de la réplique et le numéro de la marche, **jamais le texte saisi** (règle d'AGENTS.md). C'est la base de la mesure du niveau.
- Le mouvement réduit et le clavier marchent, avec `aria-pressed` et des libellés clairs.

### C3. Préparer le test avec de vrais joueurs (petit chantier technique)

Glady va faire jouer 5 personnes qui apprennent l'espagnol. Il faut :
- Une adresse qui marche depuis un téléphone (la démo déployée ou un lien local).
- Un **petit journal local de la partie**, que le joueur peut exporter s'il le veut (bouton dans le carnet, texte à copier). On y trouve les étapes atteintes, les dates d'ouverture, le nombre d'erreurs par étape et la marche d'aide la plus haute utilisée. **Aucune réponse brute, aucune donnée envoyée à un serveur.**

Critère de réussite : Glady peut savoir, pour chaque testeur, **s'il a rouvert le jeu le lendemain** et **où il a eu besoin de la traduction**.

---

## 4. Chantiers suivants (seulement après le test, quand Glady valide)

À ne **pas** commencer avant. Ils sont là pour que l'architecture actuelle ne les empêche pas.

- **C4. Pratiquer dans la vallée.** Les situations de « Mon espagnol » deviennent des scènes dans le monde : un client pressé au comptoir, un enfant qui demande son chemin, Alma qui parle trop vite. Le carnet devient un recueil de souvenirs rejouables.
- **C5. Le monde parle la langue.** Enseignes, affiches, lettres, menu du café, conversations entendues en passant. Chaque tournure apprise revient au moins trois fois dans des lieux différents (P6). Prévoir une donnée « où cette tournure réapparaît » pour pouvoir le vérifier par un test.
- **C6. La page « Ce que je sais dire ».** Dans le carnet, une liste de capacités vécues (« Saluer quelqu'un », « Commander de l'eau ») plutôt qu'un score. Chacune est rattachée au lieu où on l'a apprise et peut être rejouée.
- **C7. Deux façons de parler.** Une version simple seulement pour les répliques dont dépend l'histoire (P7). Le niveau se déduit d'abord de la marche d'aide utilisée (C2), puis d'un court positionnement à l'arrivée.
- **C8. La voix intérieure qui bascule.** Le narrateur et le carnet sont en français (la « voix intérieure »). Piste de Glady à creuser : qu'ils glissent peu à peu dans la langue apprise à mesure des progrès.
- **C9. Le micro.** Pour l'espagnol d'abord. On commence par « écoute, répète, compare avec la voix », sans note. Une reconnaissance vocale ne vient qu'ensuite.
- **C10. Une autre langue.** Seulement quand C1 à C6 tiennent en espagnol.

---

## 5. Points d'hygiène à garder en tête

- **Lisibilité du code** : `main.js` approche les 800 lignes, avec des noms d'une lettre. Quand un chantier touche une zone, en profiter pour **extraire un module nommé clairement** (par exemple l'échelle d'aide dans son propre fichier), sans tout réécrire d'un coup.
- **Tests** : chaque règle de ce brief qui peut se vérifier automatiquement (consigne sans réponse, mauvais choix de même forme, tournure qui revient trois fois, voix présentes) a son test.
- **Nom et dépôt** : le jeu deviendra un produit séparé de Capy, avec son propre nom et son propre dépôt. Ce n'est pas à faire maintenant, mais il ne faut pas ajouter de nouveaux liens vers la V1.

---

## 6. Ce qu'il ne faut pas faire

- Ajouter des exercices de type quiz dans des menus au lieu de scènes.
- Rendre la traduction plus immédiate ou plus visible qu'aujourd'hui.
- Punir une erreur de langue (pièces retirées, habitant vexé, porte fermée).
- Écrire trois versions de chaque scène pour gérer les niveaux.
- Laisser une IA générer des répliques au moment du jeu : tout le texte est écrit et relu à l'avance.
- Commencer le micro, une nouvelle langue ou le jeu à deux avant la fin du test de C3.
