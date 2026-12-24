# Apprendre pour de bon : design

Date : 2026-12-24 · Statut : à valider par Glady · Branche : `apprendre` (partie de `origin/main`, aabfb84)

## Pourquoi
Demande de Glady (24/12/2026) : Capy doit être une app où l'on apprend vraiment une langue, y compris seul,
et pas seulement une app où l'on s'occupe d'un animal. Aujourd'hui :
- l'app ne montre jamais ce qu'on sait (accueil : « Chapitre 2 · Leçon 3 / 14 » ; fin de leçon : une note et des pièces) ;
- une leçon réussie ne se rouvre pas (règle, phrases, voix) ;
- on ne sort presque jamais une phrase de sa tête : mesuré sur `buildSession`, une phrase est vue environ
  2 fois dans sa leçon et 82 % ne sont jamais construites dans la langue apprise ;
- la révision garde sa mémoire sur le téléphone seulement, et ne dit jamais quoi revoir ni quand.

## But
- **Voir ce qu'on sait** : un carnet de tout ce qu'on a appris, à relire et réécouter.
- **Ne pas oublier** : chaque phrase revient juste avant l'oubli, sur le compte (tous les appareils).
- **Savoir dire, pas seulement reconnaître** : plus de phrases construites, puis écrites sans aide.

**Hors but** : écrire de nouvelles leçons (chantier à part ; 11 leçons de lingala attendent déjà la relecture
de Glady), changer les pièces ou les prix, déplacer l'animal sur l'accueil, nouvelles langues.

**À éviter absolument** : perdre ou faire reculer une progression (comptes réels) ; culpabiliser (jamais de
retard total affiché, pas de série qui se casse) ; un accueil qui défile (iPhone SE) ; un compteur qui baisse
quand une étape arrive ; une app en ligne qui casse si la base n'est pas encore migrée.

## Approches
- **A. Seulement l'habillage** (carnet et compteurs sur la mémoire du téléphone). Rapide, mais l'app
  *montrerait* qu'on apprend sans faire apprendre davantage, et il faudrait migrer deux fois.
- **B. Mémoire par phrase sur le compte, carnet par-dessus, puis exercices sans aide.** **Retenu** (accord de
  Glady le 24/12/2026 sur les trois volets ; découpage ajusté après la critique, voir « Étapes »).
- **C. Contenu en base + moteur de répétition complet (type Anki / FSRS).** Trop gros et trop fin pour
  300 phrases ; le contenu reste dans `js/lessons.js`.

## La mémoire d'une phrase
Une ligne par personne et par phrase : **niveau** 0 à 5, **à revoir le** (date), **vue le**, **erreurs**.

| Niveau | Revient après | Se gagne par |
|---|---|---|
| 1 | 1 jour | n'importe quel exercice réussi |
| 2 | 3 jours | n'importe quel exercice réussi |
| 3 | 7 jours | **construire** dans la langue apprise (étiquettes ; mot seul : « comment dit-on ») |
| 4 | 16 jours | **écrire** avec aide (mot manquant, dictée ; étape 2) |
| 5 | 35 jours | **écrire sans aide** (étape 3) |

- Seul le **premier essai** d'un exercice noté compte, dans les leçons comme dans les révisions.
- Réussi : +1 niveau, **seulement si la phrase était à revoir** (ou nouvelle), et jamais au-dessus du plafond
  de la sorte d'exercice. Réussi trop tôt : rien ne change (pas de bachotage).
- Raté : −2 niveaux (jamais sous 1), à revoir tout de suite, erreurs +1.
- Tant qu'un exercice d'un palier n'existe pas (étapes 2 et 3), le palier du dessous le remplace : à l'étape 1,
  construire mène jusqu'au niveau 5. Rien ne redescend quand un exercice arrive.

