# Capy tracking : le suivi d'usage de Capy

Demande de Glady (25/12/2026) : savoir si on passe son temps avec son animal, dans les exercices, en révision ou ailleurs, par où on passe, et où l'on perd du temps, « un truc du style PostHog ». Puis : un joli tableau de bord détaillé, dans la charte actuelle, « mais surtout très pratique et assez intuitif ». Accord donné sur la conception résumée ici.

**En ligne depuis le 25/12/2026.** Précisé par Glady ce jour-là : Capy tracking est **un logiciel à part**, pas une partie de l'app ; et tous les vrais comptes y figurent, avec seulement le prénom et l'animal tant que la personne n'a pas dit oui.

## But
Décider quoi améliorer en regardant ce que les gens font vraiment, avec trois testeurs aujourd'hui.

**Non-buts** : publicité, mesure des visiteurs pas connectés, enregistrement d'écran, test A/B, envoi à un service extérieur.
**Échec même si ça marche** : une app ralentie, une donnée notée sans un oui, un chiffre faux qu'on prend pour vrai, une page où il faut chercher la réponse.

## Approches comparées
1. **Maison, dans notre base (choisie par Glady)** : aucune entreprise de plus, prénoms visibles, effacé avec le compte. Coût : le tableau de bord est à faire.
2. PostHog, serveurs en Europe : tout prêt, gratuit jusqu'à 1 million d'événements par mois. Mais un sous-traitant de plus, une bibliothèque lourde dans l'app, et des courbes faites pour des milliers de gens. À reconsidérer après l'ouverture au public.
3. Tirer l'usage de la base existante : on y voit les leçons réussies, jamais le temps ni les abandons.

## Ce qui est noté
Une ligne par **visite** (`app_visits`), identifiant choisi par l'app : renvoyée après une coupure, elle se remplace, elle ne se double pas. Une visite finit après 10 min hors de l'app.

`info` = `{ version, installee, telephone, ouverture, etapes }`
- `ouverture` : ms entre le lancement de la page et l'accueil prêt (null si l'app était déjà ouverte) ;
- `etapes` : dans l'ordre, `{ e, t, a, p, … }` : écran, seconde de départ, secondes **actives**, secondes **posées**.
- Écrans : `home`, `lesson`, `quiz`, `review`, `end`, `savoir`, `shop`, `amenager`, `games`, `duel`, `spy`, `invite`, rien avant l'accord (choix de l'animal, première leçon) : le tableau le dit.
- Accueil : `m` = secondes passées à s'occuper de l'animal (20 s après chaque toucher de la scène), `g` = gestes comptés (`caresse`, `nourrir`, `soigner`).
- Leçon ou révision : `l` (id de la leçon), `n` (nombre d'exercices), `fini`, `x` = `[{ i, k, s, r }]` : place, sorte, secondes actives, essais ratés. La phrase n'est pas envoyée, sauf l'identifiant de l'exercice, qui vient de nos leçons.

**Actif / posé** : 60 s sans toucher l'écran, et le reste est « posé ». App cachée : rien ne compte.
**Jamais** : lettres, voix, ce qu'on tape, nom de l'animal, position, adresse IP dans cette table.

## L'accord
- `profiles.usage_ok` : null (pas demandé), true, false. Le **serveur** refuse une visite sans `true`.
- Une fiche, une seule fois, sur l'accueil, après une première leçon réussie, quand aucune autre fiche n'attendait en arrivant. « Oui » et « Non merci » ont la même taille ; le oui est à la couleur du thème choisi (demande de Glady, 25/12/2026). Fermer sans répondre : on redemande à une autre ouverture, trois fois au plus.
- Interrupteur dans le menu. Couper **efface** ce qui était noté.
- Effacé après 90 jours (à chaque visite reçue, et chaque nuit : `supabase/cron/usage_purge.sql`, à coller une fois), avec le compte (`on delete cascade`).
- Page de confidentialité : « pas de suivi » disparaît, une ligne dit ce qui est noté, si on dit oui.

## Le tableau de bord
Un logiciel à part, dans son propre dépôt privé depuis le 25/12/2026.

## Règles nées de la critique (agent devils-advocate, 25/12/2026)
- Le chronomètre part **au oui**, jamais avant. `usage_since` : le serveur refuse une visite commencée avant le dernier oui, donc une visite restée sur l'appareil ne recrée pas ce qu'on a effacé. Refus = l'appareil vide sa file. `set_usage` et `save_visit` verrouillent la ligne `profiles`.
- Tout est rangé par compte sur l'appareil (`usage_<userId>`) ; clé primaire `(user_id, id)`. Déconnexion ou suppression : le chronomètre s'arrête d'abord.
- Envoi à chaque changement d'écran (15 s entre deux au moins), au passage en arrière-plan, et reprise à l'ouverture. `rev` : une copie ancienne arrivée tard n'écrase pas la récente.
- Page rechargée en moins de 10 min : la même visite continue, l'étape porte `rc` et ne compte pas comme un chemin.
- Durées mesurées par `performance.now()`, un trou de plus de 15 s (appareil endormi) n'est pas compté. Le début est daté par le serveur : `now()` moins l'âge de la visite.
- Leçon : ouvrir l'explication puis revenir n'est pas la quitter ; reprise plus tard et finie, elle n'est plus « en plan ». « Quitté en moins de 5 s » : seulement un écran d'où l'on revient sur ses pas.
- Accueil : « avec lui » = les 20 s qui suivent un toucher de la scène, Nourrir ou Soigner, sans dépasser le temps actif. Le reste s'appelle « À l'accueil, sans le toucher » : le regarder n'est pas du temps perdu, le tableau le rappelle.

## Pièces
- `supabase/migrations/050_usage.sql` (+ `schema.sql`) : table, `my_usage()`, `set_usage(bool)`, `save_visit(id, rev, âge en secondes, info)`. Additive, sans toucher à `get_state`.
- `js/usage.js` : le chronomètre, pur et testé. `src/lib/usage.ts` : branché sur la page. `src/components/UsageSheet.tsx`.

Ordre de mise en ligne : la migration, puis l'app. Sans la migration, l'app ne demande rien et ne note rien.
