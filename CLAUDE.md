# Mboté Hola : CLAUDE.md

Une app pour apprendre les langues à deux : Glady apprend l'espagnol, Christina apprend le lingala. **Chacun choisit l'animal dont l'autre prendra soin.** On voit la progression de l'autre à travers l'état de son animal, sans score. Le projet est **vibecodé** : Claude écrit le code, Glady teste et décide.

## Parcours
1. Inscription : prénom + langue à apprendre + email/mot de passe (la confirmation d'email est désactivée dans Supabase).
2. Liaison : A crée un code (6 caractères, usage unique, 15 min), B le saisit.
3. Chacun choisit l'animal de l'autre (capybara, chat, chien). Le choix est définitif.
4. Accueil : son animal (à caresser) dans un cadre qui contient aussi son statut, son niveau et ses jauges, ses pièces, la leçon en cours de SA langue (explication + 10 exercices, dont 3 en révision ; dans les exercices à étiquettes, on entend chaque mot et la phrase entière), et le cadre de l'animal de l'autre, sur le même modèle (statut « Le chat de Christina a faim » + jauges compactes, sans chiffres).
5. Duel ⚔️ : si l'autre a l'app ouverte, on le défie avec une mise ; 60 s de phrases à reconstruire. Écran coupé en deux : en haut, les deux animaux tirent à la corde (chaque point = un coup de corde), en bas les questions. Le gagnant prend le pot.

## Règles du jeu (côté serveur, `supabase/schema.sql`)
- Ventre −2/h, amour −3/h (baisse linéaire calculée avec `now()` du serveur).
- Bonne réponse : +5 ventre, +1 xp, +2 pièces (plafond de 100 pièces/jour). Anti-spam : un repas toutes les 20 s.
- Caresse : +4 amour (+2 si ventre < 30, le « fossé émotionnel »), une caresse comptée toutes les 4 s.
- Malade : ventre ou amour sous 20 depuis plus de 6 h (dérivé, sans cron).
- Leçons : réussie à 8/10, la suivante s'ouvre (progression dans `lesson_progress`, RPC `get_progress` / `complete_lesson`).
- Croissance de l'animal : échelle 0.8 → 1.25 selon l'xp ; niveau = 1 + xp/20.
- Duel (`migrations/003_duel.sql`) : mise 10/15/20 débitée aux deux à l'acceptation (invitation valable 30 s) ; 3 s de compte à rebours puis 60 s ; 1 point par phrase reconstruite, au plus 1 par seconde ; le gagnant prend 2 × mise, égalité = remboursement. Ne nourrit pas l'animal, hors plafond de pièces. Règlement paresseux dans `get_state` (sans cron). Le serveur ne vérifie pas la justesse des phrases (contenu côté client) : triche possible par script, acceptée entre vous deux.
- Les constantes d'affichage côté client (`js/store.js`) doivent rester alignées avec le SQL.

## Migration React (branche `react`, en cours)
- Front réécrit en **Vite 8 + React 19 + TypeScript**, `base: '/Capy/'`. `main` reste l'app vanilla en ligne jusqu'à la parité.
- Étapes : 1) squelette, connexion, liaison, choix ✅ 2) accueil ✅ 3) leçon, quiz, voix 4) duel 5) déploiement par GitHub Actions et bascule de la source Pages.
- `src/app/context.tsx` porte l'état serveur et déduit l'écran (pas de routeur). `src/lib/` : client Supabase typé (port de `js/store.js`), textes fr/es, règles d'affichage. `src/screens/` : un fichier par groupe d'écrans. `src/components/` : `ui.tsx` (Button, Field, Screen, TopBar, Toast) et `PetStage` (branche `createAnimal` dans React, `dispose` au démontage).
- Style : CSS Modules + variables de thème dans `src/styles/global.css` (relief « clay »), police Nunito (Fontsource), icônes Lucide (pas d'emoji-icône), transitions Motion.
- La logique pure reste dans `js/` (`lessons.js`, `course.js`, `duel.js`, `voice.js`, `animals.js`, `arena.js`) et ses tests ne changent pas. `js/app.js` et `js/store.js` servent de référence jusqu'à la fin du portage, puis seront supprimés.
- Fichiers servis tels quels dans `public/` : `audio/`, `icons/`, `manifest.json`.
- Commandes : `npm run dev` (http://127.0.0.1:5173/Capy/), `npm run build`, `npm test`, `npx tsc -b`, `npx oxlint src`.

## Stack
- PWA statique en HTML/CSS/JS vanilla, avec des modules ES. Pas de build, pas de service worker (choix volontaire, pour éviter les bugs de cache).
- **Three.js 0.170** via CDN jsdelivr et `importmap`. Animaux modélisés en code dans `js/animals.js` (`MODELS.capybara/chat/chien`) : respiration, clignement, tristesse, queue qui remue, saut, caresse ; mandarine du capybara quand il est heureux. La caméra recule selon la largeur du cadre (`FIT_HALF_WIDTH`) et l'option `shiftUp` remonte l'image pour laisser la place aux jauges posées dans le cadre.
- **Supabase** (supabase-js v2 via CDN) : Auth email/mot de passe + RPC Postgres. Projet : `mevnzobjecijiajkbjny`.
- Hébergement prévu : GitHub Pages (HTTPS).

## Structure
- `index.html` : écrans auth, profile, pair, choose, waiting, home, lesson, quiz, end ; styles.
- `js/app.js` : routage selon `get_state()`, i18n fr/es (la langue suit le profil : qui apprend le lingala → es), écran leçon, exercices (QCM, étiquettes, transformations), caresses.
- `js/animals.js` : les animaux 3D. Ajouter une espèce = un `MODELS.x()` + une entrée dans `SPECIES` + le check SQL `pets.species`.
- `js/store.js` : client Supabase, wrappers RPC et `joinPairChannel` (canal temps réel de la paire).
- `js/duel.js` : logique pure du duel (mises possibles, pioche des phrases, position de la corde).
- `js/voice.js` : les voix.
  - **Où** : seulement dans l'exercice à étiquettes du quiz (mot au tap, 🔊 de la phrase dès le début, phrase relue après « Vérifier », 🔇 mémorisé). Ni QCM, ni transformations, ni duel.
  - **Choix des voix** : dans `VOICES`. Formule gratuite : seules les voix « premade » passent par l'API (Alice pour le lingala, Matilda pour l'espagnol, provisoires). Mbayo et Joshua demandent un abonnement.
  - **Fichiers** : les MP3 sont dans `audio/<langue>/`, nommés par un hash du texte (`wordKey` / `phraseKey`), sans manifeste.
- `tools/gen_audio.mjs` : génère les MP3 via l'API ElevenLabs (clé `ELEVENLABS_API_KEY` dans `.env`, ignoré par git). Options : `--dry-run`, `--only`, `--limit`, `--redo "<texte>"`, `--redo-all`, `--prune`.
  - **Après toute modification de `lessons.js` ou une leçon passée en `verified` : `node tools/gen_audio.mjs` puis `node tools/check_lessons.mjs`**, qui signale tout texte sans audio.
- `js/arena.js` : le terrain 3D du duel, en haut de l'écran : les deux animaux tirent à la corde (`setTug`, `pull`, `finish`, `dispose`). Réutilise `MODELS` de `animals.js`. Pendant le duel, les animaux de l'accueil sont en pause (`setPaused`) et le terrain est libéré en sortant (limite de contextes WebGL sur iPhone).
- `js/lessons.js` : **le contenu des leçons** (clés `lingala` / `espagnol` = valeur de `profiles.learning`). Une leçon = une structure de phrase (principe 80/20) : explication dans la langue de l'apprenant, découpage, 8 à 12 phrases, transformations. Une phrase n'apparaît que dans une leçon ; ne jamais renommer un `id`.
- **Lingala : une leçon n'est visible (`verified: true`) qu'après relecture de Glady.**
- `js/course.js` : logique pure des leçons (session, étiquettes, leçon en cours), testée par `node --test tests/*.mjs` (Node 24 n'accepte plus `node --test tests/`).
- `tools/check_lessons.mjs` : contrôle du contenu, à lancer après toute modification de `lessons.js`.
- `config.js` : URL + clé publishable (publiques par conception).
- `supabase/schema.sql` : tables, RLS, RPC. **Repart de zéro à chaque exécution (DROP), progression des leçons comprise.** Sur la base existante, appliquer les fichiers de `supabase/migrations/` (additifs, relançables) : `002_lessons.sql`, `003_duel.sql`.
- `tools/duel_smoke.mjs` : test de fumée des RPC du duel contre le vrai Supabase (~75 s ; `--setup` crée juste deux comptes reliés avec 10 🪙). Crée des comptes `mbote.test.duel…` à supprimer ensuite.

## Sécurité
- Tables : RLS activée sans policy et `REVOKE ALL` pour anon/authenticated. Aucun accès direct (vérifié : 42501).
- Écritures et lectures uniquement via des RPC `security definer` + `auth.uid()` ; exécution réservée à `authenticated`.
- La paire est limitée à 2 personnes par `unique (pair_id, slot)`, et le code est remis à NULL après usage (vérifié en test).
- Les fonctions internes (`_pet_json`, `_decay`, `_duel_json`, `_close_duel`, `_settle_duels`) sont révoquées pour `authenticated` : Supabase leur donne EXECUTE par défaut, `revoke … from public` ne suffit pas.
- Realtime : canal **privé** `duel:<pair_id>`, seule policy RLS du projet (sur `realtime.messages`, via `_in_duel_topic`). « Allow public access » doit rester **désactivé** dans Realtime → Settings. Le canal ne sert qu'à l'affichage : pièces et scores passent par les RPC.
- **Ne jamais mettre la clé `service_role`/secret dans le front.** Les textes utilisateur passent par `textContent`, jamais `innerHTML`.

## Tester
- Local : `python -m http.server 8765` dans ce dossier, puis http://127.0.0.1:8765
- Test E2E Playwright à 2 utilisateurs : il crée de vrais comptes de test dans Supabase (à supprimer ensuite dans Authentication → Users).

## Roadmap
Voir **`FUTUR_FEATURES.md`** : c'est la liste priorisée des prochaines fonctionnalités (boutique, accessoires, voix, malade, mort, évolution, mini-jeux, défis, espèces, mots dans l'app). Tiens-la à jour à chaque fonctionnalité livrée ou ajoutée.

## En ligne
- App : https://grvdi243.github.io/Capy/ (GitHub Pages, branche `main`, racine)
- Dépôt : https://github.com/Grvdi243/Capy
