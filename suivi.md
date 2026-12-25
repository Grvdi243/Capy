# Suivi : la leçon en deux moitiés, construction en cours

Écrit le 25/12/2026 au soir, pour continuer dans une nouvelle conversation. **La logique est construite et testée, l'écran ne l'est pas encore.**
Glady a donné son accord sur la conception et les quatre choix (« écris le plan, puis construis ») : avancer seul, sans le solliciter.

## Où travailler
**`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`**, branche `maquettes-reussite` (à jour avec `origin/main` au 25/12 au soir, fusion sans conflit).
Le dossier principal `Capy` est sur une autre branche : ne pas y travailler. `node_modules` et `public/models/compagnons` y sont des jonctions : jamais de `rm -rf`.

À lire dans l'ordre : `CLAUDE.md`, ce fichier, le **plan** `docs/superpowers/plans/2026-12-25-lecon-deux-moities.md` (tâches 9 à 12), la conception
`docs/superpowers/specs/2026-12-25-lecon-deux-moities-design.md`, et `docs/SUIVI-FLEUR.md` (comment la fleur est faite, pièges, contrôles).
Le registre d'exécution (skill `superpowers:executing-plans`) : `.superpowers/sdd/2026-12-25-lecon-deux-moities/progress.md` (hors git) : tâches 1 à 8 faites, décisions (« Ruling »).
⚠️ Le plan dit « Tâche N » : le script `task-start` du skill cherche « Task N » et ne trouve rien ; lire le plan directement.

## Fait (commits b3f291c → 01c5cb1), 612 tests verts + 45 tests SQL
1. **`js/dictee.js`** (depuis la démo) + `js/chiffres.js` (`nombreFr` : « Dix » → 10) : un mot seul qui est un nombre accepte les chiffres (« 2 » pour « Dos »). `tests/dictee.test.mjs`.
2. **`js/course.js`** : `ecouteOf`, `trouOf` (mot + pos + 3 choix, jamais un voisin qui donnerait une réponse acceptée), `dicteeOf`, `peutEcouter / peutEcrire / peutCompleter`,
   `HOMOPHONES` (one, two, four, eight : jamais seuls), `sorteDe` (exporté, retiré de notes.js), `remplacant` (écouter → que veut dire ; écrire → construire ou comment dit-on), `retryOf`
   et `errorSteps` pour les trois, `UNGRADED` + `pause`, `runFits`, `advance(run, ok, pool, rnd, demi)` (rattrapage **avant la prochaine pause** ; `run.demis`), `pointsDe`, `arrondi`
   (11,5 → 12 ; 14,5 → 14 ; 15 reste 15), `runScore` entier, `ACOMPTE_MAX = 5`, `acompte(run)`, `resteDu(run)`, `pratique(run)`, `explainMiss` pour les trois.
3. **`buildSession` en deux moitiés** : gabarit fixe `MOITIES` (M1 : 3 Nouveau → écouter, compléter, écrire → le reste de la moitié → paires, écouter, parler, construire, dire ; pause ;
   M2 : la moitié des phrases restantes → compléter, écouter → le reste → scène → paires, construire, traduire, écrire, grammaire, parler, construire). Sortes de secours `SECOURS` + `QUEUE`,
   `compatible` (jamais deux fois de suite la même, écrire jamais à côté de construire/dire). Leçon réussie : mêmes 15 notés, sans Nouveau, scène ni pause. `BUILD_COUNT = 3`, `REVIEW_COUNT = 0`.
   Tests sur les 70 leçons des trois langues. Leçon ≤ 3 phrases : tout dans la première moitié.
4. **`js/notes.js`** (FORME, FORCE, FAMILLE, `apresSeance` par `runScore`, `apresReponse(…, demi)` : rien ne bouge), **`js/memoire.js`** (`kindOf` : ecoute/trou → see, dictee → build ;
   traces e, m, w ; `notesOf(…, demi)` → r = 1), **`js/coach.js`** (SORTE/FAMILLE/DUR, `SORTES_CONNUES`, `pose` avec secours, rotations avec les trois sortes). **`tests/sortes.test.mjs`** : chaque sorte dans chaque fonction.
