# T1 — Le socle jouable

[Rejouer le pont sur ce PC](http://127.0.0.1:8048/?socle) · [Voir la planche](01-socle.png)

La caméra se rapproche du personnage près des murs. Le bouton d’action apparaît à portée. Le dialogue suit les identifiants des données. La scène du pont accepte une nouvelle tentative sans pénalité. La sauvegarde locale retient le lieu, l’étape, les découvertes, les décisions volontaires et le niveau d’aide maximal par réplique. Le prénom reste en mémoire vive.

## Essais

J’ai approché Ilario, présenté le mauvais objet, utilisé les cinq aides, présenté la lettre et traversé le pont. Les captures viennent du jeu en fenêtre aux deux résolutions. Les tests couvrent aussi les choix facultatifs, la recherche d’objets, la reprise et l’absence de prénom dans le fichier.

Dans Chrome, j’ai rejoué la rencontre en 844 × 390 avec le tactile simulé et le son coupé. Après une erreur, j’ai demandé la réécoute et le ralenti, lu le texte, touché « carta » puis demandé la traduction. En rechargeant la page, j’ai retrouvé le même choix et pu traverser. Au [balcon du prologue](03-balcon.png), les gestes sur le dialogue laissent la caméra et le joystick au repos.

Vingt tests Python exercent le contrôle de contenu sur des copies en mémoire. Ils vérifient par exemple qu’une erreur ne peut pas ouvrir le pont, qu’une pensée ne donne pas la couleur de la barque et que chaque phrase du carnet reste réécoutable. Le contrôle distingue la description lue après la fouille d’un indice qui donnerait la réponse avant.

## Écarts et question

J’ai suivi R4 et le script détaillé qui incluent le ralenti entre la réécoute et l’affichage du texte. La liste de T1 ne mentionne que quatre marches. La correction après erreur au pont utilise directement la prise lente.

L’essai respecte la limite de longueur des choix. Le contrôle de tout le prologue relève un [écart R2 à faire trancher](02-script.md). La caméra et les gestes restent à essayer sur l’iPhone. Les cinq marches sont-elles assez faciles à trouver sans explication ?
