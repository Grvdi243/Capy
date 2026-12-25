# Capy

Quand Glady dit « pousse », envoyer le travail demandé sur `origin/main` en préservant les commits déjà en ligne. Ne créer aucune branche distante sans demande explicite. Cet envoi déclenche la publication sur GitHub Pages.

## Navigation et mouvements Cinetic du 25/12/2026

Toutes les pages utilisent `Screen` dans `src/components/ui.tsx`. À l’aller, la nouvelle page entre de la droite sur un tiers de la largeur (160 px au maximum), avec un léger agrandissement sur 420 ms. Le retour inverse le sens. Conserver la sortie courte (120 ms) et le mode `wait` pour libérer la scène précédente avant de monter la suivante. En mouvement réduit, garder le fondu seul. La tuile du jour conserve son passage synchronisé. Les étapes internes à la séance gardent leur fleur. Le contrôle `tools/cinetic_check.py` vérifie les sens aller et retour et le recentrage des pages.

Sur l’accueil, Glady a choisi « La tresse » (option 3). Quatre cœurs partent en décalé du geste vers Amour en 1 050 ms, pour une seule caresse comptée. Le halo et le remplissage durent 462 ms et commencent à 588 ms ou à la confirmation du gain si elle arrive plus tard. Garder les durées dans `src/lib/mouvement.ts`. En visite, la scène 3D garde ses propres cœurs.

Dans `src/components/Jauges.tsx`, le passage à 100 % de Ventre, Amour ou Santé déclenche un rebond, un reflet et trois rayons à la fin du remplissage. Utiliser le même arrondi que le lecteur d’écran car le serveur décompte des fractions. Une jauge déjà pleine au montage ou au rafraîchissement ne rejoue rien. La tresse et la satisfaction respectent le mouvement réduit.

La tuile du jour emmène son titre dans la leçon en 720 ms. Dans le carnet, Grammaire reprend en 520 ms la phrase choisie par `breakdownItem` si elle est visible. Pendant l’ouverture, le défilement au clavier ignore le panneau inactif. Ces deux passages utilisent `repereTexte` et `ouvreFiche` dans `src/lib/mouvement.ts`. À la boutique, un plat se soulève pendant 770 ms après confirmation de l’achat. Laisser de la place au +1 même à côté de « Réserve pleine ». Ces mouvements respectent `prefers-reduced-motion`. Le bilan garde son animation indépendante.

Vérifier sur une partie locale jetable avec `npx vite --config design/accueil/essai.config.mjs --host 127.0.0.1 --port 5386 --strictPort`, puis `python tools/cinetic_check.py --port 5386`, aussi avec `--petit` et `--calme` séparément. Le contrôle réinitialise la partie de test. Réserver les ports 5384, 5385 et 5388 aux démos de Glady. Utiliser un `TRICHE_CACHE` distinct par serveur et relancer son serveur de test après modification des sources (`watch: null`). Le contrôle vérifie les quatre cœurs et les trois jauges. Avec `--captures .mypy_cache/poses`, il fige la tresse à 385 ms et la satisfaction à 235 ms pour les captures. Le contrôle `--petit` simule une réponse tardive, l’achat de la dernière portion et Page suivante pendant la transition. Garder `import silence` dans les contrôles du navigateur.

## Repères du projet

Pour les maquettes, galeries et aperçus visuels, donner à Glady un lien direct cliquable en tête de réponse. Vérifier que la page s’ouvre et préciser si le lien fonctionne uniquement sur son ordinateur.

Lire CLAUDE.md pour le parcours et les contraintes produit. Capy est une application d’apprentissage des langues ouverte à toutes les combinaisons linguistiques. Les langues de test ne définissent ni son identité visuelle ni la géographie du village. Dans le parcours envisagé, chaque leçon correspond à un bâtiment à débloquer avec son animal. Conserver le grain et les trois thèmes, chacun en clair et en sombre (l’app suit le téléphone). Depuis le 24/12/2026 : ni contour encre ni ombre décalée. Aucun emoji dans l’interface.

Étude du 24/12/2026 : Glady a choisi **Falaise**, passée dans l’app (`src/styles/global.css`). Ouvrir `design/nuances/index.html` directement pour comparer Falaise, Nectar et Sillage au thème Carnet sur 32 vues. Les captures WebP proviennent de la partie locale de test, avec des états simulés. Les trois propositions retirent les cadres noirs, les ombres décalées et le duo moutarde et vert de l’interface. Les décors 3D gardent leurs couleurs.

