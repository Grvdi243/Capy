# Santé et maladies : s'inquiéter pour son animal, le soigner, le voir revivre

Conçu le 21/12/2026 avec Glady ; relu par un constructeur et par l'agent devils-advocate (verdict : valide avec réserves, intégrées ci-dessous : la nuit ne compte pas, remontée à 6/h, le soin remet le ventre, répit de 3 jours, déclencheur qui ajoute l'écart, maladie créée aussi par `claim_pushes`, mise en ligne en deux temps).

## L'idée et le pourquoi
Glady veut un **vrai attachement** : une réelle peine quand il arrive quelque chose à son animal, et un vrai soulagement quand on le sauve (« jouer sur la dopamine, le cortisol, de vraies hormones »). Aujourd'hui, « malade » est un simple oui/non calculé (ventre ou amour sous 20 depuis 10 h), sans jauge, sans cause, sans soin : il guérit tout seul quand les jauges remontent. On le remplace par :
- une **jauge Santé** (icône pansement, Lucide `Bandage`) ;
- des **maladies qui ont une cause** : la négligence, une urgence ratée (séquelle), ou le hasard de la vie ;
- **malade, il n'est plus lui-même jusqu'à ce qu'on le soigne** : il ne joue plus, ne ressent presque plus les caresses, **refuse de manger** ;
- un **soin acheté** que l'on **pose soi-même d'un geste**, puis il revit.

Les trois ressorts, dosés :
- **Cortisol (inquiétude)** : les signes se voient (il boite, éternue, a le museau gonflé, reste couché), il nous regarde quand on ouvre l'app, il le dit dans les notifications.
- **Ocytocine (attachement)** : c'est nous qui le soignons, du doigt ; il vient se frotter ensuite.
- **Dopamine (soulagement + récompense variable)** : il guérit sous nos yeux, et parfois il nous rapporte une surprise.

## Objectifs, non-objectifs, anti-objectifs
- **Objectifs** : jauge Santé visible ; maladies avec cause et signes propres ; effets réels côté serveur (repas refusé, caresses sans effet) ; soin par un geste ; l'autre voit la maladie et peut offrir un soin.
- **Non-objectifs** : la mort (sujet à part, feuille de route) ; une boutique de pharmacie (un seul objet de soin) ; une guérison toute seule (jamais : seul le soin guérit).
- **Anti-objectifs** (raté même si ça marche) : une culpabilité qui donne envie de fermer l'app pour de bon ; une « taxe » de pièces qui revient trop souvent ; un animal malade sans moyen de le soigner (toujours possible en une leçon) ; une maladie montrée que l'app ne sait pas mettre en scène (même règle que les urgences : seules les maladies prêtes sont tirées).

