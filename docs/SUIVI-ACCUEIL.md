# Reprise : le nouvel accueil et la boutique de Capy

Pour le Claude qui continue avec Glady. État au 24/12/2026, tard le soir. Lis ce fichier en entier, puis `CLAUDE.md` (surtout « L'accueil La pièce entière »).

## En bref
Glady a choisi un nouvel accueil, « La pièce entière » : l'animal dans sa pièce remplit l'écran, et tout est posé dessus. Il est **construit et contrôlé, mais pas en ligne**, avec la nouvelle palette (Falaise) et la boutique rangée en trois rayons.

- **Dossier** : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\accueil`
- **Branche** : `accueil-propositions`, `origin/main` (jusqu'à `87e7c14`) y est **déjà fusionné** et tout est recontrôlé. Rien n'est poussé, aucune migration à appliquer.
- **On attend deux choses de Glady** : son essai de 10 minutes sur l'iPhone, puis son oui explicite pour mettre en ligne. La question lui a été posée deux fois ; il a répondu par des changements à faire, **jamais par un oui**.

## De quoi il va sûrement parler
1. **D'autres retouches** sur l'accueil ou la boutique, après essai.
2. **La mise en ligne** (« c'est bon », « on met en ligne »). Voir plus bas.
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
- **Thème Argile retiré** (« super moche »), remplacé par **Corail**, dans les couleurs de Falaise. Après avoir essayé l'accueil, il en a dit « c'est parfait, c'est magnifique » : ce n'est pas encore un oui pour mettre en ligne.
- Le Carnet n'apparaît sur l'accueil qu'après une première leçon essayée : sur une partie de test neuve, il le cherche.
- **Rien de genré** : « le papillon », « des icônes qui font trop féminin ». Fait : tee-shirt au lieu du nœud (Tenues), fauteuil uni bleu, patte au lieu des cœurs (sceau de la lettre, Adopter), étoile pleine au lieu des scintillements, Farces et « Épique » en bleu, jauge Amour corail. **À confirmer avec lui** : les papillons qui volent (prairie, lagune ; l'animal les chasse) et les objets à fleurs du renard vanille (robe, couronne, papillon sur tige) sont restés.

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

Derniers résultats, après la fusion : 468 tests bons, construction bonne ; accueil (petit, grand, moteur de Safari pour fièvre, farce, urgence et seul), tous les gestes, `notes_check` (et `--anciens`) et `habitudes_check` (deux parties) bons. Plusieurs serveurs à la fois : ajouter `--bypass-lock`, sinon Vite refuse.

## Mettre en ligne (seulement après son oui)
1. `git fetch`. Si `origin/main` a encore avancé (`git log HEAD..origin/main`) : fusionner et refaire les contrôles, plus `tools/notes_check.py` et `tools/habitudes_check.py`.
2. Pousser sur `main` met l'app en ligne (GitHub Actions). La palette part avec l'accueil.
3. **Ensuite seulement** : faire coller à Glady les emails refaits (`supabase/emails/`, le nom du modèle et le sujet sont en tête de chaque fichier) ; leurs images arrivent avec l'app. L'email « nouvelle version » (`tools/envoyer_email.py`) annonce ce nouvel accueil : test chez Glady d'abord, envoi à tous seulement avec son accord.

La fusion des notes sur 15 est faite. Une leçon réussie en refaisant ses erreurs calme maintenant la carte du jour (`passentLaBarre` de `js/notes.js`).

## Reste, moins pressé
- Le carnet de marque a encore les anciennes couleurs (et le thème Argile).
- La maquette publiée (https://claude.ai/artifact/XLnmuXWhMLiyTB2J2cgwrK) montre encore la boîte aux lettres, le bouclier et Aménager. Celle du dossier est à jour.

## Attention
- `node_modules` et `public/models/compagnons` de ce dossier sont des **liens vers le dossier principal**. Supprimer le dossier de travail sans retirer d'abord ces liens pourrait effacer les originaux, et les modèles ne sont pas dans git.
- D'autres sessions de Claude poussent sur `main` : toujours refaire `git fetch` avant de fusionner.
