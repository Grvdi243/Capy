# Leçons du quotidien, lot 1 : plan

**Goal :** 4 nouvelles leçons par langue (chapitre 2), affichage par chapitre, « Tu es à jour », page de relecture.

**Architecture :** contenu dans `js/lessons.js` (`chapter: 2` ; absent = 1), logique pure dans `js/course.js`,
affichage dans `Home.tsx` / `Lesson.tsx`. Lingala `verified: false` jusqu'à la relecture. Exécution directe dans la session.

**Spec :** `docs/superpowers/specs/2026-12-22-lecons-quotidien-design.md` (l'exercice d'écriture = lot suivant, son propre plan).

## Contraintes
8 à 12 éléments par leçon ; phrase et sens uniques par langue ; ids stables ; français pour tout ce qui aide ;
rien en ligne sans oui explicite ; aucune leçon de lingala visible avant relecture.

## Review Focus
- Nouvelle leçon ajoutée alors que tout était réussi → elle devient la leçon en cours (test `isUpToDate`).
- Lot de lingala non relu : Christina voit « Tu es à jour », pas un chapitre 2 vide (test `lessonPlace` / `isUpToDate`).
- Leçon de mots avec 2 phrases seulement : session complète, sans étape vide (test sur le vrai contenu).
- Brouillon non relu : sa voix est générée, mais `collectTexts` sans `drafts` ne l'annonce pas (test).
- Petit écran 375 px : « Chapitre 2 · Leçon 3 / 4 · en cours » ne déborde pas (capture).

### Task 1 : chapitres et « à jour » (`js/course.js`, `tests/course.test.mjs`)
- [ ] Tests puis `lessonPlace(course, lesson) → { chapter, index, total }` (leçons visibles du même chapitre, index depuis 1)
      et `isUpToDate(course, passed) → boolean` (au moins une leçon visible et toutes réussies). Commit.

### Task 2 : écrans (`Home.tsx`, `Lesson.tsx`, `i18n.ts`)
- [ ] `lessonOf(chapter, i, n)` ; ticket « Tu es à jour » qui ouvre `ReviewSheet` ; fin de leçon sans « Prochaine » si à jour.
- [ ] Capture 375x667 et iPhone. Commit.

### Task 3 : contenu et brouillons (`js/lessons.js`, `js/voice.js`, `tools/check_lessons.mjs`, tests)
- [ ] Test puis `collectTexts(course, { drafts: true })` couvre aussi les leçons non relues.
- [ ] Ids : `lin-nombres`, `lin-lettres`, `lin-pluriel`, `lin-couleurs`, `es-numeros`, `es-letras`, `es-articulos`, `es-colores`.
- [ ] Voix : `--dry-run`, génération, `check_lessons`. Commit.

### Task 4 : page de relecture (`design/apercu-lecons.html` + `.tsx`)
- [ ] Leçons non relues (ou `?tout=1`) : phrases, sens, une écoute par voix, transformations et leurres, scène. Commit.

### Task 5 : docs et vérifications
- [ ] `CLAUDE.md`, `FUTUR_FEATURES.md` ; tsc, oxlint, tests, check_lessons, build. Commit. Puis relecture par Glady.
