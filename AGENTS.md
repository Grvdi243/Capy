# Capy

Lire CLAUDE.md pour le parcours et les contraintes produit. Capy est une application d’apprentissage des langues ouverte à toutes les combinaisons linguistiques. Les langues de test ne définissent ni son identité visuelle ni la géographie du village. Dans le parcours envisagé, chaque leçon correspond à un bâtiment à débloquer avec son animal. Conserver le grain, les contours encre, les ombres décalées et les trois thèmes. Aucun emoji dans l’interface.

Les couleurs de l’interface sont dans src/styles/global.css. Les palmes et le vol d’oiseaux sont des masques SVG dans src/styles. Les textures des lieux sont dessinées dans js/rooms.js. Préserver la graine et le nombre de tirages aléatoires lors des retouches.

La connexion passe en deux colonnes à partir de 860 × 540 px. Vérifier aussi 320 × 664 px, le français et l’espagnol. Les décors ne doivent intercepter aucun geste. Respecter prefers-reduced-motion pour les animations CSS.

Les trois animaux utilisent le squelette procédural de js/rig.js. js/animals.js pilote la démarche, la respiration, les sauts et la lumière. Les décors animés passent par userData.tick dans js/rooms.js, désactivé en mouvement réduit. Utiliser scenery pour exclure les objets décoratifs des interactions. Vérifier les trois lieux sur /Capy/design/apercu-lieux.html avec le serveur Vite.

Les volumes fixes de la berge, du salon et du verger sont dans design/lieux.blend (Blender 4.5). Depuis la racine, `blender -b --factory-startup --python-exit-code 1 -P tools/lieux_blender.py` régénère ce fichier et les trois GLB de public/models/lieux/ en remplaçant les retouches manuelles. Les formes de base de tools/formes_blender.py servent aussi au village. Chaque lieu garde son origine au sol et un seul maillage à couleurs de sommets. Charger avec cloneModel sans recentrage. Le décor dessiné reste jouable pendant le chargement ou en cas d’échec. Le tapis doit rester sous les ombres des pattes et les volumes hors de la zone de jeu (tests/lieux.test.mjs).

L’éclairage suit isNight (22 h à 7 h locales) et se recale en cours de session. Dans l’aperçu des lieux, ajouter ?nuit=1 ou ?nuit=0 pour comparer les ambiances. La teinte nocturne ne doit pas modifier les textures partagées. Le point de prise des jouets est exprimé dans le repère de la tête.

Les scènes signalent dans userData.interest une position visible ou null (poisson, plume, papillon ou luciole). Le regard peut la suivre au repos, sans modifier la trajectoire, interrompre une caresse ni distraire l’animal pendant une urgence. Les nouveaux mouvements de décor et le suivi sont suspendus en mouvement réduit.

Vérifier avec npm test et npm run build. Ne jamais modifier les comptes réels pour une vérification visuelle.

## Village en préparation

Les six bâtiments et la fontaine du prototype sont dans design/village.blend (Blender 4.5). Le navigateur charge design/village.glb, avec un maillage par lieu et les couleurs de sommets. Depuis la racine, `blender -b --factory-startup --python-exit-code 1 -P tools/village_blender.py` régénère les deux fichiers et remplace les retouches manuelles. Conserver les noms des objets, la façade vers +Z après export et les origines au sol. Vérifier les sept arrivées depuis le plan. Les jets et les pavés sont créés par Three.js, les ondulations respectent le mouvement réduit.

Prototype 3D à la troisième personne sur /Capy/design/village.html avec Vite. Sur mobile, jouer en paysage et vérifier 664 × 320 et 844 × 390, ainsi que l’invite de rotation en portrait. design/village.js gère les commandes et la caméra, design/village-world.js le décor. Le plan reste un raccourci. Démo isolée sans compte, déblocage simulé et trois scènes relues tirées de js/lessons.js. Voir docs/superpowers/specs/2026-12-19-village-design.md pour le parcours cible. L’accueil de production reste inchangé.
