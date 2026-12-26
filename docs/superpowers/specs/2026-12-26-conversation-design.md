# « La conversation » : l'inscription par l'animal

26/12/2026. Maquette validée par Glady le même jour (« Tout est bon pour moi ») : https://claude.ai/artifact/KFU867zso1xYHKCMzckXUo, source `design/conversation/`. **Conception validée par Glady le 26/12/2026 (« go »).** Relue par un avocat du diable le même jour et corrigée d'après lui. **Première sortie en ligne depuis le 26/12/2026** ; suivi : `design/conversation/suivi.md`.

## Pourquoi
Aujourd'hui on donne son prénom, sa langue et son email avant d'avoir vu son animal, et tout le monde commence à la leçon 1. Glady veut que la personne s'attache d'abord, se sente écoutée, et que Capy parte de ce qu'elle sait.

Réussi si : on a choisi, réveillé et nommé son animal avant de donner son email ; quelqu'un qui connaît déjà la langue ne refait pas « Saluer » ; personne ne reste coincé en route.

## Décidé par Glady
- On choisit son animal **d'abord** ; c'est lui qui dort, se réveille, reçoit son nom et pose les questions.
- C'est lui qui demande l'email, pour ne pas nous oublier, puis le mot de passe.
- Il parle français pendant l'inscription, puis seulement la langue apprise à la maison.
- Les réponses adaptent Capy ; Glady les voit seulement pour ceux qui ont accepté le suivi.
- 13 ans au moins.

## Deux sorties
1. **La conversation** : du choix de l'animal au plan, un compte créé sans risque, la leçon de départ, puis l'accueil d'aujourd'hui. Elle ne dépend de rien d'autre.
2. **La maison** : la visite, réunie avec la rencontre de « L'animal parle » (autre chantier, pas encore en ligne), et les réponses que Glady peut voir.

**Pas maintenant** : refaire le test plus tard depuis le carnet ; changer l'écran de connexion (le lien « Inscription » ouvre la conversation) ; toucher aux comptes d'avant, qui ne voient rien de nouveau.

**Jamais** : un exercice avant d'avoir fait connaissance ; une réponse envoyée au serveur sans qu'elle serve ou sans accord ; un test qui donne une mauvaise note.

## Les façons de faire
Les modèles 3D ne sont donnés qu'une fois connecté (licence). Avant le compte, il faut donc autre chose :
- **A. Des films de la vraie 3D** (choisie) : c'est la maquette que Glady a validée. Coût : une série de films par animal.
- B. Ouvrir les modèles avant le compte : interdit par la licence.
- C. Le compte d'abord, l'animal ensuite : ni film ni limite, mais c'est ce qu'on veut quitter.

Pour la maison, **la vraie pièce 3D, pas le film** : c'est déjà le choix du chantier « L'animal parle » (`2026-12-26-animal-parle-maison-design.md`).

## 1. Le parcours
| | Il dit, on fait | Ce que ça change |
|---|---|---|
| 1 | **Qui vas-tu réveiller ?** On choisit | son animal |
| 2 | « Chut… il dort. » On le touche | |
| 3 | La langue | les leçons, sa langue à la maison |
| 4 | Son nom, puis notre prénom | les bulles, partout |
| 5 | Pourquoi, puis un rebond | la phrase du plan et la leçon choisie pour plus tard |
| 6 | L'âge, par tranche | moins de 13 ans : on s'arrête là |
| 7 | Le niveau | « pas un mot » : pas de test |
| 8 | **L'email, puis le mot de passe** | le compte est créé |
| 9 | Le test, facultatif | la leçon de départ |
| 10 | Le plan, « C'est parti ! » | on arrive à l'accueil, chez lui |

Textes : ceux de la maquette (`design/conversation/textes.js`), en français, et en espagnol pour qui a choisi cette langue d'interface.

- **Retour** revient d'une question, en gardant les réponses (la maquette repartait du choix). La touche d'Android fait pareil. Une fois le compte créé, on ne revient plus en arrière.
- **Moins de 13 ans** : « Je t'attends avec un parent ! », les réponses déjà données sont effacées de l'appareil, rien n'est envoyé. On peut corriger son âge.
- **« Choisie pour toi, juste après »** devient **« Choisie pour toi, un peu plus loin »** : la leçon peut être bien plus loin, on ne promet pas ce qui est faux.
- **Email et mot de passe** sont de vrais champs : clavier d'email, 8 caractères au moins, l'œil, proposition d'enregistrer du téléphone, lien vers la confidentialité.

