# Supprimer son compte et page de confidentialité : plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** effacer son compte depuis l'app, et publier une page de confidentialité.
**Architecture:** RPC `delete_account()` (dissout la paire par `leave_pair`, puis efface la ligne de `auth.users`, tout suit en cascade). Texte de la page dans `confidentialite.html`, seconde entrée de Vite, relu par l'app avec `?raw`.
**Tech Stack:** Postgres (PGlite pour les tests), React 19, Vite 8, supabase-js 2.
**Spec:** `docs/superpowers/specs/2026-12-24-supprimer-compte-design.md`

## Global Constraints
- Migration **049** (048 est prise par la branche `securite`), additive et relançable, recopiée dans `schema.sql`.
- Textes fr et es dans `i18n.ts`, ton de Capy, sans emoji ; la page est en français seulement.
- Aucun `<script>` en ligne dans la page (la protection CSP de la branche `securite` la couvrira).
- Rien n'est appliqué en ligne ni poussé sans un oui explicite. Aucun vrai compte supprimé.

## Review Focus
- Duel en cours au moment de supprimer → l'autre récupère sa mise (tâche 1).
- Code d'invitation créé mais pas utilisé → la suppression passe et la paire disparaît (tâche 1).
- Une future table oubliée dans la cascade → un test échoue (tâche 1).
- Mauvais mot de passe → message clair, rien n'est effacé (tâche 2).
- Autre appareil encore ouvert → retour à la connexion, pas l'écran « profil manquant » (tâche 2).

### Task 1 : la base
**Files:** Create `supabase/migrations/049_supprimer_compte.sql`, `tests/compte.test.mjs` ; Modify `supabase/schema.sql`
**Produces:** `public.delete_account() returns void`, pour `authenticated` seulement.
- [ ] Tests : non connecté refusé ; seul, `<uid>` n'apparaît plus dans aucune table de `public` ; lié avec duel `live`, l'autre retrouve sa mise, son animal, `partner` null, plus de paire ni de lettre ; code en attente ; après suppression, `register` refusé ; chaque clé étrangère vers `auth.users` / `profiles` est en cascade ; `anon` n'a pas le droit. Les voir échouer.
- [ ] Écrire la migration, la recopier dans `schema.sql`, `node --test tests/compte.test.mjs` : tout passe. Commit.

### Task 2 : dans l'app
**Files:** Create `src/lib/compte.ts`, `src/components/DeleteSheet.tsx` ; Modify `supabase.ts`, `context.tsx`, `SideMenu.tsx/.css`, `ui.tsx`, `i18n.ts`, `tools/triche/supabase.js`
**Produces:** `supprimeCompte(password): Promise<void>` (lance `MauvaisMotDePasse`), `oublieAppareil(): Promise<void>`, `compteDisparu(): Promise<boolean>`, `adieu(): boolean`.
- [ ] Fiche, lien du menu, nettoyage de l'appareil, message au retour, autre appareil.
- [ ] Vérifier dans le navigateur contre la base locale (mauvais puis bon mot de passe, l'autre joueur, autre appareil). Commit.

### Task 3 : la page
**Files:** Create `confidentialite.html`, `src/confidentialite.ts`, `src/styles/confidentialite.css`, `src/components/Privacy.tsx`, `tests/confidentialite.test.mjs` ; Modify `vite.config.ts`, `SideMenu.tsx`, `Auth.tsx`, `Say.tsx`, `i18n.ts`
**Produces:** `<PrivacyLink className>` : un bouton et sa fiche.
- [ ] Test : la page nomme Supabase, ElevenLabs, GitHub, l'Irlande, la suppression, un contact ; ni script en ligne ni texte à compléter.
- [ ] Page, fiche, trois liens, phrase du micro. Captures iPhone, petit Android et ordinateur ; le menu et l'inscription ne défilent pas. Commit.

### Task 4 : finir
- [ ] `CLAUDE.md`, `WAY_TO_STORE.md`, `FUTUR_FEATURES.md` ; `tsc -b`, `oxlint`, `npm test`, `check_lessons`, `build` ; relecture du diff ; commit ; lien local.
