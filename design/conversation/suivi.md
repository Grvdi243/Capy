# Suivi : « La conversation », l'inscription par l'animal

Mis à jour le 26/12/2026, à l'arrêt demandé par Glady. **Rien n'est en ligne, rien n'est poussé, aucune migration n'est appliquée à la vraie base.**
Branche `premiers-pas`, copie de travail `.worktrees/premiers-pas`. Réunie avec `origin/main` le 26/12/2026 (059a49f) : à refaire juste avant une mise en ligne.

**Pour reprendre** : lire ce fichier, puis le plan, et continuer à la **tâche 3**.
- Conception, validée par Glady (« go ») : `docs/superpowers/specs/2026-12-26-conversation-design.md`
- Plan, six tâches : `docs/superpowers/plans/2026-12-26-conversation.md` (skill `superpowers:executing-plans`, sans sous-agent par tâche)
- Maquette à suivre au pixel, validée (« Tout est bon pour moi ») : https://claude.ai/artifact/KFU867zso1xYHKCMzckXUo, source dans ce dossier

## Décidé par Glady
1. On choisit son animal **d'abord** ; c'est lui qui dort, se réveille, reçoit son nom, pose les questions, puis demande l'email (« je ne voudrais pas t'oublier ») et le mot de passe.
2. Français pendant l'inscription, seulement la langue apprise une fois à la maison.
3. Les réponses adaptent Capy ; il les voit seulement pour ceux qui ont accepté le suivi (seconde sortie).
4. 13 ans au moins.
5. **Les deux versions de chaque animal** (femelle et mâle). Je le lui conseillais, il a répondu « go » sans le préciser : lui redire en une ligne au premier essai.
6. Il reste toujours au moins 10 leçons à faire après le départ.

## Deux sorties
1. **La conversation**, jusqu'à l'accueil d'aujourd'hui : c'est le plan en cours. Elle n'attend aucun autre chantier.
2. **La maison** : la visite, réunie avec la rencontre de « L'animal parle » (branche `animal-parle`, pas encore codée), et les réponses que Glady peut voir. Pas de plan écrit. Avant, s'accorder avec ce chantier sur la marque « déjà réveillé, déjà nommé » : son réveil et ses deux questions de nom sauteraient.

## Où en est le plan
| Tâche | État |
|---|---|
| 1. Le test et la leçon de départ (règle, serveur) | **faite**, testée |
| 2. La leçon de départ dans l'app | **faite**, testée, vue à l'écran sous Chromium |
| 3. La règle de l'inscription (`js/inscription.js`) | à faire, rien d'écrit |
| 4. L'écran, du choix au compte | à faire, puis **premier essai de Glady** |
| 5. Le test, le plan, la reprise | à faire |
| 6. Les films des dix apparences | à faire, puis **second essai de Glady** |

**Ce qui existe**
- `js/niveau.js` (`suivant`, `commence`, `departMax`, `echelle`, `leconPour`), `connues` dans `js/course.js` ; tests `tests/niveau.test.mjs`.
- `supabase/migrations/054_depart.sql` (`profiles.depart`, `pose_depart`, `mon_depart`), recopiée dans `schema.sql` ; test `tools/sql_depart_test.mjs`. Vérifier que le numéro 054 est toujours libre.
- Dans l'app, `useApp().faites` = réussies + déjà connues (leçon en cours, « à jour », carnet, duels, farces) ; `passed` garde son sens (révisions, boutique, pièces). `api.poseDepart` existe, personne ne l'appelle encore.
- Une leçon déjà connue s'ouvre au carnet, « Faire cette leçon » : c'est le chemin de « Refaire la leçon » (`review: true, reviewOf`), plus simple que ce que prévoyait la conception.
- Fenêtre de triche : « Commencer à la leçon 1 / 7 / Au plus haut ». Contrôle : `python tools/depart_check.py --port 5297 --captures <dossier>`.
- Au dernier contrôle : 647 tests réussis, types bons, 0 défaut à l'écran. Pas joué sous WebKit, ni en sombre.

## À savoir avant la tâche 3 et la tâche 4 (vérifié dans le code)
- **Le serveur écrase sans prévenir** : `register` remplace le prénom et la langue, `name_pet` renomme l'animal ; seul `choose_pet` refuse. Toujours relire `get_state` et ne remplir que le vide.
- `signUp` n'est pas rejouable : si l'email existe, essayer `signIn` avec le mot de passe tapé. Ça marche : continuer. Sinon : « On se connaît déjà ».
- `route` (`context.tsx`) efface `pending_profile` avant la réponse du serveur : à remplacer.
- `loggedIn` ne change que par `afterLogin` : ne l'appeler qu'à la fin du parcours. Après un rechargement, `screenOf` enverrait vers `profile`, `choose` ou `home` : il faut l'écran `conversation`, prioritaire tant que la marque du compte existe.
- Clés de l'appareil : `inscription`, puis `inscription_<userId>` ; les ajouter à `js/oubli.js`. Jamais le mot de passe.
- Les modèles 3D ne sont donnés qu'une fois connecté : avant, seulement des films.
- La phrase de la maquette « Choisie pour toi, juste après » devient « un peu plus loin ».

## Les films (tâche 6)
- La maquette n'a que cinq mâles : chat gris, renard roux, alpaga noir, lémur roux, caneton. Restent les cinq femelles.
- Serveur : `npx vite --port 5351 --config tools/vite-apercu.config.mjs`, puis `python film.py essai|rencontre <look>` : environ 1 min 20 et 4 à 7 min. **Deux à la fois au plus.** L'app n'a besoin que de `dort`, `reveil`, `attend`, `joie` : `film.py` est à adapter, ce sera bien plus court.
- `python serre.py <look>-<film>` allège sans différence visible (caneton : 5,2 → 1,7 Mo). But : 5 Mo par apparence.
- Regarder de près : le lémur avait un bras dans sa gamelle et des paupières mouchetées (`EX, EZ, EQ, TRISTE` dans `film-rencontre.html`).
- Les `.mp4` sont hors git ; ne mettre dans `public/film/` que les versions définitives, en une seule fois.

## Pour travailler ici
- App de test : `TRICHE_CACHE=node_modules/.vite-triche-pp npx vite --config tools/triche/vite.config.mjs --port 5297 --strictPort`. Le 5188 est à Glady. **Dans cette copie, le serveur ne voit pas les modifications : le relancer après chacune.**
- La maquette : `bash paquet.sh`, puis `python controle.py <dossier> <look> chromium|webkit 390x664 Espagnol juste|fautes|debut|calme` (l'inscription) ou `maison|fort` (la maison).
- L'ordinateur a peu de mémoire libre (1 à 4 Go) : deux navigateurs à la fois au plus. Commandes d'environ une minute.
- Tout outil qui ouvre l'app : `import silence`. Tout mouvement : `cinetic:cinetic-studio` d'abord.
- Avant de livrer : `npx tsc -b`, `npx oxlint src`, `npm test`, `node tools/check_lessons.mjs`, `npm run build`.
- **Mise en ligne, avec le oui explicite de Glady** : migration 054, puis l'app. Mettre alors `CLAUDE.md` à jour (parcours, leçon de départ, écran `Conversation`).
