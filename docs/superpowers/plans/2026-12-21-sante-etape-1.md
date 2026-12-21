# Santé et maladies, étape 1 (socle + fièvre) : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** une jauge Santé (pansement), la fièvre par négligence, l'animal malade qui refuse de manger et ne ressent plus les caresses, la trousse de soins posée d'un geste, la guérison avec surprise.

**Architecture :** tout côté serveur et paresseux (sans cron), comme les urgences : migration `024_sante.sql` (santé stockée + déclencheur qui la fige, table `pet_illnesses`, `cure`), sans aucune maladie tirée (`_illness_kinds` vide) ; `025_maladie_fievre.sql` allume la fièvre une fois l'app en ligne. Côté app : jauge, bouton Soigner, comportement malade et geste du soin dans `js/animals.js`.

**Tech Stack :** Postgres (Supabase, RPC `security definer`), PGlite pour les tests SQL, React 19 + TypeScript, Three.js 0.170, `node --test`.

**Spec :** `docs/superpowers/specs/2026-12-21-sante-maladies-design.md` (lire en entier avant de commencer).

## Global Constraints
- Taux : santé −9/h en négligence (ventre **ou** amour < 20), **hors nuit 22 h – 8 h heure du propriétaire** (`profiles.tz`) ; +6/h quand ventre **et** amour ≥ 50 et pas malade ; plancher 0, plafond 100. Fièvre quand santé < 30.
- Soin : trousse `trousse`, `kind = 'care'`, `species` null, 15 pièces, `need_lessons` 0, `max_qty` 3 ; `cure` → santé = max(santé + 40, 60), +10 amour, ventre ≥ 50, surprise une fois sur trois (5, 10 ou 15 pièces) ; 1 trousse offerte à l'arrivée de l'animal (et 1 à chaque animal existant).
- Répit : aucune maladie dans les 3 jours après une guérison. Convalescence affichée 20 min (`healed`).
- Malade : `eat` refuse, `pet` compté mais 0 amour, pas d'urgence tirée, `prank_mess` refuse, pas de narguer, duel permis.
- `gauges_locked` : santé 100, jamais malade.
- Tout en pièces, jamais en argent réel. Interface : pas d'emoji, icônes Lucide (`Bandage`), couleurs via variables de `global.css`, textes fr + es dans `src/lib/i18n.ts`. Notifications sans emoji, ne répètent pas « Capy ».
- Migrations additives et relançables ; chaque fonction redéfinie part de **sa dernière version** (la dernière dans `supabase/schema.sql`) ; `schema.sql` reçoit la migration en fin de fichier (comme 021 à 023). Fonctions internes `_…` : `revoke all … from public, anon, authenticated`.
- Avant chaque commit d'une tâche : `npx tsc -b`, `npx oxlint src`, `npm test` verts ; commit local seulement (pas de push sans Glady).

Hors de cette étape (spec, étapes suivantes) : séquelles d'urgences (2), maladies au hasard (3), offrir un soin, maladie dans « Pendant ton absence » et objet en surprise (4). `feed` ne donne déjà plus de ventre depuis 021 : rien à changer.

## Review Focus
1. **Le joueur assidu** (repas + caresses à 8 h, 13 h et 19 h, 14 jours) ne tombe jamais malade et garde une santé > 60 → Task 1, test de simulation.
2. **Un `update` qui écrit `health` et `love_at` ensemble** (`cure`) ne perd pas l'écart (+40) à cause du déclencheur → Task 1 (écart) et Task 3 (cure).
3. **Animal verrouillé** (`gauges_locked`) : santé 100 et jamais malade, même négligé 3 jours → Task 1 et Task 2.
4. **Deux `get_state` en même temps** ne créent pas deux maladies (index unique partiel) → Task 2.
5. **App d'avant 024 / 025** : avec 024 seule, aucune maladie n'apparaît et `eat` marche comme avant → Task 2 (test `_illness_kinds` vide).

---

### Task 1 : la jauge Santé (SQL)

**Files :**
- Create : `supabase/migrations/024_sante.sql` (début du fichier)
- Create : `tools/sql_sante_test.mjs` (même ossature que `tools/sql_caresses_test.mjs` : PGlite, `schema.sql` puis 024 deux fois)

