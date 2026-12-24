# Apprendre, étape 1 : le carnet et la mémoire — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chaque phrase apprise a une mémoire sur le compte (niveau, échéance), visible dans une page « Carnet », qui pilote la révision ; la leçon fait construire deux fois plus.

**Architecture:** Une règle pure (`js/memoire.js`) calcule niveau et échéance d'une phrase ; la même règle vit en SQL (`note_phrases`) et un test compare les deux. L'app applique la règle tout de suite sur l'appareil, met chaque réponse dans une file, et l'envoie par lots ; sans RPC, tout marche en local. La page Carnet (vue `savoir`) lit cette mémoire et remplace la fiche « Que veux-tu réviser ? ».

**Tech Stack:** Vite + React 19 + TypeScript, JS pur testé par `node --test`, Supabase (RPC `security definer`), PGlite pour les tests SQL.

**Spec:** `docs/superpowers/specs/2026-12-24-apprendre-design.md` (sections « La mémoire d'une phrase », « Côté serveur », « Côté app », « Étapes › 1 », « Précisions »).

## Global Constraints

- Dossier de travail : `.worktrees/apprendre` (branche `apprendre`). Ne rien pousser, ne rien appliquer à la base en ligne, ne rien déployer sans le oui explicite de Glady.
- Intervalles par niveau, en jours : niveau 1 → 1, 2 → 3, 3 → 7, 4 → 16, 5 → 35.
- Plafonds à l'étape 1 : `see` → 2, `build` → 5.
- Raté : −2 niveaux, jamais sous 1, à revoir tout de suite, erreurs +1. Réussi sans être dû : niveau et échéance inchangés.
- Seul le premier essai d'un exercice noté compte ; les rattrapages (`retry`) ne notent rien.
- États : `new` (pas de ligne), `fragile` (niveaux 1 et 2), `solid` (3 et plus).
- Accueil : nombre à revoir plafonné à 15 ; jamais de retard total ; aucune ligne en plus ; rien ne défile en `375x667`.
- RPC absente ou en échec : aucune erreur montrée, `complete_lesson` et `feed` jamais bloqués.
- Clé d'une phrase : `<langue>:<phraseKey(texte)>`, soit `^(lingala|espagnol|anglais):p[0-9a-f]{8}$`.
- Table et fonctions : RLS sans policy, `revoke all … from public, anon, authenticated` sur la table, `grant execute … to authenticated` sur les deux RPC seulement.
- Migration relançable, recopiée dans `supabase/schema.sql` (la fenêtre de triche en dépend). Numéro `042` provisoire : relire `origin/main` juste avant la mise en ligne.
- Textes : français et espagnol dans `src/lib/i18n.ts`, ton de Capy (tutoiement, phrases courtes, pas d'emoji, « touche »). Jamais « retard », « série perdue ».
- Couleurs, ombres, rayons : variables de `src/styles/global.css` uniquement. Icônes Lucide.
- `carnet` désigne déjà le carnet de bord (039) : dans le code, `savoir` et `memoire`.
- Avant de dire « fini » : `npx tsc -b`, `npx oxlint src`, `npm test`, `node tools/check_lessons.mjs`, `npm run build`.
- Un commit par tâche, message en français, terminé par `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## Review Focus

1. **Lot envoyé deux fois ou le lendemain** (coupure réseau) : la phrase ne monte qu'une fois, et son échéance part de l'heure de la réponse. → tâches 1 et 2.
2. **Base pas encore migrée** (`get_memory` inconnue) : l'app s'ouvre, les leçons se font, le carnet s'affiche avec la mémoire de l'appareil. → tâche 3.
3. **Phrase corrigée dans `js/lessons.js`** (`was`) : elle garde son niveau ; une clé que l'app ne connaît plus n'est comptée nulle part. → tâches 1 et 2.
4. **Deux appareils qui amorcent en même temps** : une seule ligne par phrase, pas de niveau remis à 1. → tâche 2.
5. **Compte sans aucune leçon réussie, ou avec 25 leçons** : pas d'onglet Carnet dans le premier cas ; dans le second, seule la liste défile et le bouton du haut reste visible sur iPhone SE. → tâche 5.

---

## File Structure

| Fichier | Rôle |
|---|---|
| `js/memoire.js` (nouveau) | Règle pure : clés, sortes, `applyNote`, états, compteurs, amorçage, ordre de révision |
| `tests/memoire.test.mjs` (nouveau) | Tests de la règle |
| `supabase/migrations/042_memoire.sql` (nouveau) + `supabase/schema.sql` | Table `phrase_memory`, `get_memory`, `note_phrases` |
| `tools/sql_memoire_test.mjs` (nouveau) | PGlite : droits, bornes, rejeu, parité JS / SQL |
| `src/lib/memoire.ts` (nouveau) | Cache et file sur l'appareil, envoi, synchronisation, repli |
| `src/lib/supabase.ts`, `src/lib/types.ts`, `src/app/context.tsx` | Wrappers RPC, type `Memory`, `memory` / `noteMemory` / `syncMemory` dans le contexte, vue `savoir` |
| `js/course.js` + `tests/course.test.mjs` | 4 constructions par leçon ; révision pilotée par la mémoire |
| `src/screens/Lesson.tsx` | Notes à chaque premier essai ; « Tu sais maintenant dire » |
| `src/screens/Savoir.tsx` + `Savoir.module.css` (nouveaux) | Page Carnet et page d'une leçon |
| `src/screens/Home.tsx`, `src/App.tsx`, `js/nav.js` | Onglet « Carnet », aiguillage, profondeur de la vue |
| `src/components/ReviewSheet.tsx` (+ css), `src/lib/practice.ts` | Supprimés (`practice.ts` : gardé en lecture seule pour l'amorçage) |
| `tools/triche/base.mjs`, `tools/triche/panneau.js` | Triche « Mémoire : + 3 jours » |
| `CLAUDE.md`, `FUTUR_FEATURES.md` | Documentation |

---

### Task 1: La règle pure de la mémoire

**Files:**
- Create: `js/memoire.js`
- Test: `tests/memoire.test.mjs`

**Interfaces:**
- Consumes: `phraseKey` (`js/voice.js`), `canTile` (`js/course.js`).
- Produces (tout exporté de `js/memoire.js`) :
  - `DAY = 864e5`, `INTERVALS = [0, 1, 3, 7, 16, 35]`, `CAPS = { see: 2, build: 5 }`, `SEED_DAYS = 14`, `DUE_SHOWN = 15`, `LATE_MS = 7 * DAY`
  - type ligne : `{ l: number, due: number, seen: number, m: number }` (dates en ms) ; mémoire : `{ [key]: ligne }`
  - type note : `{ k: string, ok: boolean, kind: 'see' | 'build' | 'seed', at: number, from?: string }`
  - `memKey(courseKey, text) → string`
  - `rowOf(memory, courseKey, item) → { key, row } | null` (cherche `item.t`, puis chaque texte de `item.was`)
  - `kindOf(step) → 'see' | 'build' | null`
  - `notesOf(step, ok, courseKey, memory, at) → note[]`
  - `applyNote(row | undefined, note, now) → ligne | undefined`
  - `applyNotes(memory, notes, now) → memory` (copie ; gère `from`)
  - `seedDay(key) → 0..13`
  - `stateOf(row | undefined) → 'new' | 'fragile' | 'solid'`
  - `summary(courseKey, lessons, memory, now) → { total, solid, fragile, due }` (`lessons` = leçons réussies ; `due` non plafonné)
  - `seedNotes(courseKey, lessons, memory, practice, now) → note[]`
  - `reviewLens(courseKey, memory, now, rnd) → { urgency(item) → number, level(item) → number }`

- [ ] **Step 1: Écrire les tests qui échouent** (`tests/memoire.test.mjs`)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../js/memoire.js";

const NOW = Date.UTC(2026, 11, 24, 12), D = M.DAY;
const K = M.memKey("espagnol", "Estoy bien");
const note = (o = {}) => ({ k: K, ok: true, kind: "see", at: NOW, ...o });

test("clé : langue + hash de la phrase", () => assert.match(K, /^espagnol:p[0-9a-f]{8}$/));
test("nouvelle, réussie : niveau 1, revient demain", () =>
  assert.deepEqual(M.applyNote(undefined, note(), NOW), { l: 1, due: NOW + D, seen: NOW, m: 0 }));
test("see ne dépasse pas 2, mais repousse l'échéance", () => {
  const r = M.applyNote({ l: 2, due: NOW - D, seen: NOW - 4 * D, m: 0 }, note(), NOW);
  assert.deepEqual(r, { l: 2, due: NOW + 3 * D, seen: NOW, m: 0 });
});
test("build fait passer de 2 à 3 : solide, revient dans 7 jours", () => {
  const r = M.applyNote({ l: 2, due: NOW - D, seen: NOW - 4 * D, m: 0 }, note({ kind: "build" }), NOW);
  assert.equal(r.l, 3); assert.equal(r.due, NOW + 7 * D); assert.equal(M.stateOf(r), "solid");
});
test("réussie trop tôt : niveau et échéance inchangés, seule la date de vue bouge", () => {
  const before = { l: 2, due: NOW + 2 * D, seen: NOW - D, m: 0 };
  assert.deepEqual(M.applyNote(before, note({ kind: "build" }), NOW), { ...before, seen: NOW });
});
test("ratée : -2 niveaux, jamais sous 1, à revoir tout de suite", () => {
  assert.deepEqual(M.applyNote({ l: 4, due: NOW + 9 * D, seen: NOW - D, m: 1 }, note({ ok: false }), NOW), { l: 2, due: NOW, seen: NOW, m: 2 });
  assert.equal(M.applyNote({ l: 1, due: NOW, seen: NOW - D, m: 0 }, note({ ok: false }), NOW).l, 1);
  assert.equal(M.applyNote(undefined, note({ ok: false }), NOW).l, 1);
});
test("note rejouée ou plus ancienne que la dernière vue : ignorée", () => {
  const r = M.applyNote(undefined, note({ kind: "build" }), NOW);
  assert.deepEqual(M.applyNote(r, note({ kind: "build" }), NOW), r);
  assert.deepEqual(M.applyNote(r, note({ at: NOW - 1000, ok: false }), NOW), r);
});
test("heure bornée : jamais dans le futur, jamais plus de 7 jours en arrière", () => {
  assert.equal(M.applyNote(undefined, note({ at: NOW + 9 * D }), NOW).seen, NOW);
  assert.equal(M.applyNote(undefined, note({ at: NOW - 30 * D }), NOW).seen, NOW - 7 * D);
});
test("lot envoyé le lendemain : l'échéance part de l'heure de la réponse", () => {
  const r = M.applyNote({ l: 1, due: NOW - D, seen: NOW - 2 * D, m: 0 }, note({ at: NOW - D }), NOW);
  assert.equal(r.due, NOW - D + 3 * D);
});
test("amorçage : niveau 1, étalé sur 14 jours, jamais sur une ligne existante", () => {
  const r = M.applyNote(undefined, note({ kind: "seed" }), NOW);
  assert.deepEqual(r, { l: 1, due: NOW + M.seedDay(K) * D, seen: NOW, m: 0 });
  assert.ok(M.seedDay(K) >= 0 && M.seedDay(K) < 14);
  const old = { l: 4, due: NOW + D, seen: NOW - D, m: 0 };
  assert.deepEqual(M.applyNote(old, note({ kind: "seed", at: NOW }), NOW), old);
});
test("phrase corrigée : la ligne suit sous la nouvelle clé (was / from)", () => {
  const item = { t: "Estoy muy bien", was: ["Estoy bien"] };
  const mem = { [K]: { l: 3, due: NOW - D, seen: NOW - 8 * D, m: 0 } };
  assert.equal(M.rowOf(mem, "espagnol", item).key, K);
  const step = { kind: "tiles", native: false, item };
  const notes = M.notesOf(step, true, "espagnol", mem, NOW);
  assert.deepEqual(notes, [{ k: M.memKey("espagnol", item.t), ok: true, kind: "build", at: NOW, from: K }]);
  const after = M.applyNotes(mem, notes, NOW);
  assert.equal(after[K], undefined); assert.equal(after[notes[0].k].l, 4);
});
test("sorte de chaque exercice", () => {
  const it = { t: "Estoy bien", tr: "Je vais bien" }, mot = { t: "Hola", tr: "Bonjour" };
  assert.equal(M.kindOf({ kind: "tiles", native: false, item: it }), "build");
  assert.equal(M.kindOf({ kind: "tiles", native: true, item: { t: it.tr }, source: it }), "see");
  assert.equal(M.kindOf({ kind: "qcm", reverse: false, item: it }), "see");
  assert.equal(M.kindOf({ kind: "qcm", reverse: true, item: it }), "see");
  assert.equal(M.kindOf({ kind: "qcm", reverse: true, item: mot }), "build"); // mot seul : « comment dit-on »
  assert.equal(M.kindOf({ kind: "pairs", items: [it, mot] }), "see");
  for (const kind of ["drill", "new", "scene", "say"]) assert.equal(M.kindOf({ kind }), null);
});
test("paires : +1 à chacune si tout est juste, rien s'il y a eu une erreur ; rattrapage : rien", () => {
  const items = [{ t: "Hola", tr: "Bonjour" }, { t: "Adiós", tr: "Au revoir" }];
  assert.equal(M.notesOf({ kind: "pairs", items }, true, "espagnol", {}, NOW).length, 2);
  assert.deepEqual(M.notesOf({ kind: "pairs", items }, false, "espagnol", {}, NOW), []);
  assert.deepEqual(M.notesOf({ kind: "qcm", reverse: false, item: items[0], retry: true }, true, "espagnol", {}, NOW), []);
});
test("compteurs : seulement les phrases des leçons données, clés inconnues ignorées", () => {
  const lessons = [{ items: [{ t: "Hola" }, { t: "Adiós" }, { t: "Gracias" }] }];
  const k = t => M.memKey("espagnol", t);
  const mem = { [k("Hola")]: { l: 3, due: NOW + D, seen: NOW, m: 0 }, [k("Adiós")]: { l: 1, due: NOW - D, seen: NOW, m: 0 },
    "espagnol:p00000000": { l: 5, due: NOW - D, seen: NOW, m: 0 } };
  assert.deepEqual(M.summary("espagnol", lessons, mem, NOW), { total: 3, solid: 1, fragile: 1, due: 1 });
});
test("amorçage : une note par phrase absente, et un raté pour celles ratées sur l'appareil", () => {
  const lessons = [{ items: [{ t: "Hola" }, { t: "Adiós" }] }];
  const mem = { [M.memKey("espagnol", "Hola")]: { l: 2, due: NOW, seen: NOW, m: 0 } };
  const notes = M.seedNotes("espagnol", lessons, mem, { "Adiós": { s: NOW - D, m: 2 } }, NOW);
  assert.deepEqual(notes.map(n => [n.kind, n.ok]), [["seed", true], ["see", false]]);
  assert.ok(notes[1].at > notes[0].at);
});
test("ordre de révision : les plus en retard, puis les plus fragiles, puis les nouvelles", () => {
  const k = t => M.memKey("espagnol", t), it = t => ({ t });
  const mem = { [k("a")]: { l: 2, due: NOW - 5 * D, seen: 0, m: 0 }, [k("b")]: { l: 1, due: NOW - D, seen: 0, m: 0 },
    [k("c")]: { l: 4, due: NOW + 9 * D, seen: 0, m: 0 }, [k("d")]: { l: 1, due: NOW + D, seen: 0, m: 0 } };
  const lens = M.reviewLens("espagnol", mem, NOW, () => 0);
  const order = ["c", "d", "e", "b", "a"].map(it).sort((x, y) => lens.urgency(y) - lens.urgency(x)).map(x => x.t);
  assert.deepEqual(order, ["a", "b", "e", "d", "c"]);
  assert.equal(lens.level(it("c")), 4); assert.equal(lens.level(it("e")), 0);
});
```

- [ ] **Step 2: Vérifier l'échec** — `node --test tests/memoire.test.mjs` → FAIL (module introuvable).

- [ ] **Step 3: Écrire `js/memoire.js`** avec les signatures du bloc Interfaces. Décisions que les tests ne fixent pas :
  - `applyNote` : `at = clamp(note.at, now − LATE_MS, now)` ; ligne présente et `at <= row.seen` → ligne inchangée. Réussi : dû = pas de ligne ou `row.due <= at` ; si dû, `l' = max(l, min(l + 1, CAPS[kind]))`, `due = at + INTERVALS[l'] × DAY`.
  - `seedDay(key)` = `parseInt(key.slice(-4), 16) % 14` (le SQL fait le même calcul).
  - `seedNotes` : notes `seed` à `at = now`, puis les ratés à `at = now + 1`.
  - `reviewLens().urgency` : dû → `1000 + jours de retard` ; pas de ligne → `500` ; sinon `100 − niveau × 10 − jours avant l'échéance` ; plus `rnd() × 0.5`.
  - `applyNotes` avec `from` : la ligne de `from` est déplacée sous `k` avant d'appliquer la note, si `k` n'a pas de ligne.

- [ ] **Step 4: Vérifier** — `node --test tests/memoire.test.mjs` → tous PASS.

- [ ] **Step 5: Commit** — `git add js/memoire.js tests/memoire.test.mjs && git commit -m "Mémoire des phrases : la règle (niveaux, échéances, états, amorçage)"`

---

### Task 2: La mémoire côté serveur

**Files:**
- Create: `supabase/migrations/042_memoire.sql`, `tools/sql_memoire_test.mjs`
- Modify: `supabase/schema.sql` (bloc recopié en fin de fichier ; `phrase_memory` ajoutée au `drop table` de la ligne 37)

**Interfaces:**
- Consumes: `applyNotes`, `memKey`, `seedDay` (tâche 1) pour le test de parité.
- Produces:
  - table `public.phrase_memory (user_id uuid references public.profiles (user_id) on delete cascade, key text, level smallint check (level between 1 and 5), due_at timestamptz, seen_at timestamptz, misses int default 0, primary key (user_id, key))`
  - `public.get_memory() returns json` : `[{ "k", "l", "due", "seen", "m" }]` (dates ISO), `[]` si rien
  - `public.note_phrases(p_notes json, p_now timestamptz default null) returns json` : applique le lot dans l'ordre et renvoie `get_memory()`. `p_now` n'est pris en compte que pour `service_role` (tests) ; sinon `now()`.
  - Refus : pas connecté ou pas de profil → exception ; lot pas un tableau ou de plus de 80 notes → exception `lot illisible` ; note dont `k` ou `from` ne respecte pas `^(lingala|espagnol|anglais):p[0-9a-f]{8}$`, ou `kind` hors `see`/`build`/`seed` → **sautée** (le reste du lot passe) ; 3 000 lignes atteintes → les créations sont sautées, les mises à jour passent.

- [ ] **Step 1: Écrire le test qui échoue** (`tools/sql_memoire_test.mjs`, même amorce PGlite que `tools/sql_carnet_test.mjs` : rôles, `auth.uid()` simulé, `schema.sql` puis la migration deux fois ; deux profils A et B créés par `register`). Tests, un `test()` chacun :
  - `anon` et `authenticated` n'ont aucun droit sur la table (`select has_table_privilege('authenticated', 'public.phrase_memory', 'select')` → `false`) ; `get_memory` sans connexion → exception.
  - A note une phrase : B ne la voit pas ; profil de A supprimé → ses lignes aussi.
  - Même lot envoyé deux fois : `get_memory` identique après le 2e envoi.
  - Note `at` dans le futur → `seen` = `p_now` ; `at` vieux de 30 jours → `seen` = `p_now − 7 jours`.
  - Lot de 81 notes → exception ; clé `espagnol:pZZ` → sautée, la note valide du même lot est appliquée.
  - Amorçage deux fois (deux appareils) : une seule ligne ; amorçage sur une ligne de niveau 4 → reste 4.
  - `from` : la ligne passe sous la nouvelle clé et garde son niveau ; l'ancienne clé a disparu.
  - **Parité** : une suite fixe de 40 notes sur 6 phrases (mélange `see` / `build` / `seed`, justes et ratées, heures croissantes sur 30 jours, 3 doublons, 2 `from`) passée à `applyNotes` (JS, lot par lot avec le même `now`) et à `note_phrases` (SQL, `p_now` en `service_role`) donne les mêmes `{ l, due, seen, m }` pour chaque clé (`Date.parse` sur les dates ISO).

- [ ] **Step 2: Vérifier l'échec** — `node --test tools/sql_memoire_test.mjs` → FAIL (fichier de migration absent).

- [ ] **Step 3: Écrire `042_memoire.sql`** : table, RLS, `revoke`, les deux fonctions `security definer set search_path = public`, `revoke all on function … from public, anon`, `grant execute … to authenticated`. La règle suit `applyNote` ligne à ligne ; jour d'amorçage : `('x' || right(k, 4))::bit(16)::int % 14`. Verrou : `select … for update` sur les lignes de l'appelant touchées par le lot, avant la boucle. Puis recopier le bloc dans `schema.sql`.

- [ ] **Step 4: Vérifier** — `node --test tools/sql_memoire_test.mjs` → PASS ; `node --test tests/triche.test.mjs` → PASS (`schema.sql` se charge toujours).

- [ ] **Step 5: Commit** — `git add supabase tools/sql_memoire_test.mjs && git commit -m "Mémoire des phrases : table et RPC (042, testée, pas appliquée)"`

---

### Task 3: La mémoire dans l'app

**Files:**
- Create: `src/lib/memoire.ts`
- Modify: `src/lib/supabase.ts`, `src/lib/types.ts`, `src/app/context.tsx`, `src/screens/Lesson.tsx`, `src/lib/practice.ts`
- Test: `tests/memoire.test.mjs` (ajout)

**Interfaces:**
- Consumes: tâche 1 (`applyNotes`, `notesOf`, `seedNotes`) ; RPC de la tâche 2.
- Produces:
  - `types.ts` : `export type MemoryRow = { l: number; due: number; seen: number; m: number }`, `export type Memory = Record<string, MemoryRow>`, `export type MemoryNote = { k: string; ok: boolean; kind: 'see' | 'build' | 'seed'; at: number; from?: string }`
  - `supabase.ts` : `api.getMemory(): Promise<Memory>` et `api.notePhrases(notes: MemoryNote[]): Promise<Memory>` (dates ISO ↔ ms converties ici ; `at` envoyé en ISO)
  - `js/memoire.js` : `mergeRemote(remote, queue, now) → memory` (la réponse du serveur, puis la file rejouée par-dessus) et `chunks(notes, 80) → note[][]`
  - `src/lib/memoire.ts` : `loadMemory(learning): Memory`, `queueNotes(learning, notes): Memory` (applique sur l'appareil, ajoute à la file, renvoie la mémoire), `syncMemory(learning, lessons): Promise<Memory>` (jamais de rejet)
  - contexte (`useApp()`) : `memory: Memory`, `noteMemory(notes: MemoryNote[]): void`, `syncMemory(): void`

- [ ] **Step 1: Tests qui échouent** (ajout à `tests/memoire.test.mjs`)

```js
test("réponse du serveur + file en attente : la file est rejouée par-dessus", () => {
  const remote = { [K]: { l: 1, due: NOW - D, seen: NOW - 2 * D, m: 0 } };
  const mem = M.mergeRemote(remote, [note({ kind: "build", at: NOW - 1000 })], NOW);
  assert.equal(mem[K].l, 2);
});
test("lots de 80 au plus, dans l'ordre", () => {
  const notes = Array.from({ length: 170 }, (_, i) => note({ at: NOW + i }));
  assert.deepEqual(M.chunks(notes, 80).map(c => c.length), [80, 80, 10]);
});
```

- [ ] **Step 2: Vérifier l'échec** — `node --test tests/memoire.test.mjs` → 2 FAIL.

- [ ] **Step 3: Implémenter**
  - `mergeRemote`, `chunks` dans `js/memoire.js`.
  - `src/lib/memoire.ts` : `localStorage.memoire_<langue>` (cache) et `localStorage.memoire_file_<langue>` (file, 600 notes au plus : les plus anciennes tombent) ; toute erreur de stockage est avalée. `syncMemory` : `getMemory` → `mergeRemote` → si une leçon réussie a une phrase sans ligne, `seedNotes` (avec `loadPractice`) ajoutées à la file → envoi par lots de 80 ; un lot réussi est retiré de la file, un échec arrête l'envoi sans rien perdre. Toute erreur (RPC absente, réseau) : on garde la mémoire de l'appareil, sans toast.
  - `practice.ts` : supprimer `savePractice` ; garder `loadPractice`.
  - `context.tsx` : état `memory` initialisé par `loadMemory` dès que `me.learning` est connu ; `syncMemory()` appelé quand la progression est chargée, au retour au premier plan, et exposé ; `noteMemory` = `queueNotes` puis `setMemory`.
  - `Lesson.tsx`, dans `answer()` : remplacer la ligne `savePractice(…)` par, **leçon et révision** : `if (!missed && ex.kind !== 'pairs') noteMemory(notesOf(ex, ok, learning, memory, Date.now()))`. Paires : noter au résultat final, `ok` = aucune erreur dans la carte (`notesOf` renvoie `[]` sinon). Dans `finish()` : `syncMemory()` après `setView`, sans attendre ni conditionner `completeLesson` / `feed`.

- [ ] **Step 4: Vérifier**
  - `node --test tests/memoire.test.mjs` → PASS ; `npx tsc -b` → 0 erreur ; `npx oxlint src` → 0 erreur.
  - Base non migrée : `npm run dev`, compte de test A, faire une leçon (`python tools/app_shot.py --click "…"` ou à la main) : aucune erreur à l'écran, `localStorage.memoire_espagnol` contient des lignes, la file garde ses notes.
  - Base migrée : `npm run triche`, faire une leçon : la file est vide à la fin, `select count(*) from public.phrase_memory` > 0.

- [ ] **Step 5: Commit** — `git commit -am "Mémoire des phrases dans l'app : notée à chaque premier essai, envoyée par lots, repli sur l'appareil"`

---

### Task 4: Construire davantage, réviser ce qui doit l'être

**Files:**
- Modify: `js/course.js`, `src/screens/Lesson.tsx` (appel de `buildReview`), `tests/course.test.mjs`

**Interfaces:**
- Consumes: `reviewLens(courseKey, memory, now, rnd)` (tâche 1).
- Produces:
  - `export const BUILD_COUNT = 4`
  - `buildSession(course, lesson, passed, rnd)` : signature inchangée ; 4 exercices `build` (étiquettes dans la langue apprise ; s'il y a moins de 4 phrases `canTile`, le reste en QCM `reverse: true` sur des phrases non `canTile`), toujours `GRADED` (15) exercices notés, les `build` restent en fin de session.
  - `buildReview(course, passed, lens, now, rnd)` : 3e argument = `{ urgency(item), level(item) }` (plus la mémoire `{ s, m }`). Phrases choisies par `lens.urgency` décroissante. Niveau ≥ 2 : `build` (étiquettes, ou QCM `reverse` si non `canTile`), 5 au plus ; le reste comme aujourd'hui (paires si 6 phrases ou plus restent, 2 étiquettes dans sa langue, QCM).
  - Supprimés de `js/course.js` : `urgency`, `notePractice` (et leurs tests).

- [ ] **Step 1: Tests qui échouent** (`tests/course.test.mjs`, avec le vrai contenu de `COURSES`)

```js
test("leçon : 4 constructions dans la langue apprise, 15 exercices notés", () => {
  for (const key of ["espagnol", "lingala", "anglais"]) for (const lesson of visibleLessons(COURSES[key])) {
    const steps = buildSession(COURSES[key], lesson, new Set(), () => 0.3);
    const build = steps.filter(s => (s.kind === "tiles" && !s.native) || (s.kind === "qcm" && s.reverse && !canTile(s.item)));
    assert.ok(build.length >= BUILD_COUNT, `${lesson.id} : ${build.length}`);
    assert.equal(steps.filter(isGraded).length, GRADED, lesson.id);
  }
});
test("révision : une phrase de niveau 2 ou plus est construite, les plus urgentes passent d'abord", () => {
  const course = COURSES.espagnol, passed = new Set(visibleLessons(course).slice(0, 3).map(l => l.id));
  const urgent = new Set(reviewPool(course, passed).slice(0, 13).map(it => it.t));
  const lens = { urgency: it => (urgent.has(it.t) ? 1000 : 0), level: () => 2 };
  const steps = buildReview(course, passed, lens, Date.now(), () => 0.3);
  const seen = new Set(steps.flatMap(stepItems).map(it => it.t));
  for (const t of seen) assert.ok(urgent.has(t), t);
  assert.ok(steps.filter(s => s.kind === "tiles" && !s.native).length >= 4);
});
test("révision : au niveau 0 ou 1, pas plus de constructions qu'avant", () => {
  const course = COURSES.espagnol, passed = new Set(visibleLessons(course).slice(0, 3).map(l => l.id));
  const steps = buildReview(course, passed, { urgency: () => 0, level: () => 1 }, Date.now(), () => 0.3);
  assert.ok(steps.filter(s => s.kind === "tiles" && !s.native).length <= 2);
});
```

- [ ] **Step 2: Vérifier l'échec** — `node --test tests/course.test.mjs` → les 3 nouveaux FAIL.

- [ ] **Step 3: Implémenter** dans `js/course.js` ; dans `Lesson.tsx`, `buildReview(course, scope, reviewLens(learning, memory, Date.now(), Math.random))`. Une leçon sauvegardée avant ce changement reprend telle quelle (`runFits` inchangé).

- [ ] **Step 4: Vérifier** — `npm test` → tout PASS ; `npx tsc -b` → 0 erreur.

- [ ] **Step 5: Commit** — `git commit -am "Leçon : 4 constructions au lieu de 2 ; révision : les phrases à revoir d'abord, construites dès le niveau 2"`

---

### Task 5: La page Carnet

**Files:**
- Create: `src/screens/Savoir.tsx`, `src/screens/Savoir.module.css`
- Modify: `src/app/context.tsx` (vue), `src/App.tsx`, `js/nav.js`, `tests/nav.test.mjs`, `src/screens/Home.tsx`, `src/screens/Home.module.css`, `src/lib/i18n.ts`
- Delete: `src/components/ReviewSheet.tsx`, `src/components/ReviewSheet.module.css`

**Interfaces:**
- Consumes: `memory` du contexte ; `summary`, `stateOf`, `rowOf`, `DUE_SHOWN` (tâche 1) ; `visibleLessons`, `chapterOf`, `breakdownItem`, `sceneOf`, `canTile` (`js/course.js`) ; `PageHead` (`src/screens/Games.tsx`) ; `Carte`, `Recto`, `Verso`, `Phrase`, `Ecouter` (`src/components/Carte.tsx`) ; `Scene`.
- Produces:
  - vue `{ kind: 'savoir'; lesson?: string }` ; `LOIN.savoir = 1` ; `precedente({ kind: 'savoir', lesson })` → `{ kind: 'savoir' }` ; `precedente({ kind: 'savoir' })` → `null`
  - `export function SavoirScreen({ lesson }: { lesson?: string })`
  - textes `t.` (fr / es) : `notebook` (« Carnet » / « Cuaderno »), `notebookCount(total, solid)` (« 142 phrases · 96 solides »), `reviewToday(n)` (« Revoir mes phrases du jour » + nombre), `allFresh` (« Tout est frais. Reviens demain ! »), `reviewAnyway` (« Réviser quand même »), `reviewLesson` (« Réviser cette leçon »), `stateNames: { new, fragile, solid }` (« nouvelle », « fragile », « solide »), `chapterN(n)`, `ruleLabel` (« La règle »)

- [ ] **Step 1: Test qui échoue** (`tests/nav.test.mjs`)

```js
test("le carnet : à un pas de l'accueil, une leçon du carnet revient au carnet", () => {
  assert.equal(depthOf({ kind: "savoir" }), 1);
  assert.deepEqual(precedente({ kind: "savoir", lesson: "es-estar" }), { kind: "savoir" });
  assert.equal(precedente({ kind: "savoir" }), null);
});
```

- [ ] **Step 2: Vérifier l'échec** — `node --test tests/nav.test.mjs` → FAIL.

- [ ] **Step 3: Implémenter**
  - **Carnet** (`<Screen palmes="bas">`) : `PageHead` avec retour ; `notebookCount` en titre ; bouton principal : `due > 0` → `reviewToday(min(due, 15))` qui ouvre `{ kind: 'quiz', review: true }` ; sinon le texte `allFresh` et un bouton `ghost` `reviewAnyway`. Dessous, **seul bloc qui défile** : les leçons réussies groupées par chapitre (`chapterN`), une ligne par leçon = numéro, titre, et une barre de pastilles (une par phrase, couleur de son état). Toucher une ligne → `{ kind: 'savoir', lesson: id }`.
  - **Leçon du carnet** (même écran, `lesson` donné et réussie ; sinon retour au carnet) : titre ; carte de la phrase découpée et du mot à mot (mêmes composants que `LessonScreen`) ; `ruleLabel` et `lesson.explain` ; liste des phrases (bloc qui défile) : phrase, sens, `Ecouter` si `canTile`, pastille d'état avec son nom lisible par lecteur d'écran ; la scène relue s'il y en a une (`Scene`) ; bouton fixe en bas `reviewLesson` → `{ kind: 'quiz', review: true, reviewOf: id }`.
  - États : trois variables nouvelles dans `global.css` (`--etat-nouvelle`, `--etat-fragile`, `--etat-solide`, tirées de `--paper-deep` / `--sun` / `--forest` existants) ; la pastille porte aussi une forme différente par état (vide, demi, pleine) : jamais la couleur seule.
  - **Accueil** : l'onglet `reviewTab` affiche `t.notebook` et, si `due > 0`, une pastille tomate avec `min(due, 15)` ; il ouvre `{ kind: 'savoir' }`, comme la carte « Tu es à jour ». Il n'apparaît que si une leçon est réussie (`canReview`, inchangé). Supprimer `ReviewSheet` et son état.
  - `App.tsx` : `{home && view?.kind === 'savoir' && <SavoirScreen key={`savoir${view.lesson ?? ''}`} lesson={view.lesson} />}`.

- [ ] **Step 4: Vérifier**
  - `npm test`, `npx tsc -b`, `npx oxlint src` → propres ; `grep -rn "ReviewSheet\|reviewTitle\|reviewIntro\|reviewAll" src` → rien.
  - Captures (`npm run dev`, compte A) : `python tools/app_shot.py --size 375x667 --click "Carnet" --out carnet-se.png`, puis une leçon du carnet, puis `--size 844x390` et `--size 1366x768`. À contrôler sur chaque image : le bouton du haut (carnet) et du bas (leçon) est visible sans défiler, seule la liste défile, l'accueil n'a pas gagné de ligne.
  - `npm run triche` + `python tools/defilement_check.py --quoi ecrans --ecran android-petit --texte 130` → aucun écran ne défile (ajouter les deux écrans du carnet à la liste `ecrans` de cet outil).
  - Sous WebKit : `python tools/app_shot.py --moteur webkit --size 375x667 --click "Carnet"` si l'option existe ; sinon le dire dans le compte rendu.

- [ ] **Step 5: Commit** — `git add -A src js tests && git commit -m "Le carnet : tout ce qu'on sait, par leçon, à relire, réécouter et réviser"`

---

### Task 6: « Tu sais maintenant dire »

**Files:**
- Modify: `src/screens/Lesson.tsx` (`EndScreen`), `src/screens/Lesson.module.css`, `src/lib/i18n.ts`, `js/course.js`, `tests/course.test.mjs`

**Interfaces:**
- Produces: `export function showcase(lesson, n = 3) → item[]` dans `js/course.js` ; texte `t.nowYouSay` (« Tu sais maintenant dire » / « Ya sabes decir »).

- [ ] **Step 1: Test qui échoue**

```js
test("vitrine de fin de leçon : 3 phrases qui ont leur voix, les plus longues d'abord, toutes différentes", () => {
  for (const key of ["espagnol", "lingala", "anglais"]) for (const lesson of visibleLessons(COURSES[key])) {
    const s = showcase(lesson);
    assert.ok(s.length >= 1 && s.length <= 3, lesson.id);
    assert.equal(new Set(s.map(i => i.t)).size, s.length);
    for (const it of s) assert.ok(lesson.items.includes(it));
  }
  const l = visibleLessons(COURSES.espagnol)[1], s = showcase(l);
  assert.ok(s.every(canTile));
  assert.ok(tileWords(s[0].t).length >= tileWords(s[s.length - 1].t).length);
});
```

- [ ] **Step 2: Vérifier l'échec** — `node --test tests/course.test.mjs` → FAIL.

- [ ] **Step 3: Implémenter** `showcase` (phrases `canTile` triées par nombre de mots décroissant, à égalité l'ordre de la leçon ; s'il n'y en a aucune, les 3 premières phrases). Dans `EndScreen`, quand `settled && ok && !review` : sous le verdict, `t.nowYouSay` puis les phrases (phrase, sens, `Ecouter` si `canTile`), **avant** la ligne des pièces. Sous 720 px de haut ou `data-serre ≥ 1` : 2 phrases, sens masqué au cran 2 (règles CSS de `Lesson.module.css`, comme les autres crans). Leçon ratée ou révision : rien de changé.

- [ ] **Step 4: Vérifier** — `npm test` PASS ; `npm run triche`, finir une leçon avec le bouton de triche des leçons : captures `375x667` et `390x844`, les trois boutons du bas restent visibles sans défiler ; `python tools/defilement_check.py --quoi lecon --ecran android-petit --texte 130` → rien ne défile.

- [ ] **Step 5: Commit** — `git commit -am "Fin de leçon : « Tu sais maintenant dire », les phrases avant les pièces"`

---

### Task 7: Triche, documentation, contrôle final

**Files:**
- Modify: `tools/triche/base.mjs`, `tools/triche/panneau.js`, `tests/triche.test.mjs`, `CLAUDE.md`, `FUTUR_FEATURES.md`

**Interfaces:**
- Produces: action de triche `memoire` (`actions.memoire(jours)`) : recule `due_at` et `seen_at` de toutes les lignes du joueur de test de `jours` jours ; bouton « Mémoire : + 3 jours » (`data-a="memoire"`).

- [ ] **Step 1: Test qui échoue** (`tests/triche.test.mjs`) : après une note `build` juste sur une phrase puis `actions.memoire(3)`, `get_memory` rend une `due` antérieure à maintenant.
- [ ] **Step 2: Vérifier l'échec** — `node --test tests/triche.test.mjs` → FAIL.
- [ ] **Step 3: Implémenter** l'action et le bouton.
- [ ] **Step 4: Documentation**
  - `CLAUDE.md` : dans « Parcours » point 4, remplacer le passage sur l'onglet Réviser / `ReviewSheet` / `practice_<langue>` par le carnet (vue `savoir`, `js/memoire.js`, `src/lib/memoire.ts`, niveaux et intervalles, sortes `see` / `build`, amorçage, `was`, repli sans RPC, « 4 constructions ») ; « Règles du jeu » : une puce « Mémoire des phrases (042) » avec l'ordre de mise en ligne (migration **avant** l'app) et la règle « JS et SQL : changer les deux, `tools/sql_memoire_test.mjs` les compare » ; « Sécurité » : table `phrase_memory` ; « Structure » : les nouveaux fichiers.
  - `FUTUR_FEATURES.md`, section 11 : étape 1 livrée en local, étapes 2 et 3 à venir, lien vers la spec.
- [ ] **Step 5: Contrôle final** — `npx tsc -b && npx oxlint src && npm test && node --test tools/sql_memoire_test.mjs && node tools/check_lessons.mjs && npm run build` → tout propre. Parcours complet à la main dans `npm run triche` : leçon → fin (« Tu sais maintenant dire ») → accueil (onglet Carnet) → carnet → « + 3 jours » → pastille à revoir → révision → les phrases construites montent à « solide ».
- [ ] **Step 6: Commit** — `git add -A && git commit -m "Carnet et mémoire : triche « + 3 jours », documentation"`

---

## Mise en ligne (hors plan, sur accord explicite de Glady)

1. `git fetch`, fusionner `origin/main`, renuméroter la migration si `042` est pris, comparer la base (`npx supabase db query … --read-only`).
2. Coller la migration dans Supabase, **puis** pousser l'app.
3. Vérifier avec les comptes de test A et B, puis donner le lien à Glady.
