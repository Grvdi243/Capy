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

### Les ressources prêtes pour toi

| Dossier | Contenu |
|---|---|
| `v2/Desgin/concepts/` | les 12 planches de référence (section 3) |
| `v2/Desgin/decoupes/` | **un sujet par image**, sur fond uni : les 8 personnages (face, et dos pour les habitants), les 6 créatures (`faon`, `loutre`, `chouette-chat`, `tortue`, `oiseaux-lettres`, `capybara-mare`), les 6 bâtiments (`verger`, `treille`, `halles`, `bruyeres`, `terrasses`, `beffroi`), les ponts, la source et la place (`pont-fanions`, `pont-lanternes`, `source`, `place-cerfs-volants`). Le kit de chemins (`09`) et la végétation (`10`) restent en planches entières : découpe ce dont tu as besoin. |
| `v2/Desgin/textures/` | **24 textures raccordables de 1024 px** dans le style des planches (bois, tuiles, chaume, crépi, pierre, pavés, chemin, herbe, eau, écorce, feuillage, stores, mosaïque, mousse, osier, lin, laine, tricot, toile, cuir, motif du foulard, fourrure). **Lis `v2/Desgin/textures/README.md`** : quelle texture pour quoi, à quelle taille réelle, et comment la brancher dans un matériau Blender par script. |
| `v2/Desgin/glb-bruts/merveille-meshy.glb` | le niveau de fidélité à atteindre pour un personnage (hors Git, sur ce PC) |

**Décision de Glady : c'est toi qui fais tout le jeu dans Blender** : les 8 personnages, les 6 créatures et le village entier (bâtiments, ponts, place, source, chemins, végétation, objets, intérieurs). Aucune génération payante d'image ni de 3D.

### 2.1 Personnages et créatures : modélisés par toi dans Blender, textures projetées depuis les planches

**Ce qui est déjà prêt** :
- les découpes des personnages, dans `v2/Desgin/decoupes/` : un personnage par image, sur fond uni. Face pour Néo, Iris, Yara et Malo ; face et dos pour Merveille, Junior, Alma et Lina. les six créatures sont aussi découpées dans ce dossier ;
- un modèle de Merveille généré pendant un essai : `v2/Desgin/glb-bruts/merveille-meshy.glb`, hors Git, sur ce PC. Ouvre-le dans Blender pour voir le niveau attendu (proportions, volumes, fidélité de la texture). **C'est la barre à atteindre, pas un fichier à livrer.**
- La fiche `v2/Desgin/decoupes/A-GENERER.md` résume l'essai.

**Ordre** : Néo, Iris, Yara, Malo, Merveille, Junior, Alma, Lina, puis les compagnons (faon, loutre, chouette-chat) et la faune (tortue, oiseaux-lettres, capybara).

Pour chaque personnage ou créature, un script relançable `v2/tools/personnages/<nom>.py` (ou `v2/tools/creatures/<nom>.py`) qui s'appuie sur un module commun `v2/tools/personnages/commun.py` :

