# Farces en trois niveaux

Dans Espionner, choisir une farce pour le compagnon de l’autre. Les deux joueurs retrouvent la même catastrophe en ouvrant le lieu, jusqu’au rangement. L’animal sursaute, s’agite ou tente de fuir. La farce laisse des dégâts visibles même si la pièce est vide. Un gag par espèce, une menace qui occupe l’écran au niveau 2, puis une catastrophe ou une poursuite géante au niveau 3.

| Lieu | 1 | 2 | 3 |
| --- | --- | --- | --- |
| Lagune | L’eau monte jusqu’au ventre, les meubles flottent à moitié immergés. Un poisson bondit sur la tête du capybara. | Les rafales de sable voilent le paysage par vagues. Des dunes enterrent les meubles, la silhouette du capybara reste perceptible. | Une tornade traverse la berge à plusieurs reprises. Les débris, les meubles puis l’animal décollent et tournent. |
| Prairie | Le chien secoue le museau coincé dans un pot de miel. L’essaim le pique et les pots de fleurs basculent. | Un ours gourmand poursuit le chien. Leurs passages couchent les objets et labourent la prairie. | Le sol se fissure, les meubles basculent et les arbres s’abattent par à-coups. Le chien perd l’équilibre. |
| Salon | Un aspirateur fou poursuit le chat à travers le salon, déroule du papier et renverse les pots. | Une pluie de coussins remplit la pièce et recouvre le chat. | Une souris plus grande que le chat le poursuit dans tout le salon. |

## Approches

Une animation brève suivie de dégâts fixes coûterait moins de travail au téléphone. Glady a retenu les neuf scènes animées avec les vrais meubles. Modéliser les éléments mobiles séparément dans Blender 4.5, puis les animer dans la scène Three.js existante permet de respecter le placement de chaque joueur et de garder les gestes accessibles. Les silhouettes, les couleurs et les temps des mouvements sont laissés à la réalisation.

## Entrée en scène

Le décor reste calme pendant le chargement. La tornade arrive depuis la rive opposée, soulève des embruns puis du sable. Les feuilles s’envolent avant les meubles, puis le capybara décolle vers la huitième seconde. La caméra suit le chien et l’ours à travers la prairie, le chat et son poursuivant dans le salon. Les poursuivants empruntent les mêmes virages que leur cible. Les coussins rebondissent avant de se tasser. Le sommet de la pile remue encore une fois le chat caché. Les mouvements se poursuivent jusqu’au rangement.

Les objets Blender ont des silhouettes distinctes. La tornade forme une colonne continue, le vent soulève le sable et l’eau laisse entrevoir les parties immergées. Dans l’aperçu local, « Voir en grand » isole une scène pour rejouer son arrivée. Dans le jeu, les commandes restent accessibles.

## Bruitages

Chaque scène accompagne les mouvements et les réactions du compagnon. Les cris du capybara répondent aux éclaboussures et aux rafales. Dans la prairie, le bourdonnement, le grognement de l’ours et les craquements du séisme marquent trois dangers distincts. Dans le salon, on entend le moteur, les impacts feutrés ou les couinements de la souris. Quand le tas de coussins remue, le miaulement vient de dessous.

Le volume est un peu plus bas dans Espionner. Les soins, les urgences, la pause et la fiche de rangement interrompent les bruitages. En mouvement réduit, une seule réaction discrète accompagne la pose fixe.

## Règles communes

Dans Espionner, chaque bouton annonce le niveau, un titre à double sens et le prix. Le joueur découvre la scène au lancement. Le titre reste le même aux visites suivantes pour qu’il puisse reconnaître ses farces préférées. La fiche de rangement précise la farce reçue.

Lancer coûte 15, 25 ou 35 pièces selon le niveau, sans jeton. Le bouclier bloque la farce et le prix du lancement reste dépensé comme pour l’ancien jeton. Prévenir avant confirmation. Ranger coûte le même prix ou trois phrases réussies.

Conserver une seule farce active par destinataire, le bouclier, le quiz gratuit de trois phrases et la fin après 48 h. Le serveur fixe les coûts et le niveau. Conserver la compatibilité des farces existantes. Aucun dégât permanent, aucune pénalité de santé supplémentaire. Le bouton de rangement reste lisible même dans la tempête. Les urgences ont priorité, notamment les guêpes à toucher. Suspendre les effets pendant l’aménagement. Au rangement, remettre aussitôt la scène dans son état normal sans toucher aux achats ni aux placements.

Le scénario est commun, sa lecture recommence localement. Les soins et les jeux prennent temporairement la priorité sur la panique. Conserver la pénalité actuelle des caresses et le meuble désigné inutilisable. Les autres chutes sont visuelles.

## Vérification

Comparer les neuf cas sans compte dans l’aperçu Vite avec et sans achats, puis ranger. Vérifier la lisibilité en mouvement réduit avec des poses fixes. Contrôler les prix et les deux points de vue, les fonds insuffisants, le bouclier et le rangement sur base locale. Vérifier les libellés français et espagnols.
