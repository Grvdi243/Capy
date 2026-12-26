# Suivi : « La conversation », avec l'animal qu'on choisit

Mis à jour le 26/12/2026. **La maquette est prête : page privée https://claude.ai/artifact/KFU867zso1xYHKCMzckXUo (slug `93c99f91-af87-4d7f-b917-0f98b6f1a58c`). Validée par Glady le 26/12/2026 (« Tout est bon pour moi »), âge minimum de 13 ans compris. Rien n'est dans l'app, rien n'est poussé.**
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
- **Code** : `choix.js` (choix et réveil), `commun.js` (déroulé, films, exercices), `decor.js`, `visite.js` (maison), `textes.js`, `conversation.css`, `app.js`, `controle.py`.
- **Films** : les deux de chaque animal sont tournés (`film.py`), hors git (`film/*.mp4`) ; ceux du renard viennent de `../premiers-pas` et `../animal-parle`. `serre.py` allège un film trop lourd (l'original reste en `.grand.mp4`). La page pèse environ 59 Mo (64 au plus par envoi).
- **Corrigé le 26/12/2026** : flèches du choix à droite du titre (elles couvraient l'œil), panneau de même hauteur pour les cinq, bandeau sous les jauges, « Passer » en haut (il cachait la gamelle), « Et dis-moi » au lieu de « Dernière question », bras et queue du lémur hors de sa gamelle, sa paupière mouchetée quand il a l'air triste (`TRISTE` dans `film-rencontre.html`).
- **Contrôles** (`controle.py`, deux moitiés à lancer ensemble, environ une minute chacune) : les cinq, inscription et maison, sous Chromium ; sous le moteur de Safari, l'inscription de l'alpaga et les maisons du chat et du caneton. Trois langues, avec fautes, sans faute, débutant, mouvements réduits, phrase déjà connue ; 390 × 664, 390 × 844 et 375 × 667. Jamais essayé sur un vrai iPhone.

## Reste à faire
1. ~~Avis de Glady~~ : validée.
2. Conception écrite : `docs/superpowers/specs/2026-12-26-conversation-design.md`, **validée le 26/12/2026** (les deux versions de chaque animal) ; puis plan, puis code.

**Republier après un changement** : `bash paquet.sh`, puis `publish_files` sur la même page, avec les seuls fichiers changés.

## Pour la conception (déjà regardé dans l'app en ligne)
- Aujourd'hui : prénom, langue, compte (`Auth.tsx`), puis choix de l'animal (`Choose.tsx`), et tout le monde commence à la leçon 1. Seuls les nouveaux inscrits verront le nouveau déroulé.
- Les modèles 3D ne sont donnés qu'une fois connecté : avant le compte, il faut des films. Avec les deux versions de chaque animal, il en faudra dix séries ; chacun ne télécharge que la sienne.
- **Leçon de départ** : les leçons d'avant restent ouvertes mais **ne comptent pas comme réussies** (`_lessons_passed` ouvre les jouets, `currentLesson` choisit la leçon à faire). À étudier : il faudra sans doute une migration.
- Âge minimum : 13 ans, comme le dit déjà `confidentialite.html`. Confirmé par Glady le 26/12/2026.
- La branche est en retard sur `origin/main` (14 commits le 25/12/2026) : fusionner avant de coder.
- La session « Suivi.md du worktree animal-parle » garde `design/animal-parle/` (seconde version, commit 3b9f737 : l'animal demande lui-même son nom, dans la langue apprise). Elle ne touche pas à cette branche.
- « Choisie pour toi, juste après » : la leçon choisie selon la raison peut être loin (leçon 25 quand on commence à la 7). La conception doit dire si elle vient vraiment juste après, sinon changer la phrase.
