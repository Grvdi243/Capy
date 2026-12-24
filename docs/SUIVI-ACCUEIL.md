# Suivi : le nouvel accueil « La pièce entière »

Arrêté le 24/12/2026 au milieu de l'étape 4, à la demande de Glady, pour qu'un autre Claude continue.
**L'app ne compile pas dans cet état** : `Home.tsx` est réécrit, mais ses styles, ses textes et quelques branchements manquent (liste plus bas).

- **Dossier** : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\accueil`
- **Branche** : `accueil-propositions` (locale, rien n'est poussé)
- **Conception** : `docs/superpowers/specs/2026-12-24-piece-entiere-design.md`
- **Plan** : `docs/superpowers/plans/2026-12-24-piece-entiere.md`

## Ce que Glady a demandé
1. Cinq propositions d'accueil, avec les fiches de `psycology of Application/`. Fait.
2. Il a choisi **La pièce entière**, et fait retirer le message « Mango va bien » : « je trouve qu'il est inutile […] on le voit avec les jauges ».
3. Il a choisi la palette des maquettes, **Falaise** : « très très bien. On va remplacer la palette actuelle par ça ».
4. Il a validé la construction dans l'app : « les mêmes écrans que sur la maquette […] les mêmes boutons, les mêmes styles, même style design, tout pareil ».

La maquette est donc la référence : `design/accueil/index.html` (neuf situations), `accueils.js` (fonction `piece`), `style.css` (tailles et couleurs exactes). Glady n'a pas donné d'accord pour pousser ni mettre en ligne.

## Fait
| Commit | Contenu |
|---|---|
| `7c64d9a` à `3df31e7` | Les cinq maquettes et le mode plein écran sur téléphone |
| `81ccf85` | Maquette retenue, sans message, et la conception |
| `78783e6` | **Palette Falaise dans toute l'app**, sans contour noir ni ombre décalée. Contrôlée à l'écran : onze écrans en Falaise, trois en Rose et en Argile. Construction et tests bons |
| `62082c2` | Fusion de `origin/main` (leçons, migration 045) |
| le commit de ce fichier | Étapes 1 et 2, et le début de l'étape 4 |

**Étape 1, les marges** (`js/marges.js`, testé). L'écran dit à la scène combien de pixels il couvre en haut et en bas. Branché dans `animals.js` (`setMarges`, option `marges`, `decalage`, `enVue`), `visiteurs.js`, `lettres.js`, `rig.js` (`petInFrame`) et `PetStage.tsx` (prop `marges`). Sans marges, les anciennes valeurs sont gardées (Espionner).
**Étape 2, le bandeau unique** (`js/bandeau.js`, testé) : urgence > fièvre > farce > défi > a grandi > caresse. Malade sans trousse, la farce passe devant.

Tests : 439 bons sur 439. Ils ne couvrent que les calculs : **la scène avec les marges n'a jamais été vue dans un navigateur**.

## Reste à faire
### Étape 3 : la leçon du jour est faite
`LessonCard` appelle `lessonToday()`, qui n'existe pas : l'id de la leçon réussie aujourd'hui, ou null. Prévu : le noter sur l'appareil (compte, langue, id, heure) dans `context.tsx`, au retour `progres` de `renvoyer`, quand la note vaut au moins 8/10 ; relire avec `sameDay` de `js/course.js` ; l'exposer dans `AppValue` à côté de `reviewedToday`.

### Étape 4 : finir l'écran
- **`Home.module.css`** : écrire les classes `piece`, `amenage`, `scene`, `titreAmenage`, `vide`, `bas`, `cotes`, `cote`, `objet`, `large`, `tete`, `rondIcone`, `plus`, `jauges`, `bandeau`, `bandeauDessin`, `bandeauBtn`, `socle`, `calme`, `encore`, `carnet`. Valeurs dans `design/accueil/style.css`. Retirer ce qui ne sert plus (`home`, `myStage`, `bigStage`, tuiles) ; `SpyScreen` garde `top`, `bubble`, `bottom`, `spyStage`, `rec`.
- **Toucher** : la scène est en position absolue derrière la colonne. Les blocs posés dessus laissent passer le doigt (`pointer-events: none`), leurs boutons non.
- **`Outils.tsx` et son CSS** : ajouter le ton `blanc` (fond `--card`, pastille `--sun`) et la prop `point` (`'enligne'` vert, `'alerte'` framboise).
- **`TopBar`** (`ui.tsx`) : accepter des `children`, placés avant les pièces ; enlever `pet` de `from`.
- **`i18n.ts`, en français et en espagnol** : `inviteShort` (Inviter), `see` (Voir), `messTitle(nom)` (« Mango panique ! »), `messFrom(prénom)` (« Une farce d'Inès », avec d' ou de), `messStop` (Arrêter), `stakeOf(jeu, n)` (« La Bombe, 10 pièces »), `kitLeft(n)` (« Il te reste une trousse »), `noKitShort`, `lessonDoneN(n)` (« Leçon 4 réussie »), `enoughToday` (« C'est bon pour aujourd'hui »), `oneMore` (Encore une), `toReview(n)` (« 3 à revoir »).
- **`js/animals.js`** : `createAnimal` a un commentaire de types (vers la ligne 180) ; y ajouter `marges`, sinon TypeScript refuse `PetStage.tsx`.
- **Nom de l'animal** : le crayon était dans la bulle retirée. Le mettre dans `SideMenu.tsx`, à côté du nom ; la fiche `NamePetSheet` s'ouvre depuis `TopBar`, comme `LeaveSheet`.

### Étape 5 : retirer la vue `pet`
`App.tsx` importe encore `PetScreen`, supprimé. Enlever `pet` de `View` et du `from` de la boutique (`context.tsx`), de `js/nav.js` et de `tests/nav.test.mjs`. En fin de leçon (`Lesson.tsx`), « Nourrir X » ouvrait `pet` : il doit mener à l'accueil, sans faire doublon avec « Accueil ». Adapter `tools/android_check.py` et `tools/defilement_check.py`, qui cherchent « Agrandir ».

### Étape 6 : contrôler et documenter
- Les neuf situations, sur grand et petit iPhone (390×844, 375×667), texte à 130 %, téléphone couché, ordinateur, Chrome et WebKit. En écran couché, la leçon va à côté de la scène.
- **À essayer pour de vrai** : soigner avec le flacon, régler les trois urgences, ouvrir une lettre posée au sol, Aménager, Appeler, un coup de folie, et le bandeau qui arrive (la vue doit glisser en douceur).
- Mettre à jour `CLAUDE.md` (accueil, vue `pet`, bulle, menu) et `FUTUR_FEATURES.md`.
- La scène plein écran affiche environ 2,3 fois plus de points : la conception prévoit un essai de 10 min sur l'iPhone de Glady avant la mise en ligne.

## À savoir
- `origin/main` a encore avancé d'au moins un commit (`973deba`, choix de l'animal) : à fusionner.
- `node_modules` et `public/models/compagnons` de ce dossier sont des **liens vers le dossier principal**. Supprimer le dossier de travail sans retirer d'abord ces liens pourrait effacer les originaux ; les modèles ne sont pas dans git.
- Un défi doit rester visible même derrière un autre bandeau : le bouton Duels devient framboise et sautille (déjà écrit dans `Home.tsx`).
- `marges` se mesure sur les blocs `data-bord="haut"`, `"bas"` et `"cotes"`, enfants directs de l'écran.
- L'email de mot de passe oublié et le carnet de marque ont encore les anciennes couleurs.

## Commandes (depuis le dossier de travail)
```
npx vite --config design/accueil/essai.config.mjs        # vraie app, partie de test : http://127.0.0.1:5290/Capy/ (et par le Wi-Fi)
python design/accueil/ecrans.py <dossier> [thème] [écran…]   # photos des vrais écrans, serveur ci-dessus lancé
python design/accueil/controle_plein.py <dossier>            # contrôle de la maquette, sans serveur
python -m http.server 5295 --bind 192.168.129.2 --directory design/accueil   # la maquette sur l'iPhone
npx tsc -b ; npx oxlint src ; npm test ; node tools/check_lessons.mjs ; npm run build
```
`ecrans.py` cherche encore le bouton « Agrandir » : à adapter. Le serveur de l'app est arrêté. Celui de la maquette tourne tant que cette session est ouverte. La maquette est aussi sur https://claude.ai/artifact/XLnmuXWhMLiyTB2J2cgwrK (page privée de Glady).
