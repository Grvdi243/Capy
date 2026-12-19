# Personnages à transformer en modèles 3D

Découpes tirées des planches de `../concepts/` : un sujet par image, sur fond uni. Les GLB bruts arrivent dans `../glb-bruts/`, qui est hors Git.

## Méthode retenue (essai du 20/12/2026 sur Merveille)

Comparaison dans `../comparaisons/merveille-meshy-hunyuan.jpg`.

| | Meshy v7 (retenu) | Hunyuan 3D v3 |
|---|---|---|
| Ressemblance | très bonne : foulard, robe, bordure, glycine, visage | un peu meilleure : garde le panier et le nœud du foulard |
| Squelette et animation | **oui** (pose bras écartés, 1 animation fournie) | non : bras soudés au panier, impossible à faire marcher |
| Poids | 3,8 Mo, 10 000 triangles | 16 Mo, 40 000 triangles |
| Prix | 44 crédits | 15 crédits |

**Meshy est retenu pour les personnages**, parce qu'ils doivent marcher et parler. Réglages : `meshy_v7_image_to_3d`, `should_texture: true`, `target_polycount: 10000`, `enable_pbr: false`, `enable_rigging: true`, `pose_mode: "a-pose"`. La pose bras écartés fait disparaître les objets tenus en main (le panier de Merveille, le cerf-volant de Lina) : ils sont à refaire à part et à accrocher à la main dans le jeu.

**Lumière** : avec un environnement trop fort, la peau paraît blanchie. Valeurs qui rendent les couleurs de la planche : tone mapping ACES, `environmentIntensity` ≈ 0,35 avec `RoomEnvironment`, soleil chaud ≈ 1,3, contour chaud ≈ 0,8.

## État

| Découpe | Sujet | État |
|---|---|---|
| `merveille-face.png` (+ `-dos`) | Merveille | **fait** : `glb-bruts/merveille-meshy.glb` |
| `neo-face.png` | Néo | à faire |
| `iris-face.png` | Iris | à faire |
| `yara-face.png` | Yara | à faire |
| `malo-face.png` | Malo | à faire |
| `junior-face.png` (+ `-dos`) | Junior | à faire : la planche lui donne une peau claire, le jeu une peau brune (`actors.js`). **Retoucher l'image pour lui donner la peau brune du jeu avant la génération.** |
| `alma-face.png` (+ `-dos`) | Alma | à faire |
| `lina-face.png` (+ `-dos`) | Lina | plus tard |
| Compagnons et faune (`04`, `05`) | 6 créatures | plus tard |