## 2. Un compte créé sans risque
Cinq temps : compte, profil, animal, nom, leçon de départ. Le serveur d'aujourd'hui **écrase** sans prévenir : `register` remplace le prénom et la langue, `name_pet` renomme l'animal. D'où les règles :
- **On ne remplit que ce qui est vide.** Avant chaque temps, l'app relit l'état du compte (`get_state`) : profil absent, animal absent, nom absent. Un compte déjà rempli n'est jamais touché.
- **Email refusé parce qu'il existe** : l'app essaie de se connecter avec le mot de passe tapé. Ça marche : c'est la même personne (ou une réponse perdue en route), on continue avec la règle du dessus. Sinon : « On se connaît déjà, je crois ! », avec « Me connecter » (les réponses sont jetées) ou « Une autre adresse ».
- **Avant le compte**, les réponses restent sur l'appareil (`inscription`), jamais le mot de passe ; page rechargée, on reprend à la même question ; effacées au bout de 24 h. **Dès que le compte existe**, elles sont rangées sous son identifiant : un autre compte sur le même téléphone n'hérite de rien. Les deux clés entrent dans `js/oubli.js`.
- **Un écran « inscription en cours »** passe avant tous les autres tant que la marque est là. Sans lui, une page rechargée au milieu enverrait vers l'accueil ou vers l'ancien choix de l'animal.
- **Réseau coupé** : « Réessayer », et la suite reprend au bon temps, à l'ouverture suivante aussi. `pending_profile`, effacé aujourd'hui avant la réponse du serveur, est remplacé.
- **Quittée pendant le test** : on reprend au plan, avec ce que le test savait déjà. Sur un autre appareil : l'accueil, leçon 1.
- **L'écran « Choisis ton compagnon » reste** : il sert aux comptes sans animal et aux anciens animaux.

## 3. La leçon de départ
- Le test : neuf phrases par langue au plus, de plus en plus dures, prises dans les leçons relues ; deux erreurs de suite l'arrêtent. Règle de la maquette (`niveau.js`), testée.
- **Il reste toujours au moins 10 leçons à faire** : départ au plus à la 16 en espagnol et en anglais, à la 11 en lingala ; la limite monte toute seule quand on ajoute des leçons, et le test s'arrête dès qu'elle est atteinte. La maquette allait jusqu'à la 25, la dernière : une seule leçon, puis « Tu es à jour », presque rien à réviser et une boutique fermée.
- **Les leçons d'avant sont « déjà connues », pas « réussies »** : elles s'ouvrent quand on veut, avec leur propre marque, mais ne donnent ni jouet, ni pièces, ni phrases à réviser tant qu'on ne les a pas faites. Les compter comme réussies serait plus simple, mais donnerait des jouets, une fausse note et des révisions de phrases jamais vues.
- **Ouvrir une leçon choisie** n'existe pas encore : l'app n'ouvre que la leçon en cours, et le carnet dirait « s'ouvre après… ». Les vues `lesson` et `quiz` reçoivent donc un identifiant de leçon, et la fin de cette leçon ramène au carnet.
- Dans le code : `connues(course, passed, depart)` (`js/course.js`, pure) rend les leçons réussies et celles d'avant le départ. La leçon en cours, « tu es à jour », les verrous de chapitre et les duels la lisent. Le coach, la mémoire des phrases, la boutique et le compte du carnet gardent `passed`.
- **Serveur**, une migration à appliquer avant l'app : colonne `profiles.depart`, `pose_depart(leçon)` (refusé dès qu'une leçon est réussie) et `mon_depart()`, lu en même temps que la progression pour que « Saluer » ne clignote pas. Pas de réécriture de `get_state`. Le départ reste sur l'appareil jusqu'à la confirmation du serveur.
- La leçon de départ dit un peu le niveau : une ligne dans `confidentialite.html`.

## 4. Les réponses et la vie privée
**Première sortie** : la raison, l'âge et le niveau servent au plan, puis sont effacés de l'appareil. Rien n'est envoyé.

**Seconde sortie**, pour que Glady les voie :
- Elles restent sur le téléphone, sous l'identifiant du compte, et ne partent que si la personne dit oui à la question du suivi, posée comme aujourd'hui après sa première leçon réussie. Effacées de l'appareil une fois envoyées, à un non, ou si la question reste sans réponse après trois demandes.
- Serveur : table `profile_answers`, une ligne par personne, sans accès direct, effacée avec le compte ; `save_answers` refuse sans accord ; `set_usage(false)` l'efface (partir de la version 051). `coupeUsage` efface aussi la clé de l'appareil.
- Une ligne de plus dans la question du suivi et dans `confidentialite.html`. Capy tracking les affiche dans son propre dépôt.