1. **Images de référence** : charge la découpe de face (et de dos) comme fond de caméra orthographique de face (et de dos), à l'échelle de la hauteur du personnage dans le jeu.
2. **Proportions mesurées sur la découpe**, pas devinées : rapport tête / corps, largeur des épaules, longueur des bras et des jambes, volume de la robe ou de la salopette. **Chaque personnage a sa propre silhouette** : plus jamais un gabarit commun dont seules les couleurs changent.
3. **Modélisation** :
   - corps, tête et vêtements en maillages séparés, lissés (subdivision), avec de vrais volumes : manches bouffantes, plis de la jupe, revers du manteau, poches, bottes ;
   - **cheveux** : mèches, tresses, chignon ou boucles, modelés en volumes qui suivent la silhouette de la planche, jamais des sphères empilées ;
   - **accessoires** en objets séparés : lunettes de Néo et d'Alma, crayon d'Iris, cape et boussole de Yara, chapeau à plume de Malo, foulard noué et créoles de Merveille, tablier de Junior, broche et montre d'Alma, rubans et ceinture à outils de Lina ;
   - les objets tenus en main (panier de Merveille, caisse de pommes de Junior, ardoise d'Alma, cerf-volant de Lina) sont des objets séparés, accrochés à l'os de la main.
4. **Textures : projection des planches** (c'est ce qui donne « les mêmes textures »). Pour les zones sans détail propre (côtés, dessous des manches, dos des créatures), utilise les textures de tissu, de cuir et de fourrure de `v2/Desgin/textures/`, teintées à la couleur voisine. Projette la découpe de face depuis la caméra de face, et celle de dos depuis la caméra de dos, sur le modèle déplié en UV, puis **cuis le résultat dans une texture 1024 px** avec Cycles. Les côtés, que la planche ne montre pas, reçoivent la couleur du tissu voisin. **Le visage vient de la planche** : yeux, sourcils, joues roses, sourire. Ne les redessine pas en géométrie.
5. **Contrôle automatique de la silhouette** : rends le modèle en vue orthographique de face (et de dos) sur fond uni, puis compare son masque à celui de la découpe. Le recouvrement (intersection sur union) doit atteindre **au moins 0,9**. Écris ce contrôle dans le script et refuse l'export s'il échoue.
6. **Squelette et animations** par script : un squelette Blender (bassin, colonne, cou, tête, épaules, bras, avant-bras, mains, cuisses, jambes, pieds), avec poids automatiques corrigés là où ça plie mal, puis les animations `idle` (respiration), `walk`, `run`, `talk` (gestes de la parole, bouche) et `wave`. Les vêtements et les cheveux suivent sans traverser le corps.
7. **Contraintes de jeu** : la taille exacte du personnage actuel (hauteur, empreinte au sol), l'origine aux pieds, la face tournée vers −Z comme aujourd'hui, environ **10 000 triangles** et une texture de 1024 px par personnage. Export GLB avec les animations dans `v2/public/modeles/<nom>.glb`.
8. **Allègement** : adapte `tools/optimize_models.mjs` de la V1 (`@gltf-transform/core`, `@gltf-transform/functions` et `sharp` sont déjà dans `package.json`) en un script `v2/tools/alleger_modeles.mjs`, sans modifier celui de la V1.
9. **Dans le jeu** : `traveler.js`, `actors.js` et `habitants.js` chargent ces GLB au lieu de construire des primitives, et jouent les animations avec `AnimationMixer`. **Garde exactement leurs interfaces publiques** (fonctions exportées, `root`, `pose`, positions, tailles, mouvement réduit, bouche et geste pendant la parole) pour que le reste du jeu ne voie pas la différence. Tant qu'un GLB manque, l'ancienne version en primitives sert de repli : le jeu ne casse jamais.

**Particularités des créatures** (planches `04` et `05`) :
- **fourrure douce** : volume lissé, texture projetée qui garde le duvet de la planche, et un léger liseré clair en bord de silhouette (lumière de contour), pas de vrais poils ;
- **parties magiques** : les fleurs du faon et les ailes de la loutre ont un matériau légèrement émissif ; les ailes sont translucides ;
- **squelette adapté à chaque corps** (quadrupède, oiseau, loutre qui plane, tortue). Pour les quadrupèdes, tu peux t'inspirer du squelette de la V1, `js/rig.js` à la racine, en lecture seule ;
- **animations** : `idle`, `walk` et une animation propre à chacune (le faon qui gambade, la loutre qui plane, la chouette-chat qui tourne la tête, la tortue qui avance lentement, les oiseaux qui s'envolent, le capybara qui respire en dormant) ;
- environ **6 000 triangles** par créature ; `creatures.js`, `faune.js` et `apercu-creatures.js` chargent les GLB avec la même règle de repli.

### 2.2 Bâtiments, ponts, décor et végétation : modélisés dans Blender, lumière cuite

C'est la technique de **bruno-simon.com** : la lumière est calculée une fois dans Blender, puis « cuite » dans la texture. Le téléphone n'a plus rien à calculer et le rendu ressemble à un film.

1. **Un script Blender par famille**, relançable, dans `v2/tools/` : `batiments.py`, `ponts.py`, `vegetation.py`, `chemins.py`, `objets.py`. Ce ne sont plus des primitives collées : **vraie modélisation** (biseaux, subdivision, toits en tuiles ou en chaume avec du relief, colombages en saillie, planches de bois séparées, pierres irrégulières, tissu des stores avec un léger creux).
2. **La planche comme référence de chaque objet**, comme pour les personnages :
   - les bâtiments, les ponts, la source et la place sont déjà découpés dans `v2/Desgin/decoupes/` ; découpe toi-même ce qu'il te faut des planches `09` et `10` ;
   - place dans Blender une caméra qui reproduit **l'angle de trois quarts de la planche** et charge la découpe en fond ;
   - modélise jusqu'à ce que la silhouette rendue depuis cette caméra recouvre celle de la découpe à **au moins 0,85** (intersection sur union), contrôlé par le script.
3. **Matières dans Blender** à partir des **textures de `v2/Desgin/textures/`** (projection Box, échelle à la taille réelle, relief léger : voir le README), complétées par des nœuds procéduraux si besoin (usure, variation de teinte d'une planche à l'autre). Couleurs tirées de la planche correspondante (pipette sur `06`, `07`, `08`, `09`, `10`) et rassemblées dans `v2/palette.js` et dans un fichier commun aux scripts Blender. Là où un motif compte (enseigne, mosaïque de la place, tissu des fanions, broderies), **projette la planche depuis la caméra de référence** et cuis-la dans la texture, comme pour les personnages.
4. **Cuisson avec Cycles** : lumière chaude de fin d'après-midi, ciel doux, **occlusion ambiante** et lumière qui rebondit, cuites dans une texture par objet (ou un atlas par famille), avec les UV dépliées par le script. Dans le jeu, ces objets utilisent un matériau qui affiche la texture telle quelle, sans recalculer la lumière.
5. **Respecte les données du jeu** : dimensions de base (12 × 9,6 m, plateau de 11 m), `door`, `forecourt`, `porchCorners`, `solidSites`, positions et orientations de `valley.js`. Chaque modèle a une **boîte cible** lue dans ces données, et un test vérifie que le GLB tient dedans.
6. **Remplace l'existant pièce par pièce** : `architecture.js`, `world.js`, `square.js`, `sentiers.js`, `bosquets.js`, `marche.js` et `interiors.js` chargent les GLB cuits. Les collisions restent calculées comme aujourd'hui. Reprends `marche.glb` avec la même méthode, cuisson comprise.

### 2.3 Lumière en temps réel (pour ce qui bouge)

Les personnages et les créatures ne sont pas cuits. Fais-les baigner dans la même lumière que le décor cuit :

- tone mapping filmique (`ACESFilmicToneMapping` ou `AgXToneMapping`) et espace de couleur de sortie sRGB ;
- un environnement doux pour l'éclairage d'ambiance (`RoomEnvironment` passé par `PMREMGenerator`, ou une petite image d'environnement chaude). **Attention à son intensité** : trop forte, elle blanchit les peaux. L'essai sur Merveille a retrouvé les couleurs de la planche avec un environnement à environ **0,35**, un soleil chaud à environ **1,3** et un contour chaud à environ **0,8**, avec le tone mapping ACES (voir `v2/Desgin/decoupes/A-GENERER.md`) ;
- un soleil doré, une seule ombre portée douce, et une **lumière de contour** chaude venant de l'arrière.

**Vérifie chaque nom de classe et chaque option dans la documentation de Three.js 0.170 avant de l'utiliser.** N'invente rien.

## 3. Tout ce qu'il faut refaire

| Élément | Planche | Méthode | Remplace |
|---|---|---|---|
| Néo, Iris, Yara, Malo | `01` | Blender : modélisation, projection de la face, squelette, animations | `traveler.js` |
| Merveille, Junior | `02` (face + dos) | Blender : modélisation, projection face + dos, squelette, animations | `actors.js`, `habitants.js` |
| Alma | `03` (face + dos) | Blender : idem | `actors.js`, `habitants.js` |
| Lina | `03` (face + dos) | Blender : idem | `actors.js`, `habitants.js` |
| Faon moussu, loutre planeuse, chouette-chat | `04` | Blender : modélisation, projection, squelette, animations | `creatures.js` |
| Tortue-jardin, oiseaux-lettres, capybara à mare | `05` | Blender : idem | `faune.js` |
| Verger, treille, halles | `06` | Blender + cuisson | `architecture.js`, `marche.js` |
| Bruyères, terrasses, beffroi | `07` | Blender + cuisson | `architecture.js` |
| Pont à fanions, pont à lanternes, source, place des Cerfs-Volants | `08` | Blender + cuisson | `world.js`, `square.js` |
| Chemins, marches, berges, clôtures, poteaux, bancs, lampadaires | `09` | Blender + cuisson (kit modulaire) | `sentiers.js`, `world.js` |
| Arbres, pins, glycine, bruyère, roseaux, fleurs, rochers, champignons, objets de quête | `10` | Blender + cuisson, instanciés | `bosquets.js`, `world.js`, `traveler.js` (panier, gourde) |
| Intérieurs des six lieux | `06` et `07` | Blender + cuisson | `interiors.js` |
| Ambiance d'ensemble, écran de jeu | `00`, `11` | lumière, tone mapping, brume, lucioles | `lumiere.js`, `game.js` |

Les couleurs de peau, de cheveux et de vêtements de `characters.js` et `actors.js` **passent avant les planches** quand elles diffèrent (Junior a la peau brune dans le jeu, claire sur la planche). Dans ce cas, après la projection, recolore la zone de peau de la texture cuite vers la couleur du jeu, en gardant les ombres et les joues roses.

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
2. **Personnages modélisés dans Blender** (section 2.1), un par un dans l'ordre Néo, Iris, Yara, Malo, Merveille, Junior, Alma, Lina, chacun montré à Glady avant le suivant. **Commence par Néo seul**, et ne passe aux autres qu'une fois la méthode validée sur lui.
3. **Bâtiments et ponts** cuits dans Blender (`06`, `07`, `08`).
4. **Chemins, végétation et objets** cuits (`09`, `10`).
5. **Créatures** : compagnons puis faune (section 2.1).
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
