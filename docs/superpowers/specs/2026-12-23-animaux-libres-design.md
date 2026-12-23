# Des animaux libres : conception

Demande de Glady, 23/12/2026 (approuvée le même jour).

## Pourquoi

L'animal doit avoir **sa propre vie**. Glady ne veut pas qu'on ait l'impression qu'il est « enfermé dans une case » ni qu'il attend qu'on le touche : il se balade, court après les papillons, joue, s'amuse, « comme un vrai ami ». Notre présence reste **indispensable** (le nourrir, le câliner, le soigner) et elle est **un plus**, mais elle ne l'empêche pas de faire ce qu'il veut.

Le but : en ouvrant l'app, on se dit « tiens, qu'est-ce qu'il fabrique ? ».

## Ce qui existe déjà

Il se balade en étapes, renifle, fait la sieste, joue seul avec ses jouets, part se promener au fond du décor. Ce qui manque :

- il ne court jamais pour le plaisir (seulement pour un jouet lancé ou un repas) ;
- il regarde à peine ce qui vit autour de lui (le papillon de la prairie, la plume du salon : un simple regard, `habitat.userData.interest`) ;
- il ne vient jamais vers nous de lui-même ;
- rien de ce qu'on fait avec lui ne change son entrain.

## Ce qu'on construit

### 1. De nouvelles envies (il les a tout seul)

Trois activités nouvelles, tirées comme les autres selon son humeur, son énergie et l'heure (`actionWeights` de `js/behavior.js`).

- **La chasse** (`hunt`). Il repère la petite chose qui vole dans son lieu, se tasse, remue l'arrière, bondit, la rate, court derrière, recommence 2 à 4 fois, puis la regarde s'envoler. Il ne l'attrape jamais. La proie de chaque lieu existe déjà :
  - prairie : le papillon ;
  - salon : la plume portée par le courant d'air ;
  - lagune : le papillon bleu (aujourd'hui au loin : il vient voleter près de la rive).
  La proie vole seule quand personne ne la chasse (comme aujourd'hui) et **s'écarte** quand l'animal bondit. De jour seulement (la nuit elle n'est pas là).
- **La course folle** (`zoom`). Bien nourri, câliné et reposé, il part à fond d'un bout à l'autre de son lieu, 3 à 5 traversées, en dérapant dans les virages, puis s'arrête essoufflé et s'assoit. Elle coûte beaucoup d'énergie : il n'en fait pas deux de suite.
- **Flâner** (`explore`). De petits moments à lui : se rouler sur le dos, suivre les oiseaux du regard, s'étirer longuement. Uniquement des gestes que le squelette sait déjà faire (pas de nouvelle animation de pattes dans cette première version).

### 2. Il vient vers nous de lui-même

Seulement son propre animal (jamais chez un inconnu, dans Espionner).

- **Le bonjour** (`greet`). À l'ouverture de l'app, s'il ne dort pas : il accourt devant nous, fait un petit saut, sa bulle et sa voix de bonjour. S'il a faim ou se sent délaissé : il vient au pas et montre ce qui ne va pas (gamelle, larme). Pas quand on revient d'un autre écran moins de 5 minutes après (il reprend ce qu'il faisait, comme aujourd'hui).
- **L'invitation** (`offer`). Heureux, avec un jouet qui se lance : il va le chercher, le pose devant nous, s'assoit et nous regarde (bulle « ! »). On le lance : la partie habituelle. On ne fait rien pendant 8 s : « pfff », et il part jouer avec, tout seul. C'est le cœur de la demande : on est un plus, pas une condition.

### 3. Notre présence donne de l'entrain

Une caresse, un jouet lancé ou un repas lui donnent de l'**entrain** pendant 3 minutes : il chasse, court et joue plus souvent. Gardé en mémoire sur l'appareil seulement, rien côté serveur.

### Quand il n'a pas le cœur à ça

- **Malade, affamé ou délaissé** : aucune de ces envies (c'est là qu'on est indispensable). Les règles du serveur ne changent pas.
- **Fatigué** : ni chasse ni course ; **la nuit** : il dort, comme aujourd'hui.
- **Jamais pendant** une urgence, une farce, un repas, une caresse, Aménager, le soin, une promenade au fond du décor, un coup de folie.
- **Un toucher l'interrompt toujours** : il s'arrête et se tourne vers nous, comme aujourd'hui.
- **Mouvements réduits** : rien de tout ça.
- **Chez l'autre (Espionner)** : on le voit chasser, courir et flâner (il vit sa vie), mais ni bonjour ni invitation.

## Ce qu'on ne fait pas

- Pas de nouveau lieu, pas d'animal qui quitte vraiment l'écran vers ailleurs : Glady a gardé les lieux actuels.
- Rien côté serveur, aucune migration, aucune jauge changée.
- Pas de nouveau modèle 3D ni de nouveau son : les proies et les bruitages existants.
- Pas de synchronisation entre deux téléphones (chacun voit sa propre version, comme pour le reste de sa vie).
- Les duels, la vitrine et la moquerie ne changent pas.

Échec, même si ça marche : un animal qui s'agite sans arrêt (il doit aussi se poser), qui traverse un meuble en courant, ou qu'on n'arrive plus à caresser parce qu'il file tout le temps.

## Les façons de le construire

1. **De nouvelles activités dans sa vie actuelle** (choisie). Chasse, course et flânerie s'ajoutent à la liste de ce qu'il peut décider de faire, avec les mêmes règles d'humeur, la même carte des endroits praticables et les mêmes collisions. Il se déplace vraiment : ce qu'il fait compte pour son énergie et sa place.
2. Des scènes jouées à part, comme les coups de folie. Écarté : là, l'animal garde sa vraie place et la mise en scène est posée par-dessus ; ici il doit vraiment traverser son lieu et contourner les meubles.
3. Un monde plus grand, plusieurs lieux. Écarté par Glady : les lieux actuels lui conviennent, c'est la façon de vivre qui était trop sage.

## Contraintes

- La logique (poids des envies, entrain, trajet de la course, vol de la proie, conditions du bonjour et de l'invitation) est **pure et testée** dans `js/behavior.js` ou un module à côté (`node --test tests/*.mjs`) ; `js/animals.js` ne fait que la jouer.
- Toute course passe par `headFor` / `findRoute` et les collisions (`js/collisions.js`) : rien ne se traverse.
- Aucun matériau nouveau ajouté à la scène après son apparition (règle de fluidité) : les proies sont déjà dans les lieux.
- L'instantané de mémoire (`MEMORY`) ne reprend pas ces activités : au retour, il est simplement là où il était.
- Un coup de folie ne démarre pas pendant une chasse, une course ou une invitation (`libreDeRire`).

## Fréquences (réglables)

Heureux et reposé, environ une envie nouvelle par minute, mêlée à ses balades, ses jeux et ses pauses. Humeur moyenne : deux fois moins, presque pas de course. Avec de l'entrain : chasse, course et jeu × 1,6.

## Vérifier

- Tests de la logique pure.
- Aperçu sans compte `design/apercu-lieux.html` : commande de console `scenes.big.envie('hunt' | 'zoom' | 'explore' | 'greet' | 'offer')` ; dans l'app en dev, `__scene.envie(…)`.
- À l'écran, connecté avec les comptes de test, dans les trois lieux, de jour et de nuit, sous Chromium et WebKit, iPhone SE compris.

## Laissé à qui construit

Les durées exactes, la forme du vol de la proie, le dérapage, les bulles choisies, le recul de la caméra pendant la course.
