# Capy : CLAUDE.md

**Capy** (ancien nom : Mboté ¡Hola!) : une app pour apprendre les langues à deux : Glady apprend l'espagnol, Christina apprend le lingala. **Chacun choisit l'animal dont l'autre prendra soin.** On voit la progression de l'autre à travers l'état de son animal, sans score. Le projet est **vibecodé** : Claude écrit le code, Glady teste et décide.

## Parcours
1. Inscription : prénom + langue à apprendre + email/mot de passe (la confirmation d'email est désactivée dans Supabase).
2. Liaison : A crée un code (6 caractères, usage unique, 15 min), B le saisit.
3. Chacun choisit l'animal de l'autre (capybara, chat, chien). Le choix est définitif.
4. Accueil : son animal (à caresser) sur son lieu de vie, dans un cadre qui contient aussi son statut (bulle), un bouton « agrandir » en haut à droite (vue `pet`, le mode « s'occuper » : le cadre remplit l'écran, caméra rapprochée `zoom: 1.35`, bouton « réduire », et à droite les boutons **Nourrir** (portions de croquettes en pastille ; s'il n'y en a plus → boutique) et **Boutique**) et ses jauges (une fine barre : icône + barre), ses pièces, la leçon en cours de SA langue (explication + 10 exercices, dont 3 en révision ; dans les exercices à étiquettes, on entend chaque mot et la phrase entière), puis deux tuiles côte à côte : **Jeux** (devient tomate « Christina te défie ! » quand une invitation arrive, point vert si l'autre est en ligne) et **Espionner** (caméra sur l'animal de l'autre, pastille tomate s'il a besoin d'attention).
5. Boutique (vue `shop`, depuis l'animal agrandi) : croquettes et jouets de son espèce. Un jouet s'ouvre après N leçons réussies (cadenas « Réussis 4 leçons »), puis s'achète en pièces ; le plus cher est marqué « Rare ». Seuls les jouets achetés apparaissent autour de l'animal (et chez l'autre quand il espionne).
6. Espionner : écran plein du cadre de l'animal de l'autre (statut « Le chat de Christina a faim » + jauges compactes, sans chiffres, pastille « En direct »).
7. Page Jeux : liste des jeux à deux (pour l'instant le duel, les suivants s'ajoutent ici). Duel ⚔️ : si l'autre a l'app ouverte, on le défie avec une mise ; 60 s de phrases à reconstruire. Écran coupé en deux : en haut, les deux animaux tirent à la corde (chaque point = un coup de corde), en bas les questions. Le gagnant prend le pot.

## Règles du jeu (côté serveur, `supabase/schema.sql`)
- Ventre −2/h, amour −3/h (baisse linéaire calculée avec `now()` du serveur).
- Bonne réponse : +1 xp, +2 pièces (plafond de 100 pièces/jour), **plus de ventre** (`migrations/004_shop.sql`). Anti-spam : une récompense toutes les 20 s.
- Nourriture : l'animal ne mange que ce qu'on achète. Croquettes : 10 pièces la portion, +25 ventre (`eat`), refusé à 90 de ventre ou plus, réserve plafonnée à 10 portions ; 3 portions offertes à l'arrivée de l'animal. Une leçon parfaite (20 pièces) nourrit l'animal pour la journée.
- Boutique (`004_shop.sql`) : catalogue `shop_items` (prix, espèce, `need_lessons` = nombre de leçons réussies pour l'ouvrir, `max_qty`), possessions dans `inventory` ; achat par `buy_item` (débit atomique). Jouets : 30 / 50 / 80 / 300 (rare) pièces, ouverts après 1 / 2 / 4 / 6 leçons.
- Caresse : +4 amour (+2 si ventre < 30, le « fossé émotionnel »), une caresse comptée toutes les 4 s.
- Malade : ventre ou amour sous 20 depuis plus de 6 h (dérivé, sans cron).
- Leçons : réussie à 8/10, la suivante s'ouvre (progression dans `lesson_progress`, RPC `get_progress` / `complete_lesson`).
- Croissance de l'animal : échelle 0.8 → 1.25 selon l'xp ; niveau = 1 + xp/20.
- Duel (`migrations/003_duel.sql`) : mise 10/15/20 débitée aux deux à l'acceptation (invitation valable 30 s) ; 3 s de compte à rebours puis 60 s ; 1 point par phrase reconstruite, au plus 1 par seconde ; le gagnant prend 2 × mise, égalité = remboursement. Ne nourrit pas l'animal, hors plafond de pièces. Règlement paresseux dans `get_state` (sans cron). Le serveur ne vérifie pas la justesse des phrases (contenu côté client) : triche possible par script, acceptée entre vous deux.
- Les constantes d'affichage côté client (`src/lib/supabase.ts`) doivent rester alignées avec le SQL.

## Stack
- **Vite 8 + React 19 + TypeScript**, `base: '/Capy/'`. Build dans `dist/`, déployé par GitHub Actions (`.github/workflows/deploy.yml`, à chaque push sur `main`, tests compris). Pas de service worker. Les fichiers JS/CSS portent un hash : pas de souci de cache.
- **Three.js 0.170** (npm). Animaux et jouets = modèles GLB (`public/models/`, générés avec Higgsfield). **Lieux de vie construits en code** (`js/rooms.js`) : grands (fond à `BACK_Z = -5.5`, zone de balade de rayon `WALK_RADIUS`), ils remplissent tout le cadre et la caméra suit doucement l'animal sur les côtés (`CAM_FOLLOW`) ; vides au départ (on y voit seulement les jouets achetés). Chat → salon (parquet, mur crème, frise de pagne, deux fenêtres sur le coucher de soleil) ; chien → jardin (pelouse, palissade crème, ciel du cadre) ; capybara → berge (sable, rivière, rive d'en face avec roseaux, ciel). Textures dessinées au canvas avec les couleurs de `global.css` ; ce qui est debout est en aplat (`MeshBasicMaterial`), les sols prennent la lumière. Vue plongeante de trois quarts. **Squelette construit en code** (`js/rig.js`, les modèles générés étant d'un seul bloc) : racine, bassin, poitrine, tête, queue, 4 pattes, placés selon `ANATOMY` (fractions de la boîte du modèle, repérées sur sa silhouette) avec des poids lissés entre les zones ; poses `lie`, `sit`, `sleep` (en boule, tête posée, queue enroulée), marche (pattes en diagonale), regard (tête), battement de queue. Aperçu de toutes les poses : `/Capy/design/apercu-rig.html` (`?poids=1` : couleur de l'os de chaque point). Il s'assoit, se couche, dort souvent couché s'il va bien (Zzz), et **se couche quand on le caresse longtemps**. Il se balade dans sa pièce (en se dandinant), se couche, renifle, regarde autour de lui et va jouer avec ses jouets ; triste, il se couche surtout et marche lentement ; heureux, il joue et fait des petits sauts. Le toucher : il se relève et se tourne vers nous ; toucher un jouet : il va jouer avec. **Lancer un jouet** : on tient un petit jouet (`FETCH` dans `js/models3d.js` : balle et poisson du chat ; bâton, ballon, mandarine et poulet du chien ; ballon et pastèque du capybara), on le glisse et on le lâche : il vole, rebondit, roule (physique pure dans `js/fetch.js`, testée), l'animal le regarde, court le chercher même hors du cadre, le prend dans sa gueule et le rapporte devant nous. **Il sort parfois du cadre** (activité `roam`, seulement son propre animal : 20 à 60 s hors champ, puis il revient) ; la bulle dit « Ton chat est parti se promener » et un bouton **Appeler** le fait revenir en trottinant (`call`). Si on le nourrit pendant son absence, il revient manger. L'animal de l'autre (Espionner) reste toujours dans le cadre. Mouvements réduits (réglage iPhone) : il ne se déplace plus. **Expressions** (`js/emotes.js`) : bulles d'émotion dessinées au canvas au-dessus de la tête (cœurs qui s'envolent pendant une caresse, Zzz pendant la sieste d'un animal qui va bien, gamelle s'il a faim, larme s'il est triste, note s'il est heureux, « ? » en reniflant, « ! » en allant jouer, étoile en jouant), et mouvements « dessin animé » (se tasser avant de sauter, s'étirer, s'écraser à l'atterrissage, tête penchée, sautille en marchant). L'animal de l'autre montre aussi ses bulles : on voit s'il a faim. Plus de clignement, de queue qui remue ni de mandarine (les anciens animaux en code ont été retirés). La caméra recule selon la largeur du cadre (`FIT_HALF_WIDTH`) et sa hauteur (`FIT_HALF_HEIGHT`), divisé par l'option `zoom` ; `shiftUp` décale l'image verticalement. Pas de React Three Fiber : `createAnimal` est branché dans React par `PetStage`.
- **Supabase** (`@supabase/supabase-js` v2) : Auth email/mot de passe + RPC Postgres. Projet : `mevnzobjecijiajkbjny`.
- **Format téléphone figé** : `body` est fixe (`position: fixed`, `overflow: hidden`), la page ne défile ni ne rebondit jamais ; chaque `Screen` fait exactement `100dvh` et ne défile à l'intérieur que si son contenu dépasse (petit iPhone, leçon longue). Objectif : **aucun écran ne défile**, même dans Safari avec ses barres (~664 px de haut) et sur iPhone SE (667). Sur l'accueil, la caméra et le choix de l'animal, le cadre 3D prend toute la hauteur restante (`flex: 1`) ; l'inscription est resserrée (`.compact`, titre réduit sous 720 px de haut), et la caméra 3D recule aussi selon la hauteur du cadre (`FIT_HALF_HEIGHT`).
- **Menu latéral** (`SideMenu` dans `ui.tsx`, ouvert par le bouton en haut à gauche de `TopBar` dès qu'on est connecté) : salutation, langue FR/ES, « Se déconnecter ». La barre du haut n'affiche pas le nom de l'app (seulement menu + pièces) ; « Capy » (`Brand`) apparaît au chargement, en titre de l'inscription et en tête du menu. Plus de bouton de déconnexion en bas des écrans ; avant connexion, le choix de langue reste dans la barre.
- Style : CSS Modules + variables de thème dans `src/styles/global.css`. Animations : Motion (`motion/react`). Icônes : Lucide. Polices (Fontsource, auto-hébergées) : Young Serif (titres), Atkinson Hyperlegible Next (texte).

## Direction visuelle : « carnet de voyage Kinshasa ↔ Madrid »
- Papier crème granuleux, encre vert forêt, accents tomate et moutarde. Éléments en « autocollants » : bord d'encre 2 px + ombre décalée (`--shadow`), qui s'enfoncent au toucher.
- **Pas d'emoji dans l'interface** (ni icône, ni drapeau, ni statut) : icônes Lucide, drapeaux dessinés (`src/components/Flag.tsx`), jeton de pièce dessiné (`CoinIcon`). Pas de dégradé violet, pas de verre flou, pas de labels en majuscules espacées.
- Statut de l'animal = bulle de BD ; niveau = tampon ; leçon = ticket perforé ; motif de pagne (cercles concentriques) en décor.
- Toute nouvelle couleur, ombre ou rayon passe par une variable de `global.css`.

## Structure
- `index.html` + `src/main.tsx` : point d'entrée (polices, styles, `<App />`).
- `src/app/context.tsx` : état serveur (`get_state`), langue, toast, leçons réussies, canal temps réel du couple. L'écran se déduit de l'état (pas de routeur) ; par-dessus l'accueil, une « vue » (`lesson`, `quiz`, `end`, `duel`, `games`, `spy`, `pet`, `shop`). Les vues `games`, `spy`, `pet` et `shop` sont « passives » (`isBusy`) : les rafraîchissements continuent et un duel `live` y ouvre la vue duel automatiquement, sauf s'il a été quitté. En sortant d'un duel, on revient sur la page Jeux.
- `src/App.tsx` : aiguillage des écrans avec transitions (`AnimatePresence`).
- `src/lib/` : `supabase.ts` (client, wrappers RPC, `joinPairChannel`, constantes alignées avec le SQL), `i18n.ts` (textes fr/es ; qui apprend le lingala → es), `game.ts` (statut, niveau, croissance), `types.ts` (forme des réponses RPC).
- `src/screens/` : `Auth`, `Setup` (profil, liaison, choix, attente), `Home` (accueil + `MyPetStage`, le cadre de mon animal à deux tailles, + `PetScreen` agrandi + `SpyScreen`, la caméra), `Games` (page Jeux + `PageHead`, en-tête avec retour), `Shop` (boutique), `Lesson` (explication, quiz, fin), `Duel` (carte du duel, affichée sur la page Jeux, + écran de jeu).
- `src/components/` : `ui.tsx` (Screen, TopBar, Button, IconButton, Field, Card, Toast, LangSwitch, Coins), `PetStage` (un animal dans un cadre, `dispose` au démontage), `Tiles` (étiquettes, partagé quiz/duel), `Flag`.
- `public/` : servi tel quel : `audio/`, `icons/`, `manifest.json`.
- `design/` : sources de création, non publiées. Toute génération liée au projet est enregistrée ici ; l'image choisie sert ensuite à produire le modèle 3D de l'app.
  - `design/animaux/references/` : animaux (variantes A/B). Choisis : capybara A, chat B, chien B.
  - `design/lieux/references/` et `design/jouets/references/` : anciens lieux de vie (dioramas ronds, remplacés par `js/rooms.js`) et planches de 4 jouets par animal, variantes A/B, chacun avec `planche.jpg`. Jouets choisis : planches B des trois animaux.
  - `design/jouets/decoupes/` : chaque jouet découpé de sa planche (un objet par image, pour la conversion 3D).
  - `apercu-3d.png` dans chaque dossier : rendu des GLB sous plusieurs angles.
  - `design/apercu-rig.html` : chaque espèce dans chaque pose du squelette.
  - `design/apercu-3d.html` : aperçu des GLB sous trois angles (`npm run dev` → `/Capy/design/apercu-3d.html?m=capybara,chat`).
- `public/models/` : modèles 3D (GLB, Higgsfield / Meshy v7, une texture JPEG chacun). Animaux : `capybara.glb`, `chat.glb`, `chien.glb` (10 000 triangles). Jouets : `jouets/<espèce>-<jouet>.glb` (4 000 triangles). Allégés par `tools/optimize_models.mjs` : 5,5 Mo en tout (une scène complète ≈ 1,8 Mo).
- `js/models3d.js` : chargement des GLB (une fois, puis clonés : ressources partagées marquées `userData.shared`), mise à l'échelle au sol (`placeModel`), hauteur du sol d'une pièce (`groundAt`), liste `TOYS` des jouets par espèce.
- `js/behavior.js` : la « vie » de l'animal, logique pure testée (`tests/behavior.test.mjs`) : carte des endroits praticables (`buildWalkMap`, à partir des hauteurs du décor et des jouets posés), chemin dégagé, choix de l'activité selon l'humeur (`actionWeights`).
- `js/fetch.js` : physique du lancer (`throwVelocity`, `stepThrown`), testée par `tests/fetch.test.mjs`.
- `js/rig.js` : squelette des animaux (`rigAnimal(group, species)` → `pose(p)`) ; poids calculés une fois par géométrie (partagée). Ajouter une espèce = son entrée dans `ANATOMY`, vérifiée avec `design/apercu-rig.html?poids=1`.
- `js/rooms.js` : les pièces (`createRoom(species)`), fond à `BACK_Z`, sol plat ; textures en cache, jamais libérées.
- `js/animals.js` : `createAnimal` (animal + lieu de vie + jouets possédés : option `toys`, liste de noms de modèles, mise à jour par `setToys` ; `eat()` = réaction au repas : gamelle, puis cœur et saut). Toucher un jouet le fait sauter et l'animal se tourne vers lui (pur spectacle, rien côté serveur). Places des jouets : `TOY_SPOTS`. Ajouter une espèce = `public/models/<espèce>.glb` + sa pièce dans `BUILD` de `js/rooms.js` + ses jouets dans `TOYS` + une entrée dans `SPECIES` + le check SQL `pets.species`, puis `node tools/optimize_models.mjs`.
- `js/catalog.js` : catalogue de la boutique côté client (noms fr/es, image, modèle ; `shopStatus`, `ownedToys`). Mêmes id que la table SQL `shop_items` : `tests/shop.test.mjs` vérifie la correspondance, les modèles et les images. Ajouter un objet = une ligne dans `004_shop.sql` (et `schema.sql`) + une entrée ici (+ son image).
- `tools/shop_images.mjs` : images de la boutique (`public/shop/<id>.webp`, 256 px) à partir de `design/jouets/decoupes/`.
- `js/duel.js` : logique pure du duel (mises possibles, pioche des phrases, position de la corde).
- `js/voice.js` : les voix.
  - **Où** : seulement dans l'exercice à étiquettes du quiz (mot au tap, bouton « écouter » de la phrase dès le début, phrase relue après « Vérifier », voix coupée mémorisée). Ni QCM, ni transformations, ni duel.
  - **Choix des voix** : dans `VOICES`. Formule gratuite : seules les voix « premade » passent par l'API (Alice pour le lingala, Matilda pour l'espagnol, provisoires). Mbayo et Joshua demandent un abonnement.
  - **Fichiers** : les MP3 sont dans `public/audio/<langue>/`, nommés par un hash du texte (`wordKey` / `phraseKey`), sans manifeste.
- `tools/gen_audio.mjs` : génère les MP3 via l'API ElevenLabs (clé `ELEVENLABS_API_KEY` dans `.env`, ignoré par git). Options : `--dry-run`, `--only`, `--limit`, `--redo "<texte>"`, `--redo-all`, `--prune`.
  - **Après toute modification de `lessons.js` ou une leçon passée en `verified` : `node tools/gen_audio.mjs` puis `node tools/check_lessons.mjs`**, qui signale tout texte sans audio.
- `js/arena.js` : le terrain 3D du duel, en haut de l'écran : les deux animaux tirent à la corde (`setTug`, `pull`, `finish`, `dispose`). Charge les animaux GLB ; la corde s'accroche à l'avant du museau (boîte englobante). L'accueil est démonté pendant le duel (ses scènes sont libérées) et le terrain est libéré en sortant (limite de contextes WebGL sur iPhone).
- `js/lessons.js` : **le contenu des leçons** (clés `lingala` / `espagnol` = valeur de `profiles.learning`). Une leçon = une structure de phrase (principe 80/20) : explication dans la langue de l'apprenant, découpage, 8 à 12 phrases, transformations. Une phrase n'apparaît que dans une leçon ; ne jamais renommer un `id`.
- **Lingala : une leçon n'est visible (`verified: true`) qu'après relecture de Glady.**
- `js/course.js` : logique pure des leçons (session, étiquettes, leçon en cours), testée par `node --test tests/*.mjs` (Node 24 n'accepte plus `node --test tests/`).
- `tools/check_lessons.mjs` : contrôle du contenu, à lancer après toute modification de `lessons.js`.
- `config.js` : URL + clé publishable (publiques par conception).
- `supabase/schema.sql` : tables, RLS, RPC. **Repart de zéro à chaque exécution (DROP), progression des leçons comprise.** Sur la base existante, appliquer les fichiers de `supabase/migrations/` (additifs, relançables) : `002_lessons.sql`, `003_duel.sql`, `004_shop.sql`. Une migration se teste localement contre un vrai Postgres (PGlite, avec `auth.uid()` simulé) avant d'être collée dans Supabase.
- `tools/optimize_models.mjs` : allège les GLB (textures JPEG 1024 px, 512 px pour les jouets) depuis `design/*/glb-originaux/` (hors git) vers `public/models/`. À relancer après toute nouvelle génération 3D.
- `tools/duel_smoke.mjs` : test de fumée des RPC du duel contre le vrai Supabase (~75 s ; `--setup` crée juste deux comptes reliés avec 10 🪙). Crée des comptes `mbote.test.duel…` à supprimer ensuite.

## Sécurité
- Tables : RLS activée sans policy et `REVOKE ALL` pour anon/authenticated. Aucun accès direct (vérifié : 42501).
- Écritures et lectures uniquement via des RPC `security definer` + `auth.uid()` ; exécution réservée à `authenticated`.
- La paire est limitée à 2 personnes par `unique (pair_id, slot)`, et le code est remis à NULL après usage (vérifié en test).
- Les fonctions internes (`_pet_json`, `_decay`, `_duel_json`, `_close_duel`, `_settle_duels`, `_lessons_passed`) sont révoquées pour `authenticated` : Supabase leur donne EXECUTE par défaut, `revoke … from public` ne suffit pas.
- Realtime : canal **privé** `duel:<pair_id>`, seule policy RLS du projet (sur `realtime.messages`, via `_in_duel_topic`). « Allow public access » doit rester **désactivé** dans Realtime → Settings. Le canal ne sert qu'à l'affichage : pièces et scores passent par les RPC.
- **Ne jamais mettre la clé `service_role`/secret dans le front.** Les textes utilisateur passent par `textContent`, jamais `innerHTML`.

## Tester
- Local : `npm install` une fois, puis `npm run dev` → http://127.0.0.1:5173/Capy/ (`npx vite --host` pour l'ouvrir depuis l'iPhone sur le même Wi-Fi).
- Avant de livrer : `npx tsc -b`, `npx oxlint src`, `npm test`, `node tools/check_lessons.mjs`, `npm run build`.
- Test E2E Playwright à 2 utilisateurs : il crée de vrais comptes de test dans Supabase (à supprimer ensuite dans Authentication → Users).

## Roadmap
Voir **`FUTUR_FEATURES.md`** : c'est la liste priorisée des prochaines fonctionnalités (boutique, accessoires, voix, malade, mort, évolution, mini-jeux, défis, espèces, mots dans l'app). Tiens-la à jour à chaque fonctionnalité livrée ou ajoutée.

## En ligne
- App : https://grvdi243.github.io/Capy/ (GitHub Pages ; source « GitHub Actions » une fois la version React fusionnée sur `main`)
- Dépôt : https://github.com/Grvdi243/Capy
