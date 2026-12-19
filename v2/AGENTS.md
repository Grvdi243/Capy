# Capy V2

Glady a gelé la V1. La branche locale `capy-v2` part de `3a95fcf`. Tous les changements V2, y compris les tests, les ressources nouvelles et la configuration, restent dans `v2/`. Ne modifier ni l’accueil existant ni le prototype de `design/`. Ne pas déployer sur la V1.

## Intention

Lire [la vision de Capy V2](VISION.md) avant toute décision produit. Le joueur choisira un personnage et pourra ensuite adopter un animal du village qui lui donnera des indices. Les habitants adapteront leurs dialogues au niveau de départ puis aux progrès du joueur. Les quêtes racontent une histoire et rapportent les pièces qui servent à la vie quotidienne. Préserver une expérience détendue, en solo et à terme à deux.

L’exploration est libre et la progression linguistique est guidée. L’histoire principale donne le prochain objectif et introduit les acquis nécessaires dans un ordre cohérent, selon le niveau du joueur. Les quêtes secondaires ponctuelles approfondissent les personnages et font réutiliser les acquis. Vérifier que le parcours principal reste réalisable sans elles.

Une quête secondaire peut naître d’une rencontre pendant la promenade. Les questions choisies révèlent des indices et du vocabulaire. Si le joueur hésite, le compagnon adopté peut suggérer une piste. Préserver une façon d’avancer sans lui. La quête se termine quand le problème de l’habitant est résolu. Après les remerciements et la récompense, laisser le joueur reprendre son activité.

La V2 repose sur la mise en pratique de la langue en contexte. Pour chaque apprentissage, prévoir où le joueur en aura besoin et comment sa demande changera la situation. À la boutique, il passera commande dans la langue cible. Les modes envisagés sont la voix, le texte libre et le choix de réplique. Les jeux à deux pourront être coopératifs ou compétitifs.

La démo propose trois personnages humains et une première quête guidée avec choix de répliques ou saisie écrite, « Le panier de Merveille ». Deux questions facultatives ajustent les traductions sur les salutations. Le positionnement linguistique général, les dialogues adaptatifs, la reconnaissance vocale, les quêtes secondaires, la maison à aménager, les besoins quotidiens, l’adoption et le multijoueur relèvent encore de la vision. Les exemples de `VISION.md` sont des propositions.

La référence sert uniquement au style illustré. La vallée est un espace à explorer en troisième personne et en paysage sur téléphone. Garder des trajets variés, des repères visibles, des détours et des découvertes à pied. Éviter la disposition en étoile autour d’une place.

Glady précisera le rôle des lieux. Leurs noms, les enseignes et les trois dialogues de démonstration sont provisoires. La découverte d’un lieu rend le retour rapide disponible sur cet appareil. Elle ne débloque ni leçon ni récompense. Les découvertes sont locales dans `capy.v2.vallee.visites`. Aucun compte, appel Supabase ou changement de progression V1.

## Organisation

