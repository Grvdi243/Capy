# Capy

Lire CLAUDE.md pour le parcours et les contraintes produit. Conserver le carnet de voyage Kinshasa–Madrid, le grain, les contours encre, les ombres décalées et les trois thèmes. Aucun emoji dans l’interface.

Les couleurs de l’interface sont dans src/styles/global.css. Les palmes et le vol d’oiseaux sont des masques SVG dans src/styles. Les textures des lieux sont dessinées dans js/rooms.js. Préserver la graine et le nombre de tirages aléatoires lors des retouches.

La connexion passe en deux colonnes à partir de 860 × 540 px. Vérifier aussi 320 × 664 px, le français et l’espagnol. Les décors ne doivent intercepter aucun geste. Respecter prefers-reduced-motion pour les animations CSS.

Les trois animaux utilisent le squelette procédural de js/rig.js. js/animals.js pilote la démarche, la respiration, les sauts et la lumière. Les décors animés passent par userData.tick dans js/rooms.js, désactivé en mouvement réduit. Utiliser scenery pour exclure les objets décoratifs des interactions. Vérifier les trois lieux sur /Capy/design/apercu-lieux.html avec le serveur Vite.

Vérifier avec npm test et npm run build. Ne jamais modifier les comptes réels pour une vérification visuelle.
