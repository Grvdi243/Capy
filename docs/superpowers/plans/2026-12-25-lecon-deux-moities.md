# La leçon en deux moitiés : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**But :** une leçon nouvelle se joue en deux moitiés (7 puis 8 exercices notés, une pause au milieu, payée en deux fois), avec trois exercices de plus (écouter, compléter, écrire) et un demi-point pour une petite faute à l'écrit.

**Architecture :** la logique reste pure dans `js/` (`course.js` compose les moitiés et le déroulé, `dictee.js` corrige l'écrit, `notes.js` / `memoire.js` / `coach.js` apprennent les trois sortes), le serveur accepte les nouvelles sortes par la migration 053, puis l'écran (`Lesson.tsx` et un nouveau fichier de cartes) branche le tout dans la fleur existante. Les demi-points vivent à part (`run.demis`) : tout ce qui sort vers le serveur, la fleur et le carnet reste entier.

**Stack :** Vite + React 19 + TypeScript, Three.js, Supabase (Postgres, PGlite pour les tests), `node --test`, Playwright (contrôles Python).

**Spec :** `docs/superpowers/specs/2026-12-25-lecon-deux-moities-design.md` (et `docs/SUIVI-FLEUR.md` pour la fleur).

## Contraintes globales
- Note toujours sur 15, réussie à 12 ; le serveur ne reçoit que des entiers (jamais 14,5). `run.first` reste vrai/faux, les demi-points vont dans `run.demis`.
- Jamais deux fois de suite la même sorte (sur les notés + « parler ») ; écrire jamais à côté de construire ni de retrouver (dire).
- On ne pratique que ce qu'on a découvert ; chaque phrase sert au moins une fois ; une leçon de 2 phrases n'enchaîne pas deux exercices sur la même.
- Pièces : première moitié payée tout de suite, 5 unités au plus (10 pièces), le reste à la fin, 20 pièces au plus en tout ; la première moitié part sans l'id de la leçon.
- Une moitié compte comme la leçon du jour pour le rappel du soir (053).
- Les trois exercices à l'oreille se remplacent avant le premier essai (voix coupée, en panne, « je ne peux pas écouter » 15 min) : écouter → que veut dire, écrire → construire (ou comment dit-on pour un mot seul). Jamais après.
- Mots seuls dictables ; les chiffres sont acceptés (« 2 » pour « Dos ») ; jamais seuls en anglais : one, two, four, eight.
- Ce qu'on tape ne quitte jamais l'appareil. Capy est une application, pas « un jeu ». Textes en français, ton de Capy, pas d'emoji.
- Mouvements réduits, mode sombre, trois thèmes, iPhone SE, Android : rien ne défile. `import silence` dans tout outil qui ouvre l'app.
- Migration 053 **avant** l'app ; ne jamais pousser ni toucher à la base en ligne sans le oui de Glady. Enregistrer fichier par fichier (d'autres sessions touchent cette branche).

## Points de vigilance (à tester dans la tâche qui les possède)
1. Une leçon sauvegardée avant la mise à jour (sans pause ni nouvelles sortes) reprend et se termine comme avant → tâche 2 (`runFits` sur un ancien déroulé) et tâche 10 (fin sans `acompte` : paie entière).
2. Quitter pendant la pause, puis rouvrir : la moitié faite est là, « Reprendre · question 8 sur 15 », et la pause ne repaie pas → tâche 10.
3. Un demi-point en tout dernier exercice : la note affichée, celle du carnet et celle envoyée sont le même entier → tâches 2, 4, 5.
4. Une leçon dont aucune phrase n'a de voix (contenu futur) : les sortes à l'oreille cèdent la place sans casser l'adjacence ni le nombre de notés → tâche 3.
5. Dictée avec clavier ouvert sur petit écran : la carte reste visible, rien ne défile → tâche 9 (contrôle `defilement_check`).

---

### Tâche 1 : `js/dictee.js`, avec les chiffres

**Fichiers :**
- Déplacer : `design/ecouter-ecrire/dictee.js` → `js/dictee.js` ; `design/ecouter-ecrire/dictee.test.mjs` → `tests/dictee.test.mjs` (imports des deux démos à corriger : `design/ecouter-ecrire/ecoute.js`, `design/ecouter-ecrire/donnees.mjs`, `design/duree-lecon/duree.js`, `design/duree-lecon/donnees.mjs`).
- Créer : `js/chiffres.js`.

**Interfaces :**
- Produit : `corrige(phrase: { t, tr?, alt? }, donne: string, lexique: Set<string>) → { ok, points: 1 | .5 | 0, mots: [{ w, etat }], espaces }` (inchangé) ; `lexiqueDe(phrases: string[]) → Set` ; `nombreFr(texte: string) → number | null` (`js/chiffres.js`, 0 à 20, 30, 40 … 100, avec « et », tirets, sans casse ni accents : « Dix » → 10, « vingt et un » → 21, « Bonjour » → null).

