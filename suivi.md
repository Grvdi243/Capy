# Suivi : « la rencontre », l'animal qui ne parle que la langue qu'on apprend

Écrit le 25/12/2026 au soir, pour continuer dans une nouvelle conversation.

## Où travailler
`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\animal-parle`, branche `animal-parle` (partie de `premiers-pas`), dossier `design/animal-parle/`. `public/models/compagnons` est une jonction : jamais de `rm -rf`. **Rien n'est poussé, rien n'est dans l'app**, aucune conception n'est écrite.

## Ce que Glady demande
Que l'app semble voulue ; de l'émotion dès le premier écran ; s'attacher à son animal en quelques secondes ; avoir envie d'un autre exercice ; y penser hors de l'app ; que ça dure plus d'une semaine.

## Ce qui est décidé
- **L'animal ne parle que la langue apprise, on apprend pour le comprendre.** L'idée inverse (lui apprendre à parler) est écartée : Glady a relevé qu'on ne peut pas enseigner une langue qu'on ne parle pas.
- La démo : « j'ai beaucoup aimé ».
- **La voix « petite » (+4 demi-tons) est choisie.** « Toute petite » et la voix des leçons : refusées, retirées de la page.
- **C'est lui qui demande un nom** ; on l'écrit ; il dit comment il s'appelle ; puis il demande notre prénom en retour.
- Il a trouvé que ça ressemble à Duolingo : la différence doit se sentir. Proposé par Claude, pas contredit : il ne joue jamais au professeur, chaque leçon change ce qu'on comprend de lui, jamais de reproche ni de série perdue.

## Où en est la démo
Page privée : https://claude.ai/artifact/3imuHAvNMGdUT8mGDwcj5Z (identifiant `1607717e-6fd1-4709-a142-238fdb94d408`). **Elle montre encore la première version** (nom demandé par l'app, choix entre trois voix). La seconde est dans les fichiers et dans `paquet/` (hors git), pas envoyée.

Fait dans la seconde version :
- « Dame un nombre » / « Pesa ngai kombo » / « Give me a name » → on écrit dans sa bulle, en haut, hors du clavier → « ¡Me llamo Filou! » → « ¿Cómo te llamas? » → « ¡Hola, Glady! » → la phrase secrète. Le message du lendemain porte le prénom.
- Un prénom tapé n'a pas de voix : il s'allume sur le petit cri du renard.
- Bulles larges tenues dans l'écran ; film en pause derrière l'écran verrouillé et la page de fin.

## Vérifié
- Seconde version jouée en entier, « rien à signaler » : Chromium 402 x 874 (espagnol) et 390 x 664 (lingala, avec fautes et prénoms longs), WebKit 402 x 874 (anglais), seul.
- Voix réécoutées par Scribe : les 9 phrases des noms à 10/10, « Dame un nombre » refaite. Mémoire stable sous WebKit pendant 100 s.
- Relecture du lingala par l'expert : « Kombo na ngai Filou », « Kombo na yo nani ? », « Mbote, Glady ! », « Nazali na nzala, Glady… » justes d'après les leçons relues.

## Pas vérifié
- **WebKit s'est arrêté deux fois vers la fin** (une page plantée, une capture qui n'aboutit pas), chaque fois avec d'autres contrôles en même temps ; seul, il passe. Cause pas prouvée. La pause du film a été ajoutée juste après, et **son contrôle a été interrompu** : cette dernière modification n'a que sa syntaxe vérifiée.
- Le son à l'oreille, la fluidité et le clavier sur un vrai iPhone. Sous WebKit de Windows, le film gardé en mémoire est refusé : la page le lit alors à son adresse.

## À faire
1. Rejouer : `python controle.py <dossier> webkit 402x874 Anglais juste`, puis chromium `calme` (`PYTHONUTF8=1`, environ 95 s chacun).
2. Mettre la page privée à jour avec `paquet/` : même identifiant, lire d'abord la version en ligne (`get_artifact`).
3. Glady l'essaie. À lui demander : « donne-moi un nom » en lingala, est-ce « Pesa ngai kombo », « Kombo na ngai nani ? » ou autre chose ?
4. S'il valide : conception écrite, plan, puis code. À régler : où il parle dans l'app, les notifications, le lien avec les leçons, les neuf autres animaux. Aujourd'hui il parle français (fin de leçon, notifications, urgences) ; un besoin ne doit jamais être raté faute de comprendre.

## Une autre session travaille sur le même sujet
« Onboarding et test de niveau » intègre cette rencontre dans l'inscription (`.worktrees/premiers-pas/design/connaitre`), en copiant le film et les voix du commit `5048245`. Elle rapporte que Glady ne veut pas d'exercice dans la langue juste après le choix de la langue (d'abord faire connaissance), et que l'animal doit accueillir la personne « à la maison » et lui faire visiter. **Je ne lui ai pas répondu.** À lui dire : le film n'a pas changé ; seule la voix `-petit` reste (les `-mini` et `-adulte` sont supprimées, `salut-adulte` s'appelle `salut-moi`) ; nouvelles voix `quelnom`, `monnom`, `tonnom` ; l'échange des noms ci-dessus. Se mettre d'accord sur qui continue avant de coder.

## Fabriquer
Mode d'emploi dans `CLAUDE.md` (`design/animal-parle/`). Après un changement de page : `bash paquet.sh`. Phrases ou voix : `node phrases.mjs <chemin du .env principal>` (ne fabrique que les voix absentes de `voix/source/`), puis `python voix.py`, puis `bash paquet.sh`. Film (seulement s'il change) : serveur sur 5341, ouvert par `localhost` et pas `127.0.0.1`. Les morceaux `film/*.mkv` sont hors git.
