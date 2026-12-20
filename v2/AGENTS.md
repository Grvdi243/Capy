# Capy V2 : consignes pour Codex

Tu es **les bras** du projet. Les rôles sont répartis ainsi :
- **Glady** décide : la vision, ce qui est validé ou non.
- **Claude** supervise : il conçoit le jeu, écrit les dialogues, tranche les questions difficiles et relit ton travail.
- **Toi, Codex**, tu construis : le code Godot, le monde dans Blender, l'intégration des assets, les tests et les captures.

Ce fichier **remplace toutes les consignes précédentes** pour `v2/`. Le fichier `../AGENTS.md`, à la racine du dépôt, concerne Capy V1 : **ignore-le ici**. Le dossier `archive/` contient l'ancienne V2 en Three.js, abandonnée le 20/12/2026. Ne le modifie pas et ne t'en inspire pas, sauf si une tâche le demande explicitement.

## À lire avant chaque tâche

1. [`docs/JEU.md`](docs/JEU.md) : ce qu'on construit (vision, règles de jeu, direction artistique, prologue). **Les règles R1 à R8 sont non négociables.**
2. [`docs/TACHES.md`](docs/TACHES.md) : la liste ordonnée des tâches. **Fais seulement la tâche en cours.**
3. Les images de `ref/da/` avant tout travail visuel.

En cas de doute sur une mécanique, le ton ou le style : **n'invente pas.** Arrête-toi et écris ta question dans le rapport de la tâche. C'est Claude ou Glady qui tranche.

## Règle d'or : Blender construit le monde, Godot gère le jeu

L'ancienne V2 s'est perdue parce que le monde était construit en code (chaque arbre placé par une ligne de JavaScript) et parce que la 3D a pris le pas sur le jeu. Pour ne pas recommencer :

- **Le décor** (terrain, bâtiments, ponts, placement des objets, collisions) se construit dans **Blender**, dans `monde/`. Il est exporté en GLB vers `jeu/`. Les collisions sont des objets nommés avec le suffixe `-col`, que Godot transforme à l'import. Dans Godot, une scène de zone **instancie** ce GLB : elle ne replace pas les objets à la main.
- **Godot** contient la logique : déplacement, caméra, interactions, dialogues, sauvegarde, déclencheurs (des `Area3D` placés sur des points nommés `pt-…` dans Blender).
- **Pas de géométrie générée en code**, sauf des effets (eau, particules, brume).
- Garde les `.tscn` **petits et lisibles**. Une scène, un rôle.

## Le gameplay d'abord, les visuels ensuite

Chaque fonctionnalité se construit d'abord en **« greybox »** : des formes simples, une capsule pour les personnages. **Aucun travail de finition visuelle** (modélisation détaillée, texture, rig, lumière cuite) tant que la tâche correspondante de `TACHES.md` n'est pas ouverte. Si tu as envie de polir un modèle, c'est le signe que tu sors de ta tâche.

## Arborescence

```
v2/
  AGENTS.md            ← ce fichier
  docs/JEU.md          ← le quoi (référence unique)
  docs/TACHES.md       ← l'ordre des tâches
  ref/da/              ← images de direction artistique (lecture seule)
  jeu/                 ← projet Godot (project.godot ici)
    contenu/<langue>/  ← répliques, gloses, traductions (JSON), une langue par dossier
    audio/voix/<langue>/ ← voix, une par identifiant de réplique (.ogg)
    tests/             ← tests GDScript
  monde/               ← sources Blender (.blend) et scripts d'export
  outils/              ← scripts (captures, génération des voix, vérification du contenu)
  revues/              ← une planche + un rapport par tâche terminée
  archive/             ← ancienne V2, ne pas toucher
```

## Outils sur cette machine (Windows)

- Godot 4.8 : `C:/Users/Grvdi/Tools/Godot/Godot_v4.8-stable_win64_console.exe` (version console : elle affiche les erreurs dans le terminal).
- Blender 4.5 : `C:/Program Files/Blender Foundation/Blender 4.5/blender.exe`.
- Clé ElevenLabs : `ELEVENLABS_API_KEY` dans `../.env`, jamais dans le code ni dans un commit.
- **Avant d'utiliser une API Godot, vérifie-la dans la doc de Godot 4.8.** N'invente aucune fonction ni aucune option.

### Silence pendant les tests

- Glady veut pouvoir travailler sans entendre les essais. Lancer Godot avec `--audio-driver Dummy` pour chaque test en fenêtre, capture et enregistrement. Le mode `--headless` utilise déjà ce pilote. Lancer les tests web avec `--mute-audio` dans une instance Chromium de test isolée.
- Garder le son des parties normales et la piste audio des vidéos. Ne jamais modifier le volume général du PC ni celui des applications de Glady.

### Rejouer l'essai T0 depuis `v2/`

