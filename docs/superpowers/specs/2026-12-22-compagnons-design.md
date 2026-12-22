# Les compagnons : cinq animaux, deux versions chacun

## Intention
Remplacer le capybara, le chat et le chien par des animaux adorables, d'un même style, fidèles aux photos des modèles choisis par Glady (`design/animaux/blenderkit/planche-*.jpg`), et animés dans toutes les scènes existantes.

## Décidé par Glady
- Chat, renard, alpaga, lémur (à la place de l'agneau, et il doit marcher), canard ; le renard vit dans la prairie.
- On touche un animal, puis une fenêtre propose ses deux versions.
- Tels que sur les photos : fourrure, yeux, accessoires, pose. Rien n'est retiré pour alléger sans le dire.
- Leurs mouvements marchent avec les farces, urgences, repas, siestes et jouets.

## Approches
1. **Une nouvelle espèce par animal** (`pets.species`) : boutique, jouets, urgences, farces et checks SQL à refaire cinq fois.
2. **Une apparence dans un lieu existant** (`pets.look`), retenue : `species` reste le lieu ; tout le reste continue de marcher, les anciens comptes ne perdent rien.
3. **Des animations enregistrées dans Blender** : plus riches, mais à raccorder une par une à chaque scène. Écarté au profit d'un squelette Blender commandé par la même `pose()` que l'ancien.

## Choix faits par Claude
- Femelle / mâle : les modèles ne le précisent pas ; première version femelle, seconde mâle.
- Un ancien animal choisit parmi ceux de **son lieu** (chat → chat ; chien → renard, alpaga, lémur ; capybara → canard), pour garder sa pièce et ses objets. Écran affiché une fois, à l'ouverture (`look` null).
- Capy, sur l'écran de connexion : le caneton (les anciens animaux sont supprimés, demande de Glady le 22/12/2026).
- Alpaga, lémur et canard mangent des fruits et légumes ; chat et renard, des croquettes.

## Mise en ligne, dans cet ordre
1. Modèles : espace privé et fichiers brouillés (prêt, migration 030). Appliquer `030_modeles_proteges.sql`, puis `node tools/proteger_modeles.mjs --envoyer`.
2. Essai sur iPhone (fluidité, chaleur).
3. Migrations 028 et 029 : déjà en base (vérifié le 22/12/2026).
4. Déployer la fonction `notify`, puis pousser l'app.

La branche santé (024, 025) redéfinit peut-être `_pet_json` : y garder `look` au moment de la fusion.