- [ ] **Étape 1 : déplacer les fichiers** (`git mv`), corriger les imports des démos, lancer `node --test tests/dictee.test.mjs` : il passe tel quel.
- [ ] **Étape 2 : test des chiffres** dans `tests/dictee.test.mjs` :
```js
test('un nombre : les chiffres valent le mot, le point entier', () => {
  assert.equal(nombreFr('Dix'), 10); assert.equal(nombreFr('vingt et un'), 21); assert.equal(nombreFr('Bonjour'), null)
  assert.equal(juge('espagnol', 'Dos', '2').points, 1); assert.equal(juge('lingala', 'Zomi', '10').points, 1)
  assert.equal(juge('espagnol', 'Dos', '3').ok, false); assert.equal(juge('espagnol', 'Tengo dos hermanos', 'tengo 2 hermanos').ok, false) // seul un mot seul se chiffre
})
```
- [ ] **Étape 3 : implémenter** `nombreFr` dans `js/chiffres.js` ; dans `corrige`, si `donne.trim()` est entièrement des chiffres et `phrase.tr` donne ce nombre par `nombreFr`, rendre `{ ok: true, points: 1, mots: [{ w: phrase.t, etat: 'juste' }], espaces: null }`.
- [ ] **Étape 4 :** `node --test tests/dictee.test.mjs` passe ; `node --test tests/*.mjs` passe.
- [ ] **Étape 5 : commit** « Dictée : la règle passe dans js/, les chiffres valent le mot ».

### Tâche 2 : les trois exercices et le déroulé (`js/course.js`)

**Fichiers :**
- Modifier : `js/course.js`, `tests/course.test.mjs`.

**Interfaces (produit) :**
- `HOMOPHONES = new Set(["one", "two", "four", "eight"])` ; `peutEcouter(it)` = `hasVoice(it) && !HOMOPHONES.has(normalize(it.t))` ; `peutEcrire(it)` = `peutEcouter(it) && !it.t.includes("/")` ; `peutCompleter(it, lessonItems)` = `canTile(it) && trouOf(it, lessonItems, () => 0) !== null`.
- `ecouteOf(item, pool, rnd)` → `{ kind: "ecoute", prompt: item.t, answer: item.tr, choices: string[4 au plus], item }` (leurres comme `qcmOf` non inversé).
- `trouOf(item, lessonItems, rnd)` → `{ kind: "trou", item, mot: string, pos: number, choices: string[3], answer: mot }` ou `null` : `pos` = rang du mot dans `tileWords(item.t)` ; le mot est tiré au hasard parmi ceux de 2 lettres ou plus ; les 2 voisins viennent des mots des autres phrases de la leçon (règle de `makeTiles` : jamais un mot qui rendrait une variante acceptée, ni un mot qui, mis à la place, donnerait une réponse acceptée : `isCorrectTiles(t avec le voisin, item)`) ; même capitale que le mot quand c'est possible.
- `dicteeOf(item)` → `{ kind: "dictee", prompt: item.t, item }`.
- `sorteDe(step)` exporté (déplacé depuis `notes.js`) : `sens | dire | construire | traduire | paires | grammaire | ecouter | completer | ecrire`, et `"parler"` pour `say`.
- `exerciseOf(sorte, …)` accepte `ecouter`, `completer`, `ecrire` ; `retryOf` : ecoute → `qcmOf(item, pool, false)`, trou → mêmes mot et voisins remélangés, dictee → `qcmOf(item, pool, true)`.
- `remplacant(step, pool, lessonItems, rnd)` → ecoute → `qcmOf(item, pool, false)` ; dictee → `canTile(item) ? tilesTarget : qcmOf(item, pool, true)` ; autre → `step`. Garde `id`, `root`, `retry` de l'original.
- `UNGRADED` reçoit `"pause"` ; `stepItems` rend `[item]` pour les trois ; `runFits` accepte `pause`, `ecoute`, `trou`, `dictee` (par `stepItems`).
- `advance(run, ok, pool, rnd = Math.random, demi = false)` : un rattrapage s'insère **avant la prochaine pause** s'il y en a une après `pos`, sinon à la fin ; `ok && demi` au premier essai → `demis: [...(run.demis ?? []), root]`.
- `pointsDe(run)` → `{ points: bons − demis / 2, total }` ; `arrondi(points, total)` → `points >= total ? total : Math.min(total − 1, Math.ceil(points))` ; `runScore(run)` → `{ good: arrondi(...), total }`.
- `ACOMPTE_MAX = 5` ; `acompte(run)` → `Math.min(ACOMPTE_MAX, scoreOn10(runScore(run)))` ; `resteDu(run)` → `Math.max(0, scoreOn10(runScore(run)) − (run.acompte ?? 0))`.
- `pratique(run)` → `Record<sorte, number>` sur `queue.slice(0, pos)` : notés non rattrapés + `say`.
- `explainMiss` : `ecoute` comme un QCM non inversé ; `trou` : `answer = item.t`, `means`, `other` = la phrase construite avec le mauvais mot n'existe pas → `diff` null, `rule` de la leçon ; `dictee` comme des étiquettes dans la langue apprise (`wordDiff`).
- `errorSteps` : `tiles`, `trou`, `dictee` reviennent tels quels (remélangés), le reste par `retryOf`.

