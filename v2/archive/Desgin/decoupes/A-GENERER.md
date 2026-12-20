# Découpes des personnages et essai de génération

> **Décision de Glady (20/12/2026) : Codex modélise tout le jeu dans Blender** (personnages, créatures, village), d'après ces découpes. Plus aucune génération payante. Ce fichier garde le résultat de l'essai sur Merveille, qui sert de niveau à atteindre, et le réglage de lumière.

Découpes tirées des planches de `../concepts/` : un sujet par image, sur fond uni. Les GLB bruts arrivent dans `../glb-bruts/`, qui est hors Git.

## Méthode retenue (essai du 20/12/2026 sur Merveille)

Comparaison dans `../comparaisons/merveille-meshy-hunyuan.jpg`.

| | Meshy v7 (retenu) | Hunyuan 3D v3 |
|---|---|---|
| Ressemblance | très bonne : foulard, robe, bordure, glycine, visage | un peu meilleure : garde le panier et le nœud du foulard |
| Squelette et animation | **oui** (pose bras écartés, 1 animation fournie) | non : bras soudés au panier, impossible à faire marcher |
| Poids | 3,8 Mo, 10 000 triangles | 16 Mo, 40 000 triangles |
| Prix | 44 crédits | 15 crédits |

Meshy aurait été retenu pour les personnages, parce qu'ils doivent marcher et parler. Réglages : `meshy_v7_image_to_3d`, `should_texture: true`, `target_polycount: 10000`, `enable_pbr: false`, `enable_rigging: true`, `pose_mode: "a-pose"`. La pose bras écartés fait disparaître les objets tenus en main (le panier de Merveille, le cerf-volant de Lina) : ils sont à refaire à part et à accrocher à la main dans le jeu.

**Lumière** : avec un environnement trop fort, la peau paraît blanchie. Valeurs qui rendent les couleurs de la planche : tone mapping ACES, `environmentIntensity` ≈ 0,35 avec `RoomEnvironment`, soleil chaud ≈ 1,3, contour chaud ≈ 0,8.

## Ce qui reste utile

- `glb-bruts/merveille-meshy.glb` : à ouvrir dans Blender comme niveau à atteindre (proportions, volumes, fidélité de la texture). Pas à livrer.
- Les découpes de ce dossier : références de face (et de dos) pour la modélisation et la projection des textures.
- Junior : la planche lui donne une peau claire, le jeu une peau brune (`actors.js`). La couleur du jeu l'emporte.