5. **Fleur** : `etat()` rend `{ n, justes, ratees, demis, note }` (demis ⊂ justes) ; `fleur-vue.js` `ouvre(i, depuis, demi)` et `montre({ …, demis })` (un pétale sur deux reste un contour) ;
   `moteurFleur.ts` : `juste(parts, source, doigt, demi)`, `finale` compte les demis, **`pause()`** (la fleur se ramasse et éclot, l'animal danse) ; `FleurFinie` + `demis?`, `note?`.
6. **Migration `053_moities.sql`** (collée aussi au bout de `schema.sql`, **pas appliquée en ligne**) : `note_lessons` (046 + 3 sortes), `note_phrases` (047 + lettres e, m, w : le plan croyait
   que rien ne filtrait, le test l'a montré), `claim_pushes` (044 + un `events` `feed` du jour vaut la leçon du jour). Test `tools/sql_moities_test.mjs`. **À appliquer AVANT l'app.**
7. **`js/voice.js`** : `play(url, { force, lent })` (× 0,62, `preservesPitch`), `voiceBroken()` ; **`src/lib/ecoute.ts`** : `canListen()`, `pauseListening()` (15 min, `ecoute_off_until`, ajoutée à `js/oubli.js`).
8. **`src/components/Oreille.tsx` + `.module.css`** : `GrandeEcoute` (grand bouton, barres, « Lentement », « Je ne peux pas écouter maintenant » sans soulignement), `CarteEcoute`,
   `CarteTrou`, `Dictee` (`onAnswer(ok, given, final, demi)` comme `Tiles`). Textes fr **et** es dans `i18n.ts` (`hearWhat`, `whichWord`, `writeWhatYouHear`, `typeHere`, `slowly`,
   `cantListen`, `halfPoint`, `dictee*`, `pauseTitle`, `pauseDone`, `continueOn`, `finishLater`, `sortNames`). `speak(…, { lent })` dans `src/lib/voix.ts`. Rien n'est encore affiché dans l'app.

## À faire, dans l'ordre (plan, tâches 9 à 12)
**Pas commencé : la retouche de `design/apercu-cartes.tsx`** (ajouter `ecoute`, `trou`, `dictee` au `deck()` et à `NAMES`, importer `trouOf`) : ma modification a échoué et n'a pas été
appliquée ; seul le commentaire de `apercu-cartes.html` est à jour. Elle ne sert qu'une fois la tâche 9 faite.

### Tâche 9 : `src/screens/Lesson.tsx` (lu en entier, voici ce qui est décidé)
- `Step` : variantes `ecoute`, `trou`, `dictee`, `pause` ; `Run` : `demis?: number[]; acompte?: number; acompteId?: string`.
- `lexique = useMemo(() => lexiqueDe(visibleLessons(course).flatMap(l => l.items.map(i => i.t))), [course])`.
- `note(ok, demi)` → `notesOf(ex, ok, learning, memory, Date.now(), demi)` ; `answer(ok, given, final, demi = false)` : `noteReponse(ex, ok, demi)` (**étendre `noteReponse` dans
  `context.tsx`** : `apresReponse(…, demi)`), `advance(run, true, pool, Math.random, demi)`, `fleur.juste(parts, source.current, doigt.current, demi)`.
- Effet d'arrivée : `entendue` et `dite` (voix automatique à 700 ms) pour `ecoute` et `dictee` ; **jamais pour `trou`** (la voix donnerait le mot). Remplacement : si `ex.kind ∈ {ecoute, dictee}`
  et `!canListen()` et `run.first[ex.root ?? ex.id] === undefined` et pas d'essai en cours → `setRun(r => ({ ...r, queue: r.queue.map((s, i) => i === r.pos ? remplacant(s, pool, itemsDe(s.item)) : s) }))`
  (`remplacant` garde id/root/retry). `pasEcouter = () => { pauseListening(); même substitution }`, passé en `onCant`. `itemsDe(item)` = les phrases de la leçon de cette phrase (révision : pas de `lesson`).
- `pick` : accepter `ecoute` et `trou` (ils ont `choices` / `answer`) ; juste → faire entendre `ex.item` (comme `reverse`).
- `title` : `hearWhat` / `whichWord` / `writeWhatYouHear`. `spoken` : null pour les trois (les cartes ont leur bouton). `answerItem` (voix de la correction) : `ex.item` pour `trou` et `dictee`.
- JSX : `ecoute` → `<CarteEcoute step card learning revele={Boolean(feedback?.ok)} onCant={pasEcouter} />` + le même bloc `.choices` que le QCM ; `trou` → `<CarteTrou … rempli={Boolean(feedback?.ok)} />` + choix ;
  `dictee` → `<Dictee step card learning lexique missed locked={Boolean(feedback)} onAnswer={answer} onCant={pasEcouter} />`.
  **Pétale de la dictée** : `ici()` prend `[data-ligne]` ou le bouton touché ; poser `data-ligne` sur un `<div>` qui entoure le `Verso` de `Dictee` et reste après la réponse (sinon le bouton
  « Vérifier » disparaît avant le vol). Entrée au clavier = clic sur le bouton de formulaire : `ici` le reçoit avec clientX 0 → centre du bouton (déjà géré).
- **Dictée en haut, fleur dessous** (clavier) : ajouter `haut?: boolean` à `Screen` (`ui.tsx`, → `data-haut`) ; pour `dictee`, rendre `<Etape>` **avant** `<PlaceFleur />` ; CSS dans
  `Lesson.module.css` : `.dansLaFleur[data-haut] .step { flex: none; justify-content: flex-start }` et `.dansLaFleur[data-haut] .step + [data-decor] { flex: 1 }`. Vérifier `.place` dans `Fleur.module.css`
  et `src/lib/enchaine.ts` (pas encore relus pour ce cas).
- `Correction` : `dite={ex.kind === 'tiles'}` inchangé (la dictée relit la phrase à la correction : voulu).
- `EndScreen` : la note affichée doit devenir `fleur.note ?? fleur.justes.length` (demi-points), partout où `justes` sert de note (`bilan`, `mieux`, `rang`).
- Tant que la tâche 10 n'est pas faite, `ex.kind === 'pause'` doit au moins être sauté (`advance`) pour ne pas tomber dans la branche QCM (plantage : `choices` absent).
- Contrôle : partie `ecrire` à ajouter à `tools/fleur_check.py` (file : une écoute, un trou, une dictée tapée sans accent → pastille « ½ point », `[data-note]`), `defilement_check.py --quoi lecon`
  avec la carte dictée (iPhone SE, petit Android texte 130).

### Tâche 10 : la pause, les pièces, la fin
- `context.tsx` : état `payes: Record<rid, coins>` rempli dans `renvoyer` (`paye`), exposé ; vue `end` + `avance?: string; paie?: number`.
- À l'arrivée sur `pause` : si `run.acompte === undefined` → `n = acompte(run)`, `rid = nouvelId()`, `setRun({ ...run, acompte: n, acompteId: rid })` (sauvegardé), `finir({ id: rid, lesson: '', good, total, paie: n })`
  (lesson vide : pas de `complete_lesson`, pas de leçon du jour sur l'appareil ; le serveur, lui, la compte par la 053), `void fleur.pause()`. Écran : `pauseTitle`, étiquettes `pratique(run)` nommées par
  `t.sortNames`, pièces `payes[rid]` (« +10 », sinon « … », rien si n = 0), « On continue » (`next(true)`), « Finir plus tard » (`saveRun(learning, saveId, advance(run, true, pool))` puis `retour()`).
- `finish` : `paie = short ? payOf(score, true) : resteDu(done)` ; vue `end` reçoit `avance: done.acompteId, paie`. `EndScreen` : `deja = payes[avance]` ;
  `gagne = coins === undefined && (paie ?? 1) > 0 ? undefined : (coins ?? 0) + (deja ?? 0)` → « … » / `+gagne` / `good === 0 ? fed(0) : coinsCapped`. Un reste nul doit conclure (pas de « … » éternel).
- Contrôle `fleur_check.py --partie moities` (jusqu'à la pause, +10, « Finir plus tard » → accueil « Reprendre · question 8 sur 15 », rouvrir sans repayer, finir, +20 au total, réussie) ; `--partie fin`
  existant doit toujours passer (ancien déroulé sans pause : paie tout).

### Tâche 11 : « Refaire la leçon » (`reviewOf` → `buildSession` sur cette leçon, pool `sessionPool`) ; `buildReview` alterne `ecouteOf` quand `peutEcouter`.
### Tâche 12 : contrôles d'ensemble (`tsc`, `oxlint`, `npm test`, `check_lessons`, `build`, tests SQL, `fleur_check` toutes parties, sombre, mouvements réduits, WebKit), **CLAUDE.md**
(Parcours 4, Règles du jeu, Structure, migrations : « 053 dernière version de note_lessons, note_phrases et claim_pushes »), `ETAPES.md` (cocher l'étape 1), `FUTUR_FEATURES.md`, Capy tracking (nommer
`ecoute`, `trou`, `dictee`, `pause` dans le dépôt à part), `confidentialite.html` (rien de nouveau n'est envoyé). Puis lien Wi-Fi pour Glady. **Mise en ligne : la 053 d'abord, l'app ensuite, avec son oui. Ne pas pousser.**

## Pièges rencontrés (en plus de ceux de la conception)
- `errorSteps` ne garde qu'un exercice par phrase (règle existante) : trois exercices sur la même phrase n'en donnent qu'un.
- Dans le test SQL, un animal créé « maintenant » meurt de faim à la date du test (2030) : fixer `hunger_at`/`love_at` à l'heure du test, sinon `claim_pushes` répond `hungry`.
- `Carte` est un composant de `Lesson.tsx` **et** de `Oreille.tsx` : les deux l'importent de `Carte.tsx`, pas de doublon.
- `check_lessons` signale déjà une réplique de scène hors des leçons (`es-dias`) : connu, pas lié.

## Contrôles
- `node --test tests/*.mjs` (612), `node --test --test-concurrency=1 tools/sql_moities_test.mjs tools/sql_notes_test.mjs tools/sql_memoire_test.mjs tools/sql_push_reminders_test.mjs tools/sql_erreurs_test.mjs`,
  `npx tsc -b`, `npx oxlint src` (deux avertissements d'avant dans `Home.tsx`, pas à nous).
- Aucun son pendant un contrôle (`import silence`) ; un port à soi pour la triche (`npm run triche -- --port 5333`), jamais le 5188 de Glady.

## Aussi en attente (inchangé)
Voix de lingala à écouter par Glady (ntuku, ntaba, nkama) ; quatre leçons de lingala à relire ; `ETAPES.md` ensuite : conversation à voix haute, troisième chapitre.
Glady n'a toujours pas dit si le clavier gêne sur son iPhone : lui demander à l'essai.
