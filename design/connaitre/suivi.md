# Suivi : l'inscription qui fait connaissance (cinq maquettes)

Mis à jour le 25/12/2026, dans la nuit. **Les cinq sont prêtes et contrôlées ; page privée : https://claude.ai/artifact/WYW1g3TRKRVFyLHZVheZt7** (slug `ef3ef501-09b6-4d2f-91e6-c6b8676deadc`). **Glady a choisi « La conversation » : la suite est dans `../conversation/suivi.md`.** Rien n'est dans l'app, rien n'est poussé.
Branche `premiers-pas`, dossier `.worktrees/premiers-pas/design/connaitre/`. La branche `animal-parle` y est réunie (commit 5048245).

## Ce que Glady a demandé (ses mots, dans l'ordre)
1. Guider la personne qui s'inscrit et la connaître : pourquoi elle apprend, son âge, son niveau ; des exercices à son niveau ; un test, proposé après la connexion, aussi pour « se tester lui-même ».
2. « Équilibrer », puis **cinq maquettes différentes**.
3. La démo d'avant (« premiers pas ») ne va pas : dès la langue choisie, elle posait un exercice dans la langue. **D'abord faire connaissance.**
4. La personne doit se sentir intéressante quand on lui pose des questions ; soigner la façon dont l'animal l'accueille.
5. L'animal dit « Bienvenue chez moi » ou « à la maison » et **fait faire le tour** : où le nourrir, où faire les exercices, etc.
6. Intégrer à l'inscription le travail de la conversation « Attachement à l'animal » (branche `animal-parle`). « Très important. »

## Le déroulé, commun aux cinq
1. **Le réveil** (`reveil.js`) : il dort, on le touche, « Oh… bonjour, toi. », « La première personne qu'il voit, c'est toi. »
2. **La langue** ; il dit son premier mot, avec le sens (pas un exercice).
3. **Faire connaissance**, en français : on lui donne un nom, puis notre prénom, pourquoi, un rebond selon la réponse, l'âge (par tranche ; moins de 13 ans : un parent), le niveau. Chaque réponse a sa réaction.
4. **Le compte** (cases déjà remplies, rien n'est envoyé).
5. **Le test**, proposé, jamais à qui débute : de plus en plus dur, deux erreurs de suite arrêtent, « Je ne sais pas » et « On s'arrête là ». Règle pure et testée : `niveau.js`.
6. **Le plan** : la raison de la personne, la leçon où commencer, une leçon choisie selon sa raison.
7. **La maison** (`visite.js`) : gamelle, caresse, pièces, inviter, leçon. On touche la vraie chose à chaque arrêt ; « Passer » possible.
8. **La phrase secrète**, non traduite : comprise après telle leçon (ou déjà, si le test l'a sautée).

## Les cinq (`maquettes.js`)
- **La conversation** : dans sa prairie, chaque réponse devient ta bulle.
- **La fleur** : chaque réponse ouvre un pétale autour de lui.
- **Le chemin** : il avance, et saute les leçons connues.
- **L'escalier** : on écoute cinq phrases et on choisit sa marche, puis il vérifie.
- **La phrase et la journée** : une phrase sur soi à compléter, puis un test du matin au soir.

## Fichiers
`textes.js` (tout ce qu'il dit), `commun.js` (le déroulé, le renard filmé, les exercices), `app.js` et `index.html` (la page de choix), `style.css` (par-dessus `../premiers-pas/premiers-pas.css`), `donnees.mjs` → `donnees.js` et `paquet/son.json` (phrases et voix de l'app), `film/` (médaillon et première image), `paquet.sh` → `paquet/` (hors git, 15 Mo).

## Contrôles
- `node --test niveau.test.mjs` : 7 réussis.
- `bash paquet.sh`, puis `bash controle-tout.sh <dossier> chromium 390x664 Lingala fautes` (sans bruit, une capture par moment ; les regarder).
- **Tout est joué, sans reproche** : les cinq et la maison, sous Chromium et sous le moteur de Safari, dans les trois langues ; avec des fautes, sans faute, débutant (sans test), mouvements réduits, phrase déjà connue ; 390 × 664 (les cinq), 390 × 844 et 375 × 667 (une partie). **Pas encore essayé sur un vrai iPhone.**
- Le contrôle signale maintenant un renard dont le film ne se lit pas (`video[data-la]`). Le WebKit de Windows refuse un film gardé en mémoire (« blob ») : `film` de `commun.js` prend alors le fichier en direct.
- L'ordinateur a peu de mémoire libre : un lot de six à la fois.

## Corrigé à la fin
- Chemin : le renard et le décor avancent au même rythme, le bond s'arrête sous la bulle, il reste de la place tout en haut (`vue`, `va`, `sousBulle`).
- Image de secours de la maison : yeux ouverts (c'est elle qu'on voit sur un iPhone en économie d'énergie).
- Fleur : les mots d'une phrase s'envolent séparés ; en mouvements réduits, plus d'étiquette dans le coin.
- Vignettes de la page de choix : tirées des captures (`img/`).

## Décidé par Glady (25/12/2026)
1. **« La conversation »** (n° 1) : « super bien ». Les quatre autres restent ici pour mémoire.
2. **Sa langue** : le renard pose ses questions en français pendant l'inscription ; une fois à la maison, il ne parle plus que la langue apprise.
3. **Les réponses** (raison, âge, niveau) adaptent Capy, et Glady les voit, seulement pour les personnes qui ont accepté le suivi. À écrire dans la page de confidentialité.

## Reste à faire
Voir `../conversation/suivi.md`.

## Questions ouvertes
- L'âge minimum (13 ans dans la maquette) vient de `WAY_TO_STORE.md` ; il n'est pas validé.
- Dans la vraie app, la personne choisit son animal parmi cinq : c'est lui qui devrait accueillir. La place de ce choix n'est pas décidée (absent des maquettes).

## À savoir
- Les leçons s'arrêtent au niveau débutant (25, 25 et 20) : le test place, mais quelqu'un à l'aise aura vite fini.
- Une leçon « sautée » ne doit donner ni pièces ni jouets : dans la base, les jouets s'ouvrent selon le nombre de leçons réussies.
- La session « Attachement à l'animal et fidélisation » a été prévenue que son film et ses voix sont repris ici ; pas de réponse reçue.

## Suite (26/12/2026) : « La conversation » avec les cinq animaux
Glady : on choisit son animal **d'abord**, et c'est lui qui dort, se réveille, reçoit son nom et pose les questions (« l'attachement va au bon animal, sinon ça ne sert à rien »). Dans la maquette : **tous les animaux, une seule version chacun**. L'email aussi est demandé **par l'animal** (« Je ne voudrais pas t'oublier… »), pas par un formulaire. Montrer la maquette avant la conception.
