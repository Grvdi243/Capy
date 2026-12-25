# Suivi : Capy tracking (suivi d'usage et tableau de bord ; nom choisi par Glady)

Écrit le 25/12/2026 pour reprendre dans une nouvelle conversation. Lire `CLAUDE.md` (« Capy tracking »), puis ce
fichier, puis `docs/superpowers/specs/2026-12-25-usage-design.md`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\suivi-usage`, branche `suivi-usage`.**
Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler.
Le suivi du coach, qui portait ce nom, est dans `.worktrees/notes-carnet/suivi.md` (son étape 3 reste à faire).

## Ce que veut Glady
Savoir si les joueurs passent leur temps avec leur animal, dans les exercices, en révision ou ailleurs, par où ils
passent, et où ils perdent du temps. « Un truc du style PostHog », avec un joli tableau de bord détaillé, dans la charte
de Capy, « mais surtout très pratique et assez intuitif ».

Décisions prises avec lui :
- Suivi **maison**, dans notre base, pas PostHog.
- On voit **le prénom** de chacun (trois vrais testeurs), en le leur disant.
- Capy demande l'accord une fois, rien n'est noté sans un oui, ça se coupe dans le menu, effacé après 90 jours.
- Jamais les lettres, la voix ni ce qu'on tape. Le tableau reste sur son ordinateur, jamais dans l'app.

## Où on en est
| Morceau | État |
|---|---|
| Base : `supabase/migrations/050_usage.sql` (recopiée dans `schema.sql`), `supabase/cron/usage_purge.sql` | Écrit, **pas appliqué en ligne** |
| App : chronomètre `js/usage.js`, `src/lib/usage.ts`, fiche `UsageSheet`, « Aider Capy » au menu, page de confidentialité | Écrit, **pas en ligne** |
| Tableau de bord : `npm run usage`, dossier `tools/usage/` | Refait plus simple le 25/12/2026 à sa demande (trois réponses, le reste derrière « Plus de détails », leçons au second plan) ; marche avec l'exemple inventé, à lui faire valider |

Rien n'est poussé, tout est enregistré dans git sur la branche (dernier commit de code : 505c8a0, à jour avec
`origin/main` le 25/12/2026).

## À faire, dans l'ordre
1. **Attendre le oui de Glady pour la mise en ligne.** La question lui a été posée, il n'a pas répondu : demander ce
   fichier n'était pas un accord.
2. Avec son oui : `git fetch`, fusionner `origin/main` si elle a avancé, vérifier que le numéro 050 est toujours libre,
   relancer les contrôles. Puis **dans cet ordre** : la migration 050, `usage_purge.sql`, l'app poussée sur `main`.
3. Vérifier en ligne avec le compte de test A : dire oui, ouvrir deux écrans, regarder que la visite est dans `app_visits`
   (le tableau écarte les comptes `@example.com`, donc lire la base), puis couper et voir qu'elle a disparu.
4. Mettre « en ligne » dans `CLAUDE.md`, `FUTUR_FEATURES.md` et la mémoire. Rappeler à Glady de prévenir ses testeurs.

## Vérifié
- 539 tests, 9 tests SQL de la 050, types, style, leçons, construction ; le tableau n'est pas dans `dist/`.
- App (partie de test, `usage_check.py`) : tout bon sous WebKit sur iPhone 15 et iPhone SE : rien avant le oui, chemin et
  exercices justes, page rechargée = même visite, couper efface, et le tableau lit les mêmes secondes.
- Tableau (`essai.py`) : tous les gestes, et rien ne dépasse sur ordinateur, tablette et téléphone.
- Menu sur petit Android (360 × 640), après l'avoir resserré : tient en taille normale avec « Installer Capy », et à
  130 % sans. Avec les deux à 115 %, il défile de 9 px (8 px avant cette ligne).
- Refait en entier le 25/12/2026 après le nom « Capy tracking » (en-tête du tableau) et le menu resserré : tout bon, et la
  fiche en espagnol tient sans défiler sur iPhone 15 et SE.

## Pas vérifié
- Un vrai iPhone.
- `usage_purge.sql` : jamais exécuté, pg_cron n'existe pas dans la base de test.
- Le tableau avec la vraie base : elle répond aujourd'hui « la migration 050 est à appliquer », ce qui est normal.

## Commandes
- Tableau : `npm run usage` → http://127.0.0.1:5190/Capy/tools/usage/ (`?demo=1` : exemple). Peut-être déjà lancé.
- Essai du tableau : `python tools/usage/essai.py [--captures <dossier>]`.
- App : `npm run triche -- --port 5321`, puis `python tools/usage_check.py --port 5321 [--ecran se] [--moteur chromium]`.
- Tests : `npm test` et `node --test tools/sql_usage_test.mjs`. Types du tableau : `npx tsc -p tools/usage/tsconfig.json --noEmit`.
- Lire la base en ligne : `npx supabase db query --remote=mevnzobjecijiajkbjny --read-only -f <fichier>`. Y écrire :
  seulement avec l'accord de Glady pour cette mise à jour précise.

## Pièges
- En développement, rien n'est noté ni demandé sans `localStorage.usage_dev = 1`.
- Dans `.worktrees/`, le serveur de triche **ne voit pas les modifications** : le relancer après chaque changement. Le 5188
  est à Glady.
- Noter une chose de plus = la dire dans la fiche **et** dans `confidentialite.html`.
- Une ligne de plus dans le menu le fait vite défiler sur petit Android : le mesurer.
- L'inscription et la première leçon ne sont jamais mesurées (l'accord vient après) : ne rien en conclure.
- D'autres conversations travaillent en même temps sur le projet.

## Écrire à Glady
En français, simple et court, sans jargon. Il teste et décide. Capy est une application, jamais « un jeu ».
