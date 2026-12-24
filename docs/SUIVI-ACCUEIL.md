# Reprise : le nouvel accueil et la boutique de Capy

Pour le Claude qui continue avec Glady. État au 24/12/2026, au soir. Lis ce fichier en entier, puis `CLAUDE.md` (surtout « L'accueil La pièce entière »).

## En bref
Glady a choisi un nouvel accueil, « La pièce entière » : l'animal dans sa pièce remplit l'écran, et tout est posé dessus. Il est **construit et contrôlé, mais pas en ligne**, avec la nouvelle palette (Falaise) et la boutique rangée en trois rayons.

- **Dossier** : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\accueil`
- **Branche** : `accueil-propositions`, 11 commits d'avance sur `origin/main` avant celui de ce fichier. Rien n'est poussé, aucune migration.
- **On attend deux choses de Glady** : son essai de 10 minutes sur l'iPhone, puis son oui explicite pour mettre en ligne. La question lui a été posée deux fois ; il a répondu par des changements à faire, **jamais par un oui**.

## De quoi il va sûrement parler
1. **D'autres retouches** sur l'accueil ou la boutique, après essai.
2. **La mise en ligne** (« c'est bon », « on met en ligne »). Voir plus bas : il faut d'abord fusionner `main`.
3. **L'iPhone** : il chauffe, ça saccade, l'app se recharge. La scène affiche environ 2,3 fois plus de points qu'avant, et ce n'est **pas mesuré sur un vrai téléphone**.

Ses mots, et ce qu'ils désignent :

| Il dit | C'est |
|---|---|
| la maquette | `design/accueil/index.html`, la référence : « les mêmes écrans, les mêmes boutons, tout pareil » |
| le bandeau | le message au-dessus de la leçon (fièvre, farce, défi, urgence) |
| les jauges | Ventre, Amour, Santé |
| les farces | jamais « bazar », qui n'est que le nom dans le code |

## Ce qu'il a décidé (ne pas y revenir)
- Pas de message d'humeur (« Mango va bien ») : les jauges suffisent.
- Palette **Falaise**, sans contour noir ni ombre décalée.
- **Boîte aux lettres retirée** : « ça sert à rien ». Une lettre arrive en avion, se lit, puis disparaît.
- **Bouclier retiré du haut** : il n'est « pas très fan ». La protection marche toujours, elle n'est plus affichée.
- **Aménager** n'est plus sur l'accueil, il est dans la boutique : seul en bas à gauche, ce n'était « pas très pratique ».
- Boutique : les six onglets n'étaient pas pratiques non plus.

En résumé, il veut un accueil dégagé. Ne rien y ajouter sans qu'il le demande.

## Ce que Claude a choisi, et que Glady n'a pas commenté
- Les trois rayons de la boutique et leurs noms : **Repas et soins**, **Maison** (Aménager en tête), **Tenues**.
- Dans la boutique, une flèche de retour remplace le menu.
- « Terminé » dans Aménager ramène à l'accueil, pas à la boutique.
- Fin de leçon : plus de bouton « Nourrir », il aurait fait la même chose que « Terminer ».
- Le nom de l'animal se change dans le menu.
- « C'est bon pour aujourd'hui » est retenu par téléphone : une leçon faite sur un autre appareil ne calme pas la carte.

## Lui montrer l'app
Le lien est coupé quand la session d'avant se ferme. Depuis le dossier de travail :
```
npx vite --config design/accueil/essai.config.mjs
```
Puis http://192.168.129.2:5290/Capy/ sur l'iPhone (même Wi-Fi ; vérifier l'adresse avec `ipconfig`) ou http://127.0.0.1:5290/Capy/ sur l'ordinateur. C'est une partie de test, sans lien avec les vrais comptes. **Relancer ce serveur après chaque modification** : il ne les voit pas tout seul.

## Contrôler
```
python tools/accueil_check.py --ecran petit --captures <dossier>    # les neuf situations (grand, petit, android, couche, ordi… ; --texte 130 ; --moteur webkit)
python tools/accueil_gestes.py --captures <dossier>                 # les vrais gestes : soin, urgences, lettre, Aménager, Appeler…
npx tsc -b ; npx oxlint src ; npm test ; node tools/check_lessons.mjs ; npm run build
```
**Regarder aussi les captures** : une caméra partie dans le plafond passait tous les contrôles. Pour aller plus vite, lancer deux ou trois serveurs (`--port 5291`, `5292`) et répartir les contrôles : deux contrôles sur le même serveur se gênent, car ils partagent la partie de test.

Derniers résultats, sur `a04ac7f` : 441 tests bons, construction bonne, accueil et boutique contrôlés sur petit et grand téléphone.

## Mettre en ligne (seulement après son oui)
`origin/main` a pris trois commits d'avance (jusqu'à `87e7c14`) : les **notes des leçons sur 15**, faites dans une autre session. Leurs migrations 042 et 046 sont déjà en ligne.

1. `git fetch`, puis fusionner `origin/main`. Fusion simulée, conflits dans quatre fichiers :
   - `src/screens/Home.tsx` : garder **notre** version, avec deux reprises de `main` dans `LessonCard`. `bilan(…).due` devient `aRevoir(me.learning, known, memory)`, et la ligne Carnet s'affiche aussi dès qu'une leçon a été essayée (`known.length > 0 || Object.keys(notes).length > 0`).
   - `src/app/context.tsx` : garder les deux côtés (`lessonToday` chez nous ; `notes`, `noteSeance`, `noteReponse` chez eux).
   - `src/screens/Lesson.tsx` : prendre `main`, mais sans le bouton « Nourrir » de l'écran de fin : la vue `pet` n'existe plus.
   - `CLAUDE.md` : garder les deux.
2. **À trancher après la fusion** : une leçon peut maintenant se réussir en refaisant ses erreurs, sans passer par `noteLecon` (`src/lib/resultats.ts`). La carte ne se calmerait pas ce jour-là. Vérifier, et corriger au besoin.
3. Refaire tous les contrôles, plus ceux de `main` : `tools/notes_check.py` et `tools/habitudes_check.py`.
4. Pousser sur `main` met l'app en ligne (GitHub Actions). La palette part avec l'accueil.

## Reste, moins pressé
- L'email de mot de passe oublié et le carnet de marque ont encore les anciennes couleurs.
- La maquette publiée (https://claude.ai/artifact/XLnmuXWhMLiyTB2J2cgwrK) montre encore la boîte aux lettres, le bouclier et Aménager. Celle du dossier est à jour.

## Attention
- `node_modules` et `public/models/compagnons` de ce dossier sont des **liens vers le dossier principal**. Supprimer le dossier de travail sans retirer d'abord ces liens pourrait effacer les originaux, et les modèles ne sont pas dans git.
- D'autres sessions de Claude poussent sur `main` : toujours refaire `git fetch` avant de fusionner.
