# Duel : conception

Date : 2026-12-15. Validé par Glady.

## But
Un duel en temps réel entre Glady et Christina : 60 secondes pour reconstruire un maximum de phrases dans la langue qu'on apprend. Les deux animaux s'affrontent à l'écran (une attaque mignonne par phrase réussie). Le gagnant prend le pot des mises.

## Règles du jeu
- **Lancement** : bouton ⚔️ sur l'accueil, actif seulement si l'autre est en ligne (point vert). Le lanceur choisit la mise : 10, 15 ou 20 pièces. Une mise n'est proposée que si les **deux** soldes la couvrent.
- **Invitation** : l'autre voit « Glady te défie, mise 15 🪙 » avec Accepter / Refuser. Sans réponse en 30 s, l'invitation expire. Refus ou expiration : rien n'est débité.
- **Acceptation** : les deux mises sont débitées ensemble (une seule transaction, soldes revérifiés). Compte à rebours 3-2-1, puis 60 s de jeu.
- **Phrases** : exercice « étiquettes » (`makeTiles` de `js/course.js`), chacun dans la langue qu'il apprend (`profiles.learning`). Phrases issues des leçons visibles déjà réussies ; si aucune n'est réussie, la leçon en cours. Seules les phrases « étiquetables » (`canTile`) sont utilisées. Les phrases tournent sans limite (on remélange quand la liste est épuisée).
- **Score** : 1 phrase juste = 1 point. Une erreur montre la bonne réponse brièvement et passe à la phrase suivante, sans point.
- **Fin** : celui qui a le plus de points prend le pot (2 × mise). Égalité : chacun récupère sa mise.
- **Pas d'autre effet** : le duel ne nourrit pas l'animal, ne donne pas d'xp et ne crée aucune pièce (le pot est un transfert). Il ne compte pas dans le plafond de 100 pièces/jour.

## Architecture
Principe : **Realtime = affichage, RPC = vérité**. Les pièces et le résultat ne dépendent jamais d'un message Realtime.

### Base de données (`supabase/migrations/003_duel.sql`, reporté dans `schema.sql`)
Table `duels` (RLS sans policy + `REVOKE ALL`, comme les autres) :
- `id`, `pair_id`, `challenger_id`, `opponent_id`, `stake` (check 10/15/20)
- `status` : `pending` → `live` → `done`, ou `pending` → `declined` / `expired`
- `created_at`, `starts_at`, `ends_at`
- `challenger_score`, `opponent_score`, `challenger_last_point`, `opponent_last_point`
- `winner_id` (NULL si égalité)
- Index unique partiel : un seul duel `pending` ou `live` par `pair_id`.

RPC `security definer`, exécution réservée à `authenticated`, contrôle par `auth.uid()` :
- `create_duel(p_stake)` : vérifie la paire, la mise et les deux soldes ; crée le duel `pending`. Ne débite rien.
- `accept_duel(p_id)` : réservé à l'adversaire, refusé si plus de 30 s se sont écoulées ; débite les deux mises de façon atomique (soldes revérifiés) ; `starts_at = now() + 3 s`, `ends_at = starts_at + 60 s` ; renvoie aussi le `now()` du serveur.
- `decline_duel(p_id)` : l'adversaire refuse, ou le lanceur annule.
- `duel_point(p_id)` : +1 pour l'appelant, seulement si `now()` est dans `[starts_at, ends_at]` et à au moins 1 s du point précédent de cet appelant (le client attend 1 s après chaque bonne réponse) ; renvoie les deux scores.
- `finish_duel(p_id)` : idempotent (`where status = 'live' and now() > ends_at`, sans marge : un point après `ends_at` est refusé de toute façon) ; verse le pot ou rembourse ; renvoie le résultat.
- Règlement automatique : `get_state` règle tout duel `live` dont `now() > ends_at`, marque `expired` les `pending` de plus de 30 s, et renvoie le duel en cours ou le dernier terminé depuis moins de 10 min ; le client retient les résultats déjà vus (`localStorage`) pour n'afficher qu'une fois le résultat au retour dans l'app. Pas de cron.

### Temps réel (Supabase Realtime)
- Un **canal privé** par paire (topic dérivé de `pair_id`), avec une policy sur `realtime.messages` qui vérifie que `auth.uid()` appartient à la paire, via un helper `security definer`. C'est la seule policy RLS du projet. **La syntaxe exacte (`realtime.topic()`, `config: { private: true }`, `setAuth`) doit être vérifiée dans la doc Supabase avant de coder.**
- **Presence** (clé = `user_id`) : point vert « en ligne ».
- **Broadcast** : `invite`, `accept`, `decline`, `point` (pour l'animation et la barre en direct).
- En cas de perte d'un message, le client se resynchronise avec la réponse des RPC (scores renvoyés par `duel_point`, résultat de `finish_duel`).

### Horloge
Le client calcule le décalage entre son horloge et le `now()` du serveur (renvoyé par `accept_duel`) et n'utilise que `starts_at` / `ends_at` du serveur pour le 3-2-1 et le chrono.

### Client
- `js/duel.js` (nouveau) : logique pure du duel (pioche des phrases, remélange, calcul de la barre), testée par `node --test`.
- `js/realtime.js` (nouveau) ou extension de `js/store.js` : canal privé, Presence, Broadcast ; wrappers RPC du duel dans `api`.
- `js/app.js` : bouton ⚔️ et choix de la mise, bandeau d'invitation, écrans `duel` et `duel-end`.
- `js/animals.js` : une scène avec **deux** animaux face à face, sans second renderer. On met en pause la boucle de l'accueil (`setAnimationLoop(null)`) pendant le duel et on libère le renderer du duel (`dispose`) en sortant. Animations : attaque (saut + projectile mandarine/cœur), recul.
- Barre « tir à la corde » : une seule barre qui penche vers celui qui mène, calculée à partir des deux scores.
- Les textes passent par `textContent` (aucun `innerHTML` pour du contenu utilisateur). i18n fr/es comme le reste.

## Cas limites
- **Déconnexion pendant le duel** : les points déjà marqués restent en base ; le duel se règle à la fin (règlement automatique). Pas de forfait.
- **Double onglet** : l'index unique empêche deux duels ; le délai de 1,5 s par utilisateur empêche de doubler le score.
- **Triche** : le serveur ne peut pas vérifier qu'une phrase est juste (le contenu est côté client). On l'accepte entre vous deux ; le délai minimal et la fenêtre de temps bornent les abus (au plus 60 points en 60 s).
- **Solde changé entre l'invitation et l'acceptation** : `accept_duel` revérifie et refuse proprement.

## Étapes (chacune testée avant la suivante)
1. **Serveur** : migration `003_duel.sql` (table + RPC + règlement dans `get_state`), testée avec des appels RPC sur deux comptes de test.
2. **Canal privé** : Presence (point vert) et invitation Accepter / Refuser.
3. **Jeu** : chrono, étiquettes, scores, barre en 2D, écran de fin.
4. **Scène 3D** : les deux animaux face à face, attaques et recul.

## Hors périmètre (pour plus tard)
Revanche, historique des duels, file d'invitations, notifications push.