**Interfaces :**
- Produces : colonnes `pets.health real not null default 100`, `pets.health_at timestamptz not null default now()`, `pets.ill_since timestamptz` (null = va bien) ; `public._health_down_per_hour() → real` (9), `public._health_up_per_hour() → real` (6) ; `public._health(p public.pets, p_at timestamptz, p_tz text) → real` ; déclencheur `pets_health` (`before update`, fonction `_pets_health()`), nommé pour passer **avant** `pets_lock` ; `_pets_lock()` étendu (santé 100, `health_at = now()`, `ill_since = null` si verrouillé).

- [ ] **Step 1 : écrire les tests** dans `tools/sql_sante_test.mjs`. Aide : `setPet(hours)` qui recule `hunger_at`, `love_at`, `health_at` de N heures (simule le temps), fuseau du compte = `'UTC'` pour des nuits prévisibles.
  - `"négligé 8 h de jour : santé sous 30"` : ventre 100, amour 100 à 08:00 UTC ; `_health` à 08:00 + 4 h (amour < 20 à ~12:00) + 8 h de négligence → < 30 ; à +11 h 40 (7 h 40 de négligence) → ≥ 30.
  - `"la nuit ne compte pas"` : amour sous 20 de 22:00 à 08:00 → santé inchangée à 08:00.
  - `"remonte de 6/h quand il va bien"` : santé 40, ventre et amour 100 → +6 au bout d'1 h, plafonnée à 100.
  - `"simulation 14 jours, joueur assidu"` : boucle de 14 jours, à 8 h, 13 h et 19 h UTC un repas (`hunger = 100`) et 5 caresses (`love = 100`) via des `update` (le déclencheur fige) ; à chaque passage `assert(_health > 60)`.
  - `"le déclencheur ajoute l'écart"` : un `update pets set health = health + 40, love_at = now()` sur une santé à 30 donne 70 (pas 30).
  - `"verrouillé : 100"` : `gauges_locked = true`, 3 jours sans soin → `_health` = 100.
- [ ] **Step 2 : lancer** `node --test --test-concurrency=1 tools/sql_sante_test.mjs` → échec (`024_sante.sql` absent ou fonctions inexistantes).
- [ ] **Step 3 : écrire le début de `024_sante.sql`** : colonnes, taux, `_health`, `_pets_health`, `_pets_lock` étendu.
  `_health` (algorithme, le reste est libre) :
  ```
  si p.gauges_locked → 100 ; si p_at <= p.health_at → p.health
  W = plus tôt des deux instants où ventre / amour passent sous 50 (hunger_at + greatest(0, hunger-50)/hr h, idem amour)
  N = plus tôt des deux instants où ventre / amour passent sous 20 (même formule avec 20)   -- W <= N toujours
  up   = (ill_since is null) ? 6 × heures de [health_at, p_at] ∩ (−∞, W] : 0
  down = 9 × heures de [health_at, p_at] ∩ [N, +∞) ∩ (créneaux 08:00–22:00 locaux de chaque jour, generate_series sur les dates locales)
  résultat = greatest(0, least(100, p.health + up) − down)
  ```
  `_pets_health` : si `hunger_at`, `love_at`, `ill_since` ou `health` changent (`is distinct from`), `new.health := clamp(_health(OLD, now(), tz du propriétaire) + (new.health − old.health))`, `new.health_at := now()`.
- [ ] **Step 4 : relancer** → tous verts ; puis `for f in tools/sql_*_test.mjs` (tous verts : le déclencheur ne casse pas les autres).
- [ ] **Step 5 : commit** `git add supabase/migrations/024_sante.sql tools/sql_sante_test.mjs && git commit -m "Santé : jauge calculée (négligence de jour, remontée), déclencheur qui la fige"`.

### Task 2 : les maladies et leurs effets (SQL)

**Files :**
- Modify : `supabase/migrations/024_sante.sql` (suite)
- Modify : `tools/sql_sante_test.mjs`