## Approches considérées
1. **Tout côté serveur, paresseux, sans cron (choisie)** : santé stockée avec l'animal, maladies dans une table, créées par `get_state` comme les urgences ; le serveur refuse lui-même le repas et ignore les caresses. L'autre la voit en espionnant, les notifications l'annoncent app fermée, rien n'est contournable par l'app.
2. Maladie décidée dans l'app : écartée (l'autre ne la verrait pas, pas de notification app fermée, triche facile).
3. Une seule jauge, sans liste de maladies : écartée (on perd les causes et les signes propres, qui font l'émotion).

## Règles (côté serveur, `supabase/migrations/024_sante.sql`)

### La jauge Santé (0 à 100, la « résistance »)
- Colonnes `pets.health real not null default 100`, `pets.health_at timestamptz not null default now()`.
- **Baisse de 9 par heure pendant la négligence** (ventre **ou** amour sous 20) : de 100 à 30 en ~8 h de négligence (demande de Glady : « 8 h c'est mieux »).
- **La nuit ne compte pas** (22 h à 8 h, heure du propriétaire, `profiles.tz`) : il dort, et les notifications sont coupées. Sans ça (relu par le constructeur et l'avocat du diable), l'amour (−20/h) passe sous 20 vers 3 h pour une caresse à 23 h, −45 de santé chaque nuit : un joueur assidu aurait la fièvre tous les 3 ou 4 jours (le problème que 017 avait corrigé avec `_sick_after` = 10 h).
- **Remonte de 6 par heure** quand le ventre **et** l'amour sont à 50 ou plus et qu'il n'est pas malade (jour et nuit). Calcul pour un joueur matin, midi et soir : ~3 h de négligence de jour (−27) contre ~7 h 30 de bien-être (+45) : il reste en bonne santé.
- Ailleurs (entre les deux, ou malade sans négligence), elle ne bouge pas. Plancher 0, plafond 100.
- **Calcul paresseux exact** : ventre et amour baissent en ligne droite depuis `hunger_at` / `love_at`, donc on connaît l'heure où chacun passe sous 20 et sous 50. `_health(p, at)` = valeur stockée − 9 × durée de négligence hors nuit + 6 × durée de bien-être, sur `[health_at, at]` (la nuit : intersection avec les créneaux 8 h – 22 h locaux des jours concernés, quelques jours au plus). Pour que ce soit vrai, **la santé est « figée » (recalculée avec `health_at = now()`) chaque fois que `hunger_at`, `love_at` ou l'état malade changent** : un déclencheur `before update` sur `pets` la recalcule à partir des **anciennes** valeurs (OLD), puis **ajoute l'écart demandé** (`NEW.health − OLD.health`) pour ne pas écraser un −30 ou un +40 écrit dans le même `update`. L'état malade est **recopié sur `pets`** (`ill_since timestamptz`, null s'il va bien), mis à jour à chaque création et guérison, pour que le déclencheur le voie. Les taux vivent dans `_health_down_per_hour()` (9) et `_health_up_per_hour()` (6).
- `pets.gauges_locked` : santé à 100 et jamais malade (`_pets_lock` étendu). **Ordre des déclencheurs** (alphabétique dans Postgres) : celui de la santé avant `pets_lock`, vérifié par un test (avec les dates en 2999, les passages sous 20 / 50 tombent dans le futur).
- Écarté : une santé calculée seulement à partir de `hunger_at` / `love_at`, sans la stocker (plus simple, proposé par l'avocat du diable) : elle remonterait à 100 au premier repas, et on perdrait la « mémoire » de la résistance qui règle les maladies au hasard et le +40 du soin.

### Les maladies
Table `pet_illnesses` : `id`, `owner_id`, `kind`, `cause` (`neglect` | `urgency` | `random`), `started_at`, `cured_at`, `cured_by` (`owner` | `partner`, celui qui a fourni le soin), `seen_at` (le propriétaire l'a reçue), `seen_news` (vue dans « Pendant ton absence »). **Au plus une maladie ouverte par animal** (index unique partiel `where cured_at is null`). RLS sans policy, `revoke all` comme les autres tables.

| Sorte (`kind`) | Cause | Espèce | Ce qu'on voit (signes) |
|---|---|---|---|
| `fever` (fièvre) | négligence : santé sous 30 | toutes | joues rouges, frissons, couché |
| `paw` (patte blessée) | urgence ratée : rideau | chat | il boite, patte avant levée |
| `cold` (rhume) | urgence ratée : averse | capybara | nez rouge, éternuements |
| `sting` (piqûres) | urgence ratée : guêpes | chien | museau gonflé, se frotte le nez |
| `plant` (a mangé une plante) | hasard | chat | mal au ventre, couché sur le côté, gargouillis |
| `hairball` (boule de poils) | hasard | chat | tousse, mal au ventre |
| `swallowed` (a avalé un truc) | hasard | chien | mal au ventre |
| `thorn` (épine dans la patte) | hasard | chien | il boite (mêmes signes que `paw`) |
| `river_water` (a bu l'eau de la rivière) | hasard | capybara | mal au ventre |
| `sunburn` (coup de soleil) | hasard | capybara | dos rougi, reste à l'ombre |

Signes regroupés en **5 « tenues »** pour limiter le travail 3D : fièvre, patte (bandage), rhume (nez), museau gonflé, ventre (sans accessoire, posture + sons) ; le coup de soleil = une teinte rouge sur le dos.

**Seules les maladies mises en scène dans l'app sont tirées** : `_illness_kinds(species, cause)` renvoie la liste des sortes prêtes, redéfinie par une migration à chaque nouvelle maladie prête (même règle que `_event_kinds` des urgences). Si aucune n'est prête pour une cause, rien n'arrive pour cette cause (la négligence a toujours `fever`, livrée en premier).

### Quand il tombe malade
**Création paresseuse** par une fonction `_spawn_illness(owner)` appelée dans `get_state` (mon animal et celui de l'autre), `eat`, `pet`, `feed` (sinon un repas passerait alors qu'il devrait déjà être malade) et **`claim_pushes`** (comme les urgences : la maladie apparaît et se notifie app fermée).
Jamais s'il est déjà malade ou verrouillé. **Répit : aucune maladie, quelle qu'en soit la cause, dans les 3 jours qui suivent une guérison** (une urgence ratée pendant ce répit ne coûte que l'amour, comme aujourd'hui).
1. **Négligence** : santé (calculée maintenant) sous 30 → `fever`, `started_at` = l'heure exacte où la santé est passée sous 30 (calculable).
2. **Urgence ratée** (vue ou non : même logique que le ventre et l'amour, qui baissent qu'on soit là ou pas, décision de Glady le 21/12/2026 ; adoucie par les notifications et le répit) : quand `_settle_events` règle une urgence `missed`, la blessure correspondante est créée (`curtain` → `paw`, `rain` → `cold`, `wasps` → `sting`), `started_at` = `deadline` de l'urgence. **Santé −30** d'un coup en plus (et la pénalité d'amour actuelle reste). S'il est déjà malade, pas de 2e maladie (seulement −30).
3. **Hasard** : un tirage par jour local (hash propriétaire + date, comme `_event_rand`), à une heure tirée entre 8 h et 21 h locales (sel différent de l'urgence). **Chance du jour** : 1/14 si santé ≥ 70 (environ une fois toutes les deux semaines, choix de Glady), puis en ligne droite jusqu'à 1/4 à santé 30 (`_illness_chance(health)`). Pas de tirage si l'animal est arrivé après l'heure du jour.

### Pendant la maladie, le reste du jeu
- **Pas d'urgence** tirée (`_spawn_event` saute le jour) : un chat fiévreux ne grimpe pas au rideau.
- **Pas de bazar** : `prank_mess` refuse sans consommer le jeton (« il est malade, laisse-le tranquille »).
- **Duel** : permis (c'est la personne qui joue). **L'animal qui vient narguer** pendant une leçon : pas s'il est malade.

### Effets tant qu'il est malade (serveur)
- `eat()` **refuse** (« il ne veut pas manger ») : la portion reste en réserve.
- `pet()` : la caresse est comptée (anti-spam inchangé) mais **ne donne pas d'amour**.
- `feed()` (bonnes réponses, leçons) : les pièces et l'xp sont versées, **pas le ventre** (il ne mange pas).
- Ventre et amour continuent de baisser normalement ; la santé continue de baisser s'il est aussi négligé (plancher 0, il ne meurt pas).
- Statut « malade » (`_pet_json.sick`) = une maladie ouverte. On garde le champ `sick` (les anciennes versions de l'app l'affichent) et on ajoute `health` et `illness` `{ id, kind, cause, started_at }` ; pour l'animal guéri il y a moins de 20 min, `healed` `{ kind, cured_at }` (la convalescence, voir plus bas).

### Soigner
- **Tout s'achète en pièces, jamais en argent réel** (décision de Glady le 21/12/2026, « pour l'instant », valable pour toute la boutique).
- Nouvel objet de boutique **`trousse`** (« Trousse de soins »), `kind = 'care'` (le check de `shop_items.kind` est étendu), pour toutes les espèces, **15 pièces**, réserve de 3 (`max_qty`), ouvert dès 0 leçon. 1 trousse offerte à l'arrivée de l'animal (pour les animaux existants : 1 donnée par la migration).
- RPC **`cure(p_illness uuid)`** : maladie ouverte du propriétaire + au moins 1 trousse → consomme 1 trousse, `cured_at = now()`, `cured_by = 'owner'`, **santé = max(santé + 40, 60)**, **+10 amour** (il est reconnaissant), et **ventre remis à 50 au moins** (« il mange enfin ») : sans ça, guéri le ventre vide, il serait encore négligé et retomberait malade, et un joueur à 0 pièce (une leçon = 20, trousse 15) ne pourrait plus le nourrir. Idempotente (même maladie déjà guérie : renvoie l'état sans rien refaire). Sans trousse : erreur « pas de trousse ».
- **Surprise** (dopamine, récompense variable) : une fois sur trois, à la guérison, il rapporte un petit cadeau (tiré côté serveur, renvoyé dans la réponse : 5 à 15 pièces ; rarement, un jouet ou une déco qu'il n'a pas, avec la même pioche que `_duel_reward`, et le même délai de 20 h pour ne pas en faire une machine à sous). Hors plafond.
- **Offrir un soin** (Espionner, RPC `gift_care()`) : 15 pièces → 1 trousse chez l'autre (réserve plafonnée), 1 par jour ; apparaît dans ses `news` comme les cadeaux de nourriture. L'autre doit toujours poser le soin lui-même (c'est son geste).

### Notifications (`claim_pushes`, `notify/messages.js`)
- `sick` = une maladie ouverte ; `ref` = l'id de la maladie (une seule notification par maladie). Textes à la 1re personne **par sorte** (« J'ai mal à la patte… », « Atchoum… je crois que j'ai attrapé froid »), plusieurs par sorte, fr/es, sans emoji, testés par `tests/notify.test.mjs`. Priorité inchangée (urgence > malade > …).
- `news` (« Pendant ton absence ») : une maladie apparue sans que le propriétaire l'ait vue (« Biscuit a avalé un truc dans le jardin »), marquée par `mark_seen`.

## Côté app

### Jauge et statut
- 3e ligne de `Gauges` : icône `Bandage`, valeur `health` ; couleur à part (variable dans `global.css`). Compacte dans Espionner comme les autres.
- Bulle de statut : texte **propre à la maladie** (« Biscuit a mal à la patte », « Mango a mangé une plante »), en tomate ; il passe avant faim / délaissé, après l'urgence. Indice sous la bulle : « Soigne-le avec une trousse ».

### Soigner (mode « s'occuper »)
- Dans `CareActions` : bouton **Soigner** (icône `Bandage`, pastille = nombre de trousses) affiché seulement quand il est malade, en premier. Sans trousse → boutique (onglet où est la trousse), comme Nourrir.
- **Le geste** : la trousse s'ouvre, l'outil apparaît en bas du cadre (pansement pour patte / épine, sirop pour ventre / fièvre / rhume, pommade pour piqûres / coup de soleil) ; on le glisse jusqu'au rond tomate qui pulse sur l'endroit malade (patte, museau, ventre…), comme le coussin du rideau. Posé : petit gémissement, puis `cure`. Lâché ailleurs : il revient. Mouvements réduits : toucher le rond suffit.
- **Nourrir pendant la maladie** : l'animal détourne la tête (petite animation), toast « Il ne veut pas manger : soigne-le d'abord » ; l'app ne l'envoie pas au serveur.

### Comportement malade (`js/animals.js`, `js/behavior.js`)
- Option `illness` de `createAnimal` / `PetStage` (`setIllness(kind | null)`).
- **Actions** : seulement se coucher, dormir, rester assis ; ni jeu, ni balade, ni sortie du cadre (`roam`), ni petits sauts. Un jouet touché ou lancé : il le regarde sans bouger. Marche lente ; **il boite** pour `paw` / `thorn`.
- **À l'ouverture** (premier affichage de la scène) : il lève la tête vers nous et gémit doucement.
- **Caresse** : pas de cœurs ni de ronronnement ; une bulle « malade » et un petit gémissement (`whimper_<espèce>`).
- **Symptômes** de temps en temps selon la tenue : éternuement (`sneeze`), frissons (`shiver`, existe déjà), toux, gargouillis, se frotte le museau.
- **Signes visibles construits en code** (pas de nouveau GLB), accrochés aux os du squelette (`js/rig.js`) : bandage blanc avec bande tomate sur la patte avant ; nez rouge ; museau gonflé ; joues rouges ; teinte du dos. Bulle d'émotion nouvelle `sick` (thermomètre dessiné) dans `js/emotes.js`.
- **Guérison** : il se relève, s'ébroue, saute de joie (cœurs), vient se frotter contre l'écran ; si surprise, il revient avec (pièces qui sautent ou l'objet) et un toast la dit.
- **Convalescence** : le signe (bandage, nez…) reste visible **20 min** après la guérison (`healed`), il se comporte normalement ; à la fin, le bandage tombe sous nos yeux (si on regarde) ou disparaît simplement.

### Espionner
- L'autre voit la maladie (bulle, signes, comportement), et la pastille tomate de la tuile s'allume (comme `needsCare`). Bouton **Offrir un soin** à côté d'« Offrir à manger » (fiche de confirmation, 15 pièces).

### Sons (`tools/gen_sfx.mjs`, `js/sfx.js`)
- Nouveaux : `whimper_chat`, `whimper_chien`, `whimper_capybara`, `sneeze`, `cough`, `tummy` (gargouillis), `heal` (guérison, carillon doux), `bandage` (scratch du pansement).

## Mise en ligne sans casser l'app en ligne
`_illness_kinds` est **vide dans 024** (aucune maladie tirée : la migration peut être collée tout de suite sans danger) ; une petite migration l'ouvre (`fever` d'abord) **une fois l'app à jour en ligne**, comme 014 à 016 pour les urgences. Sinon l'app d'avant refuserait les repas sans savoir soigner.

## Critère d'acceptation (test PGlite)
`tools/sql_sante_test.mjs` simule **14 jours d'un joueur qui vient matin, midi et soir** (repas + caresses) : **aucune fièvre**, santé au-dessus de 60. Et 14 jours sans venir : fièvre le premier jour de négligence au-delà de ~8 h de jour.

## Livraison par étapes (chacune livrée et testée)
1. **Socle** : migration 024 (santé, table, `fever` par négligence, effets sur `eat` / `pet` / `feed`, trousse, `cure`, surprise, répit, gardes urgences / bazar), jauge, bouton Soigner + geste, comportement malade, tenue fièvre, notifications `sick` par sorte. Test SQL `tools/sql_sante_test.mjs` (PGlite), simulation de 14 jours comprise.
2. **Séquelles d'urgences** : `paw`, `cold`, `sting` (tenues, sons), santé −30 sur urgence ratée.
3. **Maladies au hasard** : tirage quotidien ; tenue ventre et coup de soleil ; `thorn` réutilise la patte.
4. **Offrir un soin** depuis Espionner, `news`.

## Laissé au constructeur
Formes exactes des signes 3D et des outils de soin, couleurs (dans `global.css`), textes précis (fr/es, sans emoji), placement exact du bouton Soigner, onglet de la boutique où va la trousse, détail des poses (boiter, se tenir le ventre), noms internes des fonctions SQL hors ceux cités.
