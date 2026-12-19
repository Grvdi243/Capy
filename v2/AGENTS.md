# Capy V2

Glady a gelé la V1. La branche locale `capy-v2` part de `3a95fcf`. Tous les changements V2, y compris les tests, les ressources nouvelles et la configuration, restent dans `v2/`. Ne modifier ni l’accueil existant ni le prototype de `design/`. Ne pas déployer sur la V1.

## Intention

Lire [la vision de Capy V2](VISION.md) avant toute décision produit. Le joueur choisira un personnage et pourra ensuite adopter un animal du village qui lui donnera des indices. Les habitants adapteront leurs dialogues au niveau de départ puis aux progrès du joueur. Les quêtes racontent une histoire et rapportent les pièces qui servent à la vie quotidienne. Préserver une expérience détendue, en solo et à terme à deux.

L’exploration est libre et la progression linguistique est guidée. L’histoire principale donne le prochain objectif et introduit les acquis nécessaires dans un ordre cohérent, selon le niveau du joueur. Les quêtes secondaires ponctuelles approfondissent les personnages et font réutiliser les acquis. Vérifier que le parcours principal reste réalisable sans elles.

Une quête secondaire peut naître d’une rencontre pendant la promenade. Les questions choisies révèlent des indices et du vocabulaire. Si le joueur hésite, le compagnon adopté peut suggérer une piste. Préserver une façon d’avancer sans lui. La quête se termine quand le problème de l’habitant est résolu. Après les remerciements et la récompense, laisser le joueur reprendre son activité.

La V2 repose sur la mise en pratique de la langue en contexte. Pour chaque apprentissage, prévoir où le joueur en aura besoin et comment sa demande changera la situation. À la boutique, il passera commande dans la langue cible. Les modes envisagés sont la voix, le texte libre et le choix de réplique. Les jeux à deux pourront être coopératifs ou compétitifs.

Le capybara jouable est provisoire. Le choix du personnage, le test initial, les dialogues adaptatifs, les réponses du joueur, les quêtes, la maison à aménager, les besoins quotidiens, l’adoption et le multijoueur relèvent encore de la vision. Les exemples de `VISION.md` sont des propositions.

La référence sert uniquement au style illustré. La vallée est un espace à explorer en troisième personne et en paysage sur téléphone. Garder des trajets variés, des repères visibles, des détours et des découvertes à pied. Éviter la disposition en étoile autour d’une place.

Glady précisera le rôle des lieux. Leurs noms, les enseignes et les trois dialogues de démonstration sont provisoires. La découverte d’un lieu rend le retour rapide disponible sur cet appareil. Elle ne débloque ni leçon ni récompense. Les découvertes sont locales dans `capy.v2.vallee.visites`. Aucun compte, appel Supabase ou changement de progression V1.

## Organisation

- `valley.js` définit le relief, les adresses, les seuils, les trajets et les ponts. Les coordonnées sont en mètres. Le plan et la 3D partagent ces données.
- Les carrefours des sentiers partagent les mêmes tableaux de coordonnées. Réutiliser ces points aux jonctions pour garder le réseau connecté. Les six poteaux, le tracé en pointillés sur la carte et la boussole utilisent les mêmes itinéraires. La flèche est facultative et vise le prochain tronçon. À proximité des ponts, elle indique la distance au seuil du pont visé. Ailleurs, elle donne la longueur restante du trajet. Hors sentier, elle oriente vers le réseau le plus proche sur la même rive, sans contourner les obstacles isolés.
- Le pont du sud se reconnaît aux fanions et celui du nord aux lanternes. Les deux faces des panneaux s’orientent selon les chemins. Conserver les poteaux hors du passage et vérifier les trajets entre les huit lieux avec les tests V2.
- La place des Cerfs-Volants est une halte sur la rive ouest, entre le verger et les bruyères. Son point de découverte appartient au sentier. Il reste traversable et ne figure pas dans `solidSites`. Seuls les bancs, les piliers et les ancrages des cerfs-volants bloquent la marche. La carte et le retour rapide utilisent l’identifiant stable `KiteSquare`. Aucune activité pédagogique ou sociale ne lui est encore attribuée.
- `square.js` crée la mosaïque, la pergola et les trois cerfs-volants. Leur mouvement suit la boucle de la vallée et respecte le mouvement réduit. Conserver les tirages de la végétation masquée pour laisser intact le reste de la vallée.
- `world.js` dessine le sol, l’eau, les bâtiments et les bosquets. Le moulin et la fontaine s’animent si le mouvement réduit est désactivé.
- `game.js` pilote les gestes, la caméra, l’animal et les collisions. `main.js` gère les découvertes, la carte et les démonstrations audio.
- `conversations.js` associe les scènes relues aux seuils de la treille, des halles et des terrasses. `actors.js` place Junior et Merveille dans le repère de la façade la plus proche à moins de 18 m. Garder les personnages, l’étal et la table à distance du sentier. Les démos utilisent les voix en lingala et les traductions françaises existantes.
- À moins de 2,5 m du seuil, « Écouter » ou la touche E ouvre un plan rapproché dans la même scène 3D. La marche est suspendue. Le bouton de chaque voix est positionné par projection 3D. Le geste et la bouche du locuteur suivent la lecture, sauf en mouvement réduit. Après une réplique, toucher l’autre personnage permet d’entendre la réponse. Aucune lecture automatique.
- Les modules existants de `js/`, le GLB de `design/`, le modèle du capybara et les voix de `public/` sont lus sans modification. Pour les remplacer, créer des ressources propres à la V2.

## Vérification depuis la racine

- `npm run dev` puis `http://localhost:5173/Capy/v2/`. Tester le tactile en 664 × 320 et 844 × 390, l’invite de rotation en 320 × 664, la traversée des deux ponts, le suivi de caméra entre les arbres et les retours rapides.
- `node --test v2/valley.test.mjs` pour les chemins, les collisions et la boussole. `npm test` pour les tests existants.
- Vérifier les trois cadrages en paysage, la traduction, le changement de voix, les sous-titres sans audio et l’arrêt en portrait. « Terminer », « Retour au village » et Échap doivent rendre la vue à la troisième personne au même endroit.
- `npm run build -- --config v2/vite.config.js` compile la V2 dans `v2/dist/` pour le chemin `/Capy/v2/`. Le dossier de sortie de la V1 reste séparé. Le build V2 inclut uniquement les ressources publiques nécessaires.
