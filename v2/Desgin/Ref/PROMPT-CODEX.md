# Prompt pour Codex : le style graphique de la vallée

> Copie tout ce qui suit dans Codex, depuis la racine du dépôt, sur la branche `capy-v2`.

---

Tu travailles sur **Capy V2**, dans le dossier `v2/`. Lis d'abord `v2/AGENTS.md`, `v2/VISION.md` et `v2/BRIEF-CODEUR.md`. Leurs règles techniques restent valables : tout reste dans `v2/`, aucune modification de la V1, et les tests passent.

Ta mission : **donner au jeu son style graphique**, à partir du moodboard de Glady et des images de référence ci-dessous. C'est un chantier visuel à part, décidé par Glady. Il ne change ni l'histoire, ni les leçons, ni les règles du jeu.

## 1. L'univers voulu (texte de Glady, `v2/Desgin/Ref/Refs.md`)

- Des **personnages atypiques**.
- Des **animaux fantastiques**.
- Une **ambiance d'exploration**.
- Un univers **presque magique**.
- L'esprit d'un mélange : la vie de village douce et les habitants attachants d'une simulation de vie, la bienveillance et la clarté d'une app de langue, les créatures à découvrir d'un jeu de collection, l'émerveillement d'un film de créatures magiques.

**Prends un peu de chaque référence pour créer un univers à part entière.** Ne recopie aucun jeu ni aucun film : pas de personnage, de créature, de logo ni de décor reconnaissable. Ces œuvres donnent une humeur, pas un modèle à reproduire.

### Les deux sites de référence

- **https://bruno-simon.com/** : un monde-jouet en Three.js qu'on parcourt en temps réel. À retenir : des volumes simples et ronds qui ressemblent à des jouets, des matériaux mats, une lumière douce et chaude, et un monde qui réagit quand on le touche (objets qui bougent, petits rebonds). C'est un monde qu'on a envie de toucher.
- **https://www.cybear.it/world/** : une prairie qu'on parcourt avec une caméra derrière le personnage (troisième personne), un pont, un village de petites maisons, des amis à trouver et des pièces à ramasser. À retenir : une mascotte attachante, de l'exploration à pied, des découvertes cachées, un ton amical.

Ouvre-les dans un navigateur si tu le peux. Sinon, fie-toi à ce résumé et aux images ci-dessous.

## 2. Les images de référence (`v2/Desgin/concepts/`)

Générées pour ce chantier. **Elles servent de cible de style, pas de plan exact** : les positions, les identifiants et les distances de `valley.js` restent la seule source de vérité.

| Fichier | Ce qu'il montre | Ce qu'il faut en tirer |
|---|---|---|
| `00-vallee.jpg` | La vallée vue de haut | L'humeur générale : rivière turquoise, sentiers beiges sinueux, bosquets ronds, lumière dorée, lucioles. |
| `01-voyageurs.jpg` | Néo, Iris, Yara et Malo | Leurs accessoires distinctifs (voir 3.3). |
| `02-merveille-junior.jpg` | Merveille et Junior, de face et de dos | Leurs tenues et leurs accessoires. |
| `03-alma-lina.jpg` | Alma et Lina, de face et de dos | Leurs tenues et leurs accessoires. |
| `04-compagnons.jpg` | 3 créatures compagnons | Faon moussu, loutre planeuse, chouette-chat à queue-clé. |
| `05-creatures-sauvages.jpg` | 3 créatures sauvages | Tortue-jardin, oiseaux-lettres, capybara à mare. |
| `06-batiments-a.jpg` | Le verger, la treille, les halles | Leurs silhouettes, toits et détails. |
| `07-batiments-b.jpg` | Les bruyères, les terrasses, le beffroi | Leurs silhouettes, toits et détails. |
| `08-ponts-source-place.jpg` | Pont à fanions, pont à lanternes, la source, la place des Cerfs-Volants | La forme des ponts, de la source et de la place. |
| `09-chemins-kit.jpg` | Le kit de chemins | Tronçons, carrefours, pas japonais, marches, berge, clôture, poteau, banc, lampadaire. |
| `10-vegetation-objets.jpg` | La végétation et les objets | Pommier, pin, glycine, bruyère, roseaux, fleurs, rochers moussus, champignons qui luisent ; caisse, panier, cerf-volant, gourde, tarte. |
| `11-ecran-de-jeu.jpg` | Une maquette d'écran de jeu | La cible d'ambiance en jeu : caméra derrière le personnage, compagnon à côté, interface ronde et discrète. |

