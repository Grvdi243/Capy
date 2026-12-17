# Urgences : des événements inattendus où il faut agir vite

Conçu le 18/12/2026 avec Glady ; relu par l'agent devils-advocate (verdict : valide avec réserves, intégrées ci-dessous).

## L'idée
De temps en temps, il arrive quelque chose à son animal : une averse sur la berge, le chat coincé en haut du rideau, des guêpes autour du chien, son jouet perdu… Il faut agir vite, sinon il en souffre (beaucoup moins d'amour, il boude). Pour régler l'urgence, **pas toujours un exercice** : parfois un geste dans la scène 3D, parfois un petit jeu d'adresse, parfois quelques phrases à reconstruire. Le côté fun d'abord.

## Les événements

| Espèce | Événement | Comment on le règle | Condition |
|---|---|---|---|
| Capybara | **Averse** : le ciel s'assombrit, il pleut, il frissonne | Geste : toucher le palmier, il court s'abriter dessous et s'ébroue | — |
| Capybara | **Caïman** : deux yeux approchent dans la rivière | Adresse : taper vite sur l'eau (éclaboussures) jusqu'à ce qu'il replonge | — |
| Capybara | **Jouet emporté par le courant** | Exercice : 3 phrases pour le repêcher | possède un jouet, ≥ 1 leçon réussie |
| Chat | **Coincé en haut du rideau**, il n'ose plus descendre | Geste : glisser un coussin (fourni par la scène, pas acheté) sous lui, il saute dessus | — |
| Chat | **Emmêlé dans une pelote** | Adresse : faire tourner le doigt autour de lui pour dérouler la laine | — |
| Chat | **Jouet perdu sous le canapé** | Exercice : 3 phrases pour le récupérer | possède un jouet, ≥ 1 leçon réussie |
| Chien | **Guêpes** autour de lui | Adresse : les taper une par une | — |
| Chien | **Évadé par un trou de la palissade** | Geste (siffler pour le rappeler) puis exercice (boucher le trou) | ≥ 1 leçon réussie |
| Chien | **Jouet enterré**, il ne sait plus où | Geste : creuser dans la pelouse avec un indice chaud / froid | possède un jouet |

Un événement dont la condition n'est pas remplie n'est pas tiré. Il y en a toujours au moins un possible par espèce.

**Première itération** : le serveur complet et un événement par espèce, un de chaque sorte : averse (geste), rideau (geste), guêpes (adresse). Les autres s'ajoutent un par un, chacun livré et testé.

## Règles (côté serveur, `supabase/migrations/013_urgences.sql`)

### Quand
- **Au plus un événement par jour et par animal.** Ce n'est pas tous les jours : environ 2 jours sur 3 (`_event_chance()`, réglable).
- L'heure du jour est **calculée, pas stockée**. Elle est tirée par un hash de l'identifiant du propriétaire et de la date locale, entre **8 h et 21 h à l'heure du propriétaire de l'animal**. On obtient la même heure que ce soit le propriétaire ou l'autre (qui espionne) qui ouvre l'app.
- **Fuseau** : nouvelle colonne `profiles.tz` (défaut `Europe/Brussels`), envoyée par le client à chaque ouverture (`Intl.DateTimeFormat().resolvedOptions().timeZone`, nom validé contre `pg_timezone_names` comme dans `save_push`). Sans cette colonne, Christina en Équateur aurait des urgences en pleine nuit.

### Apparition (paresseuse, sans cron, comme les farces et les duels)
- À chaque `get_state`, pour mon animal et pour celui de l'autre : si l'heure du jour est passée, qu'aucun événement n'existe pour cette date locale et que le jour est un jour « avec », l'événement est créé avec `started_at` = l'heure tirée et `deadline` = `started_at + 3 h`.
- Son type est tiré parmi les événements possibles de l'espèce (conditions du tableau), par le même hash : pas de relance possible.

### Fenêtre souple (tant que les notifications ne préviennent pas)
- **Vu** : la première fois que le **propriétaire** reçoit l'événement ouvert dans `get_state`, `seen_at = now()` et `deadline = greatest(deadline, now() + 30 min)`. Si on le découvre tard (mais avant la fin des 3 h), on a donc toujours au moins 30 min pour agir. Après les 3 h, un événement jamais vu est raté, même à l'ouverture suivante (le règlement passe avant le « vu »). Quand l'autre espionne, ça ne compte pas comme vu.
- **Sauvé** (`resolve_event`) : +10 d'amour (plafonné à 100).
- **Raté** (réglé paresseusement à la première lecture après `deadline`) :
  - jamais vu par le propriétaire : **-5 d'amour** seulement (on ne punit pas l'absence de notification) ;
  - vu mais pas réglé : **-25 d'amour**.
  - Dans les deux cas, la ligne s'ajoute à « Pendant ton absence ».
