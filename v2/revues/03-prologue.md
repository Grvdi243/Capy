# T3 — De l’annonce au carnet

[Jouer sur ce PC](http://127.0.0.1:8048/) · [Planche](03-prologue.png) · [Vidéo locale avec son](03-prologue.mp4)

Le hameau est dans [prologue.blend](../monde/prologue.blend). Le pont barre le passage, la terrasse domine la fontaine, les halles donnent sur la berge. La nuit tombe en vingt secondes quand on trouve la clé. Au sommet du beffroi, il faut tenir le bouton pour sonner. La vue s’ouvre sur la vallée avant la lettre d’Inés et le retour d’Ilario.

## Deux parcours vérifiés

| Partie automatisée | Résultat |
|---|---|
| Choix directs | Arrivée au carnet puis au générique. Vidéo de 5 min 07 à 24 images/s. |
| Toutes les erreurs | 4 au pont, 2 à la Treille, 4 au marché et 3 sur la berge. Les cinq aides ont servi sur six répliques. Le joueur a pu finir. |

Le second trajet inclut les affiches, trois retours voir Junior et un premier lâcher de corde trop tôt. Les déplacements passent par la physique du joueur. Le script de capture ne téléporte pas le personnage. Le test utilise une partie isolée. En quittant le balcon, on conserve le contrôle du joystick. Une interruption pendant la montée ramène devant la porte avec la clé, même pour une ancienne sauvegarde coincée dans l’escalier. Les 27 tests gdUnit4 passent et les lancements de contrôle sont propres.

## Limites de cette version

Les voix des habitants sont provisoires. Les sons du marché, de la rivière, des pas et de la cloche ont été créés localement. Les escaliers sont des rampes et la montée dans la tour est guidée. Les capsules permettent de tester le dialogue et quelques gestes. Il reste à mettre en scène notamment le bol de soupe, les oiseaux visibles, les fenêtres et les réactions du village. Le carnet s’ouvre directement après les adieux.

La vidéo avance au rythme des réponses automatiques. Seule une vraie partie permettra de mesurer la cible de vingt minutes. Le trajet entre la terrasse et le marché se trouve-t-il sans aide extérieure ?
