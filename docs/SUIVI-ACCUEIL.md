# Reprise : le nouvel accueil, la boutique, les thèmes et les emails de Capy

Pour le Claude qui continue avec Glady. État au 24/12/2026, 21 h 50. Lis ce fichier en entier, puis `CLAUDE.md`.
(`suivi.md`, à la racine, est celui d'un autre chantier : le coach et le carnet.)

- **Dossier** : `C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\accueil`, branche `accueil-propositions`. Le dossier principal `Capy` est sur une vieille branche : ne pas y travailler.
- Poussé sur `main` le 24/12/2026 au soir. `origin/main` (jusqu'à `8e8730d` : coach, carnet allégé, enchaînements) est fusionné dans la branche.

## L'accord de Glady pour pousser
Après avoir vu l'accueil (« c'est parfait, c'est magnifique »), le thème Corail et les emails, à la question « est-ce que je mets l'app en ligne ? », il a répondu : **« Y'a eu quelques changements dans le dossier, prends les [en] compte et tu pourras pousser »**. Les changements sont pris en compte. L'accord porte sur ce contenu : nouvel accueil, boutique, trois thèmes, images des emails.

## La lettre derrière un bouton : corrigé
Trois causes, mesurées sur petit iPhone : la vue qui suit l'animal glissait l'avion sous « Nourrir » ou « Ami » ; un coup de folie relève la vue et l'avion passait derrière la leçon ; le message « Une lettre de X ! » arrêtait le doigt pendant 4 s. Maintenant l'avion revient tout seul (1,4 s au plus long relevé) et le doigt traverse le message. Le message peut encore cacher l'avion à l'œil pendant ses 4 secondes.
Le geste `folie` de `accueil_gestes.py` peut échouer une fois sur cinq : l'animal n'est pas disponible quand le contrôle essaie de le lancer. Le repasser.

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
1. Fait : la lettre, 485 tests, construction, tous les gestes.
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