**États affichés** (calculés dans l'app) : **nouvelle** (jamais notée), **fragile** (niveaux 1 et 2),
**solide** (niveau 3 et plus : construite et retenue au moins 3 jours). À l'étape 3, une marque en plus,
**« sans aide »**, sur les phrases écrites de tête : un état ajouté, aucun compteur ne baisse.

**Amorçage** (une fois par personne et par langue) : chaque phrase des leçons déjà réussies entre au
niveau 1, échéances étalées sur 14 jours ; la mémoire du téléphone (`practice_<langue>`) sert seulement à
mettre en tête les phrases ratées. Pas de mur de révisions le premier jour.

**Phrases corrigées** : la clé d'une phrase est `<langue>:<hash du texte>` (le hash de `phraseKey`,
`js/voice.js`). Une phrase corrigée garde sa mémoire grâce à `was: ["ancien texte"]` dans `js/lessons.js` ;
les clés inconnues de l'app sont ignorées (jamais comptées).

## Côté serveur (une migration, numéro pris au dernier moment)
- Table `phrase_memory` (`user_id` → `profiles` `on delete cascade`, `key`, `level`, `due_at`, `seen_at`,
  `misses` ; clé primaire `(user_id, key)`), RLS sans policy, `revoke all`, comme les autres.
- `get_memory()` : toutes mes lignes (séparé de `get_state`).
- `note_phrases(p_notes json)` : lot de `{ k, ok, kind, at }` (`kind` : `see`, `build`, `fill`, `write`,
  `seed`), 80 au plus par appel, 3 000 lignes au plus par personne, format de clé vérifié. **Le serveur
  calcule niveau et échéance** avec `now()` ; `at` est borné à `now()` et une note plus ancienne que
  `seen_at` est ignorée (un lot rejoué ne compte pas deux fois).
- La même règle existe en JS pur (`js/memoire.js`) pour l'affichage immédiat et le repli ; un test compare
  les deux (comme `_bomb_fuse` et `fuse`).
- Aucune récompense n'y est liée à l'étape 1 : rien à tricher.

## Côté app
- Chaque réponse notée s'ajoute à une file sur l'appareil ; elle part à la fin de la leçon ou de la révision
  et à l'ouverture de l'app. **RPC absente ou en échec : la mémoire reste sur l'appareil**, l'app marche comme
  avant ; `complete_lesson` et `feed` ne dépendent jamais d'elle.
- Migration **avant** l'app ; une app pas à jour ignore simplement la table.

## Étapes (chacune en ligne avant la suivante)

### 1. Le carnet et la mémoire
- **Accueil, sans ligne en plus** : la pastille « Réviser » de la carte de leçon devient **« Carnet »**, avec
  le nombre de phrases à revoir (15 au plus, jamais le retard total).
- **Page Carnet** (vue `carnet`, remplace la fiche « Que veux-tu réviser ? ») : en tête « 142 phrases · 96
  solides », le bouton **« Revoir mes phrases du jour »** (ou « Tout est frais, reviens demain » + « Réviser
  quand même »), puis les leçons réussies par chapitre, chacune avec ses pastilles d'état.
- **Page d'une leçon du carnet** : la règle, le mot à mot, toutes ses phrases (sens, écoute, état), sa scène,
  et « Réviser cette leçon ».
- **Révision** : les phrases à revoir d'abord (les plus en retard), puis les plus fragiles ; l'exercice dépend
  du niveau (reconnaître aux niveaux 0 et 1, construire à partir de 2). Toujours ~11 exercices, mêmes pièces.
- **Leçon** : 4 constructions dans la langue apprise au lieu de 2 (à la place de QCM de remplissage), toujours
  15 exercices notés.
- **Fin de leçon réussie** : « Tu sais maintenant dire » et trois phrases de la leçon (à écouter), avant les pièces.

### 2. Les phrases du jour, écrire avec aide
- Rappel du soir : parle des phrases à revoir, **sans chiffre**, et se tait si une phrase a été notée
  aujourd'hui (part de la dernière version de `claim_pushes`, comparée à la base avant mise en ligne).
- **Compléter le mot qui manque** (au clavier, sens toujours affiché) et **Écris ce que tu entends** (règles
  de la spec du 22/12/2026 : accents signalés mais acceptés, graphies du lingala tolérées via `phonetic`).

