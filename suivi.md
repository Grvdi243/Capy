# Suivi : la leçon dans la fleur

Mis à jour le 25/12/2026 pour qu'une nouvelle conversation reprenne le travail. À lire dans cet ordre : `CLAUDE.md`, ce fichier,
puis la conception `docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md`.

**Dossier de travail : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`, branche
`maquettes-reussite`** (jamais poussée ; `origin/main` du 25/12/2026, commit 82976e3, y est fusionnée). Le dossier principal `Capy`
est sur une vieille branche : ne pas y travailler. **Aucune ligne de l'app n'a changé** : il existe une démo et une conception.

## Où on en est
- Glady a validé la démo (« C'est bon »), puis la conception (« go »), le 25/12/2026.
- Je lui avais annoncé la suite : préparer le plan et commencer le code sur la branche, sans rien mettre en ligne.
- **Le plan n'est pas écrit.** Il a interrompu à ce moment-là pour demander ce fichier.

## La suite
1. Écrire le plan dans `docs/superpowers/plans/2026-12-25-lecon-dans-la-fleur.md` (skill `superpowers:writing-plans`), en suivant
   les 5 étapes de la conception.
2. Étape 1 : règles pures et tests (`js/fleur.js`, `js/mouvement.js`, `voiceEnd` dans `js/voice.js`).
3. Étape 2 : la scène des deux animaux (`js/scene-fleur.js`, remplace `js/taunt.js`) et la commande `fache` de `js/squelette.js`, sur
   une page d'aperçu sans compte ; hauteurs essayées aussitôt (iPhone SE, texte à 130 %).
4. Étape 3 : l'exercice dans la fleur (`Lesson.tsx`). **Glady l'essaie sur son iPhone avant la suite.**
5. Étapes 4 et 5 : la fin de leçon et « Refaire mes erreurs », puis thèmes, mode sombre, mouvements réduits, mémoire, `CLAUDE.md`.

**Préalable à la mise en ligne** : la branche `memoire-scenes` (commit f489fbf, `js/rendu.js` : fermer une scène 3D rend sa mémoire)
n'est que locale, pas dans `origin/main`. Elle touche `js/taunt.js`, que l'étape 2 remplace : reprendre `js/rendu.js`.

## Ce que veut Glady
Après Duolingo et Praktika, il trouve Capy « loin d'être bon » : pas assez de sens (vue, son, toucher), on n'est pas reçu, on ne sent
pas que Capy prend soin de notre apprentissage, pas de « vrai sentiment de réussite » ni d'« envie de faire mieux la prochaine fois ».
Du casino, le spectacle seulement.

## Décidé par Glady
- **La rosace**, choisie parmi cinq maquettes (« mes yeux étaient hypnotisés ») : à chaque bonne réponse, la fleur se colore. Elle
  garde sa vitesse.
- **Le rythme** : la question suivante attend la fin de l'animation et de la voix, puis 0,8 s de silence.
- **6 grandes couronnes remplies petit à petit**, pas une couronne par question.
- **Les animaux dans la fleur, la moquerie de l'autre et l'animal vexé** : regard noir, il grossit, veine de colère, « Pfff ! ».
- **Les mouvements** : d'abord « trop dur, trop sec, trop mécanique », puis « un peu trop adouci », puis « C'est bon » avec `NERF` = 1,32
  (haut de `mouvement.js`). Jamais une pose posée d'un coup.
- **La conception et ses trois différences** avec la démo ou l'app actuelle :
  1. la moquerie vient à partir de la 2e erreur, puis de temps en temps (`tauntDue`), pas à chaque erreur ;
  2. les cartes d'exercice deviennent celles de la démo ; la carte « Nouveau » garde son dos et son retournement ;
  3. pas de fleur pendant la scène à deux voix ni sur un téléphone couché.

## Choix de Claude, écrits dans la conception
- Une part = le premier essai, comme la note ; réussie au deuxième essai, la part reste vide.
- Sous 8/10, la fête de fin est douce.
- La voix part seule sur les phrases de la langue apprise, jamais près du micro.
- La scène de l'accueil reste gardée pendant la leçon ; la fermer (`libererScene`) si la mesure de mémoire l'exige.

## Pièges trouvés dans le code (relecture du 25/12/2026)
- `Taunt.tsx` recrée la scène quand l'âge change, or le paiement change l'xp : figer les deux animaux à l'ouverture.
- `QuizScreen` et `EndScreen` se remplacent (`App.tsx`) : la fleur et les animaux doivent vivre au-dessus des deux.
- `noteSeance` remplace la note avant l'écran de fin : lire « la dernière fois » avant.
- « Refaire mes erreurs » renumérote les questions : passer `fleur: { n, justes, places }` dans la vue.
- Une bonne réponse n'est enregistrée qu'à la question suivante : appeler `noteFirst(run, ok)` dès la réponse.
- `ajuste.ts` ne voit pas ce qui est en position absolue ou fixe : réserver la hauteur de la fleur dans la page.
- `tools/memoire_check.py` ne mesure qu'accueil ↔ Espionner, `tools/defilement_check.py` compte sur le délai de 950 ms : à adapter.

## La démo validée
Page privée : https://claude.ai/artifact/MhtX2v4zeMFQHt8MgYnYHX (slug `a7ac45e1-edab-4c67-acd0-aed11e0b19f2`). En local :
`npx vite --port 5313 --host 0.0.0.0 --config tools/vite-apercu.config.mjs` depuis la racine de la copie (un serveur tournait déjà sur
5313), puis `/Capy/design/maquettes-reussite/lecon.html`.

| Fichier (`design/maquettes-reussite/`) | Rôle |
|---|---|
| `lecon.html`, `lecon.js`, `lecon.css` | la démo : choix des animaux, leçon « estar » de 15 questions, moquerie, fête, fin |
| `mouvement.js` | les ressorts, vexé, moquerie, saut, boucles ; à reprendre dans l'app |
| `filmer-fluide.html`, `filmer-tous.py` | filme les dix compagnons (30 s) ; images hors git, dans `img/animaux/` |
| `donnees-lecon.mjs`, `paquet.sh` | la vraie leçon et ses voix ; la démo emballée dans `paquet/` (hors git) pour la page privée |
| `controle-lecon.py` | joue tout ; à lancer en parallèle : `<dossier> --pages`, `--jusqua 9`, `--depuis 9` (~60 s) |
| `rythme.py`, `mesure-fluide.py` | silence avant chaque question (cinq maquettes) ; images figées et à-coups |

Les cinq premières maquettes : https://claude.ai/artifact/MqacM7NeLfDe7TyBSohztL (`index.html`, `moteur.js`, `scenes.js`).

**Vérifié** : la démo jouée en entier sans défaut sous Chromium et WebKit, en 390 × 664 et 360 × 640. **Jamais vérifié** : un vrai
iPhone. Le WebKit de Playwright sous Windows n'a aucun son : les voix ne se mesurent que sous Chromium.

## Ensuite, après la leçon
- **L'accueil** : son animal pose quatre questions (pourquoi, niveau, ce qui fait peur, moment du rappel) et montre un plan. Glady n'a
  encore rien dit des notes et du plan de la maquette. Il faudra une migration (la dernière est la 052), une ligne dans
  `confidentialite.html`, et décider pour les comptes déjà créés.
- Écouter et écrire (`docs/superpowers/specs/2026-12-24-apprendre-design.md`), puis une vraie conversation à voix haute. Proposés,
  pas validés.

## À savoir
- **`node_modules` et `public/models/compagnons`** sont ici des jonctions vers `.worktrees/suivi-usage`. Ne jamais effacer ce dossier
  avec `rm -rf`, qui pourrait vider l'original : retirer d'abord les jonctions (`cmd /c rmdir`).
- Les images des compagnons viennent de modèles sous licence : jamais les modèles eux-mêmes dans git ou sur une page.

## Travailler avec Glady
Réponses en français, courtes, sans termes techniques. Il juge en essayant : lui donner un lien, et **montrer une démo avant toute
conception**. Capy est une application, pas « un jeu ». Une fois un plan validé, avancer seul et ne le solliciter que pour
l'important. Ne jamais pousser ni toucher à la base en ligne sans son oui explicite. D'autres sessions travaillent en parallèle :
comparer à `origin/main` avant toute fusion.
