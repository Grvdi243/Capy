# Suivi : la leçon en deux moitiés

Écrit le 25/12/2026 au soir, pour continuer dans une nouvelle conversation. **Rien n'est encore construit dans l'app** : la démo et la conception sont prêtes.

## Où travailler
**`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\maquettes-reussite`**, branche `maquettes-reussite`. Le dossier principal `Capy` est sur une autre branche :
ne pas y travailler. Le `CLAUDE.md` à jour est celui de ce dossier.

À lire dans l'ordre : `CLAUDE.md`, ce fichier, puis la conception `docs/superpowers/specs/2026-12-25-lecon-deux-moities-design.md`.
La fleur, qu'on va modifier : `docs/SUIVI-FLEUR.md` (comment elle est faite, pièges, contrôles).

## Ce que Glady a demandé et choisi
- 15 exercices à la suite, c'est peut-être trop ; et en une journée il veut avoir écrit, parlé, écouté et complété.
- Il a joué trois propositions et **choisi « en deux moitiés »** (25/12/2026).
- Les exercices écouter, compléter et écrire sont validés depuis leur première démo (« c'est parfait »). Une petite faute (accent, mots collés) = un demi-point, sa demande.

## Son accord sur la conception : pas encore donné clairement
Le résumé lui a été présenté ; il a répondu en demandant ce fichier pour changer de conversation. Un « vas-y », ou une première demande de construire, vaut accord.
Sinon, lui poser une seule question courte. Les quatre choix faits par Claude, à lui rappeler s'il hésite :
1. Pièces : jusqu'à 10 à la pause, le reste à la fin, toujours 20 au plus.
2. Une moitié faite compte pour la journée : pas de rappel de leçon le soir.
3. Les erreurs reviennent avant la pause, à la fin de leur moitié.
4. Note arrondie en sa faveur (11,5 donne 12, leçon réussie) ; 15 reste le sans-faute.

## La suite, dans l'ordre
1. Son accord, puis le plan (skill `superpowers:writing-plans`).
2. Intégrer `origin/main` : quatre enregistrements de plus (animations cinetic : caresse, leçon, grammaire, achat), qui touchent `Lesson.tsx`. Essai de fusion le 25/12 :
   aucun conflit. Refaire `git fetch` et regarder s'il y en a d'autres.
3. Logique et tests, sans écran : `js/course.js` (déroulé, pause), `dictee.js` à passer dans `js/`, `js/notes.js`, `js/memoire.js`, `js/coach.js`.
   Commencer par **le test qui passe chaque sorte d'exercice dans chaque fonction**.
4. Migration `053` (vérifier que le numéro est encore libre) et `schema.sql`, testés en local.
5. Les trois cartes, puis la pause, les pièces et la fin, puis la révision.
6. Contrôles, essai de Glady sur son iPhone, puis mise en ligne avec son accord : **la 053 d'abord, l'app ensuite**.

## Pièges trouvés en relisant le vrai code (détails et réponses dans la conception)
- `runFits` refuse une sorte inconnue : sans lui apprendre `pause` et les trois nouvelles, « Finir plus tard » perd la moitié faite.
- Une sorte oubliée dans une fonction ne fait aucune erreur visible (la note passe sur 16, ou n'est pas gardée).
- Sans la 053, la base saute les notes de leçon sans rien dire : elles seraient perdues.
- La première moitié se paie sans l'id de la leçon, sinon 7 sur 7 la déclare réussie. Un reste à payer nul laisse l'écran de fin sur « … ».
- « Réussie au deuxième essai » fait baisser la phrase dans la mémoire : pour un demi-point, envoyer `ok: true, r: 1`.
- Le serveur ne doit jamais recevoir 14,5 : la file d'envoi se bloquerait. `run.first` reste vrai ou faux, les demi-points vont dans `run.demis`.
- Leçons de mots seuls (nombres, couleurs) : cinq n'ont que 2 phrases.

## La démo, référence à l'écran
- Les trois propositions : https://claude.ai/artifact/CXMJgAnc1HCwic4RT7RYW3 ; sources `design/duree-lecon/` (`duree.js` : la pause, les cartes, la fin).
- Les trois exercices, premier essai : https://claude.ai/artifact/CE2NRQzTuNT6Y7rs26XZ23 ; sources `design/ecouter-ecrire/` (`dictee.js` et ses 8 tests).
- La jouer : `bash paquet.sh` dans `design/duree-lecon`, puis `python controle.py <dossier> moities webkit 390x664 juste 0-15` (un morceau par commande) et
  `python controle-raccourcis.py`. Jouée en entier sur ordinateur, de 360 à 390 de large, sans défaut.
- **Jamais essayée sur un vrai iPhone par Claude.** Demander à Glady si le clavier gêne quand il écrit.

## Aussi en attente
- Voix de lingala : Glady doit écouter ntuku, ntaba et nkama.
- Quatre leçons de lingala écrites attendent sa relecture.
- `ETAPES.md`, ensuite : la conversation à voix haute, puis un troisième chapitre de leçons.
- Quand les exercices seront en ligne : donner leur nom dans Capy tracking (dépôt à part).

## Travailler avec Glady
- Réponses en français, courtes, sans mots techniques. Il juge en essayant : lui donner un lien. Capy est une application, pas « un jeu ».
- Une fois le plan validé, avancer seul. **Ne jamais pousser ni toucher à la base en ligne sans son oui explicite.**
- Tout ce qui bouge : charger d'abord `cinetic:cinetic-studio`. Aucun son pendant les contrôles (`import silence`).
- D'autres sessions travaillent sur le projet, parfois sur cette branche : `git log` avant de commencer, enregistrer fichier par fichier.