**Interfaces :**
- Consumes : Task 1.
- Produces : table `public.pet_illnesses (id uuid pk default gen_random_uuid(), owner_id uuid not null references profiles(user_id) on delete cascade, kind text not null check (kind in ('fever','paw','cold','sting','plant','hairball','swallowed','thorn','river_water','sunburn')), cause text not null check (cause in ('neglect','urgency','random')), started_at timestamptz not null default now(), cured_at timestamptz, cured_by text check (cured_by in ('owner','partner')), reward int not null default 0, seen_at timestamptz, seen_news boolean not null default false)`, index unique partiel `pet_illnesses_one_open on (owner_id) where cured_at is null`, RLS + `revoke all` ; `public._illness_kinds(p_species text, p_cause text) → text[]` (**vide** dans 024) ; `public._spawn_illness(p_owner uuid) → void` ; `_pet_json` renvoie en plus `health` (arrondi à l'entier), `illness` `{ id, kind, cause, started_at }` ou null, `healed` `{ kind, cured_at, reward }` (guérie depuis moins de 20 min) ou null, et `sick` = `ill_since is not null` ; `eat()` lève `'il est malade'` ; `pet()` (version 023) donne 0 amour si malade ; `get_state()`, `eat()`, `pet()` appellent `_spawn_illness` pour leur propriétaire (get_state aussi pour l'autre).

- [ ] **Step 1 : tests** (dans le test, redéfinir `_illness_kinds` pour renvoyer `array['fever']` quand `p_cause = 'neglect'`, sauf pour le test 024-seule) :
  - `"024 seule : aucune maladie, eat marche"` (avant la redéfinition).
  - `"santé < 30 → fièvre, my_pet.sick, illness.kind = 'fever'"`.
  - `"malade : eat refuse, la portion reste"` (qty inchangée, erreur `il est malade`).
  - `"malade : une caresse ne donne pas d'amour"`.
  - `"deux _spawn_illness de suite : une seule maladie"`.
  - `"verrouillé : jamais malade"`.
  - `"répit : guérie il y a 2 jours, santé < 30 → pas de maladie"` (insérer une maladie `cured_at = now() - 2 days`).
- [ ] **Step 2 : lancer** → échecs attendus.
- [ ] **Step 3 : écrire** la table, `_illness_kinds`, `_spawn_illness` (rien si verrouillé, déjà malade ou guérison < 3 jours ; fièvre si `_health(…, now(), tz) < 30` et `'fever' = any(_illness_kinds(species, 'neglect'))` ; `insert … on conflict do nothing` puis `ill_since = now()` seulement si inséré), `_pet_json` (dernière version : `017_decay_plus.sql`), `eat` (dernière : 007), `pet` (dernière : 023), `get_state` (dernière : 013).
- [ ] **Step 4 : relancer** ce test et tous les `tools/sql_*_test.mjs` → verts.
- [ ] **Step 5 : commit** « Maladies : table, fièvre par négligence (pas encore tirée), repas refusé et caresses sans effet ».

### Task 3 : soigner (SQL)

**Files :** Modify `supabase/migrations/024_sante.sql`, `tools/sql_sante_test.mjs`.

**Interfaces :**
- Produces : ligne `shop_items ('trousse', null, 'care', 15, 0, 3, 1)` (check `shop_items_kind_check` étendu à `'care'`) ; 1 trousse donnée à chaque propriétaire d'animal (`on conflict do nothing`) ; `choose_pet` (dernière : 020) ajoute 1 trousse ; RPC `public.cure(p_illness uuid) → json` (état complet, `get_state()`), `grant execute … to authenticated`.

- [ ] **Step 1 : tests** : `"cure : trousse −1, guérie, santé 30 → 70, amour +10, ventre 10 → 50"` ; `"cure : santé 5 → 60"` ; `"cure deux fois : rien de plus"` (trousses et santé inchangées) ; `"cure sans trousse : erreur pas de trousse"` ; `"cure d'une maladie d'un autre : erreur"` ; `"healed visible 20 min avec reward ∈ {0,5,10,15}"` ; `"nouvel animal : 1 trousse"`.
- [ ] **Step 2 : lancer** → échecs.
- [ ] **Step 3 : écrire** `cure` : un seul `update pets` (santé, amour, `love_at`, ventre, `hunger_at`, `ill_since = null`) pour que le déclencheur fige une fois ; surprise `case when random() < 1/3.0 then (5 * (1 + floor(random()*3)))::int else 0 end` versée sur `profiles.coins` et notée dans `pet_illnesses.reward`. (Écart assumé avec la spec : l'objet rare en surprise vient à l'étape 4, avec « offrir un soin » ; ici, des pièces seulement.)
- [ ] **Step 4 : relancer** → verts.
- [ ] **Step 5 : commit** « Soigner : trousse (15 pièces), cure, surprise ».

