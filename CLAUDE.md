# Mboté Hola : CLAUDE.md

Une app pour apprendre les langues à deux : Glady apprend l'espagnol, Christina apprend le lingala. **Chacun choisit l'animal dont l'autre prendra soin.** On voit la progression de l'autre à travers l'état de son animal, sans score. Le projet est **vibecodé** : Claude écrit le code, Glady teste et décide.

## Parcours
1. Inscription : prénom + langue à apprendre + email/mot de passe (la confirmation d'email est désactivée dans Supabase).
2. Liaison : A crée un code (6 caractères, usage unique, 15 min), B le saisit.
3. Chacun choisit l'animal de l'autre (capybara, chat, chien). Le choix est définitif.
4. Accueil : son animal (à caresser), ses jauges, ses pièces, le quiz de SA langue, et une carte avec l'animal de l'autre (« Le chat de Christina a faim »).

## Règles du jeu (côté serveur, `supabase/schema.sql`)
- Ventre −2/h, amour −3/h (baisse linéaire calculée avec `now()` du serveur).
- Bonne réponse : +5 ventre, +1 xp, +2 pièces (plafond de 100 pièces/jour). Anti-spam : un repas toutes les 20 s.
- Caresse : +4 amour (+2 si ventre < 30, le « fossé émotionnel »), une caresse comptée toutes les 4 s.
- Malade : ventre ou amour sous 20 depuis plus de 6 h (dérivé, sans cron).
- Croissance de l'animal : échelle 0.8 → 1.25 selon l'xp ; niveau = 1 + xp/20.
- Les constantes d'affichage côté client (`js/store.js`) doivent rester alignées avec le SQL.

## Stack
- PWA statique en HTML/CSS/JS vanilla, avec des modules ES. Pas de build, pas de service worker (choix volontaire, pour éviter les bugs de cache).
- **Three.js 0.170** via CDN jsdelivr et `importmap`. Animaux modélisés en code dans `js/animals.js` (`MODELS.capybara/chat/chien`) : respiration, clignement, tristesse, queue qui remue, saut, caresse ; mandarine du capybara quand il est heureux.
- **Supabase** (supabase-js v2 via CDN) : Auth email/mot de passe + RPC Postgres. Projet : `mevnzobjecijiajkbjny`.
- Hébergement prévu : GitHub Pages (HTTPS).

## Structure
- `index.html` : écrans auth, profile, pair, choose, waiting, home, quiz, end ; styles.
- `js/app.js` : routage selon `get_state()`, i18n fr/es (la langue suit le profil : qui apprend le lingala → es), quiz, caresses.
- `js/animals.js` : les animaux 3D. Ajouter une espèce = un `MODELS.x()` + une entrée dans `SPECIES` + le check SQL `pets.species`.
- `js/store.js` : client Supabase et wrappers RPC.
- `js/words.js` : **les listes de mots** (clés `lingala` / `espagnol` = valeur de `profiles.learning`).
- `config.js` : URL + clé publishable (publiques par conception).
- `supabase/schema.sql` : tables, RLS, RPC. **Repart de zéro à chaque exécution (DROP).**

## Sécurité
- Tables : RLS activée sans policy et `REVOKE ALL` pour anon/authenticated. Aucun accès direct (vérifié : 42501).
- Écritures et lectures uniquement via des RPC `security definer` + `auth.uid()` ; exécution réservée à `authenticated`.
- La paire est limitée à 2 personnes par `unique (pair_id, slot)`, et le code est remis à NULL après usage (vérifié en test).
- **Ne jamais mettre la clé `service_role`/secret dans le front.** Les textes utilisateur passent par `textContent`, jamais `innerHTML`.

## Tester
- Local : `python -m http.server 8765` dans ce dossier, puis http://127.0.0.1:8765
- Test E2E Playwright à 2 utilisateurs : il crée de vrais comptes de test dans Supabase (à supprimer ensuite dans Authentication → Users).

## Roadmap
- Étape 5 : boutique (nourriture, accessoires) pour son propre animal, avec option « offrir » à l'animal de l'autre.
- Étape 6 : accessoires 3D (chapeau, écharpe, nœud, lunettes) sur des ancres tête/cou.
- Étape 7 : mort (agonie visible, avertissements), règles anti-abus pour le changement d'animal.
- Voix enregistrées (MediaRecorder, probablement `audio/mp4` sur iOS, à vérifier), mini-jeux, plus d'espèces (singe, tortue, rat).
