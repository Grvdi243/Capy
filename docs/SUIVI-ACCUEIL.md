# Reprise : le nouvel accueil, la boutique, les thèmes et les emails de Capy

Pour le Claude qui continue avec Glady. État au 24/12/2026, 21 h 50. Lis ce fichier en entier, puis `CLAUDE.md`.
(`suivi.md`, à la racine, est celui d'un autre chantier : le coach et le carnet.)

- **Dossier** : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\accueil`, branche `accueil-propositions`. Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler.
- **Rien n'est poussé.** `origin/main` (jusqu'à `8e8730d` : coach, carnet allégé, enchaînements) est fusionné dans la branche.
- Glady a arrêté la conversation parce que le contexte devenait long, au milieu d'une correction (voir « En cours »).

## L'accord de Glady pour pousser
Après avoir vu l'accueil (« c'est parfait, c'est magnifique »), le thème Corail et les emails, à la question « est-ce que je mets l'app en ligne ? », il a répondu : **« Y'a eu quelques changements dans le dossier, prends les [en] compte et tu pourras pousser »**. Les changements sont pris en compte. L'accord porte sur ce contenu : nouvel accueil, boutique, trois thèmes, images des emails.

## En cours : la lettre qui se pose derrière un bouton
**Le défaut (vrai, vu sur petit iPhone 375 × 667, environ 1 fois sur 3)** : l'avion se pose à une place libre, puis la caméra suit l'animal ; à l'écran, l'avion glisse derrière « Nourrir » ou « Ami », et on ne peut plus le toucher.

**La correction, écrite mais pas validée** (dernier commit, marqué EN COURS) : `largeurLibre` dans `js/marges.js`, utilisée par `js/lettres.js` dans `placeLibre` (où il se pose) et dans `tick` (le courant d'air qui ramène l'avion au sol). Un test est ajouté dans `tests/marges.test.mjs`.

**Premier essai à l'écran, interrompu** : sur quatre serveurs lancés ensemble, un a réussi deux fois de suite, un n'a rien rendu, deux ont échoué avec l'avion à x = 156 et x = 243, y = 437. Ce n'est plus sous les boutons (ils commencent vers x = 300), mais à la hauteur du message « Une lettre de X ! Touche l'avion. » (vers y = 413 à 485 sur une capture d'avant). Piste la plus probable, pas vérifiée : ce message recouvre l'avion pendant ses 4 secondes. À regarder : le doigt traverse-t-il le message (`Toast`) ? Sinon, le laisser passer ou poser l'avion ailleurs.

`ou("avion")` rend toujours un objet de plus, très bas hors de l'écran (y vers 2 000) : c'est le modèle préparé d'avance, à ignorer.

Pour vérifier : `python tools/accueil_gestes.py --gestes lettre --port …`, plusieurs fois, en regardant la place finale une fois l'avion posé. Ce défaut n'empêche pas l'app de marcher (glisser la pièce du doigt découvre l'avion).

## Ce qui est fait dans la branche
- **Accueil « La pièce entière »** et **boutique en trois rayons** (Repas et soins, Maison avec Aménager, Tenues).
- **Rien de genré** : tee-shirt au lieu du nœud papillon, fauteuil bleu uni, patte au lieu des cœurs, étoile pleine au lieu des scintillements, plus de rose dans les icônes, jauge Amour corail.
- **Thèmes** : Falaise, Rose, Corail. Argile, un vert olive, est retiré (« super moche »).
- **Emails**, un seul habillage (prairie sans papillons, fond blanc, bleu de Falaise) : `python tools/emails.py`. Mot de passe oublié, mot de passe changé, bienvenue, nouvelle version. Les voir : `/Capy/design/emails/apercu.html`.
- **La carte du jour** se calme aussi quand on réussit une leçon en refaisant ses erreurs (`passentLaBarre` de `js/notes.js`).
- **Fusion du coach** : la vue `pet` n'existe plus ici, `from` est maintenant une vue entière (`js/nav.js`). `tools/enchainements_check.py`, `notes_check.py` et `habitudes_check.py` sont adaptés au nouvel accueil.

## Contrôles après la fusion (`6c790f4`), avant la correction de la lettre
484 tests bons, 14 tests SQL de la mémoire bons, types, leçons et construction bons. À l'écran : `enchainements_check` (carnet, lecon, duels), `notes_check`, `habitudes_check` (lecon, suite), `accueil_check` (petit : normal, faim, defi, fait, lettre ; grand : fievre, farce, urgence, seul), gestes soin, rideau, nourrir et amenager : bons. Gestes averse, guepes, caresse, appeler, folie et defi : bons avant cette fusion, pas repassés depuis. Rien n'a été essayé par Claude sur un vrai iPhone.

**Base en ligne** : 043, 045, 046 et 047 y sont (vérifié en lecture seule). Cette branche n'ajoute aucune migration.

## Ensuite, dans l'ordre
1. Finir ou retirer la correction de la lettre, puis repasser les tests et la construction.
2. `git fetch` ; si `origin/main` a encore avancé, fusionner et recontrôler.
3. Pousser sur `main` : GitHub Actions met l'app en ligne. Vérifier ensuite l'app en ligne avec le compte de test.
4. **Après la mise en ligne**, Glady colle l'email dans Supabase → Authentication → Emails → **Reset password** : sujet `Capy · Ton nouveau mot de passe`, contenu `supabase/emails/reset-password.html`. Il a demandé si ça suffisait : oui. `password-changed.html` est facultatif (notification à activer), `confirm-signup.html` ne sert pas encore. Une fois collé, `public/email/logo.png` et `renard.jpg` ne servent plus.
5. L'email « nouvelle version » (`tools/envoyer_email.py`) annonce ce nouvel accueil. Il n'a jamais été envoyé dans cette version : essai chez Glady d'abord, envoi à tous seulement s'il le demande.

## Questions posées à Glady, sans réponse
- Enlever aussi les papillons qui volent dans la prairie et la lagune (l'animal les chasse) ?
- Garder ou remplacer les objets à fleurs du renard vanille (robe, couronne, papillon sur tige) ?
- Montrer le Carnet dès le début ? Il n'apparaît qu'après une première leçon essayée, et Glady l'a cherché sur une partie neuve.

## Ce qu'il a décidé (ne pas y revenir)
- Un accueil dégagé : pas de message d'humeur, de boîte aux lettres, de bouclier ni d'Aménager dessus. La maquette `design/accueil/index.html` est la référence.
- Palette Falaise, sans contour noir ni ombre décalée. Dire « farces », jamais « bazar ».

## Lui montrer l'app
`npx vite --config design/accueil/essai.config.mjs`, puis http://192.168.129.2:5290/Capy/ sur l'iPhone (même Wi-Fi ; adresse : `ipconfig`) ou http://127.0.0.1:5290/Capy/. **Ce serveur est arrêté.** Le relancer après chaque modification : il ne les voit pas, et la partie de test repart de zéro (redonner des leçons, sinon pas de Carnet).

## Pièges
- Plusieurs serveurs à la fois : `--port` et `--bypass-lock`. Lancés ensemble après une fusion, ils refont le même cache et donnent de fausses erreurs (« dispatcher.useContext », attente sans fin) : repasser le contrôle.
- Un contrôle par serveur : la partie de test est partagée.
- `node_modules` et `public/models/compagnons` de ce dossier sont des **liens vers le dossier principal** : supprimer le dossier sans retirer d'abord ces liens pourrait effacer les originaux.
- D'autres conversations poussent sur `main`.

## Reste, moins pressé
Le carnet de marque a encore les anciennes couleurs et le thème Argile. La maquette publiée (https://claude.ai/artifact/XLnmuXWhMLiyTB2J2cgwrK) montre encore la boîte aux lettres, le bouclier et Aménager.