## 5. À la maison (seconde sortie)
Une seule scène, dans la vraie pièce, avec la rencontre de « L'animal parle » :
1. Elle reçoit une marque : déjà réveillé, animal et prénom connus. **Son réveil et ses deux questions de nom sautent** (étapes 1, 6 et 7 de sa conception) ; elles ne serviraient plus qu'aux comptes passés par l'ancien choix. Les deux chantiers doivent s'accorder sur cette marque avant que la rencontre soit codée.
2. Il salue, il a faim, on le nourrit, on le caresse.
3. **Trois arrêts en plus** : ses pièces, inviter quelqu'un, la leçon. On touche la vraie chose ; ce qu'il faut savoir est écrit en français à part.
4. La phrase secrète. Départ après sa leçon : elle est comprise tout de suite.

Dès la première sortie, la pièce 3D se télécharge pendant le test et le plan ; pas prête à « C'est parti ! », on attend sur le plan, 8 s au plus.

## 6. Les films
- Deux par apparence : il dort et se réveille ; il pose ses questions. La maison n'en a plus besoin.
- **5 Mo au plus par apparence**, à vérifier : aujourd'hui le film des questions du lémur en fait déjà 5,7 à lui seul. `serre.py` a ramené celui du caneton de 5,2 à 1,7 Mo sans différence visible.
- **Les dix apparences** (femelle et mâle), comme aujourd'hui : on touche « son double » pour échanger, et les textes s'accordent (« C'est elle »). Validé par Glady le 26/12/2026 ; la maquette n'en montre que cinq.
- On ne télécharge que l'animal qu'on regarde ; les autres sont des images.
- Publiés avec l'app (`public/film/`) : environ 50 Mo de plus. Le dépôt garde chaque version pour toujours : n'y mettre que les films définitifs.
- Film absent, économie d'énergie, mouvements réduits : l'image fixe, et tout le parcours marche.
- Refaits si le modèle change : `film.py`, puis `serre.py`.

## 7. Dans le code
- `src/screens/Conversation.tsx` (l'écran), `src/components/moteurConversation.ts` (le déroulé, hors de React), `js/inscription.js` (pur : l'ordre des questions, la reprise, ce qui part et quand), `js/niveau.js` (le test, pur), `src/lib/films.ts` (deux lecteurs du même film, un seul animal en mémoire, rendu à la fin).
- `Auth.tsx` garde la connexion, le mot de passe oublié et sa réinitialisation ; ses étapes d'inscription disparaissent.
- Clair et sombre, trois thèmes, touche Retour, lecteur d'écran, aucun écran qui défile de 360 × 640 à l'ordinateur.
- Fenêtre de triche : « Refaire l'inscription », « Leçon de départ ».
- `loggedIn` ne change que par `afterLogin` : ne l'appeler qu'à la fin du parcours.

## 8. Contrôles
- Tests purs : ordre et reprise, test de niveau, `connues`, phrases du test toujours dans des leçons relues.
- Migration sous PGlite : départ refusé après une leçon réussie ; un compte déjà rempli ressort intact.
- Un départ au plus haut, joué plusieurs jours dans la fenêtre de triche : leçons, révisions, boutique, carnet.
- `tools/inscription_local.py` refait : vraie app, vraie base locale, cinq animaux, trois langues, Chromium et WebKit ; réseau coupé à chacun des cinq temps, page rechargée à chaque question, email déjà pris, moins de 13 ans.
- Mémoire sous WebKit : les films rendus en arrivant à la maison.
- Glady sur son iPhone avant toute mise en ligne.

## 9. Ordre de fabrication
**Première sortie**
1. Réunir la branche avec la version en ligne.
2. Leçon de départ : migration, `connues`, ouvrir une leçon choisie, chemin des leçons.
3. L'écran et le déroulé jusqu'au compte, avec les films de la maquette. **Glady l'essaie.**
4. Le test, le plan, la reprise après coupure.
5. Les films définitifs. **Second essai de Glady**, puis mise en ligne avec son accord.

**Seconde sortie**, une fois la rencontre en ligne
6. La marque, les trois arrêts.
7. Les réponses et la vie privée.