### Task 4 : gardes, notifications, mise en ligne (SQL + notify)

**Files :**
- Modify : `supabase/migrations/024_sante.sql`, `tools/sql_sante_test.mjs`, `supabase/functions/notify/messages.js`, `supabase/functions/notify/index.ts`, `tests/notify.test.mjs`, `tools/sql_push_reminders_test.mjs` (attente « sick »)
- Create : `supabase/migrations/025_maladie_fievre.sql` (redéfinit seulement `_illness_kinds` : `'fever'` pour `neglect`)
- Modify : `supabase/schema.sql` (ajout de 024 puis 025 en fin de fichier, comme 023)

**Interfaces :**
- Produces : `_spawn_event` (dernière : 013) ne crée rien si `ill_since` n'est pas null ; `prank_mess` (dernière : 010) lève `'il est malade'` avant tout si la cible est malade ; `claim_pushes` (dernière : 018) appelle `_spawn_illness`, relit l'animal, `sick` = maladie ouverte, `ref` = id de la maladie, sortie + `illness` (sorte) ; `messages.js` : clés `sick_fever` (fr/es, 2 phrases ou plus à la 1re personne), choix `sick_${vars.illness}` puis `sick` ; `index.ts` passe `illness`.

- [ ] **Step 1 : tests** : `"malade : pas d'urgence ce jour"` ; `"bazar sur un animal malade : refusé, jeton gardé"` ; `"claim_pushes : malade → sick, ref = id de la maladie, une seule fois"` ; dans `tests/notify.test.mjs` : `"sick + illness fever → texte sick_fever"` et `"sick + illness inconnue → texte sick"`.
- [ ] **Step 2 : lancer** `node --test --test-concurrency=1 tools/sql_sante_test.mjs tools/sql_push_reminders_test.mjs` et `node --test tests/notify.test.mjs` → échecs.
- [ ] **Step 3 : écrire** les redéfinitions, les textes, 025, et recopier 024 + 025 dans `schema.sql`.
- [ ] **Step 4 : relancer** tous les `tools/sql_*_test.mjs` et `npm test` → verts.
- [ ] **Step 5 : commit** « Maladies : pas d'urgence ni de bazar quand il est malade, notification par maladie, 025 pour allumer la fièvre ».

### Task 5 : données et jauge côté app

