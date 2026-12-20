# T3 — De l’annonce au carnet

[Jouer sur ce PC](http://127.0.0.1:8048/) · [Trajet](03-prologue.png) · [Les aides au balcon](03-balcon.png) · [La soupe et la cloche](03-scenes.png) · [La lettre](03-lettre.png) · [Vidéo locale avec son](03-prologue.mp4)

Le hameau est dans [prologue.blend](../monde/prologue.blend). Le pont barre le passage, la terrasse domine la fontaine, les halles donnent sur la berge. La nuit tombe en vingt secondes quand on trouve la clé. Au sommet du beffroi, il faut tenir le bouton pour sonner. La vue s’ouvre sur la vallée avant la lettre d’Inés et le retour d’Ilario.

## Scènes ajoutées

Au pont, la lanterne et la sacoche sont visibles. Merveille se montre puis désigne le joueur. S’il accepte la soupe, le mannequin tient un bol fumant. S’il refuse, le bol reste couvert sur la terrasse, même après une reprise.

Sous le balcon, l’écoute est libre. En demandant une aide, on garde la phrase à l’écran jusqu’à « Continuer » ou jusqu’au départ. Le joystick reste accessible au-dessus du dialogue. Après le salut, on garde la direction choisie pendant la conversation.

Les affiches tombent à l’ouverture du beffroi. Quand la cloche bascule, quatre oiseaux quittent les toits, les volets s’ouvrent et deux habitants sortent. La caméra montre ensuite la vallée, puis l’enveloppe. Ilario arrive avec sa lanterne et repart après les adieux. Le joueur s’assoit sur le rebord pour ouvrir le carnet.

## Deux parcours vérifiés

| Partie automatisée | Résultat |
|---|---|
| Choix directs | Arrivée au carnet puis au générique. Vidéo de 5 min 18 à 24 images/s. |
| Toutes les erreurs | 4 au pont, 2 à la Treille, 4 au marché et 3 sur la berge. Les cinq aides ont servi sur sept répliques. Le joueur a pu finir. |

Le second trajet inclut les affiches, trois retours voir Junior et un premier lâcher de corde trop tôt. Les déplacements passent par la physique du joueur. Le script de capture ne téléporte pas le personnage. Le test utilise une partie isolée. En quittant le balcon, on conserve le contrôle du joystick. Une interruption pendant la montée ramène devant la porte avec la clé, même pour une ancienne sauvegarde coincée dans l’escalier. Les 31 tests gdUnit4 passent. Le parcours en 844 × 390 vérifie les cinq aides du balcon et la traction de la corde avec des gestes tactiles simulés. Celui en 1280 × 720 utilise la touche E.

Les captures ont été refaites avec le pilote audio virtuel. Godot laisse au mélangeur le temps de libérer les pistes avant de fermer les fenêtres. Les deux parcours se terminent sans avertissement. La vidéo garde sa piste stéréo, contrôlée sans écoute sur le PC.

## Limites de cette version

Les voix des habitants sont provisoires. Les sons du marché, de la rivière, des pas et de la cloche ont été créés localement. Les escaliers sont des rampes et la montée dans la tour est guidée. Les habitants restent des capsules. Les gestes sont indicatifs. Le sac ne se déplie pas encore et ses objets figurent sur les boutons de choix. Le passage au rebord se fait par un changement de plan.

La vidéo avance au rythme des réponses automatiques. Seule une vraie partie permettra de mesurer la cible de vingt minutes. Le trajet entre la terrasse et le marché se trouve-t-il sans aide extérieure ?
