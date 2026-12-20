# Prononciation notée — plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** une carte « À toi de dire » dans la leçon : on dit la phrase, Scribe la transcrit, l'app compare au texte attendu et donne une note sur 10 (à part, sans effet sur la réussite ni les pièces).

**Architecture :** l'app enregistre (MediaRecorder) → Edge Function `speech` (quota en base via `claim_speech()`, clé ElevenLabs secrète) → Scribe `scribe_v3` → `{ text, left }` → `scoreSpeech` (pur, testé) dans l'app.

**Tech Stack :** React 19 + TS, Supabase (Postgres RPC, Edge Function Deno), ElevenLabs Scribe, PGlite pour tester la migration.

**Spec :** `docs/superpowers/specs/2026-12-20-prononciation-design.md`

## Global Constraints
- Clé ElevenLabs uniquement dans les secrets de la fonction (`ELEVENLABS_STT_KEY`), jamais dans le front ni git.
- Quotas : 40 essais / personne / jour UTC, 500 / jour UTC tous utilisateurs ; fichier ≤ 250 Ko ; arrêt auto à 12 s ; 3 essais par carte.
- La carte `say` est non notée (`UNGRADED`), ne touche ni `runScore` ni les pièces.
- Pas d'emoji ; couleurs par variables de `global.css` ; textes fr/es dans `i18n.ts`.
- Aucun écran ne défile sur iPhone SE (375×667).

## Review Focus
- Micro refusé / absent → carte sautée, la leçon continue (test : `speechSupported()` faux → la carte rend « Suivant » seul).
- Quota atteint (429) → message, cartes suivantes sautées pour la session.
- Hors ligne / 5xx → message court, « Suivant » marche.
- Leçon reprise avec une carte `say` au milieu (`runFits`) ; `advance` garde `run.speech` (test).
- Phrase avec `alt` : la meilleure note gagne (test).

---

### Task 1 : migration 022 (quota) + test PGlite
**Files :** Create `supabase/migrations/022_speech.sql`, `tools/sql_speech_test.mjs` ; Modify `supabase/schema.sql` (ajout en fin, même contenu).
**Produces :** RPC `public.claim_speech() returns json` → `{ ok: true, left }` | `{ ok: false, left: 0, reason: 'mine'|'all' }` ; erreur si `auth.uid()` nul.
- [ ] Test : quota personnel (41e refusé, `reason: 'mine'`), global (abaisser `_speech_global_per_day` dans le test → `reason: 'all'`), jour suivant (vieillir `day`), deux utilisateurs indépendants, non connecté → exception. Relançable (migration appliquée deux fois).
- [ ] Table `speech_tries(user_id uuid references auth.users on delete cascade, day date, n int, pk(user_id, day))`, RLS, `revoke all`. `_speech_per_day()` = 40, `_speech_global_per_day()` = 500, révoquées pour `public, anon, authenticated`. `claim_speech` : `pg_advisory_xact_lock` sur une clé fixe pour le global, puis upsert.
- [ ] `node --test --test-concurrency=1 tools/sql_speech_test.mjs` → PASS. Commit.

### Task 2 : Edge Function `speech`
**Files :** Create `supabase/functions/speech/index.ts`.
**Consumes :** `claim_speech()`. **Produces :** `POST /functions/v1/speech` multipart (`audio`, `course`) → 200 `{ text, left }` | 400 | 401 | 429 `{ error: 'quota', reason }` | 502.
- [ ] Client Supabase avec la clé publishable (`SUPABASE_ANON_KEY` ou `SUPABASE_PUBLISHABLE_KEYS`) + en-tête `Authorization` reçu ; `claim_speech` échoue → 401. Taille > 250 Ko / type non `audio/*` / course inconnu → 400. Scribe : `model_id=scribe_v3`, `language_code=es` pour espagnol, rien pour lingala ; ne pas journaliser le texte.
- [ ] Appliquer 022 (`npx supabase db query --remote=mevnzobjecijiajkbjny -f …`), `secrets set ELEVENLABS_STT_KEY`, `functions deploy speech --no-verify-jwt`.
- [ ] Vérifier : sans jeton → 401 ; compte de test A + un MP3 espagnol de l'app → 200 avec le bon texte. Commit.