- [ ] **Étape 1 : tests** (dans `tests/course.test.mjs`, contenu réel espagnol) :
```js
test("ecouteOf / trouOf / dicteeOf : la bonne réponse est dans des choix uniques, le trou a 2 voisins qui ne donnent pas une réponse acceptée", …)
  // trouOf sur l'item « Estoy en casa » : pos désigne mot ; choices.length === 3 ; aucun voisin tel que isCorrectTiles(t remplacé, item)
  // trouOf sur un mot seul → null ; peutEcouter({ t: "Two" }) === false ; peutEcrire({ t: "Malamu / bien" }) === false
test("remplacant : écouter devient que veut dire, écrire devient construire (ou comment dit-on pour un mot), id et root gardés", …)
test("retryOf : écouter revient en lecture, écrire en « comment dit-on », compléter avec les mêmes mots", …)
test("advance : un rattrapage revient avant la pause, pas à la fin de la leçon", () => {
  // file : qcm(1), qcm(2), pause, qcm(3) ; rater qcm(1) → queue[2].retry et queue[3].kind === "pause"
})
test("demi-point : first reste vrai, demis garde la question ; 14,5 donne 14, 11,5 donne 12, 15 reste le sans-faute", () => {
  // 15 notés, 14 justes + 1 demi → runScore.good === 14 ; 11 justes + 1 demi → 12 ; 15 justes → 15 ; rattrapage avec demi → rien
})
test("acompte et reste : 7 sur 7 à la pause → 5 unités ; fin 15/15 → reste 5 ; fin 7/15 → reste 0 ; sans acompte → tout", …)
test("pratique : le compte par sorte de ce qui est fait, parler compris, rattrapages exclus", …)
test("runFits : pause et les trois sortes passent ; un ancien déroulé sans elles passe encore", …)
test("explainMiss et errorSteps connaissent les trois sortes", …)
```
- [ ] **Étape 2 :** `node --test tests/course.test.mjs` : échoue (fonctions absentes).
- [ ] **Étape 3 : implémenter** dans `js/course.js` (signatures ci-dessus) ; `notes.js` importe `sorteDe` de `course.js`.
- [ ] **Étape 4 :** `node --test tests/*.mjs` passe (dont `notes.test.mjs`, qui utilisait `sorteDe` en privé).
- [ ] **Étape 5 : commit** « Leçon : écouter, compléter, écrire, pause et demi-point dans le déroulé ».

### Tâche 3 : les deux moitiés (`buildSession`)

**Fichiers :**
- Modifier : `js/course.js`, `tests/course.test.mjs`.

**Interfaces (produit) :**
- `buildSession(course, lesson, passed, rnd = Math.random)` : même signature. Leçon **pas réussie** : `[…nouveau ×3, …M1a, …nouveau (reste de la 1re moitié des phrases), …M1b, { kind: "pause" }, …nouveau (2e moitié), scène si relue, …M2]`. Leçon **réussie** : les mêmes 15 notés, une carte `say` en tête de chaque moitié, ni « Nouveau », ni scène, ni pause.
- `MOITIES = [["ecouter", "completer", "ecrire"], ["paires", "ecouter", "parler", "construire", "dire"]]` pour la 1re (M1a après 3 phrases, M1b après les autres) et `[["completer", "ecouter"], ["paires", "ecrire", "construire", "traduire", "parler", "construire", "grammaire"]]` pour la 2e (les deux dernières phrases découvertes avant `paires`). L'ordre est fixe ; vérifié par le test : jamais deux mêmes voisines, `ecrire` jamais à côté de `construire` ni `dire`.
- Phrases : moitié 1 = `items.slice(0, ceil(n/2))`, moitié 2 = le reste ; on pratique seulement les phrases déjà découvertes ; `pick` = la moins pratiquée d'abord (comme aujourd'hui) ; une leçon de 2 phrases : la phrase de l'exercice précédent est écartée si une autre convient.
- Quand aucune phrase découverte ne convient à une sorte : sorte de secours dans cet ordre, la première qui ne répète pas une voisine : ecouter → sens, dire ; completer → dire, sens ; ecrire → construire, dire ; traduire → sens ; grammaire (sans transformation) → dire ; paires (moins de 2 phrases) → sens.
- Les deux « révisions d'anciennes leçons » (`REVIEW_COUNT`) disparaissent de la leçon ; la constante reste exportée (tests), à 0.

