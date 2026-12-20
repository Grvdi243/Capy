# Capy V2 — Revue groupée du 20 décembre 2026

**[Jouer au prologue sur ce PC](http://127.0.0.1:8048/)** · [Voir la partie filmée](03-prologue.mp4) · [Voir le hameau](03-prologue.png) · [La soupe et la cloche](03-scenes.png) · [La lettre](03-lettre.png)

Pour découvrir le jeu sans connaître les réponses, commencer par [la fiche d’essai](04-revue.md). Le lien fonctionne sur ce PC tant que le serveur tourne. Pour le relancer depuis `v2/`, utiliser `python outils/servir.py 127.0.0.1/32`. La vidéo reste sur ce PC, hors de Git.

| Étape | Résultat et décision en attente |
|---|---|
| [T0 · Pont](00-essai.md) | Essai sur PC avec un mannequin CC0. Mesures Safari et mode silencieux à relever. |
| [T1 · Socle](01-socle.md) | Déplacements, aides, erreurs sans pénalité, sauvegarde et reprise testés. |
| [T2 · Script](02-script.md) | Texte de Claude intégré. Relecture de Glady attendue, dont un écart de longueur au pont. |
| [T3 · Prologue](03-prologue.md) | Deux parties automatiques terminées, dont une avec 13 erreurs. Voix locales et [aides tactiles au balcon](03-balcon.png). |
| [T4 · Revue](04-revue.md) | Glady doit évaluer le plaisir de jeu et le besoin de comprendre l’espagnol. |
| [T5 · Ambiance](05-ambiance.md) | Lumière et interface à comparer aux références. Habillage définitif en attente de T4 et des personnages choisis. |
| [T6 · Carnet](06-carnet.md) | Carnet et export du journal testés. Lien stable et essai de cinq personnes encore à organiser. |

## Vérifications et accès

Les tests automatisés sont silencieux. Le jeu lancé normalement et la vidéo conservent leurs sons.

Les 31 tests Godot et les 20 tests du vérificateur de contenu passent. Le contrôle strict du contenu signale un écart à R2. Les 80 captures de contrôle ont les dimensions attendues et ne sont pas noires. L’import et le lancement ont été vérifiés avec Godot 4.8.

Le partage de l’export privé sur le Wi-Fi et l’envoi de trois répliques à ElevenLabs avec consommation de crédits ont été refusés par l’approbation automatique. Le jeu reste local. Les voix de travail ont été produites hors ligne. Aucune publication ni dépense effectuée.