### Task 3 : comparaison `scoreSpeech`
**Files :** Create `js/speech.js`, `tests/speech.test.mjs`.
**Produces :** `SPEECH_COURSES = ['espagnol', 'lingala']` ; `scoreSpeech(course, heard, expected, alts = []) → { score: 0..10, words: [{ w, ok }] }` ; `phonetic(s)` (lingala).
- [ ] Tests : espagnol exact ; « dificil » = « difícil » ; « ano » ≠ « año » ; « pero » ≠ « perro » ; mot en trop sans pénalité ; ordre ; `alt` meilleure note ; lingala « Uzali wapi » ≈ « Ozali wapi » (10) ; « mponayo » couvre « mpo na yo » ; « Hallo, Boni » pour « Talo boni » → « boni » vert ; vide → 0.
- [ ] Lingala : LCS des lettres normalisées sans espaces, mot compris si ≥ 75 % de ses lettres retrouvées. Calibrer avec un script jetable (scratchpad) qui passe les phrases lingala de l'app dans Scribe et affiche les notes : les voix de l'app, bien prononcées, doivent obtenir ≥ 7 dans ≥ 80 % des cas.
- [ ] `npm test` → PASS. Commit.

### Task 4 : étape `say` dans le déroulé
**Files :** Modify `js/course.js`, `tests/course.test.mjs` (ou le fichier existant qui teste `buildSession`).
**Produces :** `{ kind: 'say', item }` ; `UNGRADED` contient `say` ; `sayItemOf(pack, rnd)`.
- [ ] Tests : `buildSession` met une carte `say` après les « Nouveau » de chaque paquet (aussi si la leçon est déjà réussie : après le début du paquet), phrases `canTile`, 3 mots ou plus en priorité ; aucune si pas de phrase `canTile` ; `buildReview` : une au début ; `runScore` ignore `say` ; `runFits` accepte `say` ; `advance` garde `run.speech`.
- [ ] `npm test` → PASS. Commit.

### Task 5 : l'écran
**Files :** Create `src/lib/speech.ts`, `src/components/Say.tsx`, `src/components/Say.module.css` ; Modify `src/screens/Lesson.tsx`, `src/lib/i18n.ts`.
**Produces :** `speechSupported(): boolean`, `askMic(): Promise<boolean>`, `record(opts): Recorder` (`stop()` → `Promise<Blob | null>`, arrêt auto 12 s, +400 ms, `audioBitsPerSecond: 64000`), `transcribe(course, blob): Promise<{ text, left }>` (via `supabase.functions.invoke`) ; `speechOff()` / `setSpeechOff(15 min)`, `speechOk` / `setSpeechOk`.
- [ ] Carte : phrase + sens + écouter, bouton micro (toucher / toucher, pas de `playSfx('tap')`), attente, note + mots verts/rouges + « J'ai entendu », Réessayer (3 max, meilleure note), Suivant ; « Je ne peux pas parler maintenant » ; mention lingala « approximative » ; fiche de première fois (`Sheet`) qui demande le micro au « D'accord ». Session audio : `play-and-record` avant le micro, `playback` après (`stopVoice` + `duckMusic` pendant).
- [ ] Lesson : rendu de `ex.kind === 'say'` ; carte sautée d'office (micro absent/refusé, quota, « je ne peux pas parler ») ; `run.speech[ex.id] = meilleure note` ; vue `end` reçoit `speech` (moyenne) ; `EndScreen` affiche « Prononciation : X/10 ».
- [ ] `npx tsc -b`, `npx oxlint src`, captures `app_shot.py` (375×667, 1366×768) de la carte. Commit.

### Task 6 : docs et vérification finale
- [ ] `CLAUDE.md` (Parcours, Règles du jeu, Sécurité, Structure, Edge Function), `FUTUR_FEATURES.md` (section Voix), spec (étape d'essai remplacée par la carte elle-même, qui affiche ce que Scribe entend).
- [ ] `npx tsc -b`, `npx oxlint src`, `npm test`, `node tools/check_lessons.mjs`, `npm run build`. Commit.