- [ ] **Étape 1 : tests** :
```js
test("deux moitiés : 15 notés, 7 avant la pause, 8 après ; chaque moitié fait écouter et écrire ; une carte parler par moitié", …) // toutes les leçons visibles des 3 langues, 5 graines
test("jamais deux fois de suite la même sorte (parler compris) ; écrire jamais à côté de construire ni de dire", …) // sur sorteDe
test("on ne pratique que ce qu'on a découvert ; chaque phrase sert au moins une fois ; la scène vient après la pause et les dernières cartes Nouveau", …)
test("leçon réussie : mêmes 15 notés, sans Nouveau, ni scène, ni pause ; une carte À toi de dire par moitié", …)
test("leçon de 2 phrases : jamais deux exercices de suite sur la même phrase", …) // leçon synthétique
test("sans aucune voix : 15 notés quand même, les sortes à l'oreille remplacées, l'adjacence tenue", …) // mk() avec des phrases « a / b »
```
- [ ] **Étape 2 :** lancer, voir échouer.
- [ ] **Étape 3 : réécrire `buildSession`.** Adapter les tests existants qui comptaient sur l'escalier (`en escalier, le plus dur à la fin` → « construire après la pause ») et sur les révisions d'anciennes leçons.
- [ ] **Étape 4 :** `node --test tests/*.mjs` et `node tools/check_lessons.mjs` passent.
- [ ] **Étape 5 : commit** « Leçon en deux moitiés : 7 exercices, la pause, 8 exercices, tous les exercices mêlés ».

### Tâche 4 : notes, mémoire, coach connaissent les trois sortes

**Fichiers :**
- Modifier : `js/notes.js`, `js/memoire.js`, `js/coach.js`, `tests/notes.test.mjs`, `tests/memoire.test.mjs`, `tests/coach.test.mjs`.
- Créer : `tests/sortes.test.mjs`.

**Interfaces (produit) :**
- `notes.js` : `FORME` accepte `ecouter|completer|ecrire` ; `FORCE = { phrase: 1, sens: 1, traduire: 1, ecouter: 1, dire: 2, completer: 2, construire: 3, ecrire: 3 }` ; `FAMILLE` : ecouter → comprendre, completer → retrouver, ecrire → construire ; `apresSeance(run, at)` note par `runScore(run)` (demi arrondi) ; `apresReponse(notes, course, step, ok, at, demi = false)` : `demi` → `notes` inchangé.
- `memoire.js` : `kindOf` : ecoute, trou → `"see"` ; dictee → `"build"` ; `traceDe` : e, m, w ; `notesOf(step, ok, courseKey, memory, at, demi = false)` → `r = ok ? (demi ? 1 : 2) : 0`.
- `coach.js` : `SORTE` + `{ e: "ecouter", m: "completer", w: "ecrire" }` ; `FAMILLE` + `{ e: "comprendre", m: "retrouver", w: "construire" }` ; `DUR` + `{ ecouter: 0, completer: 2, ecrire: 3 }` ; `pose` : `ecrire` sans `peutEcrire` → construire ; `completer` sans `peutCompleter` → dire ; `ecouter` sans `peutEcouter` → sens ; `oublier` niveau ≥ 2 : alterne construire / ecrire, sinon `["sens", "ecouter", "dire", "completer"][i % 4]` ; `facile` : `["sens", "traduire", "ecouter", "dire", "completer"][i % 5]`.

- [ ] **Étape 1 : `tests/sortes.test.mjs`**, le test qui passe chaque sorte dans chaque fonction :
```js
// Pour chaque sorte produite par buildSession sur le vrai contenu (qcm±, tiles±, pairs, drill, ecoute, trou, dictee) :
//  kindOf(step) non nul ; notesOf(step, true, …)[0].x ∈ "sdctpgemw" et coach SORTE / FAMILLE / DUR connaissent la sorte ;
//  exoDe(step) ~ FORME et exercicesDe(course, [exoDe(step)]) rend un exercice de même kind ; retryOf et remplacant rendent une étape notée ;
//  runFits accepte un déroulé qui les contient ; explainMiss(step, "x", course).answer non vide ; pratique compte la sorte.
```
- [ ] **Étape 2 :** tests ciblés : `notes.test.mjs` (« un demi-point ne rend ni n'enlève d'erreur ; une leçon avec demi se note arrondie ») ; `memoire.test.mjs` (« écouter et compléter font reconnaître, écrire construit ; demi → trace 1, échéance comme une réussite ») ; `coach.test.mjs` (« la séance mêle écouter, compléter, écrire ; une phrase sans voix n'a pas d'écoute »).
- [ ] **Étape 3 :** lancer, voir échouer ; implémenter.
- [ ] **Étape 4 :** `node --test tests/*.mjs` passe.
- [ ] **Étape 5 : commit** « Notes, mémoire et coach : écouter, compléter, écrire et le demi-point ».

