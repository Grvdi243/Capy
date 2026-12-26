# « La conversation », première sortie : plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** remplacer l'inscription par la conversation avec l'animal, et faire partir chacun de la bonne leçon.

**Architecture:** toute la règle est pure et testée (`js/inscription.js`, `js/niveau.js`, `connues` de `js/course.js`) ; l'écran React ne fait que l'afficher ; l'animal est un film joué hors de React (`src/lib/films.ts`). Une seule petite migration.

**Tech Stack:** Vite 8, React 19, TypeScript, Motion, Supabase (PGlite pour les tests), `node --test`, Playwright (Python).

**Spec:** `docs/superpowers/specs/2026-12-26-conversation-design.md` (validée par Glady le 26/12/2026, avec les deux versions de chaque animal). Maquette à suivre au pixel : `design/conversation/`.

## Global Constraints
- Français pour tous, espagnol si l'interface l'est (`i18n.ts` : les deux langues, TypeScript l'exige). « Touche », jamais « clique » ; ni emoji, ni majuscules espacées ; Capy est une application.
- Mot de passe : 8 caractères au moins, jamais gardé sur l'appareil.
- Un compte déjà rempli n'est jamais modifié.
- Réponses avant le compte : effacées au bout de 24 h. Raison, âge, niveau : jamais envoyés.
- Il reste au moins 10 leçons après le départ. Moins de 13 ans : rien de gardé, rien d'envoyé.
- Aucun écran ne défile de 360 × 640 à l'ordinateur ; clair et sombre, trois thèmes ; mouvements réduits : fondus.
- Tout mouvement : charger `cinetic:cinetic-studio` avant. Tout outil qui ouvre l'app : `import silence`.
- Rien n'est poussé, aucune migration n'est appliquée en ligne sans le oui de Glady.

## Review Focus
- Réponse de `signUp` perdue : le second essai se connecte et continue, sans dire « on se connaît déjà ».
- Se connecter à un compte existant depuis l'inscription : son animal et son nom ne bougent pas.
- Page rechargée entre deux temps du compte : on reprend au bon temps, jamais sur l'accueil d'un animal sans nom.
- Départ au plus haut : le carnet, la boutique et les révisions restent cohérents.
- Deux comptes sur le même téléphone : le second n'hérite de rien.

---

### Task 1 : la leçon de départ (règle et serveur)
**Files:** Create `js/niveau.js`, `tests/niveau.test.mjs`, `supabase/migrations/054_depart.sql`, `tools/sql_depart_test.mjs`. Modify `js/course.js`, `tests/course.test.mjs`, `supabase/schema.sql`.

**Interfaces — Produces:**
- `connues(course, passed: Set<string>, depart: string | null): Set<string>` : les réussies et les leçons visibles avant `depart` ; `depart` inconnu ou null : `new Set(passed)`.
- `departMax(total: number): number` = `Math.max(1, total - 9)`.
- `suivant(rep, depart, n, atteint = false): number | null` et `commence(rep, lecons, total): number` (repris de `design/connaitre/niveau.js`, borné par `departMax`).
- `echelle(course, learning): Exercice[]`, `lecon` = rang visible (1…) ; `leconPour(course, learning, raison, depart): string | null` (id de la leçon choisie, après le départ).
- SQL : `profiles.depart text` ; `pose_depart(p_lesson text) returns text` ; `mon_depart() returns text`.

- [ ] Tests d'abord : `connues` (départ null, inconnu, au milieu ; une leçon réussie après le départ y est) ; `currentLesson(course, connues(…))` = la leçon de départ ; `isUpToDate` vrai quand tout ce qui suit est réussi ; `departMax(25) === 16`, `departMax(20) === 11`, `departMax(5) === 1` ; `commence` jamais au-dessus ; chaque phrase d'`echelle` existe dans une leçon relue, rangs croissants, bon choix présent une fois, pour les trois langues ; `suivant` : les 7 cas de `design/connaitre/niveau.test.mjs`.
- [ ] Les voir échouer : `node --test tests/niveau.test.mjs tests/course.test.mjs`.
- [ ] Écrire les fonctions ; les voir passer.
- [ ] SQL : `pose_depart` exige un profil (verrou `for update`), un id `^[a-z]{2,3}-[a-z0-9-]{1,40}$`, et refuse si une ligne de `lesson_progress` a `passed_at` ; droits `authenticated` seulement. Recopier dans `schema.sql`.
- [ ] Test PGlite : pose, relit, remplace, refusé après une leçon réussie, refusé sans profil, id illisible refusé, un compte ne lit pas l'autre.
- [ ] Commit.

### Task 2 : la leçon de départ dans l'app
**Files:** Modify `src/lib/supabase.ts` (`monDepart`, `poseDepart`), `src/app/context.tsx` (`depart`, `faites: Set<string>`), `src/screens/Home.tsx`, `src/screens/Lesson.tsx`, `src/screens/Savoir.tsx`, `src/components/Chemin.tsx`, appels de `createDeck` et de La Bombe, `src/lib/i18n.ts`, `tools/triche/*`, `tests/triche.test.mjs`.

**Interfaces — Consumes:** `connues`. **Produces:** `useApp().faites` (réussies + déjà connues) ; `passed` ne change pas de sens.

- [ ] `loadProgress` lit `Promise.all([api.progress(), api.monDepart().catch(() => null)])` ; `faites` calculé dans le contexte.
- [ ] `faites` remplace `passed` pour : la leçon en cours et « à jour » (accueil, leçon, fin), `courant` du carnet, les phrases des duels. Tout le reste garde `passed`.
- [ ] Carnet : une leçon connue ouvre sa fiche avec « Tu la connais déjà » et le bouton « Faire cette leçon » → `{ kind: 'quiz', review: true, reviewOf: id }` (le chemin existant de « Refaire la leçon » : une note de 12 la réussit). Le chemin la marque ; le compte du chapitre ne la compte pas.
- [ ] Triche : action `depart` (leçon 1, milieu, au plus haut) ; test.
- [ ] Contrôle à l'écran, fenêtre de triche, départ au plus haut : accueil, carnet, faire une leçon connue, réviser, boutique. Captures regardées.
- [ ] `npx tsc -b`, `npx oxlint src`, `npm test`. Commit.

### Task 3 : la règle de l'inscription
**Files:** Create `js/inscription.js`, `tests/inscription.test.mjs`. Modify `js/oubli.js`, `tests/compte.test.mjs`.

**Interfaces — Produces:**
- `ETAPES = ['choix','reveil','langue','nom','prenom','pourquoi','suite','age','niveau','email','secret','test','plan']`
- `type Inscription = { v: 1, at: number, etape: Etape, rep: Reponses, test: { i: number, ok: boolean }[] }`, `nouvelle(now)`, `repond(ins, plus, now)`, `apres(etape, rep)`, `avant(etape)` (null à `choix`, et dès que le compte existe).
- `lis(texte, now, compte: boolean): Inscription | null` : 24 h sans compte, 7 jours avec ; abîmée ou d'une autre version : null ; au milieu du test : rendue à `plan`.
- `aFaire(state, rep): 'register' | 'choose_pet' | 'name_pet' | null` : seulement ce qui est vide.
- Clés : `inscription` (avant le compte), `inscription_<userId>` (après).

- [ ] Tests d'abord : l'ordre complet ; « pas un mot » saute `test` ; moins de 13 ans ne va nulle part et `rep` est vidé ; `avant` ; les trois durées ; jamais de clé `secret` ou `motdepasse` dans le texte gardé ; `aFaire` sur les quatre états, et null sur un compte plein.
- [ ] Échec vu, écriture, réussite. `js/oubli.js` efface les deux clés (test). Commit.

### Task 4 : l'écran, du choix au compte
**Files:** Create `src/screens/Conversation.tsx`, `Conversation.module.css`, `src/lib/films.ts`, `src/lib/inscription.ts`. Modify `src/App.tsx`, `src/app/context.tsx`, `src/screens/Auth.tsx` (retirer `name`, `learn`, `account`), `src/lib/i18n.ts`, `public/film/`.

**Interfaces — Consumes:** Task 3. **Produces:** `film(boite, look, sorte: 'dort' | 'parle'): { charge: Promise<void>, joue(morceau): Promise<void>, arrete(): void }` ; `creeCompte(ins, motDePasse): Promise<'ok' | 'connu'>` ; `ScreenName` gagne `'conversation'`, prioritaire tant que la marque du compte existe.

- [ ] `creeCompte` testée avec un faux client : réseau coupé avant et après chacun des cinq temps puis relancée ; email existant et bon mot de passe ; email existant et mauvais mot de passe → `'connu'`, aucune écriture ; compte plein → aucune écriture.
- [ ] L'écran, d'après la maquette : `cinetic` d'abord. Deux versions par animal (toucher son double), accord « lui / elle » d'après `COMPAGNONS[look].sexe`.
- [ ] Retour (`useRetour`, rang `ECRAN`), mouvements réduits, lecteur d'écran, sombre.
- [ ] `tools/inscription_local.py` refait sur ce parcours ; Chromium et WebKit, trois langues. Captures regardées.
- [ ] Vérifications complètes, commit. **Lien local à Glady : premier essai.**

### Task 5 : le test, le plan, la reprise
**Files:** Modify `Conversation.tsx`, `src/lib/inscription.ts`, `confidentialite.html`, `tests/confidentialite.test.mjs`.
- [ ] Le test (`echelle`, `suivant`), sans note, « Je ne sais pas », « On s'arrête là » ; le plan ; `poseDepart` gardé sur l'appareil jusqu'à confirmation ; la pièce 3D se télécharge pendant ce temps (`prechauffer`), 8 s d'attente au plus.
- [ ] Page rechargée à chaque étape ; `inscription_local.py` le vérifie. Mémoire sous WebKit : films rendus à l'arrivée.
- [ ] Confidentialité : une ligne sur la leçon de départ, et la date. Commit.

### Task 6 : les films définitifs, les dix apparences
**Files:** Modify `design/conversation/film.py`, `film-rencontre.html`, `serre.py` ; Create `public/film/<look>-{dort,parle}.{mp4,webp}`.
- [ ] `film.py dort` : seulement `dort`, `reveil`, `attend`, `joie`. Les cinq femelles tournées, contrôlées à l'œil (rien ne traverse, pas de paupière mouchetée).
- [ ] 5 Mo au plus par apparence ; un test vérifie les vingt films, leur poids et leur image. Un seul commit pour ces fichiers.
- [ ] **Second essai de Glady**, puis `CLAUDE.md`, `design/conversation/suivi.md`, et la mise en ligne avec son oui : migration 054, puis l'app.