Les couleurs de l’interface sont dans src/styles/global.css. Les palmes et la rive de la connexion sont des masques SVG dans src/styles. Les textures des lieux combinent les peintures WebP de public/lieux/ et le dessin sur canvas dans js/rooms.js. Préserver la graine et le nombre de tirages aléatoires lors des retouches.

La connexion n’a pas de cadre : la scène va d’un bord à l’autre et s’arrête sur une rive en vague. Elle passe en deux colonnes à partir de 860 × 540 px, et sur un téléphone couché. Vérifier aussi 320 × 664 px, le français et l’espagnol. Les décors ne doivent intercepter aucun geste. Respecter prefers-reduced-motion pour les animations CSS.

Étude des salutations du 24/12/2026, remplacée par la bulle en cinq langues. Ouvrir `design/salutations/index.html` directement ou sur `/Capy/design/salutations/` avec Vite. La galerie compare le rouleau et cinq variantes sur le film du renard, sans compte. Le formulaire est une capture. Pause et Mot suivant permettent de comparer le même mot. Version retenue et en ligne : `src/components/Salut.tsx`.

Les compagnons (js/compagnons.js) arrivent articulés de Blender et bougent avec js/squelette.js. L’ancien capybara, l’ancien chat et l’ancien chien ont été supprimés le 22/12/2026. `species` (chat, chien, capybara) ne désigne plus que le lieu, et `lookDe` donne son habitant par défaut. js/animals.js pilote la démarche, la respiration, les sauts et la lumière. Les décors animés passent par userData.tick dans js/rooms.js, désactivé en mouvement réduit. Utiliser scenery pour exclure les objets décoratifs des interactions. Vérifier les trois lieux sur /Capy/design/apercu-lieux.html avec le serveur Vite.

## Lieux de vie et boutique

Avec Blender 4.5, lancer depuis la racine `blender -b --factory-startup --python-exit-code 1 -P tools/lieux_blender.py` pour régénérer design/lieux.blend et les trois GLB de public/models/lieux/ (rochers de la lagune, rideaux du salon, bord de la prairie). Remplacer `lieux` dans le nom du script par le nom de la source souhaitée. Chaque script réécrit le .blend correspondant dans design/ et ses exports, retouches manuelles comprises.

- `sols` produit les modules en relief dans public/models/sols/.
- `paysages` produit les reliefs extérieurs dans public/models/paysages/. Le salon donne sur la prairie.
- **Aucune ligne entre deux sols** (demande de Glady, 25/12/2026), même en dézoomant, en Aménager ou pendant la plongée de l’arrivée. Prairie et salon : `paysages` exporte aussi pre.glb, le pré du fond, qui reçoit la matière de la pelouse et part de la même couleur et de la même hauteur (`pelouse` de tools/sols_blender.py) ; ses brins sont semés par js/rooms.js (`semer`) et se raréfient. `hauteurPre` et `sentier` de js/lisieres.js répètent `meadow_height` et `trail` : changer les deux. Lagune : la rive serpente (`rive`, et `RIVE_GLSL` pour la carte graphique), le sable descend sous l’eau, transparente au bord ; tout calque posé sur la rive passe par `longeLaRive`. Jamais de touffes ni de fleurs en rangée. Test : tests/lisieres.test.mjs.
- `salon` produit chat.glb, battant.glb et charpente.glb dans public/models/paysages/. Les deux fenêtres du milieu s’ouvrent vers le jardin (`g.userData.fenetres.ouvre(-1 | 1, oui)` de js/rooms.js) ; fermées, elles se voient comme avant. La charpente se masque en mode Aménager.
- `objets` produit les dix articles de la migration 026 dans public/models/deco/ et leurs vignettes dans public/shop/.

Les paysages de la lagune et de la prairie utilisent les quatre cases de la texture de feuillage dessinée dans js/vegetation.js. Garder les UV de `spray` dans tools/paysages_blender.py synchronisés avec cette texture. La coordonnée u = 0 réserve les troncs et le relief fixes. Le vent anime les feuilles et les brins d’herbe avec une horloge par lieu. Partager les textures et les géométries, libérer les matériaux de vent avec la pièce. Les hirondelles de js/oiseaux.js et les papillons volent le jour.

Les formes de base de tools/formes_blender.py servent aussi au village. Charger chaque volume fixe avec cloneModel, sans recentrage, avec un seul maillage à couleurs de sommets. Le plan de contact reste à y = 0 pendant le chargement et en cas d’échec. Garder les reliefs hors des collisions et le tapis sous les ombres des pattes (tests/lieux.test.mjs).