### Tâche 5 : la fleur sait le demi-point

**Fichiers :**
- Modifier : `js/fleur.js`, `js/fleur-vue.js`, `src/components/moteurFleur.ts`, `tests/fleur.test.mjs`.

**Interfaces (produit) :**
- `etat(run, fleur)` → `{ n, justes, ratees, demis, note }` : `demis` ⊂ `justes` (une demi-part est ouverte à moitié), `note = arrondi(justes.length − demis.length / 2, n)` ; une fleur d'origine (`fleur.demis`) est reprise.
- `fleur-vue.js` : `ouvre(i, depuis = -1, demi = false)` (un pétale sur deux reste un contour, comme la démo `design/duree-lecon/fleur.js`) ; `montre({ n, justes, ratees, demis = [] })`.
- `moteurFleur.ts` : `EtatFleur` + `demis?: number[]` ; `juste(parts, source, doigt, demi = false)` ; `finale(e)` : une demi-part ouvre à moitié et compte 0,5, le chiffre affiché = `Math.min(e.note ?? e.justes.length, Math.ceil(k))` ; `pause(): Promise<void>` : la fleur se ramasse et éclot (`eclot(.55)`), l'animal saute et danse, éclats, son `streak`, tenue ~1,2 s (mouvements réduits : tout de suite).
- `src/app/context.tsx` : `FleurFinie` + `demis?: number[]; note?: number`.

- [ ] **Étape 1 : tests** `tests/fleur.test.mjs` : « une demi-part est ouverte et comptée à moitié : 14 justes + 1 demi donnent 14, 11 + 1 demi donnent 12 ; refaire ses erreurs garde les demis de la fleur d'origine ».
- [ ] **Étape 2 :** implémenter ; `npx tsc -b` passe.
- [ ] **Étape 3 : commit** « Fleur : la demi-part ».

### Tâche 6 : migration 053

**Fichiers :**
- Créer : `supabase/migrations/053_moities.sql`, `tools/sql_moities_test.mjs`.
- Modifier : `supabase/schema.sql` (la 053 collée à la fin, comme les précédentes).

