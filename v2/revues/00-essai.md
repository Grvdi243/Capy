# T0 — Le pont · 20 décembre 2026

**Essai jouable sur PC. Validation sur l’iPhone de Glady en attente.** Je recommande de garder Godot 4.8 et de ne pas ouvrir T1 avant le test Safari.

[Planche des captures](00-essai.png) · [Jouer sur ce PC](http://127.0.0.1:8048/) pendant que le serveur local tourne.

## Résultats

| Vérification | Mesure |
|---|---|
| Chrome sur PC, 844 × 390, densité ×3, trois démarrages à froid | 3,92 s, 3,98 s et 3,99 s de la navigation à la première image du jeu |
| Premier chargement web sans threads | 11,32 Mo transférés avec gzip pour cinq fichiers, 33,88 Mo après décompression. Garder la compression pour tenir les 30 Mo. |
| Marche sur PC | Chrome en simulation mobile, 30,0 à 30,1 i/s. Godot en fenêtre avec le rendu Mobile, environ 60 i/s. Les minima sur une seconde sont de 30 et 60 i/s. |
| Safari sur l’iPhone de Glady | Chargement Wi-Fi, cadence, gestes et son avec et sans mode silencieux non mesurés. |

Le pont en arche, les rives, les deux maisons et le mur viennent de Blender. Godot a créé neuf collisions. Neo marche et court. Les deux mauvais objets font pointer Ilario vers la sacoche. On peut réessayer et réécouter chaque réplique. La lettre libère le passage.

Les quatre tests gdUnit4 passent. L’import et le lancement sont propres. Chrome a déclenché les trois voix et leurs réécoutes. Les gestes ont été simulés. Les 14 captures en fenêtre sont lisibles aux deux tailles demandées. C’est une scène légère de 156 triangles de décor et 11 806 pour Neo.

## Problèmes et écarts

- Godot refusait l’encodage des normales de Neo. Seules ces données d’éclairage ont été décompressées sur une copie. Le modèle archivé et les animations sont intacts.
- Sur PC, les trois démarrages prenaient de 14,69 à 15,45 s, surtout pour préparer le rendu. Le [calcul de la lumière par sommet](https://docs.godotengine.org/en/4.8/classes/class_projectsettings.html#class-projectsettings-property-rendering-shading-overrides-force-vertex-shading) les a ramenés sous 4 s.
- L’approbation automatique a bloqué l’envoi à ElevenLabs et le partage Wi-Fi, y compris par lien privé. Les trois voix provisoires ont été produites hors ligne avec [Piper, espagnol du Mexique](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD). Aucun crédit consommé. Seule la réécoute de T0 est proposée. Aucune traduction immédiate.
- Le serveur écoute uniquement sur ce PC et s’arrête après 24 h. Aucun lien iPhone n’est actif.

## À valider avec Glady

Glady autorise-t-il l’envoi des trois répliques d’Ilario à ElevenLabs avec consommation de crédits, et le partage de l’export sur son Wi-Fi par lien privé limité à son iPhone pendant 24 h ?

Dans Safari en paysage, marcher au moins deux secondes avec le joystick à mi-course. Glisser à droite pour tourner la caméra, parler puis réécouter en mode silencieux. Relever les secondes et le minimum en marche affichés en haut. Il faut moins de 15 s et au moins 30 i/s.