La zone DECOR_AREA de js/catalog.js et la fonction SQL place_item doivent rester synchronisées (x de −8 à 8, z de −6 à 4,5). Le client tient aussi compte de l’empreinte après rotation. Les objets `floor` acceptent les meubles et ne bloquent pas les déplacements. Si le Bazar désigne un tapis, le premier meuble de l’inventaire est inutilisable pendant la farce. Les scènes fonctionnent aussi dans une pièce vide.

Vérifier `/Capy/design/apercu-lieux.html?visite=1` avec Vite pour comparer les trois lieux avant et après les achats et tester Aménager sans compte. Exécuter aussi `node tools/sql_deco_lieux_test.mjs` avec @electric-sql/pglite installé localement. La migration additive 026_deco_lieux.sql est indépendante du chantier santé 024–025. Ne jamais lancer schema.sql sur une base existante.

Style des lieux (22/12/2026, Glady) : accordé aux compagnons, décor de film d’animation. Matières vraies et proportions normales (ni plastique, ni maison de poupée), arêtes arrondies, tout net en haute définition (jamais de flou de profondeur ni de texture étirée), profondeur par les plans : bouquets, galets ou plante au bord bas du cadre (z > 4,5, hors zone de jeu), ombres portées, lointains éclaircis par la brume.

- `adoucir` (biseau, normales lissées) et `penombre` (creux assombris, cuits dans les couleurs) de tools/formes_blender.py finissent les modèles du salon.
- Jamais fade ni trop blanc (Glady, 22/12/2026) : chaque lieu a des couleurs franches qui s’opposent, un point d’attention et de la vie. Salon : bleu-vert, bois miel, rideaux moutarde (base neutre, ni « fille » ni « garçon », demande de Glady), tableaux, guirlande (matière LUEUR), fleurs, rayons et poussière. Plage de jour : ciel bleu, soleil, turquoise, hibiscus et bougainvilliers, éclats sur l’eau, pétales. Ce qui n’existe que le jour va dans `userData.daylight`.
- Couleurs du salon (Aménager, gratuit) : `AMBIANCES_SALON` dans js/matieres.js (naturel, nuit, foret, corail, lilas) recolore rideaux, murs et lambris par les teintes du shader `relief`, une série par pièce (`teintesSalon`, `habitat.userData.setSalon`, `setSalon` de `createAnimal`, prop `salon` de `PetStage`). Gardées dans `pets.salon` (migration 029, `set_salon`), visibles dans Espionner. Garder la liste alignée avec le check SQL (tests/salon.test.mjs, `node tools/sql_salon_test.mjs`). Au choix d’une couleur, la vue descend 2,6 s vers les fenêtres (`peekUntil`). Sans la migration, le choix est caché en ligne et s’essaie seulement en dev.
- Aucun effet « papier collé » : tout volume est éclairé, reflète son lieu et a du relief (js/matieres.js : `matiere`, `relief`, `eau`, `reflets`). Pas de MeshBasicMaterial pour un volume. `matiere(BOIS | TISSU | LAQUE | ENDUIT)` dans formes_blender.py écrit la matière dans l’alpha des sommets, lue par `relief`.
- Fil du bois et grain du sable : `woodGrain` et `sandGrain` dans js/vegetation.js, multipliés par les couleurs de sommets.
- Dans js/animals.js, `casts(obj)` fait porter une ombre à l’animal, aux jouets et aux meubles. Le sol et les volumes du décor les reçoivent. Passer tout nouvel objet mobile par `casts`.
- Rendu à la pleine résolution de l’écran (3 au plus), ramené à 2 si l’appareil ne suit pas (`keepSmooth`).
- Dessiner le ciel en premier (`renderOrder` −5) : les bords lissés des feuilles se fondent dessus.

Les lumières, la brume et le ciel restent neutres (blanc ou bleuté) : Glady a refusé le voile jaune (21/12/2026). Ne pas remettre de lumière crème ou orangée générale. L’éclairage suit isNight (22 h à 7 h locales) et se recale en cours de session. Dans l’aperçu des lieux, ajouter ?nuit=1 ou ?nuit=0 pour comparer les ambiances. La teinte nocturne ne doit pas modifier les textures partagées. Le point de prise des jouets est exprimé dans le repère de la tête.

Les scènes signalent dans userData.interest une position visible ou null (poisson, plume, papillon ou luciole). Le regard peut la suivre au repos, sans modifier la trajectoire, interrompre une caresse ni distraire l’animal pendant une urgence. Les nouveaux mouvements de décor et le suivi sont suspendus en mouvement réduit.

