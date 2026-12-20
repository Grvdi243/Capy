# Capy V2 : le jeu

> Document de référence unique sur **ce qu'on construit**. Décidé avec Glady le 20/12/2026 (refonte complète). Tout ce qui le contredit dans `archive/` est caduc.
> **Comment** on le construit : [`../AGENTS.md`](../AGENTS.md). **Dans quel ordre** : [`TACHES.md`](TACHES.md).

## 1. En une phrase

**Un jeu d'aventure 3D tous publics où la langue que tu apprends est la clé qui ouvre le monde.** Tu arrives dans une vallée où tout le monde parle espagnol (d'autres langues viendront). Plus tu comprends, plus la vallée s'ouvre : des passages, des secrets, des histoires.

Le modèle de ton, c'est un grand jeu d'aventure qu'enfants et adultes aiment autant : un monde pris au sérieux, du mystère, un peu de mélancolie, de l'humour, et jamais de condescendance. **On s'inspire de l'esprit du genre, sans copier aucun jeu existant** (ni ses noms, ni ses personnages, ni son style).

## 2. Ce qui fait revenir le joueur

Chacun revient pour sa propre raison, et elle peut changer d'un jour à l'autre :

1. **Savoir la suite** : ce qui arrive aux habitants, à la cloche, à l'auteur de l'annonce.
2. **Résoudre un mystère** : un indice à vérifier, quelqu'un qui ment peut-être.
3. **Sentir qu'il progresse** : « hier je ne comprenais pas Junior, aujourd'hui oui ».
4. **Retrouver sa vie là-bas** : sa maison, son compagnon, des voisins qui le reconnaissent. *Hors prologue, viendra plus tard.*

## 3. La boucle de jeu

> **J'écoute → je comprends → ça ouvre quelque chose (un passage, un secret, une suite) → je vois ce que je sais dire maintenant.**

La langue joue le rôle des objets dans un jeu d'aventure classique. Il n'y a pas de grappin qui ouvre une falaise : **comprendre où le gardien a vu la clé** te mène à la clé. **Le monde se débloque par la compréhension, jamais par un score.**

## 4. Les règles de jeu (non négociables)

| # | Règle | Ce que ça veut dire concrètement |
|---|---|---|
| R1 | **Comprendre = avancer** | La bonne action dépend de ce qui vient d'être dit dans la langue apprise. Une consigne dans la langue du joueur ne donne jamais la réponse. |
| R2 | **Les mauvais choix se ressemblent** | Même structure, même longueur, même champ de sens. Seul le sens les départage. Repérer un mot ne suffit pas. |
| R3 | **Une erreur n'est jamais punie** | Ni pièce retirée, ni habitant vexé, ni porte fermée. L'habitant reformule, montre du doigt ou fait un geste, et on réessaie. Seuls les **choix volontaires** (refuser, mentir, promettre) ont des conséquences. |
| R4 | **L'échelle d'aide** | Dans cet ordre : ① faire répéter ② faire ralentir (*proposition en attente de validation par Glady* : ces deux marches seraient des phrases que le joueur dit lui-même, dans la langue apprise, par exemple « ¿Puede repetir? » et « Más despacio, por favor ») ③ lire le texte dans la langue apprise ④ toucher un mot pour voir son sens ⑤ traduire la phrase dans la langue du joueur. Chaque marche est gratuite et personne n'est jamais bloqué. Le jeu retient localement la marche la plus haute utilisée par réplique : c'est la mesure du niveau, sans examen. |
| R5 | **Le monde guide, pas le menu** | Pas de quiz dans un menu, pas de flèche de quête permanente. Les habitants, les enseignes et la géographie orientent le joueur. |
| R6 | **Chaque tournure revient** | Une tournure apprise revient au moins 3 fois, dans des lieux différents : entendue, utilisée, retrouvée. C'est la révision espacée, cachée dans l'histoire. |
| R7 | **Tout le texte est écrit à l'avance** | Aucune réplique n'est générée par une IA pendant le jeu. Tout est écrit, relu et doublé avant d'entrer dans le jeu. |
| R8 | **Le jeu est indépendant de la langue** | Les décisions de jeu passent par des **identifiants** de répliques, jamais par les mots affichés. Ajouter une langue, c'est ajouter des fichiers de contenu, sans toucher au code. |

