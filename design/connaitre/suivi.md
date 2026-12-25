# Suivi : l'inscription qui fait connaissance (cinq maquettes)

Écrit le 25/12/2026 au soir, à l'arrêt demandé par Glady. **Rien n'est dans l'app, rien n'est publié, rien n'est poussé.**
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
- **Fait sous Chromium** : 390 × 664 en lingala avec des fautes, 390 × 844 en espagnol sans faute ; les deux vont jusqu'au bout.
- **Seul reproche** : maquette du chemin, la bulle passe sur le renard : en haut du chemin à 390 × 844 (24 px, écran du plan), et un court instant pendant un bond à 390 × 664.

## Reste à faire
1. **Safari** : `controle-tout.sh … webkit 390x664 Anglais fautes` a été coupé avant tout résultat. À relancer.
2. Pas encore joués : `debut` (débutant, sans test), `calme` (mouvements réduits), `fort` (maison avec la phrase déjà connue). L'anglais non plus.
3. Corriger la bulle du chemin.
4. **Les images de la page de choix manquent** (`img/conversation.webp`, `fleur`, `chemin`, `escalier`, `journee`) : les tirer des captures, puis `python controle.py <dossier> choix chromium 390x664 Espagnol juste`.
5. Publier `paquet/` en page privée (`publish_files`, avec `index.html`) et donner le lien à Glady ; il choisit.
6. Ajouter une ligne sur ce dossier dans `CLAUDE.md`, à côté de `design/premiers-pas/`.
7. Après son choix seulement : conception écrite, plan, puis code.

## Questions ouvertes
- **Posée, sans réponse** : les réponses (raison, âge) servent-elles seulement à adapter Capy, ou Glady veut-il aussi les voir ? Proposé : les deux, mais il ne verrait que celles des gens qui ont accepté le suivi. À écrire dans la page de confidentialité.
- **À lui dire** : dans ces maquettes l'animal parle français, avec quelques mots de la langue. La démo « la rencontre » le fait parler seulement la langue apprise. À trancher.
- L'âge minimum (13 ans dans la maquette) vient de `WAY_TO_STORE.md` ; il n'est pas validé.
- Dans la vraie app, la personne choisit son animal parmi cinq : c'est lui qui devrait accueillir. La place de ce choix n'est pas décidée (absent des maquettes).

## À savoir
- Les leçons s'arrêtent au niveau débutant (25, 25 et 20) : le test place, mais quelqu'un à l'aise aura vite fini.
- Une leçon « sautée » ne doit donner ni pièces ni jouets : dans la base, les jouets s'ouvrent selon le nombre de leçons réussies.
- La session « Attachement à l'animal et fidélisation » a été prévenue que son film et ses voix sont repris ici ; pas de réponse reçue.