### 3. Sans aide
- **Écrire la phrase** de tête, avec un verdict « presque » ; essai du clavier sur un vrai iPhone (correction
  automatique coupée, bouton jamais caché).
- Marque « sans aide » dans le carnet.
- **L'animal** : l'xp ne baisse jamais ; une phrase qui devient solide pour la première fois donne un bonus.
  La forme exacte de la récompense (taille maximale plus haute ou autre) se décide avec Glady à ce moment-là.

## Tests
`tests/memoire.test.mjs` (règle pure, états, choix des phrases du jour, amorçage, `was`),
`tools/sql_memoire_test.mjs` (PGlite : plafonds, lot rejoué, bornes, accès refusé, cascade), `schema.sql`
à jour (fenêtre de triche), contrôles habituels, captures `375x667` (rien ne défile).

## Laissé à celui qui construit
Noms exacts des fonctions et des classes CSS, dessin des pastilles d'état (variables de `global.css`, pas
d'emoji), textes fr / es dans le ton de Capy, place de la vue `carnet` dans `LOIN` (`js/nav.js`).

## Précisions (après relecture par un œil neuf)
- **Sorte de chaque exercice** : `see` = QCM dans les deux sens, étiquettes dans sa langue, paires ; `build` =
  étiquettes dans la langue apprise, et « comment dit-on » pour une phrase qui ne peut pas se mettre en
  étiquettes (mot seul, « a / b », trop longue : `canTile` faux). Transformations : hors mémoire.
- **Paires** : réussies sans aucune erreur, +1 (`see`) à chacune de leurs phrases ; avec une erreur, rien (on ne
  sait pas laquelle punir).
- **Rattrapage de fin de session** : ne compte pas (premier essai seulement, par `root`).
- **Réussite au plafond de la sorte** : le niveau reste, mais l'échéance est repoussée de l'intervalle du
  niveau (elle a bien été retenue). C'est la révision qui choisit un exercice capable de la faire monter.
- **Heure** : le serveur juge « était à revoir » et calcule la nouvelle échéance avec `at` (heure de la
  réponse), borné entre `now() − 7 jours` et `now()`.
- **Amorçage** : fait par l'app (notes `seed`) ; le serveur ne crée la ligne que si elle n'existe pas (deux
  appareils : aucun doublon), niveau 1, échéance = `now()` + (hash de la clé modulo 14) jours.
- **Deux appareils** : la réponse de `get_memory` remplace la mémoire locale, puis la file en attente est
  rejouée par-dessus avec la règle JS.
- **Leçon ratée ou en cours** : ses réponses sont notées quand même ; le carnet, ses compteurs et les phrases
  du jour ne prennent que les leçons réussies.
- **« Réviser quand même » et « Réviser cette leçon »** : mêmes pièces qu'aujourd'hui, même si rien n'était à
  revoir (les pièces ne changent pas) ; « Réviser cette leçon » prend toute la leçon, les plus en retard d'abord.
- **Duels, Bombe, phrases pour arrêter une farce** : hors mémoire.
- **Leçon avec moins de 4 phrases constructibles** : « comment dit-on » à la place.
- **Noms** : « Carnet » à l'écran ; dans le code `savoir` (vue, `src/screens/Savoir.tsx`) et `memoire`
  (`js/memoire.js`), car `carnet` désigne déjà le carnet de bord (039).
- Les trois langues sont concernées (lingala, espagnol, anglais).

## Choix de Claude (à vérifier par Glady)
- Le premier jour, le carnet dira « 250 phrases · 0 solide » : les phrases déjà apprises partent « fragiles »
  et deviennent solides au fil des révisions (4 jours au plus tôt). Rien ne recule : ce compteur n'existait pas.
- « Solide » = construite puis retenue au moins 3 jours ; « sans aide » vient en plus à l'étape 3.
- La pastille « Réviser » s'appelle « Carnet » et la fiche de révision disparaît dans cette page.
- Deux exercices (mot manquant, dictée) avancent de l'étape 3 à l'étape 2.
- Les pièces ne changent pas.