### Plusieurs langues à apprendre (décidé le 20/12/2026)

Le jeu proposera plusieurs langues à apprendre (espagnol d'abord, puis d'autres, dont le lingala) et, plus tard, plusieurs langues d'interface (français d'abord).

- **Une langue apprise de plus, c'est une adaptation, pas une traduction.** Le **squelette** est commun : scènes, lieux, objets, choix qui débloquent, mémoire des habitants. Chaque langue apprise a **son propre script**, qui peut adapter les détails liés à la langue (jeux de mots, salutations, proverbe du beffroi, prénoms, faux amis). L'histoire et ses émotions restent les mêmes.
- **Trois sortes de fichiers, toujours séparés** : la logique (le squelette), le texte de la langue apprise (`contenu/<langue>/`), le texte dans la langue du joueur (traductions, gloses, voix intérieure, interface : `contenu/<langue>/<langue du joueur>/`).
- **Chaque langue apprise est relue par un locuteur natif** avant d'entrer dans le jeu. C'est le vrai coût d'une nouvelle langue.
- Repoussé à l'arrivée de la deuxième langue (ne pas le construire avant) : les variantes d'épreuves, le genre grammatical du joueur, les prénoms qui changent selon la langue, l'écriture de droite à gauche.

Les répliques espagnoles s'écrivent en espagnol d'Amérique latine (« ustedes », pas de « vosotros »).

## 5. Direction artistique

**Références officielles** (à ouvrir avant tout travail visuel) :
- [`ref/da/01-pont-crepuscule.jpg`](../ref/da/01-pont-crepuscule.jpg) : l'arrivée au pont.
- [`ref/da/02-beffroi-nuit.jpg`](../ref/da/02-beffroi-nuit.jpg) : la vallée vue du beffroi, de nuit.
- `ref/da/pistes/` : les trois pistes explorées avant ce choix, pour mémoire. **Ce ne sont pas des références.**

**Style : peint et élancé.**
- Personnages aux **proportions adultes** (tête de taille normale, silhouettes lisibles). **Jamais** de figurines chibi, de grosse tête sur petit corps ou de joues roses de dessin pour enfants.
- Décors aux textures **peintes à la main**, éclairage en aplats doux (cel-shading léger), de grands paysages qui donnent envie d'aller voir.
- **Lisible sur un téléphone en paysage** : silhouettes nettes, contrastes francs.

**Palette :**