- La pénalité est appliquée au règlement : `love = greatest(0, _decay(love, love_at, …) - n)` et `love_at = now()`, la même écriture que `pet()`. Elle ne déclenche pas « malade » d'un coup, puisque malade = sous 20 depuis plus de 6 h. Un test le vérifie.
- **Plus tard** (avec l'étape 3 des notifications) : une notification au début de l'urgence, la fenêtre ramenée à 1 h, et -25 même si on ne l'a pas vue.

### Données
Table `pet_events` : `id`, `owner_id` (le propriétaire de l'animal), `pair_id`, `kind` (check sur la liste), `day` (date locale, `unique (owner_id, day)`), `started_at`, `deadline`, `seen_at`, `resolved_at`, `outcome` (`saved` / `missed`), `penalty`, `seen_news`. RLS activée sans policy, `REVOKE ALL`, comme les autres tables.

### RPC
- `resolve_event(p_id uuid)` : réservée au propriétaire, refusée après `deadline` (contrôle `now()` du serveur), **idempotente** (un second appel ne redonne rien). Validation du geste ou de l'exercice côté client, comme la réparation du bazar ; la triche reste acceptée entre vous deux.
- `get_state` renvoie `event` (le mien, ouvert : `id`, `kind`, `deadline`) et `partner_event` (celui de l'autre, pour Espionner). Les urgences ratées ou sauvées pas encore vues passent par `social.news` (nouvelle branche dans l'union de `_social_json`, marquées vues par `mark_seen`).
- Fonctions internes (`_event_chance`, `_event_slot`, `_spawn_events`, `_settle_events`) révoquées pour `public`, `anon` et `authenticated`.
- `set_tz(p_tz text)` (ou un paramètre de `get_state`) pour mettre à jour le fuseau.

## Côté app

### Mise en scène (`js/urgences.js` + `js/animals.js`)
- `createAnimal` reçoit l'urgence en cours (option `event`, mise à jour par `setEvent(kind | null)`) :
  - **Averse** : ciel assombri, gouttes (particules), flaques, l'animal frissonne avec une bulle « goutte ». Une fois abrité sous le palmier, il s'ébroue.
  - **Rideau** : un rideau et l'animal accroché en haut, avec la bulle « ! » ; on glisse le coussin dessous.
  - **Guêpes** : quelques guêpes qui tournent autour de lui. On les tape une par une, chaque guêpe touchée s'enfuit.
- Pendant l'urgence, l'animal ne fait plus sa vie normale (pas de sieste, pas de sortie). S'il était **parti se promener**, il revient tout seul.
- **Mouvements réduits** : une version sans déplacement (on touche le palmier et l'animal apparaît dessous).
- Bruitages : pluie, bourdonnement, miaulement de détresse (`gen_sfx.mjs`).

### Écrans
- Sur l'accueil, le cadre de l'animal affiche une bulle d'urgence (« Il pleut ! Mets Biscuit à l'abri »), un compte à rebours et une pastille tomate. Le geste se fait dans le cadre agrandi, qui s'ouvre au toucher.
- **Priorité** : l'urgence passe avant les autres fiches. « Pendant ton absence », le nom de l'animal et les lettres attendent qu'elle soit réglée.
- **Espionner** : l'autre voit l'urgence (« Biscuit est sous la pluie ! ») mais **ne peut rien faire en v1**. Plus tard, avec les notifications : un bouton « Prévenir ».
- Les exercices (étapes suivantes) reprennent `RepairSheet` (3 phrases à reconstruire, tirées comme au duel).

## Tests
- `tools/sql_events_test.mjs` (PGlite) :
  - heure tirée stable et dans 8 h-21 h locales ;
  - au plus un événement par jour ;
  - conditions des types respectées ;
  - vu → deadline repoussée ;
  - -5 / -25 / +10 ;
  - pas de « malade » soudain ;
  - `resolve_event` idempotente, refusée après la deadline et pour un autre utilisateur ;
  - fonctions internes inaccessibles.
- `tests/urgences.test.mjs` : logique pure côté client (texte et compte à rebours, guêpes touchées, coussin bien placé).
- Capture connectée (`tools/app_shot.py`) de chaque urgence.

## Étapes
1. Serveur : `013_urgences.sql` + `schema.sql` + test PGlite ; `profiles.tz` envoyé par le client.
2. Averse (capybara) : scène, geste, bulle d'accueil, Espionner, news.
3. Rideau (chat).
4. Guêpes (chien).
5. Les autres événements, un par un (dont les exercices et le jouet perdu).
6. Avec les notifications (étape 3 du push) : prévenir au début, fenêtre de 1 h, bouton « Prévenir » chez l'autre.