- `valley.js` définit le relief, les adresses, les seuils, les trajets et les ponts. Les coordonnées sont en mètres. Le plan et la 3D partagent ces données.
- Les carrefours des sentiers partagent les mêmes tableaux de coordonnées. Réutiliser ces points aux jonctions pour garder le réseau connecté. Les six poteaux, le tracé en pointillés sur la carte et la boussole utilisent les mêmes itinéraires. La flèche est facultative et vise le prochain tronçon. À proximité des ponts, elle indique la distance au seuil du pont visé. Ailleurs, elle donne la longueur restante du trajet. Hors sentier, elle oriente vers le réseau le plus proche sur la même rive, sans contourner les obstacles isolés.
- Le pont du sud se reconnaît aux fanions et celui du nord aux lanternes. Les deux faces des panneaux s’orientent selon les chemins. Conserver les poteaux hors du passage et vérifier les trajets entre les huit lieux avec les tests V2.
- La place des Cerfs-Volants est une halte sur la rive ouest, entre le verger et les bruyères. Son point de découverte appartient au sentier. Il reste traversable et ne figure pas dans `solidSites`. Seuls les bancs, les piliers et les ancrages des cerfs-volants bloquent la marche. La carte et le retour rapide utilisent l’identifiant stable `KiteSquare`. Aucune activité pédagogique ou sociale ne lui est encore attribuée.
- `square.js` crée la mosaïque, la pergola et les trois cerfs-volants. Leur mouvement suit la boucle de la vallée et respecte le mouvement réduit. Conserver les tirages de la végétation masquée pour laisser intact le reste de la vallée.
- `world.js` dessine le sol, l’eau, les bâtiments et les bosquets. Le moulin et la fontaine s’animent si le mouvement réduit est désactivé.
- `game.js` pilote les gestes, la caméra, la marche et les collisions. `traveler.js` construit les trois apparences du personnage et le panier. L’aperçu au départ et l’essayage depuis le carnet utilisent la caméra de la vallée. Garder la position et l’orientation du joueur quand il change de tenue.
- `main.js` relie le choix du personnage, le carnet, la carte et les dialogues. `arrival.css` habille l’arrivée et les échanges. `arrival.js` définit les étapes et les répliques tirées du cours relu. Conserver les voix de quête dans la compilation V2.
- La clé locale `capy.v2.arrivee` contient l’apparence et l’étape de quête. Après rechargement, le joueur repart du pont avec son objectif. Le guidage reste facultatif. Terminer l’écoute ou la lecture à la Treille ouvre les réponses à Merveille, puis le panier se porte jusqu’aux halles. La réponse à « Sango nini ? » termine la livraison. Les 12 pièces de démonstration sont déduites de l’étape finale et ne se cumulent pas en réécoutant une scène. Aucun achat ni solde réel.
- Le champ facultatif `aid` mémorise uniquement les traductions à montrer par défaut à chaque échange de quête. Le carnet permet de refaire les deux questions pendant la quête. La traduction manuelle reste disponible. La saisie écrite est comparée localement aux variantes relues pour l’étape, en tolérant la casse, les espaces et la ponctuation finale. Ne jamais enregistrer les réponses brutes. Échap quitte d’abord la saisie et rétablit les choix.
- Dans cette même clé, `reply` conserve le choix volontaire de refuser poliment, de refuser directement ou de s’excuser à la Treille. Seule Merveille connaît cette réponse. La livraison reste possible et sa récompense reste identique. Les retrouvailles aux halles et à la Treille dépendent de la livraison. Les erreurs, les absences et les relectures ne changent aucun souvenir. Les réactions sont écrites à l’avance et utilisent des voix relues. La banque et l’enquête sur le compagnon sont encore des pistes narratives.
- `conversations.js` associe les scènes relues aux seuils de la treille, des halles et des terrasses. `actors.js` place Junior et Merveille dans le repère de la façade la plus proche à moins de 18 m. Garder les personnages, l’étal et la table à distance du sentier. Les démos utilisent les voix en lingala et les traductions françaises existantes.
- À moins de 2,5 m du seuil, « Écouter » ou la touche E ouvre un plan rapproché dans la même scène 3D. La marche est suspendue. Le bouton de chaque voix est positionné par projection 3D. Le geste et la bouche du locuteur suivent la lecture, sauf en mouvement réduit. Après une réplique, toucher l’autre personnage permet d’entendre la réponse. Aucune lecture automatique.
- Les modules existants de `js/`, le GLB de `design/` et les voix de `public/` sont lus sans modification. Pour les remplacer, créer des ressources propres à la V2.

## Vérification depuis la racine

- `npm run dev` puis `http://localhost:5173/Capy/v2/`. Tester le tactile en 664 × 320 et 844 × 390, l’invite de rotation en 320 × 664, la traversée des deux ponts, le suivi de caméra entre les arbres et les retours rapides.
- `node --test v2/*.test.mjs` pour les chemins, les collisions, la boussole et la quête. `npm test` pour les tests existants.
- Sur un profil de test, vérifier le détour aux halles avant la Treille, la prise du panier, les indices en cas d’erreur et la reprise après rechargement. Changer d’apparence depuis le carnet doit préserver la progression. La carte permet de réécouter la scène d’un lieu visité au seuil sans faire avancer la quête.
- Vérifier les trois cadrages en paysage, la traduction, le changement de voix, les sous-titres sans audio et l’arrêt en portrait. « Terminer », « Retour au village » et Échap doivent rendre la vue à la troisième personne au même endroit.
- `npm run build -- --config v2/vite.config.js` compile la V2 dans `v2/dist/` pour le chemin `/Capy/v2/`. Le dossier de sortie de la V1 reste séparé. Le build V2 inclut uniquement les ressources publiques nécessaires.
