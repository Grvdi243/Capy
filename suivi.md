# Suivi : la leçon dans la fleur

Mis à jour le 25/12/2026 (après-midi) pour qu'une nouvelle conversation reprenne le travail. À lire dans cet ordre : `CLAUDE.md`,
ce fichier, le plan `docs/superpowers/plans/2026-12-25-lecon-dans-la-fleur.md`, puis la conception
`docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`, branche `maquettes-reussite`**
(jamais poussée ; au début de cette séance, rien de nouveau dans `origin/main`). Le dossier principal `Capy` est sur une vieille
branche : ne pas y travailler. **Rien n'est en ligne.**

## Où on en est
L'exercice dans la fleur **se joue en entier dans la vraie app** (partie de test) : fleur, couleur qui part du doigt, deux animaux,
moquerie, colère, nouvelles cartes, rythme. Glady m'a arrêté pendant les contrôles pour demander ce fichier : **il n'a encore rien vu**.

| Étape du plan | État |
|---|---|
| 0. `memoire-scenes` fusionnée (`js/rendu.js`) | fait |
| 1. `js/fleur.js`, 2. `js/mouvement.js`, 3. `voiceEnd` / `debloqueVoix` | fait, testé |
| 4. `js/scene-fleur.js`, regard fâché | fait ; 7 compagnons sur 10 regardés sous Chromium ou WebKit (manquent renard-roux au repos, alpaga-noir debout, cygne) |
| 5. `Fleur.tsx`, `moteurFleur.ts`, `fleur-son.js`, couleurs `--fleur-*` | écrit ; thèmes Rose et Corail jamais regardés |
| 6. `Seance.tsx`, hauteurs | écrit ; **hauteurs pas encore vérifiées** (iPhone SE, petit Android, texte à 130 %) |
| 7. L'exercice (`Lesson.tsx`, cartes simples) | écrit et joué ; ancienne moquerie supprimée |
| 8. Outils, puis essai de Glady | `tools/fleur_check.py` écrit ; les autres à adapter |
| 9. Fin et « Refaire mes erreurs », 10. finitions | pas commencé (la fin est encore l'ancien écran, sur papier) |

Les étapes 5 à 7 sont dans le dernier commit de la branche, marqué « en cours ».

## Vérifié, et pas vérifié
- **Vu** (390 × 664, Chromium) : une leçon de 8 questions de toutes les sortes ; à chaque question la fleur dit la note ; un
  rattrapage ne colore rien ; captures conformes à la démo.
- **`fleur_check.py --partie quitter` : tout passe** (rien dans le micro, réponse gardée en quittant, reprise, premier essai raté = trou,
  voix introuvable ou coupée, rien ne défile, aucune erreur).
- **Pas de résultat** : `--partie lecon` jusqu'au bout. Le premier passage a planté dans le script, juste après la fin de la leçon
  (deux `main` dans la page, corrigé depuis) : **la note finale et le silence de 0,6 s après la voix n'ont donc pas été mesurés**. Le second,
  en iPhone SE, a été interrompu.
- **Pas relancés depuis les étapes 5 à 7** : `npm test` en entier, `npx tsc -b` après la suppression de `Taunt`, `check_lessons`, `npm run build`.
- **Jamais essayé** : un vrai iPhone ; l'exercice sous WebKit ; mode sombre, mouvements réduits, téléphone couché, iPad.

## La suite
1. Relancer ce qui n'a pas de résultat (ci-dessus), en parallèle sur les deux serveurs.
2. Regarder de près deux corrections faites juste avant l'arrêt, jamais vues : les polices (servies maintenant par
   `tools/triche/vite.config.mjs`) et l'ombre en trop sous « Je ne peux pas parler maintenant » (`.dansLaFleur { --shadow }`).
3. Adapter les outils : `defilement_check.py` (délai fixe de 950 ms ; la correction n'est plus un `role=dialog` ; plus de pastille ni de coche dans
   les réponses), `habitudes_check.py` (cherche `_taunt_` et la fête à la 3e bonne réponse), `design/apercu-cartes.tsx` (`QuizScreen` doit
   être dans `<Fleur>`, sinon il plante), `memoire_check.py` (10 leçons de suite), `design/accueil/captures.py` (parle de `taunt`).
