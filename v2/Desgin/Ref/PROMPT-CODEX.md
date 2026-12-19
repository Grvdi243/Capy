# Prompt pour Codex : refaire le rendu de la vallée en vraie 3D

> Copie tout ce qui suit dans Codex, depuis la racine du dépôt, sur la branche `capy-v2`.
> Ce prompt **remplace** la version précédente. Elle imposait de tout construire en code avec des primitives et interdisait les modèles 3D : c'était une erreur, et c'est la cause du résultat actuel.

---

Tu travailles sur **Capy V2**, dans `v2/`. Lis d'abord `v2/AGENTS.md`, `v2/VISION.md` et `v2/BRIEF-CODEUR.md`. Leurs règles techniques restent valables : tout reste dans `v2/`, aucune modification de la V1, et les tests passent. **Seule exception** : la règle « pas de nouveau GLB » de l'ancien prompt est **levée**.

## 0. La mission, en une phrase

**Le jeu doit ressembler aux planches de `v2/Desgin/concepts/` : même rendu de film d'animation 3D, mêmes visages, mêmes matières, même lumière.** Pas « inspiré de » : **reconnaissable au premier coup d'œil**, sur les personnages, les créatures, les bâtiments, les chemins et la végétation. Tu travailles sur **tout le jeu**, pas sur un seul élément.

## 1. Ce qui ne va pas aujourd'hui

Compare toi-même `v2/apercu-creatures.html` (onglets Voyageurs, Habitants, Compagnons, Faune) aux planches `01` à `05`. Glady a relevé ces écarts, et il a raison :

- **Personnages** :
  - **un seul gabarit pour tous** : même hauteur, même corps carré, mêmes bras collés au corps, mêmes mains en moufle, même visage. Sur les planches, on reconnaît chacun à sa silhouette seule (Merveille fine dans sa robe longue, Junior trapu et rieur, Alma posée, Lina vive) ;
  - **visages vides** : ni sourcils expressifs, ni joues roses, ni nez modelé, ni vrai sourire ;
  - **cheveux en boules d'argile empilées**, comme un casque, au lieu de mèches, de tresses, d'un chignon ou de boucles ;
  - **détails mal traduits** : la farine de Junior ressemble à des taches de rousseur, le foulard noué de Merveille est devenu un bandeau ;
  - **poses figées**, bras le long du corps, alors que les planches montrent des gestes (le panier tenu à deux mains, le cerf-volant sous le bras) ;
  - **aucune matière** : ni tissu tissé, ni maille, ni cuir, seulement des aplats avec un grain.
- **Créatures** : il manque la **fourrure douce**. Les ailes de la loutre sont des triangles plats au lieu d'être translucides et lumineuses. Les fleurs du faon ne brillent pas. Le capybara est une masse sans forme au lieu d'un animal endormi et paisible.
- **Partout** : la **lumière est plate**, éclairée de face, sans ombres douces, sans lumière de contour et sans tone mapping. C'est ce qui donne l'aspect « plastique ».

**La cause** : tout est construit avec des sphères, des cylindres et des boîtes écrits en code, et coloré en aplats. Ces briques ne permettent pas de sculpter un visage, une mèche, un pli de tissu ou une fourrure. **N'essaie pas d'améliorer cette méthode : remplace-la.**

## 2. La nouvelle méthode

Le jeu reste dans le navigateur, avec **Three.js 0.170**. Ce qui change, c'est **d'où viennent les objets** : de **vrais modèles 3D texturés (GLB)**, fabriqués et préparés dans **Blender 4.5**, installé sur le PC (`C:/Program Files/Blender Foundation/Blender 4.5/`, utilisable sans interface avec `blender -b --factory-startup -P script.py`).

### 2.1 Personnages et créatures : modèles tirés directement des planches

C'est la seule façon d'avoir **les mêmes textures** que les planches : on transforme l'image en modèle 3D, et la texture vient de l'image elle-même.

