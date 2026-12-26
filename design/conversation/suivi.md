# Suivi : « La conversation », l'inscription par l'animal

Mis à jour le 26/12/2026, en pleine finition : Glady a demandé d'arrêter là et de continuer dans une nouvelle conversation.
**Rien n'est poussé, la migration 054 n'est pas appliquée à la vraie base.**

## Où travailler
`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\premiers-pas`, branche `premiers-pas`, réunie avec `origin/main` (1579c03, « L'animal parle » et sa rencontre comprises).
Le `suivi.md` à la racine est celui d'un autre chantier. **Jamais de `git clean`** : les films et leur test ne sont pas encore dans git.

- Conception (validée) : `docs/superpowers/specs/2026-12-26-conversation-design.md`
- Plan : `docs/superpowers/plans/2026-12-26-conversation.md` ; décisions : `.superpowers/sdd/2026-12-26-conversation/progress.md` (hors git)

## Ce que Glady a dit le 26/12
1. « Je suis d'accord, fais tout et pousse » : les notifications après la première leçon, les tâches 5 et 6, la mise en ligne.
2. « Travaille de concert avec l'autre session pour que tout s'accorde » : fait, voir plus bas.
3. « Refais les effets lorsqu'on répond, il nous répond… en dehors de la conversation tout est fade : les mouvements des textes, les couleurs, les gros encadrés. » Fait, compris comme : l'écran d'inscription, autour des bulles. **Il n'a pas encore vu le résultat**, et son « pousse » date d'avant.
4. « Arrête-toi et crée un fichier suivi.md. »

## Où en est le plan
| Tâche | État |
|---|---|
| 1 à 4. Règles, serveur, écran jusqu'au compte | faites |
| 5. Le test, le plan, la reprise | **codée**, contrôles à finir |
| Les effets (demande 3) | **codés**, regardés image par image au téléphone |
| Réunion avec la rencontre | **faite** (a7af8f2) |
| 6. Les films | les dix apparences prêtes, 41 Mo ; test écrit et bon ; **commit à faire** |
| Relecture de la branche, `CLAUDE.md`, mise en ligne | à faire |

## Ce qui est nouveau
- **Le test et le plan** : `src/components/Epreuve.tsx` (une phrase, puis le plan), `hauteur` et `planDe` de `js/niveau.js`. Quitté pendant le test : on reprend au plan.
- **La leçon de départ** : gardée sur l'appareil (`depart_<userId>`) jusqu'à la réponse du serveur, envoyée avant tout résultat (`envoieDepart` de `js/inscription.js`, `envoieLeDepart` dans `renvoyer` du contexte).
- **Les effets** : le bas prend les couleurs de la leçon dans la fleur (`--fleur-*`), une couleur et un dessin par réponse ; la réponse touchée s'envole et devient ma bulle, sa couleur se répand, un anneau et des pétales à l'arrivée ; trois points, puis ses mots arrivent un par un (`src/components/Mots.tsx`), les noms en couleur.
- **« C'est parti ! »** : la rosace de l'animal monte et couvre tout jusqu'à la rencontre, qui montre la même. La pièce se télécharge pendant le test (`prechauffer`, `pieceArrivee`), 8 s d'attente au plus.
- **Avec la rencontre** : `rencontreApresInscription()` (`src/lib/parole.ts`) la fait partir de l'étape 2, sans réveil ni demande de nom ; appelée par `finInscription(true, true)`, seulement pour un compte neuf. Départ plus loin que la leçon de la phrase secrète : il la dit sans cadenas (`sait` de `useRencontre.ts`).
- **Notifications** : jamais avant une première leçon essayée (`lecon` de `js/notifs.js`), ni à la suite de la rencontre.
- **Confidentialité** : ce que deviennent les réponses, et la date du 26/12.

## Contrôles
**Bons** : `tsc` ; 700 tests sur 700 juste après la réunion (pas rejoués depuis les dernières retouches, hors films et confidentialité) ; parcours entier jusqu'à l'accueil sous Chromium, avec le test (renard en espagnol avant la réunion, caneton en lingala après) ; inscription, test et plan sur les cinq tailles de téléphone, rien ne défile ; inscription couchée (844×390, 667×375).

**Défaut trouvé, pas corrigé** : téléphone couché en 667×375, l'exercice à étiquettes (« Tu aimes le repas ? ») défile et dépasse en haut et en bas. À resserrer dans `Epreuve.module.css` et `Tiles` pour cet écran.

**Pas encore joués depuis les nouveaux effets et la réunion** :
- tailles : `suite` en tablettes et ordi (arrêtés en route), `tailles` en tablettes et ordi ;
- WebKit (aucun passage) ; sombre, Rose, Corail ; mouvements réduits ; espagnol (`es`) ; anglais ;
- `recharge` (y ajouter : rechargée pendant le test et au plan), `retour`, `jeune`, `connu`, `coupe` (20 cas, à couper en deux avec `--quand avant` et `--quand apres`), `lent` ;
- la rencontre jusqu'au bout depuis l'inscription (`--entier`, jamais joué ; `--sait 9` pour un départ après la phrase secrète) ;
- `tools/rencontre_check.py` et `tools/accueil_check.py` après la réunion ; la mémoire sous WebKit (`tools/memoire_check.py`) ;
- `node tools/sql_depart_test.mjs`, `node tools/check_lessons.mjs`, `npx oxlint src`, `npm run build`, puis `tools/csp_check.py`.

## Ce qui reste, dans l'ordre
1. Corriger le défaut en 667×375, puis finir les contrôles ci-dessus.
2. Un seul commit pour les films : `public/film/<look>-{dort,parle,debout}.*`, `design/conversation/film/*.json` et `tests/films.test.mjs` (ce test échoue sans les films : ne pas le committer seul).
3. `CLAUDE.md` : le parcours (points 1 à 3), la leçon de départ, l'écran `Conversation`, les effets, les notifications après la première leçon, `design/conversation/`.
4. Relecture de la branche entière par un regard neuf (skill `superpowers:executing-plans`, fin du plan).
5. Montrer les effets à Glady, puis la mise en ligne : `git fetch`, réunir s'il y a du nouveau, vérifier que 054 est libre, appliquer `supabase/migrations/054_depart.sql`, puis pousser. Ensuite `node tools/securite_check.mjs`.

## Décisions à lui redire à la fin
- La page du choix attend l'image de l'animal 1,2 s au plus.
- Les yeux écarquillés du lémur sont limités dans toute l'app, pas seulement dans le film.
- Le test se fait en un seul essai, sans note ; le bon choix est montré.
- Vu, pas touché : des points clairs sur la paupière du lémur à mi-clignement.

## Commandes
```
APERCU_CACHE=node_modules/.vite-inscription npx vite --port 5352 --strictPort --config tools/vite-apercu.config.mjs
node tools/faux_supabase.mjs            # la base locale, port 5299
python tools/inscription_local.py --partie tout|recharge|retour|jeune|connu|coupe|lent|es|tailles|suite|vol|arrivee
   [--sait non|0…9] [--entier] [--look cygne] [--langue anglais] [--moteur webkit] [--taille petits|couches|tablettes|ordi|390x664] [--sombre] [--theme rose] [--calme] [--captures <dossier>]
# suite : le test et le plan à chaque taille ; vol, arrivee : en vidéo (--captures), une réponse, et du plan à chez lui
# l'essai pour Glady, ordinateur et téléphone au Wi-Fi, partie de test : http://<adresse du PC>:5291/Capy/?inscription
TRICHE_CACHE=node_modules/.vite-essai-inscription npx vite --config design/accueil/essai.config.mjs --port 5291 --strictPort
```
- Deux contrôles à la fois au plus, environ une minute chacun ; le PC a peu de mémoire. Le 5188 est à Glady, le 5290 à une autre session.
- Dans cette copie, le serveur d'essai ne voit pas les modifications : le relancer après chacune.
- Mouvement : `cinetic:cinetic-studio` d'abord. Outil qui ouvre l'app : `import silence`.
- Films refaits : `python film.py dort|parle <look>` (serveur 5351), `serre.py` si trop lourd (effacer d'abord le `.grand.mp4`), `range.py`, puis changer `V` dans `src/lib/films.ts` s'ils sont déjà en ligne.

## L'autre session
« Suivi du projet Capy animal-parle » a mis la rencontre en ligne le 26/12 et ne touche plus à `Home.tsx`, `Choose.tsx`, `i18n.ts` ni `CLAUDE.md`. Elle demande que la marque de la rencontre soit posée une fois connecté, nom enregistré, avant que l'accueil se monte, et seulement pour un compte neuf : c'est le cas.

## Ensuite, la seconde sortie
Trois arrêts de plus dans la rencontre (ses pièces, inviter, la leçon), et les réponses que Glady peut voir pour ceux qui ont accepté le suivi. Pas de plan écrit.
