# Habitudes, étape 1 : la leçon

Demande de Glady (24/12/2026) : vérifier que Capy respecte les six mécanismes de `psycology of Application/`, et combler ce qui manque. Ordre validé (« Go ») : 1. la leçon (ce document), 2. « Mes phrases » et la trace du jour sur le compte, 3. les rappels.

## Pourquoi
Commencer doit coûter un toucher, un petit effort doit compter, et une séance doit avoir une vraie fin. On ne copie pas « le puits sans fond » (enchaîner sans pause), ni une série de jours qu'on perd.

## Ce qui change
1. **Reprendre en un toucher.** Leçon en cours : la carte de l'accueil dit « Reprendre · question 6 sur 15 » et ouvre directement l'exercice. Un livre en haut de la leçon ramène à l'explication (où se trouve « Recommencer »).
2. **Tout réussi** : la carte lance directement la révision du jour ; une fois faite, elle ouvre le carnet.
3. **« Juste 3 phrases »** dans le carnet : trois exercices, les phrases les plus urgentes.
4. **Les erreurs d'une leçon comptent pour la révision** : réglé par la mémoire des phrases (`js/memoire.js`), mise en ligne le même jour par une autre session et gardée telle quelle. Revoir ses erreurs juste après la leçon n'y note rien.
5. **Fin de leçon** : « Revoir mes 3 erreurs » (les exercices ratés au premier essai, remélangés) et « Terminer ».
6. **Résultat jamais perdu** : gardé sur l'appareil avant l'envoi, renvoyé par « Réessayer », au retour du réseau et à l'ouverture suivante.
7. **Mon animal félicite toutes les 3 bonnes réponses d'affilée** (choix de Glady après essai ; avant : parfois, quand une phrase ratée était enfin réussie). Jamais s'il est malade.

## Règles
- Revoir ses erreurs : une seule fois par séance, 5 pièces en tout (choix de Glady après essai ; migration 045, avant l'app).
- « Juste 3 phrases » : 2 pièces par bonne réponse, pas la note ramenée sur 10 (sinon 3 phrases vaudraient 20 pièces). Les séances courtes ne se reprennent pas et n'écrasent pas une révision en cours.
- Un seul cadre 3D pendant une leçon, partagé par l'animal de l'autre (moquerie) et le mien (félicitations).
- Aucun écran ne doit défiler.

## Approches
- **Résultat gardé sur l'appareil puis renvoyé** (retenu) : rien à changer côté serveur. Limite : si la réponse se perd après le paiement, un renvoi plus de 20 s après peut payer deux fois (20 pièces au plus).
- Un identifiant de séance côté serveur : exact, mais demande une migration. À reprendre avec l'étape 2.

## Plan
- [x] `js/course.js` : `buildShort`, `errorSteps`, `runPlace`, `payOf`, `cheerDue` ; tests dans `tests/course.test.mjs`
- [x] `js/resultats.js` : `createEnvoi` ; tests dans `tests/resultats.test.mjs`
- [x] `js/taunt.js`, `Taunt.tsx` : la fête
- [x] Contexte, `Lesson.tsx`, `Home.tsx`, `Savoir.tsx`, textes fr / es
- [x] Contrôle dans la vraie app (partie de test) : reprise, 3 phrases, coupure de réseau, fête, défilement
- [x] `CLAUDE.md`, `FUTUR_FEATURES.md`