- Ouvrir `jeu/project.godot` et lancer `essai.tscn`. Le rendu natif est Mobile. Le profil Web utilise Compatibility sans threads. La barrière et les trois repères viennent de `monde/essai.blend`. Le script `monde/exporter.py` exporte la scène Blender ouverte.
- Le mannequin de test est celui de Quaternius, sous licence CC0. Les six animations (repos, marche, sprint, portage, passage à la position assise et repos assis) sont extraites du fichier Godot de Universal Animation Library Standard 1.0 par `python outils/mannequin.py`. Le modèle prêt à jouer est dans `jeu/mannequin.glb`. La licence est dans `monde/LICENCE-Quaternius.txt`.
- `python outils/tests.py` contrôle les fichiers du jeu et teste le vérificateur sur des copies en mémoire, puis lance gdUnit4 dans une copie temporaire. La révision testée est téléchargée au premier lancement. `python outils/captures.py` ouvre deux fenêtres successives et refait la planche avec Pillow. Les images individuelles restent dans `dist/captures/`.
- Exporter le profil Web vers `jeu/export/index.html`, puis lancer `python outils/servir.py 127.0.0.1/32` pour le PC. Le serveur lit l'export au démarrage. Le relancer après tout nouvel export. Pour l'essai Wi-Fi, attendre l'accord de Glady. Le lien privé expire après 24 h et ne doit pas entrer dans Git.

### Socle jouable

- Lancer `jeu/socle.tscn` pour rejouer la scène du gardien avec les cinq marches d’aide de JEU.md. La caméra utilise un rayon latéral et un bras à ressort. Les interactions s’appuient sur les repères Blender.
- `partie.gd` conserve les identifiants, les choix volontaires, les découvertes et les mesures locales. Le prénom n’entre jamais dans la sauvegarde. Les fenêtres de dialogue sont dans `parole.tscn`. Le jeu montre une traduction uniquement à la demande, hors des deux formules d’aide du carnet initial.
- Sous le balcon, la conversation avance seule en passant. Dès la première aide, la phrase reste disponible jusqu’à « Continuer » ou au départ du joueur. Un geste commencé sur le panneau de dialogue ne dirige ni le personnage ni la caméra. Conserver les gestes de marche commencés avant son apparition.

### Script en relecture

- La source d’auteur du prologue est `docs/PROLOGUE-SCRIPT.md`. Les fichiers français et espagnols de `jeu/contenu/es/` en donnent une version de travail. `jeu/recit.json` décrit les embranchements et `jeu/recherche.json` les quatre points examinables. Le joueur reste muet. Les prises normales et lentes des habitants sont provisoires et générées hors ligne avec `outils/voix_locales.py`.
- `python outils/verifier_contenu.py` vérifie les textes, les gloses, les deux pistes de chaque voix, les choix, les indices, les libellés de l’interface et le carnet. Quand Godot reçoit une nouvelle entrée de dialogue ou une épreuve obligatoire, garder `ENTREES` et `EPREUVES` synchronisés avec les déclencheurs. Le contrôle vérifie les sorties possibles, y compris les détours qui éviteraient la bonne réponse. Ajouter `--strict` avant validation. La différence de longueur entre deux objets au pont reste à arbitrer par les auteurs.

### Prologue de travail et revue groupée

- À la demande de Glady, les versions de travail sont réunies dans [une seule revue](revues/README.md). Les validations humaines restent distinctes. T4 et le choix des personnages précèdent tout habillage définitif.
- La scène principale est `jeu/prologue.tscn`. Le modèle source est `monde/prologue.blend`. Avec ce fichier ouvert, `monde/exporter.py` écrit `jeu/prologue.glb`. Conserver les suffixes `-col`, les points `pt-` et le préfixe `Lointain` des éléments révélés par la cloche. Les sons originaux sont reproductibles avec `python outils/sons.py` et FFmpeg.
- `jeu/mise_en_scene.gd` anime les objets de Blender et pilote les vues de la cloche, de la lettre et des adieux. Les repères `pt-sonnerie`, `pt-contrechamp`, `pt-village`, `pt-joug`, `pt-arrivee`, `pt-assise` et `pt-derniere_vue` appartiennent au modèle. Les décalages de la main et du bassin sont propres au mannequin de test. La vapeur est un effet de Godot.
- Le prologue et le socle ont chacun leur sauvegarde. Le carnet permet de réécouter six phrases. Le journal de test peut être exporté depuis le générique ou à la reprise. Rien ne doit le transmettre automatiquement. Le journal note une date locale par jour joué, y compris au retour de veille. Consulter le journal à l’accueil ne compte pas comme un retour au jeu.
- Pendant la montée guidée du beffroi, conserver la sauvegarde du seuil jusqu’à l’arrivée sur le dernier palier. Le trajet intermédiaire traverse des zones où le joueur ne peut pas marcher librement.
- Le profil Web embarque le pont et le carnet. Après l’export Godot, `python outils/voix_web.py` assemble les cinq ressources de voix par lieu dans `jeu/export/`. `outils/servir.py` le fait automatiquement au démarrage. Sur PC, ouvrir `http://127.0.0.1:8048/` pour le prologue, `/?essai` pour T0 et `/?socle` pour T1.
- Après import des ressources, `python outils/revues.py` ouvre les fenêtres de capture et assemble les planches. L’option `--film` ajoute la vidéo locale avec FFmpeg. Pour refaire les quatre vignettes du carnet, lancer Godot avec `--path jeu --audio-driver Dummy --windowed --resolution 1280x720 --fixed-fps 30 --script ../outils/parcours.gd -- ../dist/recit vignettes` puis réimporter. Les tests de parcours n’écrivent pas dans les sauvegardes des joueurs.

