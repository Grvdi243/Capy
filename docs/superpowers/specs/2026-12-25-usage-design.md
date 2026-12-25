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

**Refait le 25/12/2026, le jour même** : Glady trouvait la première version trop chargée (« je vais avoir les yeux partout »). Il veut savoir qui fait quoi, ce qui intéresse le plus chacun, ce qu'il ne fait pas, et pourquoi on bloque à tel endroit de l'application. Les leçons passent au second plan : « c'est les difficultés de chacun ». Ce qui est à l'écran :
1. **Ce qui plaît le plus**, en grand, puis le classement de six choses (son animal, leçons, révisions, boutique, duels, Espionner). Moitié temps passé, moitié visites où l'on y revient ; une ouverture de moins de 5 s ne compte pas.
2. Tout le monde : **Qui fait quoi**, une ligne par personne. Une personne : **Ce qui ne prend pas**, avec ce qu'on sait du pourquoi (jamais ouvert, refermé aussitôt, abandonné, ou seul : pas de duel possible ; rien avant trois visites), et ses trois dernières visites en quelques mots.
3. **Où ça bloque**, trois lignes au plus : ne vient plus depuis 3 jours, ouverture de plus de 6 s, Capy relancée en pleine visite, écran refermé aussitôt, écran d'où l'on ferme Capy. Toucher une ligne ouvre les visites en cause.

Derrière « Plus de détails » : qui vient et quand (un collier de perles par personne), où l'on va ensuite (des bulles autour d'un écran), à quel moment (la course du soleil), les leçons (la tête de l'animal là où l'on s'est arrêté), le temps d'un exercice (des chronos). Capy voit ce que les gens font, pas ce qu'ils pensent : chaque pourquoi est une question.

La suite de cette partie décrit la première version ; accord, couleurs et règles de calcul restent valables.
`npm run usage` → http://127.0.0.1:5190/Capy/tools/usage/ : sur l'ordinateur de Glady seulement, jamais construit avec l'app. Il lit la base en **lecture seule** par la CLI Supabase déjà connectée. `?demo=1` : données inventées, dit en toutes lettres sur la page.

De haut en bas, la réponse d'abord :
1. **Qui** : une carte par personne (portrait de son animal, prénom, temps, barre des trois familles). Toucher une carte filtre toute la page. Période à droite : 7, 30, 90 jours.
2. **La phrase** : « Marine passe surtout son temps avec son animal : 34 min sur 1 h 12 », et quatre chiffres (temps, visites, durée d'une visite, jours avec Capy) comparés à la période d'avant (pas pour 90 jours : l'avant est effacé).
3. **À regarder** : ce qui coince, du plus gênant au moins gênant, en phrases ; toucher une ligne mène au détail.
4. **Où passe le temps** : barres par activité ; **Jour par jour** : colonnes empilées, toucher un jour filtre les visites, version tableau.
5. **Et après ?** : choisir un écran, voir d'où l'on vient et où l'on va.
6. **Dans les leçons** : ouvertes, finies, où on s'arrête ; par sorte d'exercice, secondes et ratés.
7. **Les visites** : un ruban par visite ; ouverte, elle se lit pas à pas.

**Trois familles, trois couleurs** : S'occuper de lui (accueil quand on touche l'animal, boutique, aménager) brique `#bf4a2c` ; Apprendre (leçon, révision, carnet) bleu `#2f6299` ; Ensemble (duels, Espionner, inviter) pêche `#f0a070` ; l'accueil sans rien toucher en gris. Mesurées pour les daltoniens ; la pêche étant claire, chaque barre porte son chiffre. Polices, papier, ombres, rosace, palmes : celles de l'app (`global.css`).

**« À regarder »** ne dit une chose qu'à partir de deux fois : leçon quittée en route (avec l'exercice), écran quitté en moins de 5 s, ouverture de plus de 6 s, sorte d'exercice ratée au moins une fois sur deux (dix réponses au moins). Une seule fois, c'est un hasard.

**Pratique** : le choix (personne, période) reste dans l'adresse ; « Masquer » écarte un compte d'essai (retenu sur l'ordinateur) ; les comptes `@example.com` n'y sont jamais.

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
- `tools/usage/` : serveur, analyse pure et testée, page.

Ordre de mise en ligne : la migration, puis l'app. Sans la migration, l'app ne demande rien et ne note rien.
