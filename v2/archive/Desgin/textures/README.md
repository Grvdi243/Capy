# Textures de Capy V2 (pour Blender)

24 textures de **1024 × 1024 px**, générées le 20/12/2026 dans le style des planches de `../concepts/` (film d'animation 3D, peint, lumière douce). Elles **se répètent sans couture visible**, sauf `mosaique-place.jpg`, qui est un motif unique. Les originaux sont dans `brut/`, hors Git.

Ce sont des **sources de travail pour Blender**. Le jeu ne les charge pas directement : il charge les textures **cuites** (lumière comprise) des GLB exportés.

## Quelle texture pour quoi

**Taille réelle** = largeur couverte par une répétition de la texture, en mètres (à régler dans le nœud Mapping).

### Village

| Fichier | Sert à | Taille réelle | Planche |
|---|---|---|---|
| `bois-planches.jpg` | planchers, terrasses, ponts en bois, étals, bancs | 1,5 m | `06`, `08`, `09` |
| `bois-poutres.jpg` | colombages, poutres, piliers des halles, cadres de fenêtres | 1 m | `06`, `07` |
| `tuiles-terre-cuite.jpg` | toits orange : verger (appentis), beffroi, terrasses | 2 m | `06`, `07` |
| `tuiles-prune.jpg` | toit prune des bruyères | 2 m | `07` |
| `chaume.jpg` | toit de chaume du verger | 2 m | `06` |
| `crepi-creme.jpg` | murs crépis entre les colombages, maisons, tour du beffroi | 3 m | `06`, `07` |
| `pierre-mur.jpg` | soubassements, murets, pont à lanternes, source, terrasses | 2 m | `07`, `08` |
| `paves.jpg` | parvis, abords de la place, seuils | 2 m | `08`, `09` |
| `chemin-terre.jpg` | sentiers de la vallée | 3 m | `09` |
| `herbe.jpg` | prés, socles, bords des chemins | 4 m | `00`, `09` |
| `eau.jpg` | rivière et bassin de la source (à faire défiler dans le jeu si besoin) | 4 m | `00`, `08` |
| `ecorce.jpg` | troncs d'arbres, poteaux bruts | 1 m (en hauteur) | `10` |
| `feuillage.jpg` | houppiers des pommiers et des arbres ronds, haies | 2 m | `10` |
| `store-rayures.jpg` | stores des halles, parasols des terrasses | 1,5 m | `06`, `07` |
| `mosaique-place.jpg` | **motif unique** au centre de la place des Cerfs-Volants (pas de répétition) | diamètre de la mosaïque | `08` |
| `mousse.jpg` | mousse sur les pierres, toits, carapace de la tortue, dos du faon | 1 m | `05`, `08`, `10` |
| `osier.jpg` | paniers, corbeilles, panier de Merveille | 0,3 m | `02`, `10` |

### Personnages et créatures

| Fichier | Sert à | Teinte |
|---|---|---|
| `tissu-lin.jpg` | chemises, robes, tabliers, foulards unis | **neutre, à teinter** avec la couleur du vêtement |
| `laine-feutree.jpg` | manteaux et capes des voyageurs | **neutre, à teinter** |
| `tricot.jpg` | gilet d'Alma (prune, déjà teinté) ; écharpes en le teintant | prune |
| `toile-salopette.jpg` | salopette de Lina, pantalons en toile | sarcelle |
| `cuir.jpg` | sacs, bottes, ceintures, bretelles | brun |
| `motif-foulard.jpg` | foulard de Merveille | moutarde à fleurs |
| `fourrure.jpg` | fourrure du faon, de la loutre, de la chouette-chat, du capybara | **neutre, à teinter** |

Les couleurs de référence sont dans `v2/palette.js` et dans `characters.js` / `actors.js` : elles passent avant celles des textures.

## Comment les brancher dans Blender (par script)

Pour chaque matériau (Principled BSDF) :

1. Nœud **Image Texture** avec l'image chargée par `bpy.data.images.load(chemin)`, en espace couleur **sRGB**.
2. Coordonnées :
   - **bâtiments, sols et décor** : projection **Box** (`projection = 'BOX'`, `projection_blend` ≈ 0,2), avec un nœud **Mapping** dont l'échelle vaut `1 / taille réelle` sur des coordonnées **Object** ou **Generated**. Pas besoin de déplier les UV pour l'aperçu ; elles restent nécessaires pour la cuisson ;
   - **vêtements et créatures** : coordonnées **UV** du modèle déplié, avec une échelle choisie pour que le grain reste fin (le tissu ne doit pas montrer de gros motifs sur un personnage d'environ 1,6 m).
3. **Teinte** des textures neutres : nœud **Mix** en mode *Multiply* entre la texture et la couleur de la palette (ou *Overlay* pour garder la lumière du tissu).
4. **Relief léger** : la même image en niveaux de gris dans un nœud **Bump** (force 0,1 à 0,3), pour que les tuiles, les pavés, le chaume et le tricot accrochent la lumière à la cuisson.
5. `mosaique-place.jpg` : Image Texture en extension **Clip**, plaquée une seule fois sur le disque central, de face vue de dessus.
6. **Cuisson** : Cycles, passe *Combined* (ou *Diffuse* + occlusion ambiante), vers la texture finale de l'objet. C'est elle qui part dans le GLB.

## Ce qui ne vient pas de ces textures

- **Les visages, les motifs précis des vêtements et les détails propres à chaque personnage** viennent de la **projection des découpes** (`../decoupes/`), comme le décrit le prompt (section 2.1).
- **Les enseignes, les broderies et les fanions** viennent aussi de la projection des planches.
