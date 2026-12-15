# Mboté Hola : CLAUDE.md

Une app pour apprendre les langues à deux : Glady apprend l'espagnol, sa copine apprend le lingala. Ils prennent soin ensemble d'un capybara 3D partagé, « Capy ». Le projet est **vibecodé** : Claude écrit le code, Glady teste et décide.

## Principe de jeu
- **Apprendre = nourrir** : chaque bonne réponse au quiz donne +5 au ventre et +1 xp.
- **Caresser = amour** : glisser le doigt sur Capy donne +4 amour, ou seulement +2 s'il a faim (le « fossé émotionnel »). Une caresse compte au maximum toutes les 4 s.
- Les jauges baissent avec le temps : ventre −2/h, amour −3/h.
- Capy grandit avec l'xp (échelle de 0.8 à 1.25). La mandarine sur sa tête apparaît quand ventre et amour sont tous les deux > 75.
- Les règles sont dupliquées dans `js/store.js` (`RULES`) et `supabase/schema.sql`. **Toute modification doit être faite dans les deux.**

## Stack
- PWA statique en HTML/CSS/JS vanilla, avec des modules ES. Pas de build, pas de service worker (choix volontaire, pour éviter les bugs de cache).
- **Three.js 0.170** via CDN jsdelivr et `importmap` (`index.html`). Le capybara est modélisé en code (`js/capybara.js`), avec `MeshToonMaterial`.
- **Supabase** (supabase-js v2 via CDN, import dynamique) pour partager Capy. Si `config.js` est vide, l'app passe en **mode local** (localStorage).
- Hébergement prévu : GitHub Pages (HTTPS).

## Structure
- `index.html` : écrans (name, login, home, quiz, end) et styles.
- `js/app.js` : UI, i18n fr/es, quiz, caresses.
- `js/capybara.js` : scène 3D et animations (respiration, clignement, tristesse, saut, caresse).
- `js/store.js` : `LocalStore` / `SupabaseStore`, même interface `load()/feed(n)/pet()`.
- `js/words.js` : **les listes de mots** (le seul fichier à modifier pour le contenu).
- `config.js` : URL Supabase et clé anon (publiques par conception).
- `supabase/schema.sql` : tables, RLS, fonctions RPC.

## Sécurité (Supabase)
- RLS activée. Seuls les `auth.uid()` présents dans `members` peuvent lire.
- Aucune écriture directe : uniquement via les RPC `feed`/`pet` (security definer + `is_member()`), avec l'heure du serveur (`now()`) et un anti-spam.
- **Ne jamais mettre la clé `service_role` dans le front.**
- Le prénom et les textes sont toujours insérés avec `textContent`, jamais `innerHTML`.

## Tester
- Local : `python -m http.server 8765` dans ce dossier, puis http://127.0.0.1:8765
- Sur iPhone : ouvrir l'URL GitHub Pages dans Safari → Partager → « Sur l'écran d'accueil ».

## Roadmap (V2+)
- Enregistrer les voix (MediaRecorder, probablement `audio/mp4` sur iOS, à vérifier) dans le Storage Supabase privé.
- Barre de vie et mort (agonie visible sur plusieurs jours, avertissements, renaissance qui garde l'historique).
- Mini-jeux avec Capy, défis/scores entre eux deux, notifications.
- Ajouter des mots depuis l'app.
