# T0 — Le pont · 20 décembre 2026

**Essai jouable sur PC. Validation sur l’iPhone de Glady en attente.** Je recommande de garder Godot 4.8 pour cet essai.

[Planche des captures](00-essai.png) · [Jouer à T0 sur ce PC](http://127.0.0.1:8048/?essai) pendant que le serveur local tourne.

## Résultats avec le mannequin actuel

| Vérification | Mesure |
|---|---|
| Chrome sur PC, écran tactile simulé en 844 × 390, densité ×3 | 4,92 s de la navigation à la première image du jeu sur ce lancement |
| Export web commun sans threads | 11,22 Mo transférés avec gzip pour cinq fichiers, 34,03 Mo après décompression. Garder la compression pour tenir les 30 Mo. |
| Marche sur PC | Chrome à 60,1 i/s en moyenne et 60,0 i/s au minimum sur une seconde. Godot en fenêtre avec le rendu Mobile à environ 60 i/s. |
| Safari sur l’iPhone de Glady | Chargement Wi-Fi, cadence, gestes et son avec et sans mode silencieux non mesurés. |

Le pont en arche, les rives, les deux maisons et le mur viennent de Blender. Godot a créé neuf collisions. Les deux mauvais objets font pointer Ilario vers la sacoche. La lettre libère le passage. Chrome a déclenché les trois voix et leurs réécoutes dans une instance muette. Ce test contrôle le lancement des pistes, sans vérifier le son sur les haut-parleurs. Les quatre tests de l’essai passent. Les 14 captures en fenêtre sont lisibles aux deux tailles demandées.

## Modèle et voix

Le personnage vient de [Universal Animation Library Standard 1.0 de Quaternius](https://store.godotengine.org/asset/quaternius/universal-animation-library/), sous [licence CC0 1.0](../monde/LICENCE-Quaternius.txt). Le mannequin compte 13 744 triangles, sans texture. La sacoche en ajoute 12. Le décor de T0 en compte 156. L’essai utilise le repos, la marche et le sprint. Le prologue utilise trois animations supplémentaires pour tenir le bol et s’asseoir. L’ancien modèle a été retiré du projet actif. L’archive reste intacte.

Les pistes provisoires ont été produites hors ligne avec [Piper, espagnol du Mexique](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD). L’approbation automatique a bloqué l’envoi à ElevenLabs et le partage sur le Wi-Fi. Aucun crédit consommé. Seule la réécoute de T0 est proposée.

## À valider avec Glady

Le lien privé pour son iPhone et la dépense de crédits pour les trois répliques d’Ilario restent à autoriser. Le serveur actuel écoute uniquement sur ce PC et s’arrête après 24 h.

Dans Safari en paysage, marcher au moins deux secondes avec le joystick à mi-course. Glisser à droite pour tourner la caméra, parler puis réécouter en mode silencieux. Relever les secondes et le minimum en marche affichés en haut. Il faut moins de 15 s et au moins 30 i/s.
