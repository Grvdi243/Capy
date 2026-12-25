# Suivi : « la rencontre », l'animal qui ne parle que la langue qu'on apprend

Mis à jour le 26/12/2026, pour continuer dans une nouvelle conversation. (Ce fichier était `suivi.md` ; ce nom sert à un autre chantier.)

## Où travailler
`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\animal-parle`, branche `animal-parle` (partie de `premiers-pas`), dossier `design/animal-parle/`. `public/models/compagnons` est une jonction : jamais de `rm -rf`. **Rien n'est poussé, rien n'est dans l'app**, aucune conception n'est écrite.

## Ce que Glady demande
Que l'app semble voulue ; de l'émotion dès le premier écran ; s'attacher à son animal en quelques secondes ; avoir envie d'un autre exercice ; y penser hors de l'app ; que ça dure plus d'une semaine.

## Ce qui est décidé
- **L'animal ne parle que la langue apprise, on apprend pour le comprendre.** L'idée inverse (lui apprendre à parler) est écartée : Glady a relevé qu'on ne peut pas enseigner une langue qu'on ne parle pas.
- La démo : « j'ai beaucoup aimé ».
- La seconde version : « c'est parfait » (25/12/2026), **sauf la voix** : la « petite » (+4 demi-tons) « sonne trop robotique ». Il veut une voix propre, qui sonne enfant. Puis, après avoir entendu les trois voix d'enfant : « pitcher légèrement ». Deux crans, +1 et +2 demi-tons, en lisant un peu plus vite, **jamais ralenti ensuite** (ce recollage faisait le robot).
- **C'est lui qui demande un nom** ; on l'écrit ; il dit comment il s'appelle ; puis il demande notre prénom en retour.
- Il a trouvé que ça ressemble à Duolingo : la différence doit se sentir. Proposé par Claude, pas contredit : il ne joue jamais au professeur, chaque leçon change ce qu'on comprend de lui, jamais de reproche ni de série perdue.

## Où en est la démo
Page privée : https://claude.ai/artifact/3imuHAvNMGdUT8mGDwcj5Z (identifiant `1607717e-6fd1-4709-a142-238fdb94d408`). Elle montre la seconde version avec les voix choisies depuis le 25/12/2026 au soir.

**Voix choisies par Glady** : Teddy en espagnol, Leo en lingala et en anglais, toutes au cran « Plus aiguë » (+2 demi-tons, `CHOIX` et `DEMI_TONS` de `voix.py`). Page qui a servi à comparer : https://claude.ai/artifact/HvWWS1hu122kWWWLL2PmCT (identifiant `890ad2ae-5a0e-4542-8a1a-a0ea684d6668`).

Fait dans la seconde version :
- « Dame un nombre » / « Pesa ngai kombo » / « Give me a name » → on écrit dans sa bulle, en haut, hors du clavier → « ¡Me llamo Filou! » → « ¿Cómo te llamas? » → « ¡Hola, Glady! » → la phrase secrète. Le message du lendemain porte le prénom.
- Un prénom tapé n'a pas de voix : il s'allume sur le petit cri du renard.
- Bulles larges tenues dans l'écran ; film en pause derrière l'écran verrouillé et la page de fin.

## Vérifié
- Seconde version jouée en entier, « rien à signaler » : Chromium 402 x 874 (espagnol) et 390 x 664 (lingala, avec fautes et prénoms longs), WebKit 402 x 874 (anglais), seul.
- Voix réécoutées par Scribe : les 9 phrases des noms à 10/10, « Dame un nombre » refaite. Mémoire stable sous WebKit pendant 100 s.
- Relecture du lingala par l'expert : « Kombo na ngai Filou », « Kombo na yo nani ? », « Mbote, Glady ! », « Nazali na nzala, Glady… » justes d'après les leçons relues.
- Après la pause du film ajoutée à la fin : WebKit 402 x 874 (anglais, juste) et Chromium 402 x 874 (anglais, calme) joués en entier, « rien à signaler ». WebKit s'était arrêté deux fois avant, avec d'autres contrôles en même temps ; pas revu depuis, cause pas prouvée.

- Avec les voix choisies : Chromium 402 x 874 (espagnol, juste) et 390 x 664 (anglais, fautes), WebKit 390 x 664 (lingala, juste), « rien à signaler ». « I'm full » de Leo refait une fois après ces contrôles (seul ce son change), bien reconnu.

## Pas vérifié
- Le son à l'oreille, la fluidité et le clavier sur un vrai iPhone. Sous WebKit de Windows, le film gardé en mémoire est refusé : la page le lit alors à son adresse.

## Validé par Glady (26/12/2026)
« C'est parfait comme ça. Tout est bien dit, tout est bien prononcé, les voix sont belles. »
- **Sa langue** (dit dans l'autre session, 25/12) : à l'inscription, « La conversation », il parle français ; une fois à la maison, seulement la langue apprise.
- **Le placement** (sa demande) : rien ne déborde de l'écran, rien n'est trop petit ni perdu dans le vide. À vérifier pour chaque bulle : petit et grand iPhone, Safari avec ses barres, texte agrandi, phrase la plus longue des trois langues.

## À faire
1. Glady choisit comment l'amener dans l'app (proposé le 26/12 : la maison d'abord, puis les notifications, puis les leçons).
2. Conception écrite dans `docs/superpowers/specs/`, relue par `devils-advocate`, son accord, plan, puis code. Partir d'`origin/main` à jour (le chemin des leçons et les voisins y sont).

Constats pour la conception :
- Presque tout ce qu'il a à dire existe déjà dans les leçons relues : faim, soif, sommeil, malade, « viens ici », « aide-moi », « je t'aime ». Sans phrase exacte : le câlin, la pluie, les guêpes.
- Glady avait retiré la bulle d'humeur de l'accueil (24/12, « inutile », les jauges la disent) : une bulle n'y revient que s'il parle, puis s'en va.
- Aujourd'hui il parle français dans les notifications (`supabase/functions/notify/messages.js`) et à la fin des leçons.
- Un besoin ne doit jamais être raté faute de comprendre : un toucher donne le sens, les jauges restent en français.
- Restent à régler : les neuf autres animaux (voix), et le partage avec l'inscription.

## Une autre session travaille sur le même sujet
« Onboarding et test de niveau » reprend cette rencontre dans l'inscription (`.worktrees/premiers-pas/design/connaitre`, son `suivi.md`), avec le film et les voix du commit `5048245`. Cette session s'est fermée ; le message (voix, noms, question ci-dessus) est parti le 25/12/2026 à celle qui semble la suivre, « Maquettes de l'inscription », pas encore lu ni répondu. Répartition proposée : elle `design/connaitre/`, ici `design/animal-parle/`, rien dans l'app avant le choix de Glady.

## Fabriquer
Mode d'emploi dans `CLAUDE.md` (`design/animal-parle/`). Après un changement de page : `bash paquet.sh`. Phrases ou voix : `node phrases.mjs <chemin du .env principal>` (ne fabrique que les voix absentes de `voix/source/`), puis `node voix.mjs <.env principal>`, `python voix.py`, `bash paquet.sh`. Page pour comparer les voix : `python ecoute.py` → `paquet-voix/`. Film (seulement s'il change) : serveur sur 5341, ouvert par `localhost` et pas `127.0.0.1`. Les morceaux `film/*.mkv` sont hors git.