**Important : ces images sont peintes.** On ne les atteindra pas pixel pour pixel en temps réel sur un téléphone. Vise **la même sensation** (formes rondes, couleurs, lumière chaude, petites touches magiques) avec des moyens légers.

## 3. Les règles du style

### 3.1 Formes et matériaux
- **Des formes de jouet** : volumes simples, bords arrondis ou biseautés, proportions un peu trapues. Pas d'angles vifs ni de détail fin qu'on ne lirait pas sur un téléphone.
- **Des matériaux mats**, comme de l'argile ou du vinyle : très rugueux, presque pas de reflet. Pas de métal brillant ni de verre réaliste. Les vitres et l'eau restent des aplats légèrement translucides.
- **La couleur portée par la géométrie** (couleur par sommet ou par matériau, comme aujourd'hui), pas par des textures lourdes. Une texture se justifie seulement pour un motif, comme la mosaïque ou les rayures des stores, et elle est dessinée au canvas.
- **Des silhouettes lisibles de loin** : chaque bâtiment se reconnaît à sa forme seule, sans enseigne (toit prune des bruyères, tour du beffroi, stores rayés des halles, verrière de la treille, parasols des terrasses, colombages du verger).

### 3.2 Couleurs
Garde la palette déjà présente dans le code et étends-la. Centralise toutes les couleurs dans **un seul module** (par exemple `v2/palette.js`), puis remplace peu à peu les valeurs écrites en dur.

| Rôle | Valeurs déjà utilisées dans `world.js`, `characters.js` et `actors.js` |
|---|---|
| Crème (lumière, papier, ciel bas) | `0xfff0cc`, `0xffe6bc` |
| Herbe | `0x618539`, `0x96af50` |
| Pins, ombres vertes | `0x678441` |
| Rivière | `0x50b9b4`, écume `0x9cdbcd` |
| Sarcelle | `0x296961`, `0x1b9991` |
| Tomate | `0xb54d32`, `0xbc4d30` |
| Moutarde, lanternes | `0xf5bd4a`, `0xffd675`, `0xffcb69` |
| Prune | `0x744578`, `0x803e70` |
| Bois | `0x754533`, `0xb97844`, `0xd08b4c` |
| Encre (traits, bouches) | `0x493627` |

Pas de noir pur, pas de blanc pur, pas de dégradé violet néon. Le magique se marque par des **touches** (lucioles, fleurs qui luisent, lanternes), jamais par une teinte générale.

### 3.3 Personnages (`traveler.js`, `actors.js`, `characters.js`)
- **Garde les proportions, les tailles et les couleurs actuelles.** Les collisions, la caméra et les animations en dépendent. Les couleurs du code l'emportent sur les images (par exemple, Junior a la peau brune dans le code).
- Ajoute à chacun **un accessoire distinctif**, pour le côté atypique :
  - **Néo** : grosses lunettes d'aviateur rondes en laiton, relevées sur le front.
  - **Iris** : chignon défait avec un crayon planté dedans, chaussettes dépareillées.
  - **Yara** : longues tresses, petite cape en patchwork, collier boussole.
  - **Malo** : grand chapeau mou à plume.
  - **Merveille** : foulard à motifs sur la tête, bracelets dorés, brin de glycine sur la robe.
  - **Junior** : farine dans les cheveux et sur la joue, tablier crème.
  - **Alma** : lunettes rondes, gilet prune, broche en forme de hibou, montre à gousset.
  - **Lina** : salopette sarcelle, rubans de couleur dans les cheveux, ceinture à outils.
- Ces accessoires suivent le geste et la parole déjà animés, et respectent le mouvement réduit.

### 3.4 Créatures (nouveau module, par exemple `v2/creatures.js`)
- **Les créatures sauvages** (`05`) donnent de la vie à l'exploration :
  - des oiseaux-lettres qui s'envolent quand on approche ;
  - une tortue-jardin qui se promène lentement près de la source ;
  - un capybara à mare qui somnole au bord de la rivière.
  Ce sont des figurants : pas de quête, pas de dialogue, pas de sauvegarde. Ils évitent les sentiers et les seuils des bâtiments.
- **Les compagnons** (`04`) : l'adoption n'est pas encore décidée (voir `VISION.md`). **Construis-les seulement dans une page d'aperçu** (par exemple `v2/apercu-creatures.html`), sans les brancher sur la partie. Glady choisira.
- Tout est en code, avec des formes simples (sphères, capsules, cônes) : même famille que les personnages.

### 3.5 Bâtiments, chemins et décor (`architecture.js`, `world.js`, `square.js`, `interiors.js`)
- Rapproche chaque bâtiment de sa silhouette dans `06` et `07`, **sans changer ses dimensions de base** (12 × 9,6 m, `door`, `forecourt`, plateau de 11 m) ni ses collisions.
- Ponts (`08`) : le pont du sud garde ses fanions, celui du nord ses lanternes, qui s'allument doucement le soir si un cycle de lumière existe.
- Chemins (`09`) : un sentier beige avec des bords irréguliers et doux, quelques pas japonais aux carrefours, des marches en bois sur les pentes. Les poteaux restent hors du passage, comme le demandent les tests.
- Végétation (`10`) : pommiers ronds, pins arrondis, bruyère prune, glycine en grappes, roseaux au bord de l'eau, champignons qui luisent à l'ombre des bosquets.
- Les intérieurs reprennent les mêmes matériaux, les mêmes couleurs et le même mobilier arrondi.

### 3.6 Lumière et ambiance (`game.js`)
- Une lumière **chaude de fin d'après-midi** : un soleil doré, une lumière d'ambiance ciel / sol (déjà là), des ombres douces et courtes.
- Une brume d'horizon crème (déjà là) et un ciel en léger dégradé.
- Des **lucioles et des grains de lumière** qui flottent près de l'eau et des bosquets : quelques dizaines de points, pas des milliers.
- Le monde réagit au passage du joueur : herbes et fleurs qui se couchent un peu, oiseaux qui s'envolent, petit rebond d'un objet touché. **Tout s'arrête en mouvement réduit.**
- Interface : garde les boutons ronds et discrets de `11-ecran-de-jeu.jpg`. Les bulles de dialogue restent crème avec un bord d'encre.

## 4. Contraintes techniques

- **Three.js 0.170**, tout construit en code comme aujourd'hui (volumes instanciés). **Vérifie dans la documentation de Three.js 0.170** chaque classe que tu ajoutes : matériaux, géométries arrondies, ombres. N'invente aucune option.
- **Pas de nouveau GLB** et pas de génération 3D. Seule la fontaine réutilise un modèle existant.
- **Sur téléphone, le jeu doit rester fluide**, en paysage, sur un téléphone moyen :
  - regroupe les objets répétés (`InstancedMesh`) ;
  - garde une seule lumière qui projette des ombres ;
  - pas de post-traitement lourd (flou, bloom) ;
  - un rapport de pixels plafonné comme aujourd'hui.
  Mesure le nombre d'appels de dessin (`renderer.info.render.calls`) avant et après chaque étape, et note-le dans ton compte rendu.
- **Ne touche pas aux données de jeu** : coordonnées, identifiants, `solidSites`, zones `atDoor`, étapes de quête, sauvegardes `capy.v2.*`.
- **Le mouvement réduit** coupe toute animation décorative.
- Respecte les tirages déjà en place (végétation, plantation) : le reste de la vallée ne doit pas changer de place.

## 5. Ordre de travail

Une étape à la fois. Après chacune :
1. lance `node --test v2/*.test.mjs` et `npm test` ;
2. compile avec `npm run build -- --config v2/vite.config.js` ;
3. prends des captures en **844 × 390** et **664 × 320** (paysage), au même endroit avant et après ;
4. montre-les à Glady et attends son accord avant l'étape suivante.

1. **La lumière et la palette** : le module de couleurs, le soleil doré, le ciel, la brume, les lucioles. C'est le plus grand effet pour le moindre travail.
2. **Les bâtiments et les ponts**, d'après `06`, `07` et `08`.
3. **Les chemins, la végétation et les objets**, d'après `09` et `10`.
4. **Les accessoires des personnages**, d'après `01`, `02` et `03`.
5. **Les créatures sauvages** dans la vallée, puis **la page d'aperçu des compagnons**.

## 6. À ne pas faire

- Recopier un personnage, une créature ou un décor d'un jeu ou d'un film existant.
- Changer l'histoire, les dialogues, les leçons ou les règles pour servir le décor.
- Ajouter une texture photo, un modèle téléchargé ou un service externe.
- Sacrifier la fluidité sur téléphone pour un effet.
- Tout refaire d'un coup : chaque étape doit être montrable et réversible, dans un commit à elle.
- Mettre à jour `v2/AGENTS.md` sans y noter les nouveaux modules (palette, créatures) et la page d'aperçu.