Tester les promenades, le rappel et le lancer des trois balles sans compte sur `/Capy/design/apercu-lieux.html?visite=1&balade=1`. Ajouter `&achats=1` pour contrôler les détours. En jeu, la promenade est spontanée. `planExcursion` dans js/behavior.js vise la rive (z = −5,4), les fenêtres (−5,1) ou le sentier (−7,5). `onAway` sépare l’activité de promenade (`away`) de l’affichage du bouton Appeler (`canCall`). Après le rendu, `petInFrame` teste le volume du modèle dans le champ de la caméra. Le bouton apparaît seulement hors champ. Tant que l’animal est visible en promenade, le toucher le rappelle. Vérifier aussi un panoramique et un zoom. La caméra reste en retrait pendant la promenade et le lancer. Garder la même limite de fond en main et en vol (`throwLimit` dans js/animals.js). Le mouvement réduit désactive les excursions et le léger déplacement de caméra.

Vérifier avec npm test et npm run build. Ne jamais modifier les comptes réels pour une vérification visuelle.

Sur la berge, `js/empreintes.js` dessine les appuis arrière du capybara à chaque demi-cycle de marche. Les traces restent une seconde puis s’effacent en trois secondes. Elles sont absentes en vol, dans l’eau, sur un meuble et en mouvement réduit. Le mode Aménager les efface. Vérifier la promenade jusqu’à la rive, le rappel et le retour au calme avec `?visite=1&balade=1`.

## Collisions

`js/collisions.js` contient la géométrie pure, `js/animals.js` les mesures et l’application à chaque image. Les emprises viennent des modèles : ne pas coder de taille en dur. Après l’ajout ou le redimensionnement d’un meuble, lancer `node --test tests/places.test.mjs`. Toute nouvelle course de l’animal passe par `headFor`, toute nouvelle position imposée (saut, couchage) doit tenir compte de `inside`. Refaire la carte (`buildMap`) quand un jouet ou un meuble change de place, jamais à chaque image. Les bords du paysage arrêtent les jouets sans rebond.

## Farces (Bazar dans le code)

Dans Espionner, le bouton « Farces » (« Bromas » en espagnol) utilise l’icône FaceGrinning. Conserver les identifiants internes et le paramètre d’aperçu `bazar`.

Avant le lancement, chaque choix affiche seulement son niveau, son titre mystère (`mystery`) et son prix. Garder la même discrétion pour le lecteur d’écran et dans l’aperçu en grand. Conserver les titres explicites (`title`) pour la fiche « Arrêter la farce ». Vérifier les trois animaux en français et en espagnol, avec les prix et l’avertissement du bouclier.

La migration additive `supabase/migrations/027_bazar.sql` doit précéder le déploiement du client. Elle remplace les anciennes signatures des RPC, sans toucher aux comptes ni aux achats. Les farces existantes restent au niveau 1. `prank_mess(p_level)` coûte 15, 25 ou 35 pièces selon le niveau, y compris si le bouclier bloque la tentative. Aucun jeton requis. `repair_mess(p_how, p_id)` vérifie la farce et prélève le même montant ou accepte le quiz gratuit de trois phrases. Expiration à 48 h. Garder `_mess_price` et `MESS_COINS` alignés. Tester avec `node tools/sql_bazar_test.mjs` en local.

Avec Blender 4.5, `blender -b --factory-startup --python-exit-code 1 -P tools/bazar_blender.py` régénère `design/bazar.blend` et les trois GLB de `public/models/bazar/`. Conserver noms et pivots, notamment les quatre membres de l’ours et ceux de la souris ainsi que sa queue. `js/bazar.js` joue les neuf scènes et `js/bazar-fx.js` les effets. `setMess({item, level})` dans `js/animals.js` anime les objets pendant le rendu uniquement. Conserver les angles d’origine pour Aménager. Les urgences et les gestes de soin ont priorité. En mouvement réduit, chaque farce présente une pose fixe sans secousse.

L’horloge du Bazar démarre quand les accessoires sont prêts. Les effets et le rapprochement de la caméra progressent pendant les premières secondes. Garder les accessoires hors du champ avant leur entrée et décaler les chutes du mobilier. Le maillage `Tree` du séisme utilise les UV de la prairie et le matériau partagé `habitat.userData.foliage`. Seule la pièce libère ce matériau.