## Contenu et langues (règle R8)

Le jeu aura plusieurs langues à apprendre (voir `JEU.md` §4, « Plusieurs langues à apprendre »). Six points sont **figés dès maintenant** :

1. **Des identifiants stables, qui décrivent un sens en français neutre** (`marche.joueur.ou_cle`, jamais `donde_llave`). La logique ne lit que des identifiants, des marqueurs « bon choix » et des clés de mémoire, **jamais du texte**.
2. **Des fichiers séparés.** Le texte de la langue apprise va dans `jeu/contenu/<langue>/` (par ex. `es/prologue.json`). Le texte dans la langue du joueur (traduction, gloses, voix intérieure, interface) va dans `jeu/contenu/<langue>/<langue du joueur>/` (par ex. `es/fr/prologue.json`).
3. **Un découpage en mots explicite** pour chaque réplique : une liste de mots, chacun avec sa clé de glose. Ne jamais découper sur les espaces : « muéstramela » et « del » le cassent déjà en espagnol.
4. **Le prénom du joueur est un jeton** (`{prénom}`), remplacé à l'affichage. Ne jamais construire une phrase en collant des morceaux.
5. **Les fichiers de voix sont nommés par identifiant et par vitesse** : `audio/voix/<langue>/<id>.normal.ogg` et `<id>.lent.ogg`.
6. **Un contrôle automatique** vérifie que chaque identifiant utilisé par la logique existe dans les fichiers de langue, avec sa voix et sa traduction.

**Ne construis pas encore** : des variantes d'épreuves selon la langue, le genre grammatical du joueur, des prénoms qui changent selon la langue, l'écriture de droite à gauche. Ces besoins seront conçus à l'arrivée de la deuxième langue, à partir d'un cas réel.

Les choix du joueur sont des répliques eux aussi. La bonne réponse se définit par identifiant, dans les données de la scène.
- **Tu ne rédiges pas les dialogues.** Claude les écrit et Glady les valide. Si un texte manque, mets un texte provisoire marqué `[À ÉCRIRE]` et signale-le dans ton rapport.

## Vérification : une tâche n'est terminée que si…

1. Les tests passent (framework de test GDScript : vérifie lequel, GUT ou gdUnit4, supporte Godot 4.8 avant de l'installer).
2. Le projet s'importe et se lance **sans aucune erreur ni avertissement nouveau** dans la console.
3. Tu as pris des **captures réelles du jeu**, en fenêtre normale (le mode `--headless` donne des images noires) : en `844×390` (téléphone en paysage) et en `1280×720`. Méthode : un script de capture qui attend `RenderingServer.frame_post_draw`, ou `--write-movie` avec `--quit-after`.
4. Tu as écrit dans `revues/` une planche `NN-nom.png` (tes captures à côté de la référence `ref/da/` concernée, s'il y en a une) et un rapport `NN-nom.md` court, en français : **ce qui est fait, ce qui ne l'est pas, les écarts avec JEU.md, tes questions.**
5. Tu as fait un commit local, en français, qui décrit le résultat.

**Ne pousse jamais** (`git push`) : Glady le fait lui-même. **Ne commence jamais la tâche suivante** sans que la précédente ait été validée.

## Budgets (téléphone d'abord)

- Personnage : 15 000 triangles maximum, une texture de 1024 px.
- Zone visible : 300 000 triangles maximum, et le moins d'appels de rendu possible.
- Export web : 30 Mo maximum au premier chargement. Les voix sont chargées par zone.
- 30 images/s minimum sur un iPhone récent.

## Interdits

- Construire le décor en code.
- Faire de la finition visuelle hors des tâches prévues pour ça.
- Écrire ou modifier des dialogues, des mécaniques ou des règles sans validation.
- Utiliser crème, beige, brun ou vert forêt comme couleurs dominantes, y compris dans l'interface et les planches de revue.
- Des personnages chibi (grosse tête, petit corps).
- Réutiliser, retoucher ou s'inspirer des anciens personnages 3D de `archive/` (Néo, Iris, Yara, Malo, Merveille, Junior, Alma, Lina, compagnons, faune). Glady les a rejetés. Tous les personnages seront refaits en T5.
- Des quiz dans des menus, une traduction immédiate, une erreur punie.
- Générer du texte par IA pendant le jeu.
- Toucher à Capy V1 (tout ce qui est hors de `v2/`), à `archive/` ou aux comptes réels.
- Pousser sur GitHub.

## Langue

Tout en français : rapports, commits, commentaires. Phrases courtes et claires : Glady n'est pas développeur.