**Files :**
- Modify : `src/lib/types.ts` (`Pet` : `health: number`, `illness: Illness | null`, `healed: Healed | null` ; `Illness { id: string; kind: IllnessKind; cause: 'neglect' | 'urgency' | 'random'; started_at: string }`, `Healed { kind: IllnessKind; cured_at: string; reward: number }`, `IllnessKind` = les 10 sortes de Task 2)
- Modify : `src/lib/supabase.ts` (`api.cure(id: string): Promise<GameState>` ; constantes `CURE_KIT = 'trousse'`, `HEALTH_SICK = 30`)
- Modify : `src/lib/game.ts` (`statusKey` : `sick` si `p.illness` ou `p.sick`)
- Modify : `src/lib/i18n.ts` (fr/es : `health`, `illnessStatus(kind, petName)` (« Mango a de la fièvre »), `cureHint`, `cure`, `noKit`, `sickNoFood`, `cured(petName)`, `cureGift(coins)`, `sickNoPrank`, nom de la trousse)
- Modify : `src/screens/Home.tsx` (`Gauges` : 3e ligne `{ key: 'health', label: t.health, value: pet.health ?? 100, Icon: Bandage }`), `src/screens/Home.module.css`, `src/styles/global.css` (variable de couleur santé)
- Modify : `js/catalog.js` (`trousse`, `kind: 'care'`), `public/shop/trousse.webp` (dessinée au canvas par un petit script ou `tools/shop_images.mjs` : boîte crème, croix tomate, bord d'encre), `src/screens/Shop.tsx` (la trousse s'affiche dans l'onglet `food` : filtre `kind === 'food' || kind === 'care'`)
- Test : `tests/shop.test.mjs` (déjà : correspondance SQL ↔ catalogue, image) ; `tests/game.test.mjs` s'il existe, sinon assertion ajoutée à un test existant de `statusKey`

**Interfaces :**
- Consumes : JSON de Task 2–3.
- Produces : `Pet.health`, `Pet.illness`, `Pet.healed`, `api.cure`, textes `t.illnessStatus`, `t.cure`… utilisés par Tasks 7.

- [ ] **Step 1 : tests** : `tests/shop.test.mjs` doit échouer (`trousse` en SQL sans entrée au catalogue) ; test `statusKey({ …, illness: { kind: 'fever' } }) === 'sick'`.
- [ ] **Step 2 : lancer** `npm test` → échecs.
- [ ] **Step 3 : écrire** types, api, catalogue, image, jauge, onglet, textes.
- [ ] **Step 4 : vérifier** `npx tsc -b`, `npx oxlint src`, `npm test` → verts ; `python tools/app_shot.py --out sante-jauge.png` → 3 jauges visibles (santé pleine).
- [ ] **Step 5 : commit** « Santé : jauge pansement, trousse dans la boutique, textes ».

### Task 6 : l'animal malade et le geste du soin (3D)

**Files :**
- Modify : `js/behavior.js` + `tests/behavior.test.mjs` (`actionWeights({ hunger, love, sick })` : si `sick`, seulement `lie` 8, `sit` 2, `idle` 2, `look` 1, tout le reste à 0)
- Modify : `js/rig.js` (exposer `legs` et `snout` dans le retour de `rigAnimal`, pour y accrocher des objets)
- Create : `js/illness.js` : `createIllnessLook(kind, rig, species) → { group, tick(t), dispose() }` (tenue fièvre : joues rouges + petits frissons ; les autres sortes rendent un groupe vide pour l'instant) et `createCureTool(kind) → THREE.Object3D` (sirop : flacon crème à bouchon tomate)
- Modify : `js/emotes.js` (bulle `sick` : thermomètre dessiné)
- Modify : `js/animals.js` : `setIllness(kind | null, { onCure, healed })` dans l'API (à côté de `setUrgency`) ; malade = `mood.sick` (choix d'activités), pas de jeu ni de rapport de jouet (il regarde le jouet), pas de `roam`, marche lente ; caresse : son `whimper_<espèce>` et bulle `sick` au lieu de cœurs / ronronnement ; à l'arrivée de la scène, il lève la tête vers nous et gémit ; **geste** : outil posé en bas du cadre, glissé jusqu'au rond tomate qui pulse sur la tête (sur le modèle du coussin du rideau, `createCushion` / `pinned`), posé à moins de 0,6 unité → `onCure()` ; lâché ailleurs, il revient ; mouvements réduits : toucher le rond suffit ; `setIllness(null, { healed: true })` : il s'ébroue (`shake`), saute (cœurs), son `heal`.
- Modify : `src/components/PetStage.tsx` (props `illness?: string | null`, `onCure?: () => void` ; `useEffect` → `setIllness`)
- Modify : `tools/gen_sfx.mjs` (`PROMPTS`) + `js/sfx.js` (`SOUNDS`) : `whimper_chat`, `whimper_chien`, `whimper_capybara`, `heal` ; `node tools/gen_sfx.mjs` (crédits ElevenLabs : quelques sons courts)
- Modify : `design/apercu-lieux.html` (`?maladie=fever` comme `?urgence=`)

- [ ] **Step 1 : tests** `tests/behavior.test.mjs` : `"malade : ni jeu, ni balade, ni sortie"` (`play`, `walk`, `roam` à 0 avec `sick: true`) ; `tests/sfx.test.mjs` échoue tant que les 4 sons manquent dans `PROMPTS`/`SOUNDS`.
- [ ] **Step 2 : lancer** `npm test` → échecs.
- [ ] **Step 3 : écrire** le code ci-dessus.
- [ ] **Step 4 : vérifier** `npm test` vert ; `design/apercu-lieux.html?grand=chat&maladie=fever` pour chaque espèce (capture) : couché, joues rouges, rond tomate, outil qui se glisse.
- [ ] **Step 5 : commit** « Animal malade : couché, gémit, ne joue plus ; geste du soin (sirop) ».

### Task 7 : brancher l'accueil, Espionner et la leçon

**Files :**
- Modify : `src/screens/Home.tsx` : `CareActions` reçoit `sick`, `kits`, `onCure` ; bouton **Soigner** (icône `Bandage`, pastille = trousses) en premier quand malade, sans trousse → `toast(t.noKit)` + boutique ; `onEat` : si malade, `toast(t.sickNoFood)` sans appel serveur ; bulle `t.illnessStatus(...)` en tomate (après l'urgence, avant le bazar) ; indice `t.cureHint` sous la bulle ; `onStroke` : pas de cœurs si malade ; à la réussite de `api.cure` : `stage.setIllness(null, { healed: true })`, toast `t.cured` (+ `t.cureGift(reward)` si `healed.reward > 0`). Le geste n'est possible qu'en vue agrandie (le bouton Soigner ouvre la vue `pet` s'il est pressé ailleurs, puis montre l'outil).
- Modify : `SpyScreen` (même fichier) : `PetStage illness={partner_pet.illness?.kind}` sans `onCure` (pas de geste chez l'autre) ; `needsCare` couvre `sick`.
- Modify : `src/components/SpyActions.tsx` : Bazar désactivé avec `t.sickNoPrank` si l'animal de l'autre est malade.
- Modify : `src/screens/Lesson.tsx` : `rival` = null si `state.partner_pet?.sick`.
- Convalescence : tant que `healed` est là (20 min), `PetStage` reçoit `illness = healed.kind` avec `convalescent` : la tenue reste visible, comportement normal ; à la fin, `setIllness(null)` fait tomber la tenue.
- Modify : `src/screens/Home.tsx` : `?maladie=fever` en dev (fausse maladie réglée sur place, comme `DEV_URGENCY`).

- [ ] **Step 1 : vérification visuelle d'abord** (pas de test unitaire d'écran dans le projet) : `npm run dev` puis `python tools/app_shot.py --click "agrandir"` avec `?maladie=fever` → noter ce qui manque.
- [ ] **Step 2 : écrire** le branchement.
- [ ] **Step 3 : vérifier** `npx tsc -b`, `npx oxlint src`, `npm test`, `npm run build` ; captures `--size 375x667` et `1366x768` : bulle, jauge, bouton Soigner, toast après soin ; Espionner (`--as b`) avec une maladie dev chez l'autre.
- [ ] **Step 4 : commit** « Soigner depuis l'accueil, maladie visible en espionnant, pas de narguer malade ».

### Task 8 : documentation et livraison

**Files :** `CLAUDE.md` (Règles du jeu : santé, maladies, soin, remplacer « Malade : … `_sick_after` » ; liste des migrations 024, 025 ; Sécurité : `_health`, `_spawn_illness`, `_illness_kinds`, `_pets_health` révoquées ; Tester : `tools/sql_sante_test.mjs`, `?maladie=fever`), `FUTUR_FEATURES.md` (étape 1 livrée, étapes 2–4 à venir, « mode vacances avant sortie publique »).

- [ ] **Step 1 :** liste d'avant livraison : `npx tsc -b`, `npx oxlint src`, `npm test`, `node tools/check_lessons.mjs`, `npm run build`, tous les `tools/sql_*_test.mjs`.
- [ ] **Step 2 :** commit « Documenter la santé et les maladies (étape 1) ».
- [ ] **Step 3 :** dire à Glady, dans l'ordre : coller `024_sante.sql` dans Supabase (sans danger, rien n'est tiré) ; pousser l'app (avec son accord) ; une fois en ligne, coller `025_maladie_fievre.sql` ; donner le lien local pour tester avant.