Vérifier `/Capy/design/apercu-lieux.html?visite=1&bazar=1&achats=1` avec Vite, les trois niveaux puis Arrêter la farce, aussi sans achats et avec `&nuit=1`. Les contrôles de cette page ne débitent rien. Voir `tests/bazar.test.mjs`, `tests/chaos.test.mjs` et `docs/superpowers/specs/2026-12-21-bazar-design.md`.

Dans le salon au niveau 2, un seul `InstancedMesh` réutilise le coussin Blender pour remplir la pièce. `bazar.covered` bloque les caresses à travers la pile entre deux rendus. Vérifier que le chat, son ombre et les meubles réapparaissent quand la farce s'arrête.

Les repères de `js/bazar-sons.js` suivent l’horloge de `js/bazar.js`. Synchroniser les deux lors des retouches. `python tools/farces_sons.py` régénère les six WAV originaux dans `public/audio/sfx/`. `js/sfx.js` ne charge que ceux de la scène en cours. Les sons suivent le volume des bruitages. Vérifier le silence pendant la fiche d'arrêt et le quiz, et une seule réaction en mouvement réduit. Dans l’aperçu comparatif, seul « Voir en grand » active le son après un premier geste. Toucher Rejouer pour entendre l’arrivée. Voir `tests/farces-sons.test.mjs`.

**La fin d’une farce.** `setMess(null, { onEnd })` n’efface plus rien : `stop()` de `js/bazar.js` démarre une deuxième horloge, et chaque scène lit `out(a, b)` (0 pendant la farce, puis 0 → 1 entre a et b secondes après l’arrêt). Le temps de la farce continue pendant ce temps (l’eau coule, les abeilles volent). `ENDINGS` donne la durée, le retour des meubles (commun, `putBack`), la fin de la panique et les bulles. `js/animals.js` libère la scène quand `done` est vrai, puis lance l’ébrouement et appelle `onEnd` une seule fois, même si une urgence, Aménager ou une nouvelle farce coupe la fin. Tout ce qu’une scène ajoute doit avoir disparu à la dernière image, à n’importe quel instant d’arrêt : `tests/fin-farces.test.mjs`. Les sons de fin sont dans `endings` de `js/bazar-sons.js`.

Les poursuites de l’aspirateur, de la souris géante et de l’ours suivent des courbes fermées. Chaque poursuivant reprend la trace de son animal avec un décalage. Le papier suit le trajet du robot. La caméra suit le duo en restant sous la charpente du salon. La tornade arrive depuis la rive opposée (z = −18,65), passe de l’eau au sable vers z = −6,24 et soulève le capybara vers la huitième seconde. Garder la colonne, le voile et la spirale au sol synchronisés.

Pour rejouer une arrivée en grand, utiliser « Voir en grand » ou `/Capy/design/apercu-lieux.html?visite=1&cinema=capybara&bazar=3&achats=1`. Le sélecteur de compagnon conserve le niveau (0 après l'arrêt), les achats et la nuit. Rejouer relance le dernier niveau de la scène ouverte. Vérifier 390 × 844 et 664 × 320. Les titres de la démo autonome suivent les libellés français de `src/lib/i18n.ts`.

Pour interrompre une sieste, ouvrir l’aperçu avec `?visite=1&grand=chat&maison=chat-arbre-a-chat` ou `?visite=1&grand=chien&maison=chien-niche-rouge`. Lancer `scenes.big.nap()` dans la console, attendre que le compagnon se couche, déclencher une farce puis l'arrêter. Vérifier qu’il se retrouve au sol devant le couchage.

## Village en préparation

Les six bâtiments et la fontaine du prototype sont dans design/village.blend (Blender 4.5). Le navigateur charge design/village.glb, avec un maillage par lieu et les couleurs de sommets. Depuis la racine, `blender -b --factory-startup --python-exit-code 1 -P tools/village_blender.py` régénère les deux fichiers et remplace les retouches manuelles. Conserver les noms des objets, la façade vers +Z après export et les origines au sol. Vérifier les sept arrivées depuis le plan. Les jets et les pavés sont créés par Three.js, les ondulations respectent le mouvement réduit.

Prototype 3D à la troisième personne sur /Capy/design/village.html avec Vite. Sur mobile, jouer en paysage et vérifier 664 × 320 et 844 × 390, ainsi que l’invite de rotation en portrait. design/village.js gère les commandes et la caméra, design/village-world.js le décor. Le plan reste un raccourci. Démo isolée sans compte, déblocage simulé et trois scènes relues tirées de js/lessons.js. Voir docs/superpowers/specs/2026-12-19-village-design.md pour le parcours cible. L’accueil de production reste inchangé.
