# Les animaux grandissent

Demande de Glady, 24/12/2026 : « on le reçoit petit et après ils grandissent, deviennent adultes, sans perdre leur mignonnerie ». Formes validées sur `design/apercu-croissance.html` (dix compagnons), règles validées le même jour.

## But
Voir ses progrès, et ceux de l'autre, dans l'animal lui-même, sans score.

## Règles validées par Glady
- Quatre âges : bébé, petit, ado, adulte. La forme d'avant ce chantier est celle de l'ado.
- Il grandit un peu à chaque leçon ou révision ; adulte après environ 40 sessions parfaites.
- Une petite fête à chaque nouvel âge. L'autre voit aussi l'animal grandir.
- Aucun animal actuel ne rapetisse ; une absence ne fait rien perdre.
- Harmonie : l'adulte grandit de partout un peu, pattes 20 % de plus au maximum, à peine plus fines. Pas de signe distinctif ajouté par âge (essayé, retiré).

## Comment
- **Âge** = un nombre de 0 à 1, calculé dans l'app (`js/croissance.js`) à partir de l'xp que la base connaît déjà (1 par bonne réponse, 10 au plus par session) : 0 → bébé, 50 xp → petit, 170 → ado, 400 → adulte, en ligne droite entre deux.
- **Animaux déjà là** : migration `043_croissance.sql`, une colonne `pets.xp_avant` = leur xp ce jour-là (null pour les nouveaux). Leur âge part de celui qui donne leur taille actuelle et monte en ligne droite jusqu'à 1 à 400 xp (déjà au-delà : adulte). `_pet_json` la renvoie. Tant que la base ne l'a pas (`undefined`), l'app fait comme si `xp_avant` = xp : rien ne rapetisse. Ordre de mise en ligne : l'app, puis la migration juste après (dans l'autre sens, un animal adopté entre les deux rapetisserait).
- **Forme** : le squelette (`js/squelette.js`, `grandir(a)`) donne à chaque os sa taille par `boneInverses` ; peau, fourrure et habits suivent. Aucun nouveau modèle. Les mesures au sol se font à la demande, par tranche d'âge.
- **Partout le même âge** : accueil, agrandi, Espionner, duels, moquerie, cabine, vitrine (on y choisit un bébé).
- **La fête** : l'âge vu en dernier est gardé sur l'appareil (`localStorage.age_<animal>`). À l'accueil, l'animal grandit sous nos yeux de l'âge vu au nouvel âge ; s'il change d'étape, il saute de joie, éclats de papier, carillon, et une phrase (« Biscuit est maintenant ado ! »). Nouvel appareil : pas de fête ; un animal d'avant la croissance est fêté une fois, à son âge du jour (sa forme vient de changer). Une urgence, une farce ou une maladie : elle attend la prochaine ouverture. Mouvements réduits : la phrase seulement.

## Approches
1. **Os agrandis (choisie)** : ni modèle ni téléchargement en plus, passage continu d'un âge à l'autre, habits compris. Limite : pas de vrai changement d'espèce (un cygne à long cou).
2. Un modèle par âge : 30 modèles et 100 habits à refaire ; lourd à télécharger, on s'éloigne des photos.
3. Grossir en bloc (l'existant) : ne se voit presque pas.

Pour les animaux actuels : leur offrir de l'xp aurait changé leur niveau ; un simple plancher de taille les aurait figés plusieurs semaines. D'où le point de départ propre à chacun.

## Hors sujet
Mort ou vieillesse, accessoires par âge, taille des habits, notification à l'autre quand l'animal change d'âge.

## Contrôles
Tests purs (`tests/croissance.test.mjs`), migration dans PGlite, boutons d'âge dans la fenêtre de triche, écrans sous Chromium et WebKit, coût de `grandir` mesuré.
