# Suivi : « La conversation », avec l'animal qu'on choisit

Écrit le 26/12/2026, à l'arrêt demandé par Glady. **Rien n'est dans l'app, rien n'est poussé, cette maquette n'est pas encore en page privée.**
Branche `premiers-pas`, dossier `.worktrees/premiers-pas/design/conversation/`. Les cinq maquettes d'avant restent intactes dans `../connaitre/` (leur suivi : `../connaitre/suivi.md` ; page privée https://claude.ai/artifact/WYW1g3TRKRVFyLHZVheZt7).

**Pour reprendre** : lire ce fichier, puis continuer à « Reste à faire ».

## Ce que Glady a décidé
1. Parmi les cinq maquettes, **« La conversation »** : « super bien ».
2. **On choisit son animal d'abord**, et c'est lui qui dort, se réveille, reçoit son nom et pose les questions : « l'attachement va au bon animal, sinon ça sert à rien ».
3. La maquette doit marcher avec **les cinq animaux, une seule version chacun** (« un seul genre » ; Claude a pris les mâles : chat gris, renard roux, alpaga noir, lémur roux, caneton).
4. **L'email est demandé par l'animal**, comme « je ne voudrais pas t'oublier », pour que l'inscription ne fasse pas « trop ».
5. Il parle **français pendant l'inscription, puis seulement la langue apprise une fois à la maison**.
6. Les réponses (raison, âge, niveau) adaptent Capy ; Glady les voit seulement pour ceux qui ont accepté le suivi (à écrire dans la page de confidentialité).

## Le déroulé
1. **Qui vas-tu réveiller ?** Cinq maisons côte à côte (salon, prairie, lagune), chacun y dort. On glisse, ou on touche un visage ou une flèche ; « C'est lui ».
2. « Chut… il dort. » On le touche, il ouvre les yeux : « Oh… bonjour, toi. » Le même film va du sommeil au réveil.
3. La conversation : langue, son nom, notre prénom, pourquoi, rebond, âge, niveau.
4. **Notre email, puis le mot de passe** (« Un secret, rien qu'à nous deux »), une question chacun. Cases déjà remplies, rien n'est envoyé.
5. Le test (facultatif, jamais pour un débutant), puis la leçon de départ.
6. **À la maison** : sa bulle est dans la langue apprise (la toucher donne le sens et le fait répéter) ; ce qu'il faut savoir est écrit en français dans un bandeau bleu en haut (`.guide`), jamais dans sa bulle. À la fin, la phrase non traduite.

## Où ça en est
- **Code écrit** : `choix.js` (choix et réveil), `commun.js` (déroulé, films, exercices), `decor.js`, `visite.js` (maison), `textes.js`, `conversation.css`, `app.js`, `controle.py`.
- **Essayé une seule fois** : le renard, Chromium, 390 × 664, espagnol. Les captures sont bonnes du choix jusqu'au premier exercice, puis le contrôle a été arrêté. **La suite du test, le plan et toute la nouvelle visite de la maison n'ont jamais été joués.**
- **Scènes des cinq animaux** regardées en photos (`photos.py`) : bonnes. Seul défaut, le caneton traversait sa gamelle : corrigé (`PLONGE`, `PENCHE` dans `film-rencontre.html`).
- **Films** : deux par animal (`film.py`), hors git.

| | essai (il pose ses questions) | rencontre (il dort, sa maison) |
|---|---|---|
| renard roux | déjà là (`../premiers-pas`) | déjà là (`../animal-parle`) |
| chat gris | **fait** | à tourner |
| caneton | **fait** | à tourner |
| alpaga noir | à tourner | à tourner |
| lémur roux | à tourner | à tourner |

## Reste à faire
1. **Finir les films.** Depuis `.worktrees/premiers-pas` : `npx vite --port 5351 --config tools/vite-apercu.config.mjs`, puis `python design/conversation/film.py rencontre chat-gris`, et ainsi de suite. Un « essai » prend une minute, une « rencontre » plus de trois (jamais menée au bout). Deux films en même temps au plus : l'ordinateur a peu de mémoire libre.
2. **L'image de secours a le mauvais nom** : `film.py` enregistre `<look>-debout-0.webp`, `-30`, `-60` et `-84`, la page attend `<look>-debout.webp`. Garder celle où il a les yeux ouverts, la renommer, effacer les autres.
3. `film.py` mesure aussi où est sa tête (`<look>.json`), pour placer sa bulle et le toucher. Sans ce fichier, `donnees.mjs` prend les mesures du renard et écrit « pas encore tourné ». Vérifier ces mesures sur les captures.
4. **Écran du choix** : sur un petit téléphone, la flèche de droite passe sur l'œil du renard. La déplacer.
5. `bash paquet.sh`, puis `python controle.py <dossier> <look> chromium|webkit 390x664 Espagnol juste|fautes|debut|calme|fort` : les cinq animaux, les deux moteurs, les trois langues. **Regarder les captures**, surtout la maison (bandeau, bulle et jauges à 664 de haut) et le salon du chat.
6. Peser la page : 64 Mo au plus par envoi. Le film « essai » du caneton fait déjà 5 Mo (l'eau bouge). Trop lourd : l'envoyer en deux fois, ou serrer le film.
7. Mettre `paquet/` dans une **nouvelle** page privée, donner le lien à Glady, attendre son avis.
8. Ajouter une ligne sur ce dossier dans `CLAUDE.md`, à côté de `design/connaitre/`.
9. Après son accord seulement : conception écrite (relue par l'agent `devils-advocate`), plan, puis code.

## Pour la conception (déjà regardé dans l'app en ligne)
- Aujourd'hui : prénom, langue, compte (`Auth.tsx`), puis choix de l'animal (`Choose.tsx`), et tout le monde commence à la leçon 1. Seuls les nouveaux inscrits verront le nouveau déroulé.
- Les modèles 3D ne sont donnés qu'une fois connecté : avant le compte, il faut des films. Avec les deux versions de chaque animal, il en faudra dix séries ; chacun ne télécharge que la sienne.
- **Leçon de départ** : les leçons d'avant restent ouvertes mais **ne comptent pas comme réussies** (`_lessons_passed` ouvre les jouets, `currentLesson` choisit la leçon à faire). À étudier : il faudra sans doute une migration.
- Âge minimum : 13 ans, comme le dit déjà `confidentialite.html`. Proposé à Glady, pas encore confirmé (`WAY_TO_STORE.md`).
- La branche est en retard sur `origin/main` (14 commits le 25/12/2026) : fusionner avant de coder.
- La session « Suivi.md du worktree animal-parle » garde `design/animal-parle/` (seconde version, commit 3b9f737 : l'animal demande lui-même son nom, dans la langue apprise). Elle ne touche pas à cette branche.