**Interfaces (produit) :** `note_lessons` : `forme` et les clés de `t` acceptent `ecouter`, `completer`, `ecrire` (repartir de la 046) ; `note_phrases` : rien à changer (la trace `x` n'est pas filtrée par lettre : le vérifier, sinon ajouter e, m, w) ; `claim_pushes` : repartir de la 044 et ajouter au rappel `lesson` : `and not exists (select 1 from public.events e where e.actor_id = u.user_id and e.kind = 'feed' and (e.created_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)`. En-tête : « 053 est la dernière version de note_lessons et claim_pushes ; ne plus rejouer 044 ni 046 seules ».

- [ ] **Étape 1 : test** `tools/sql_moities_test.mjs` (modèle : `sql_notes_test.mjs` et `sql_push_reminders_test.mjs` ; schéma + 053 rejouée deux fois) :
  - une note avec `e: ["ecrire:p12ab34cd"]` et `t: { ecouter: 2, completer: 1, ecrire: 1 }` revient telle quelle ; `t: { autre: 1 }` est sautée ;
  - une trace `x: "w", r: 1` passe par `note_phrases` et se relit dans `h` ;
  - à 19 h locales, sans leçon aujourd'hui mais avec un `feed` du jour (via `public.feed(5)` à 15 h) : pas de `lesson` ; sans `feed` : `lesson`.
- [ ] **Étape 2 :** lancer, voir échouer ; écrire la 053 ; coller à la fin de `schema.sql`.
- [ ] **Étape 3 :** `node --test tools/sql_moities_test.mjs tools/sql_notes_test.mjs tools/sql_push_reminders_test.mjs tools/sql_securite_test.mjs` passent.
- [ ] **Étape 4 : commit** « Migration 053 : les trois sortes acceptées, une moitié compte pour le rappel du soir ».

### Tâche 7 : la voix lente, la voix en panne, « je ne peux pas écouter »

**Fichiers :**
- Modifier : `js/voice.js`.
- Créer : `src/lib/ecoute.ts`.

**Interfaces (produit) :**
- `voice.js` : `play(url, { force, lent })` et `sayPhrase(course, p, { force?, lent? })`, `sayWord` pareil : `lent` → `player.playbackRate = .62`, `player.preservesPitch = true` (remis à 1 sinon) ; `voiceBroken(): boolean` : vrai après un `error` du lecteur ou une voix qui n'est pas partie dans `voiceEnd` (`depart` dépassé), faux dès qu'une voix joue (`playing`).
- `src/lib/ecoute.ts` : `canListen(): boolean` = `!isMuted() && !voiceBroken() && Date.now() >= Number(localStorage.ecoute_off_until ?? 0)` ; `pauseListening()` : 15 min (`ECOUTE_OFF_MS`), clé `ecoute_off_until` (sans identifiant : un réglage de l'appareil, comme `speech_off_until` ; l'ajouter à `js/oubli.js` si cette liste nomme les clés de l'appareil).

- [ ] **Étape 1 :** implémenter (pas de test automatique possible pour l'audio ; `tests/voice*.test.mjs` s'il en existe un doit toujours passer).
- [ ] **Étape 2 :** `npx tsc -b` ; commit « Voix : lente sans devenir grave, et dire quand elle ne part pas ».

### Tâche 8 : les trois cartes

**Fichiers :**
- Créer : `src/components/Oreille.tsx`, `src/components/Oreille.module.css`.
- Modifier : `src/lib/i18n.ts` (fr **et** es : `Texts = typeof fr`).

**Interfaces (produit) :**
- `<GrandeEcoute learning item lent onCant />` : le grand bouton d'écoute (barres de son animées pendant la voix, `onVoix` de `js/voice.js` pour savoir qu'elle joue), « Lentement » (`sayPhrase(..., { lent: true })`), et dessous, discret, « Je ne peux pas écouter maintenant » (`onCant`). `pointerdown` sur ces boutons fait `preventDefault` si un `input` a le focus (réécouter sans fermer le clavier).
- `<CarteEcoute step card learning onCant />` : consigne « Qu’est-ce que tu entends ? », pas de phrase écrite ; la phrase apparaît (`Phrase`) quand c'est juste (`revele`).
- `<CarteTrou step card learning />` : la phrase avec le trou (`pos`-ième mot, ponctuation gardée : découpe de `step.item.t` sur les espaces, `tileWords(token)[0]` comparé à `mot`), le sens dessous, le petit bouton d'écoute (pas de lecture automatique : la voix donnerait le mot) ; juste : le mot se pose dans le trou.
- `<Dictee step card learning lexique onAnswer onCant />` : `GrandeEcoute`, `input` (`autocapitalize="none" autocorrect="off" spellCheck={false} enterKeyHint="done" maxLength={80}`, placeholder « Touche ici pour écrire »), « Vérifier » (désactivé vide). `onSubmit` → `corrige(step.item, valeur, lexique)` → `onAnswer(r.ok, valeur, final, r.points === .5)` ; raté une fois : l'input reste, les mots reconnus s'affichent (juste / accent / frappe / espace / faux « … ») ; juste : la phrase et une remarque unique (`t.dicteeJuste`, `t.dicteeColles`, `t.dicteeCoupes`, `t.dicteeAccents(n, apostrophe)`, `t.dicteeFrappe`) et la pastille « ½ point » (`t.halfPoint`).
- i18n (fr, puis es) : `hearWhat`, `whichWord`, `writeWhatYouHear`, `typeHere`, `slowly: 'Lentement'`, `cantListen: 'Je ne peux pas écouter maintenant'`, `halfPoint: '½ point'`, `dicteeJuste: 'Juste !'`, `dicteeColles: 'Presque ! Ces mots se séparent.'`, `dicteeCoupes: 'Presque ! Un mot est coupé en deux.'`, `dicteeAccents: (n, apostrophe) => …`, `dicteeFrappe: 'Presque ! Une lettre de travers.'`, `pauseTitle: 'Ta fleur est à moitié ouverte'`, `pauseDone: 'Déjà fait :'`, `continueOn: 'On continue'`, `finishLater: 'Finir plus tard'`, `sortNames: { sens: 'lire', dire: 'retrouver', construire: 'construire', traduire: 'traduire', paires: 'associer', grammaire: 'transformer', ecouter: 'écouter', completer: 'compléter', ecrire: 'écrire', parler: 'parler' }`.
- Styles : variables de `global.css` seulement (`--forest`, `--sun-soft`, `--tomato-soft`, `--champ` pour le trait de l'input, `--font-display` 800 pour la saisie) ; `input` centré, 54 px ; états `[data-mot]` ; la version serrée (`[data-serre]`) réduit l'input à 50 px et le grand bouton à 54 px.

- [ ] **Étape 1 :** écrire les composants et les textes ; aperçu sans compte dans `design/apercu-cartes.html` : ajouter `?carte=ecoute|trou|dictee` (le fichier énumère déjà les cartes : suivre son modèle).
- [ ] **Étape 2 :** `npx tsc -b`, `npx oxlint src` ; regarder l'aperçu (capture Playwright, `import silence`) en clair et en sombre, iPhone SE.
- [ ] **Étape 3 : commit** « Trois cartes : écouter, compléter, écrire ».

### Tâche 9 : l'exercice dans la leçon (`Lesson.tsx`)

**Fichiers :**
- Modifier : `src/screens/Lesson.tsx`, `src/screens/Lesson.module.css`, `src/lib/usage.ts` (rien : les sortes passent par `suisExercice` ; noter dans le CLAUDE.md que Capy tracking doit nommer `ecoute`, `trou`, `dictee`, `pause`).

**Ce qui change dans `QuizScreen` :**
- `Step` : `ecoute`, `trou`, `dictee`, `pause` ; `Run` : `demis?: number[]; acompte?: number; acompteId?: string`.
- `answer(ok, given, final, demi = false)` : `note(ok, demi)` → `notesOf(..., demi)` ; `noteReponse(ex, ok, demi)` ; `advance(run, true, pool, Math.random, demi)` ; `fleur.juste(parts, source, doigt, demi)`.
- Effet d'arrivée : si `ex.kind ∈ {ecoute, dictee}` et `!canListen()` et `run.first[ex.root ?? ex.id] === undefined` et pas d'essai en cours → `setRun(r => ({ ...r, queue: r.queue.with(r.pos, { ...remplacant(ex, pool, lessonItems), id: ex.id, root: ex.root, retry: ex.retry }) }))`. `onCant` des cartes : `pauseListening()` puis la même substitution.
- Voix automatique : `ecoute` et `dictee` après 700 ms (c'est l'exercice) ; `trou` jamais.
- `title` : `hearWhat`, `whichWord`, `writeWhatYouHear` ; `spoken` : `ecoute` → l'item (après `feedback`), `trou` → l'item, `dictee` → l'item (dans `GrandeEcoute`) ; `correctionVoice` : les trois.
- **Dictée en haut** : `<Screen data-haut>` quand `ex.kind === 'dictee'` ; dans le JSX, l'`Etape` vient **avant** `<PlaceFleur />` ; CSS `.dansLaFleur[data-haut] .step { flex: none; justify-content: flex-start }` et `.step + [data-decor] { flex: 1 }`.
- `lexique` : `useMemo(() => lexiqueDe(visibleLessons(course).flatMap(l => l.items.map(i => i.t))), [course])`.
- `explainMiss` déjà prêt (tâche 2) ; `Correction` reçoit `dite` vrai pour `dictee` (la phrase vient d'être relue).
- Les deux boutons d'une pause ne passent pas par `answer` (tâche 10).

- [ ] **Étape 1 :** brancher ; `npx tsc -b`, `npx oxlint src`.
- [ ] **Étape 2 : contrôle** : ajouter à `tools/fleur_check.py` la partie `ecrire` : file = une `ecoute` (répondre juste), une `trou` (juste), une `dictee` (taper la phrase sans son accent → la pastille « ½ point » est là et `[data-note]` à la fin vaut `arrondi`) ; puis `--partie ecrire --ecran se` et `--ecran android-petit --texte 130` : rien ne défile (`defilement_check.py --quoi lecon` doit couvrir la carte dictée : y ajouter la sorte si l'outil énumère les cartes).
- [ ] **Étape 3 : commit** « La leçon joue écouter, compléter et écrire dans la fleur ».

### Tâche 10 : la pause, les pièces, la fin

**Fichiers :**
- Modifier : `src/screens/Lesson.tsx`, `src/screens/Lesson.module.css`, `src/app/context.tsx`, `src/lib/resultats.ts` (rien à changer : `lesson: ''` ne note pas la leçon du jour), `src/components/moteurFleur.ts` (tâche 5 : `pause()`).

**Interfaces :**
- `context.tsx` : `payes: Record<string, number>` dans le contexte, rempli par `renvoyer` (`paye: (r, s) → setPayes(p => ({ ...p, [r.id]: coins }))`, en plus de `surFin`) ; vue `end` + `avance?: string; paie?: number`.
- `QuizScreen`, `ex.kind === 'pause'` : à l'arrivée, si `run.acompte === undefined` : `n = acompte(run)`, `rid = nouvelId()`, `setRun(r => ({ ...r, acompte: n, acompteId: rid }))` (sauvegardé par l'effet), puis `void finir({ id: rid, lesson: '', good, total, paie: n })` ; `void fleur.pause()`. Écran `<Pause>` : titre `pauseTitle`, les étiquettes `pratique(run)` (nom par `t.sortNames`, nombre), les pièces (`payes[rid]` : « +10 pièces », sinon « … » ; `n === 0` : rien), boutons « On continue » (`next(true)`) et « Finir plus tard » (`saveRun(learning, saveId, advance(run, true, pool))` puis `retour()`).
- `finish(done)` : `paie = short ? payOf(score, true) : resteDu(done)` ; vue `end` reçoit `avance: done.acompteId, paie`.
- `EndScreen({ …, avance, paie })` : `deja = avance ? payes[avance] : undefined` ; `gagne = coins === undefined && (paie ?? 1) > 0 ? undefined : (coins ?? 0) + (deja ?? 0)` ; affichage : `gagne === undefined` → « … » ; `gagne > 0` → `+gagne` ; sinon `good === 0 ? t.fed(0) : t.coinsCapped`. Le son des pièces si `gagne > 0`.
- La barre de progression compte la pause comme une étape (rien à changer) ; la pause ne s'enregistre dans le suivi d'usage que par sa sorte.

- [ ] **Étape 1 :** implémenter.
- [ ] **Étape 2 : contrôle** `tools/fleur_check.py --partie moities` : file réelle de `buildSession` pour une leçon nouvelle (`--langue`) ; répondre juste jusqu'à la pause (le contrôle lit la bonne réponse dans la file) ; vérifier : la fleur a 7 parts pleines (`[data-justes]`), le texte « Ta fleur est à moitié ouverte », « +10 » (partie de test : `feed` paie), « Finir plus tard » ramène à l'accueil avec « Reprendre · question 8 sur 15 », rouvrir : la pause ne repaie pas (pièces inchangées, lues par `/__triche`), « On continue », finir : la fiche affiche `+20` au total et la leçon est réussie ; variante `--hors` à la pause : « … » puis réessai.
- [ ] **Étape 3 : contrôle** vigilance 1 : un déroulé de l'ancienne forme dans `localStorage` (file sans pause, 15 qcm) se termine et paie 20 (`fleur_check --partie fin` existant : passe encore).
- [ ] **Étape 4 : commit** « La pause : la fleur à moitié, ce qu'on a pratiqué, les pièces en deux fois, Finir plus tard ».

### Tâche 11 : la révision et « Refaire la leçon »

**Fichiers :**
- Modifier : `src/screens/Lesson.tsx`, `src/screens/Savoir.tsx`.

- `QuizScreen` : `reviewOf` → `buildSession(course, lessonDe(reviewOf), passed)` (la leçon est réussie : 15 notés, ni Nouveau, ni pause) ; `pool = sessionPool(course, lessonDe(reviewOf), passed)` ; `lesson` des calculs = cette leçon quand `reviewOf`.
- `buildReview` reste pour le coach sans historique (`seance`) : sa `recognize` / `howSay` alterne `ecouteOf` quand `peutEcouter` (une sur deux) ; `tests/course.test.mjs` « buildReview : mêle écouter ».
- `Savoir.tsx` : rien à changer dans l'appel (`reviewOf: lesson.id`).

- [ ] **Étape 1 :** implémenter ; tests ; `npx tsc -b`.
- [ ] **Étape 2 : contrôle** `python tools/enchainements_check.py --partie carnet` et `--partie lecon` passent ; `tools/notes_check.py`.
- [ ] **Étape 3 : commit** « Refaire la leçon : les mêmes 15 exercices ; la révision écoute aussi ».

### Tâche 12 : contrôles d'ensemble, documentation, suivi

- [ ] `npx tsc -b && npx oxlint src && npm test && node tools/check_lessons.mjs && npm run build` ; `node --test tools/sql_moities_test.mjs tools/sql_notes_test.mjs tools/sql_memoire_test.mjs tools/sql_push_reminders_test.mjs tools/sql_erreurs_test.mjs tools/sql_securite_test.mjs`.
- [ ] `npm run triche -- --port 5333` (jamais le 5188 de Glady) puis : `fleur_check.py --partie lecon|quitter|vues|fin|ecrire|moities`, `habitudes_check.py --partie lecon`, `defilement_check.py --quoi lecon --ecran android-petit --texte 130`, `memoire_check.py --quoi lecon` ; en sombre (`--sombre`), en mouvements réduits (`--calme`), sous `--moteur webkit` pour `moities` et `ecrire`. **Regarder les captures.**
- [ ] Capy tracking : noter dans `CLAUDE.md` que `ecoute`, `trou`, `dictee`, `pause` sont à nommer dans `ECRANS` / `ACTIVITES` du dépôt à part.
- [ ] `CLAUDE.md` : Parcours 4 (la leçon en deux moitiés, les trois exercices, la pause, les pièces, le demi-point, « Refaire la leçon »), Règles du jeu (note : demi-point ; mémoire : sortes e/m/w ; rappels : une moitié compte), Structure (`js/dictee.js`, `js/chiffres.js`, `src/components/Oreille.tsx`, `src/lib/ecoute.ts`), migrations (053, dernière version de `note_lessons` et `claim_pushes`), Tester (`fleur_check` parties `ecrire`, `moities`). `ETAPES.md` : cocher l'étape 1. `FUTUR_FEATURES.md` à jour. `suivi.md` : ce qui reste (essai de Glady sur iPhone, clavier, mise en ligne 053 puis app).
- [ ] `confidentialite.html` : relire ; rien de nouveau n'est envoyé (ce qu'on tape reste sur l'appareil). `tests/confidentialite.test.mjs` passe.
- [ ] Commit final « Documentation : la leçon en deux moitiés », puis lien local pour Glady (serveur Wi-Fi `design/accueil/essai.config.mjs` sur un port libre). **Ne pas pousser.**