4. **Donner à Glady un lien pour son iPhone (chaleur, fluidité, voix) et attendre son avis avant l'étape 9**, comme prévu dans la conception.
5. Étapes 9 et 10 du plan, puis `CLAUDE.md` (toujours pas mis à jour : `js/taunt.js`, cartes, règle de la rosace).

## Comment c'est fait
- `App.tsx` : une seule clé `seance` pour les vues `quiz` et `end` → `SeanceScreen` (reçoit `view` en propriété, animaux figés à l'ouverture)
  → `<Fleur>` (fond de nuit, rosace, scène 3D, bulles) → `QuizScreen` ou `EndScreen`.
- `useFleur()` : `montre`, `juste(parts, doigt)` (promesse tenue à la fin de la fête), `ratee`, `erreur(moquerie)`, `calme`, `question`, `cadre`.
- `<PlaceFleur />` réserve la hauteur dans l'écran ; crans de `ajuste.ts`, puis `data-nu` : la fleur disparaît plutôt que de faire défiler.
- `Lesson.tsx` : `answer` enregistre tout de suite, `enchaine` attend la fête et la voix puis `REPOS` = 800 ms ; `tour` annule tout en quittant.
- `<CartesSimples>` autour de l'exercice : `Carte` devient blanche, sans paquet ni onglet. Ailleurs (explication, carnet), rien ne change.

## Pièges
- Dans un aperçu, `createSceneFleur` a besoin de `place(…)` avant de dessiner. Aperçu : `/Capy/design/apercu-fleur.html?moi=chat-gris&autre=renard-roux`.
- « Refaire mes erreurs » : `placesDe` (`js/fleur.js`) existe et est testé, mais n'est pas branché ; `partsDe(run, ex)` et `etat(run)` sont appelés sans
  la fleur d'origine. Note, verdict et son de la fin devront venir de la fleur, `good` / `total` restant ceux des erreurs pour les pièces.
- `noteSeance` remplace la note avant l'écran de fin : lire « la dernière fois » avant.
- Une bonne réponse à la toute dernière question, quittée par la touche Retour d'Android (pas par la croix) : elle sera reposée. Pas traité.
- `node_modules` et `public/models/compagnons` sont ici des jonctions vers `.worktrees/suivi-usage`. Ne jamais effacer ce dossier avec
  `rm -rf` : retirer d'abord les jonctions (`cmd /c rmdir`).
- Le WebKit de Playwright sous Windows n'a pas de son : le rythme ne se mesure que sous Chromium.

## Serveurs lancés pendant cette séance
5331 (aperçus), 5333 et 5334 (parties de test, `npm run triche -- --port …`, chacune avec son `TRICHE_CACHE`). Ils s'arrêtent seuls au bout de quelques
heures. Ils n'écoutent que cet ordinateur : pour l'iPhone, voir `design/accueil/essai.config.mjs` (Wi-Fi). Les autres ports sont à d'autres sessions.

## Ce que veut Glady (décidé)
- **La rosace** : à chaque bonne réponse, la fleur se colore ; elle garde sa vitesse ; 6 couronnes remplies petit à petit.
- **Le rythme** : la question suivante attend la fin de l'animation et de la voix, puis 0,8 s.
- **Les mouvements** : `NERF` = 1,32, « C'est bon ». Jamais une pose posée d'un coup.
- La moquerie dès la 2e erreur puis de temps en temps ; les cartes de la démo, « Nouveau » garde son dos ; pas de fleur pendant la scène à deux
  voix ni sur un téléphone couché.
- La démo validée : https://claude.ai/artifact/MhtX2v4zeMFQHt8MgYnYHX (en local, `design/maquettes-reussite/lecon.html`).

## Travailler avec Glady
Réponses en français, courtes, sans termes techniques. Il juge en essayant : lui donner un lien. Capy est une application, pas « un jeu ». Une fois un
plan validé, avancer seul et ne le solliciter que pour l'important. **Ne jamais pousser ni toucher à la base en ligne sans son oui explicite.** D'autres
sessions travaillent en parallèle : comparer à `origin/main` avant toute fusion.

## Ensuite, après la leçon
L'accueil où l'animal pose quatre questions et montre un plan (migration et page de confidentialité à prévoir), puis écouter et écrire, puis une
conversation à voix haute. Proposés, pas validés.