1. **Découpe** chaque personnage et chaque créature de sa planche : **un seul sujet par image**, vu de face, sur fond uni, sans le reste de la planche. Les planches `02` et `03` montrent aussi le dos : découpe aussi la vue de dos, elle sert à la génération multi-vues. Enregistre les découpes dans `v2/Desgin/decoupes/<nom>-face.png` (et `-dos.png`) avec un script Node ou Python. `sharp` est déjà installé ; la V1 l'a fait dans `tools/deco_decoupes.mjs`.
2. **Génération image → 3D** : elle se fait avec Higgsfield (Meshy v7 pour les humains, avec squelette ; Hunyuan multi-vues quand on a la face et le dos). **Tu n'as pas accès à ce service et ça coûte des crédits** : ne l'appelle pas et n'invente pas de modèle. Écris la liste à générer dans `v2/Desgin/decoupes/A-GENERER.md` (fichier, sujet, humain ou créature, squelette oui ou non, budget de triangles). Glady la fera générer par Claude, puis les GLB bruts arriveront dans `v2/Desgin/glb-bruts/`, hors Git, comme `design/*/glb-originaux/` pour la V1. **Pendant ce temps, avance sur les étapes qui ne dépendent pas des GLB** (sections 2.2, 2.3 et 4).
3. **Préparation dans Blender**, par un script relançable `v2/tools/preparer_modele.py`, pour chaque GLB brut :
   - mise à l'échelle à la **taille exacte du personnage actuel** (hauteur, empreinte au sol), pour que caméra, collisions et dialogues ne bougent pas ;
   - origine aux pieds, face tournée vers −Z comme aujourd'hui ;
   - nettoyage (sommets en double, faces cachées) ;
   - réduction du maillage : environ **10 000 triangles** par personnage, **6 000** par créature ;
   - texture ramenée à **1024 px** ;
   - **squelette et animations** :
     - **humains** : `idle` (respiration), `walk`, `run`, `talk` (gestes de la parole), `wave`. Garde le squelette fourni par la génération s'il est propre ; sinon fais un squelette Blender avec poids automatiques ;
     - **créatures** : `idle`, `walk` et une animation propre à chacune (le faon qui gambade, la loutre qui plane, la chouette-chat qui tourne la tête, la tortue qui avance lentement, les oiseaux qui s'envolent, le capybara qui respire en dormant). Pour les quadrupèdes, tu peux t'inspirer du squelette de la V1, `js/rig.js` à la racine, en lecture seule ;
   - export GLB dans `v2/public/modeles/<nom>.glb`.
4. **Allègement** : adapte `tools/optimize_models.mjs` de la V1 (`@gltf-transform/core`, `@gltf-transform/functions` et `sharp` sont déjà dans `package.json`) en un script `v2/tools/alleger_modeles.mjs`, sans modifier celui de la V1.
5. **Dans le jeu** : `traveler.js`, `actors.js`, `creatures.js` et `faune.js` chargent ces GLB au lieu de construire des primitives, et jouent les animations avec `AnimationMixer`. **Garde exactement leurs interfaces publiques** (fonctions exportées, `root`, `pose`, positions, tailles, mouvement réduit, bouche et geste pendant la parole) pour que le reste du jeu ne voie pas la différence. Tant qu'un GLB manque, l'ancienne version en primitives sert de repli : le jeu ne casse jamais.

### 2.2 Bâtiments, ponts, décor et végétation : modélisés dans Blender, lumière cuite

C'est la technique de **bruno-simon.com** : la lumière est calculée une fois dans Blender, puis « cuite » dans la texture. Le téléphone n'a plus rien à calculer et le rendu ressemble à un film.

1. **Un script Blender par famille**, relançable, dans `v2/tools/` : `batiments.py`, `ponts.py`, `vegetation.py`, `chemins.py`, `objets.py`. Ce ne sont plus des primitives collées : **vraie modélisation** (biseaux, subdivision, toits en tuiles ou en chaume avec du relief, colombages en saillie, planches de bois séparées, pierres irrégulières, tissu des stores avec un léger creux).
2. **Matières dans Blender** avec des nœuds de shader procéduraux : grain du bois, joints des pierres, tuiles, crépi, rayures des stores, herbe. Couleurs tirées de la planche correspondante (pipette sur `06`, `07`, `08`, `09`, `10`) et rassemblées dans `v2/palette.js` et dans un fichier commun aux scripts Blender.
3. **Cuisson avec Cycles** : lumière chaude de fin d'après-midi, ciel doux, **occlusion ambiante** et lumière qui rebondit, cuites dans une texture par objet (ou un atlas par famille), avec les UV dépliées par le script. Dans le jeu, ces objets utilisent un matériau qui affiche la texture telle quelle, sans recalculer la lumière.
4. **Respecte les données du jeu** : dimensions de base (12 × 9,6 m, plateau de 11 m), `door`, `forecourt`, `porchCorners`, `solidSites`, positions et orientations de `valley.js`. Chaque modèle a une **boîte cible** lue dans ces données, et un test vérifie que le GLB tient dedans.
5. **Remplace l'existant pièce par pièce** : `architecture.js`, `world.js`, `square.js`, `sentiers.js`, `bosquets.js`, `marche.js` et `interiors.js` chargent les GLB cuits. Les collisions restent calculées comme aujourd'hui. Reprends `marche.glb` avec la même méthode, cuisson comprise.

### 2.3 Lumière en temps réel (pour ce qui bouge)

Les personnages et les créatures ne sont pas cuits. Fais-les baigner dans la même lumière que le décor cuit :

- tone mapping filmique (`ACESFilmicToneMapping` ou `AgXToneMapping`) et espace de couleur de sortie sRGB ;
- un environnement doux pour l'éclairage d'ambiance (`RoomEnvironment` passé par `PMREMGenerator`, ou une petite image d'environnement chaude) ;
- un soleil doré, une seule ombre portée douce, et une **lumière de contour** chaude venant de l'arrière.

**Vérifie chaque nom de classe et chaque option dans la documentation de Three.js 0.170 avant de l'utiliser.** N'invente rien.

## 3. Tout ce qu'il faut refaire

| Élément | Planche | Méthode | Remplace |
|---|---|---|---|
| Néo, Iris, Yara, Malo | `01` | image → 3D, squelette, animations | `traveler.js` |
| Merveille, Junior | `02` (face + dos) | image → 3D multi-vues, squelette, animations | `actors.js`, `habitants.js` |
| Alma, Lina | `03` (face + dos) | image → 3D multi-vues, squelette, animations | `actors.js`, `habitants.js` |
| Faon moussu, loutre planeuse, chouette-chat | `04` | image → 3D, squelette, animations | `creatures.js` |
| Tortue-jardin, oiseaux-lettres, capybara à mare | `05` | image → 3D, animations | `faune.js` |
| Verger, treille, halles | `06` | Blender + cuisson | `architecture.js`, `marche.js` |
| Bruyères, terrasses, beffroi | `07` | Blender + cuisson | `architecture.js` |
| Pont à fanions, pont à lanternes, source, place des Cerfs-Volants | `08` | Blender + cuisson | `world.js`, `square.js` |
| Chemins, marches, berges, clôtures, poteaux, bancs, lampadaires | `09` | Blender + cuisson (kit modulaire) | `sentiers.js`, `world.js` |
| Arbres, pins, glycine, bruyère, roseaux, fleurs, rochers, champignons, objets de quête | `10` | Blender + cuisson, instanciés | `bosquets.js`, `world.js`, `traveler.js` (panier, gourde) |
| Intérieurs des six lieux | `06` et `07` | Blender + cuisson | `interiors.js` |
| Ambiance d'ensemble, écran de jeu | `00`, `11` | lumière, tone mapping, brume, lucioles | `lumiere.js`, `game.js` |

Les couleurs de peau, de cheveux et de vêtements de `characters.js` et `actors.js` **passent avant les planches** quand elles diffèrent (Junior a la peau brune dans le jeu). Dans ce cas, corrige la texture dans Blender, ou fais retoucher l'image avant la génération.

## 4. Contraintes

- **Poids** : au plus **12 Mo** de modèles en tout, textures comprises, et **chargement progressif** : d'abord ce qui est autour du joueur et le personnage choisi, le reste ensuite. Un écran de chargement aux couleurs du jeu, jamais d'écran blanc.
- **Fluidité** sur un téléphone moyen en paysage : objets répétés instanciés, une seule ombre portée, rapport de pixels plafonné comme aujourd'hui, pas de post-traitement lourd. Note `renderer.info.render.calls` et le nombre de triangles avant et après chaque étape.
- **Données de jeu intouchables** : coordonnées, identifiants, `solidSites`, `atDoor`, étapes de quête, sauvegardes `capy.v2.*`, voix.
- **Mouvement réduit** : toutes les animations décoratives s'arrêtent. Les personnages restent en pose `idle` immobile.
- **Pas de service externe au moment du jeu** : tout est livré avec le jeu dans `v2/public/`.
- Les GLB bruts et les `.blend` de travail lourds restent **hors Git** (ajoute-les à `.gitignore`). Seuls les scripts et les GLB allégés sont suivis.

## 5. Ordre de travail

Une étape = un commit. Après chacune :
1. lance `node --test v2/*.test.mjs` et `npm test` ;
2. compile avec `npm run build -- --config v2/vite.config.js` ;
3. **fais une planche de comparaison** : la capture du jeu à côté de la planche de référence, **au même angle**, enregistrée dans `v2/Desgin/comparaisons/<étape>.jpg` ;
4. montre-la à Glady et attends son accord.

1. **Lumière et tone mapping** (section 2.3), appliqués à l'existant. C'est le gain le plus rapide.
2. **Découpes et liste à générer** (section 2.1, points 1 et 2). Glady lance la génération en parallèle.
3. **Bâtiments et ponts** cuits dans Blender (`06`, `07`, `08`).
4. **Chemins, végétation et objets** cuits (`09`, `10`).
5. **Personnages et créatures** à partir des GLB générés : préparation, squelette, animations, branchement dans le jeu.
6. **Intérieurs** cuits.
7. **Poids, chargement progressif et passe finale** sur téléphone.

## 6. Critère de réussite

Une étape n'est **terminée** que si, sur la planche de comparaison :
- **chaque personnage se reconnaît à sa seule silhouette**, sans couleur ;
- les visages ont **les mêmes expressions** que sur la planche ;
- **les matières se lisent** : bois, pierre, tuile, tissu, maille, fourrure ;
- la lumière est **chaude, douce, avec des ombres de contact** ;
- quelqu'un qui n'a jamais vu le projet dirait que la capture et la planche **viennent du même jeu**.

Sinon, recommence l'étape. Ne déclare jamais une étape terminée sans la planche de comparaison.

## 7. À ne pas faire

- Revenir aux sphères, cylindres et boîtes pour les personnages, les créatures ou les bâtiments.
- Recopier un personnage, une créature ou un décor d'un jeu ou d'un film existant : les planches de Capy sont la seule référence.
- Appeler un service de génération payant, ou écrire un faux GLB pour « tenir la place ».
- Changer l'histoire, les dialogues, les leçons, les règles ou les sauvegardes.
- Tout remplacer d'un coup : l'ancienne version reste le repli tant que la nouvelle n'est pas validée.
- Oublier de mettre à jour `v2/AGENTS.md` : nouveaux scripts Blender, dossiers `modeles/`, `decoupes/`, `glb-bruts/`, `comparaisons/`, et la méthode de cuisson.