| Rôle | Couleurs |
|---|---|
| Terre et pierre | ocre rouge des falaises, chaux blanche, pierre grise et bleutée |
| Ciel (selon l'heure) | crépuscule corail, magenta, violet · nuit bleu nuit, pétrole · jour cobalt (chapitres suivants) |
| Vie et tissus | safran, jade, touches de framboise |
| Lumière | ambre des lanternes, turquoise de l'eau, brume argentée |

**Interdit** : crème, beige, brun et vert forêt comme couleurs dominantes. C'est la palette réflexe des IA, et Glady la refuse, y compris pour l'interface.

**Architecture de la vallée** : un village accroché à des falaises d'ocre rouge, des maisons blanchies à la chaux à toits plats, des balcons de bois, des auvents safran, des fanions safran et jade, un beffroi de pierre, des ponts de pierre en arche au-dessus d'une gorge turquoise.

## 6. Le prologue : « Une oreille attentive » (~20 minutes)

C'est le premier contenu jouable, celui qu'on fera tester à de vraies personnes. Il se suffit à lui-même.

### L'accroche
Le joueur a répondu à une annonce trouvée dans un vieux journal : *« Cherche une oreille attentive pour recueillir les histoires de la vallée. Maison fournie. »* Une lettre lui a donné rendez-vous au pont. **Personne au village n'admet avoir écrit l'annonce.** La cloche du beffroi ne sonne plus depuis des années. Ce sont les deux fils du mystère.

### Les personnages du prologue
| Qui | Rôle | En une ligne |
|---|---|---|
| **Le joueur** | personnage unique, sans choix d'avatar dans le prologue | Un voyageur ou une voyageuse avec un sac à dos, l'« oreille attentive ». |
| **Ilario**, le gardien du pont | porte n°1 | Grand, sec, très vieux, une lanterne à la main. Il garde le pont la nuit. Méfiant au premier abord, puis tendre. Il ne parle qu'espagnol, lentement. |
| **Merveille** | cœur du hameau | Tient la Treille, une cuisine ouverte sous les glycines. Chaleureuse, directe, elle cache pourquoi elle est restée dans la vallée. |
| **Junior** | porte n°2 | Tient les halles. Drôle et distrait, il a de la farine partout. Il sait quelque chose sur la cloche. |

### Le déroulé

**1. Le pont, au crépuscule (porte n°1, ~4 min).** Ilario barre le pont. Il demande qui tu es et ce que tu viens faire. Le joueur doit comprendre la question pour répondre : saluer, dire son prénom, montrer la lettre. S'il ne comprend pas, Ilario répète plus lentement et montre la lettre du doigt. *Le joueur apprend : saluer, se présenter, faire répéter, faire ralentir.*

**2. Le hameau, en exploration libre (~6 min).** Le joueur rencontre Merveille à la Treille et Junior aux halles. Il entend des conversations en passant, lit des enseignes, trouve une affiche déchirée sur la porte du beffroi (qui est fermée à clé). Chacun lui donne un bout d'histoire sur la cloche, et personne ne lui dit tout. *Le joueur retrouve les salutations (R6) et découvre de nouveaux mots en contexte.*

**3. La clé (porte n°2, ~6 min).** Junior dit en espagnol où il a vu la clé du beffroi pour la dernière fois, par exemple *« debajo del puente, al lado de la barca azul »*. **Seul celui qui a compris sait où chercher.** Plusieurs endroits plausibles existent (une barque rouge, une barque bleue, sous le pont, derrière la fontaine). Si le joueur fouille au mauvais endroit, il ne trouve rien, sans message d'échec. Il peut retourner voir Junior, réécouter, et Junior finit par montrer la direction du doigt. *Le joueur apprend : où sont les choses (sous, à côté de, derrière) et les couleurs.*

**4. Le beffroi (le moment « waouh », ~4 min).** Le joueur monte et fait sonner la cloche. Tout le village se retourne. **Pour la première fois, la vallée entière s'ouvre à la vue** (voir `ref/da/02-beffroi-nuit.jpg`) : d'autres ponts, des aqueducs, des terres encore inaccessibles. Sous la cloche, il trouve une lettre de la même écriture que l'annonce. Elle donne une piste vers le chapitre 1 : **c'est la raison de revenir.**

**5. Fin : le carnet.** La page **« Ce que je sais dire maintenant »** s'ouvre, avec 5 à 6 phrases vécues. Chacune est rattachée au lieu où elle a été apprise, et on peut la réécouter.

### Ce qui n'est PAS dans le prologue
Maison, besoins (manger, dormir), compagnon, pièces et boutique, choix d'avatar, école ou leçons séparées, jeu à deux, micro, autres langues. **Ils sont prévus pour plus tard. Ne pas les commencer.**

## 7. Plateforme et technique (résumé)

- **Moteur : Godot 4 (GDScript).** Choisi le 20/12/2026 plutôt que Three.js, parce qu'un vrai moteur fournit la caméra, la physique, l'animation et le son spatial, au lieu de les recoder à la main. Ce choix a été challengé par une critique indépendante.
- **Cible** : téléphone en paysage. Démo web d'abord (export web sans threads, le réglage par défaut depuis Godot 4.3), app installée (iOS, Android) ensuite. Si le web ne tient pas sur Safari iPhone, on vise directement l'app installée **sans revenir à Three.js**.
- **Règle d'or** : **Blender construit le monde, Godot gère le jeu.** Le détail est dans `AGENTS.md`.

## 8. Questions encore ouvertes (à trancher par Glady, pas par Codex)

- Le nom définitif du jeu (« Capy V2 » est provisoire).
- Le modèle économique (gratuit, freemium, achat unique).
- Le contenu du chapitre 1 après le prologue.
