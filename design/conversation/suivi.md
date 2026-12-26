# Suivi : « La conversation », l'inscription par l'animal

Mis à jour le 26/12/2026, à l'arrêt demandé par Glady, au milieu de la tâche 4. **Rien n'est en ligne, rien n'est poussé, aucune migration n'est appliquée à la vraie base.**
Branche `premiers-pas`, copie de travail `.worktrees/premiers-pas`. Réunie avec `origin/main` (059a49f) : à refaire juste avant une mise en ligne.

**Pour reprendre** : lire ce fichier, puis le plan, et continuer à « Ce qui reste de la tâche 4 ».
- Conception, validée par Glady (« go ») : `docs/superpowers/specs/2026-12-26-conversation-design.md`
- Plan, six tâches : `docs/superpowers/plans/2026-12-26-conversation.md` (skill `superpowers:executing-plans`, sans sous-agent par tâche ; journal des décisions dans `.superpowers/sdd/2026-12-26-conversation/progress.md`, hors git)
- Maquette à suivre, validée (« Tout est bon pour moi ») : https://claude.ai/artifact/KFU867zso1xYHKCMzckXUo, source dans ce dossier

## Décidé par Glady
1. On choisit son animal **d'abord** ; c'est lui qui dort, se réveille, reçoit son nom, pose les questions, puis demande l'email (« je ne voudrais pas t'oublier ») et le mot de passe.
2. Français pendant l'inscription, seulement la langue apprise une fois à la maison.
3. Les réponses adaptent Capy ; il les voit seulement pour ceux qui ont accepté le suivi (seconde sortie).
4. 13 ans au moins.
5. **Les deux versions de chaque animal** (femelle et mâle). Je le lui conseillais, il a répondu « go » sans le préciser : le lui redire en une ligne au premier essai.
6. Il reste toujours au moins 10 leçons à faire après le départ.

## Où en est le plan
| Tâche | État |
|---|---|
| 1. Le test et la leçon de départ (règle, serveur) | **faite** |
| 2. La leçon de départ dans l'app | **faite** |
| 3. La règle de l'inscription (`js/inscription.js`) | **faite** (0b55e47) |
| 4. L'écran, du choix au compte | **codée, contrôles pas finis** ; ensuite, **premier essai de Glady** |
| 5. Le test, le plan, la reprise | à faire |
| 6. Les films des dix apparences | commencée : 7 sur 10 tournés ; ensuite, **second essai de Glady** |

## Ce qui existe (tâches 3 et 4)
- `js/inscription.js` (pur, `tests/inscription.test.mjs`) : l'ordre, Retour, ce que l'appareil garde (24 h sans compte, 7 jours avec), `creeCompte(rep, motDePasse, client)` rejouable après toute coupure. Sa réponse `fin` : `ok`, `deja` (ancien compte complet), `connu` (email pris), `adresse`, `faible`, `mail`.
- `src/lib/inscription.ts` (l'appareil et Supabase), `src/lib/films.ts` (les films, hors de React), `src/lib/i18n-inscription.ts` (tous les textes, français et espagnol, accordés lui / elle).
- `src/components/Reveil.tsx` (le choix, le double, le réveil), `src/screens/Conversation.tsx` (les questions, le compte), `Conversation.module.css`.
- `context.tsx` : écran `conversation`, avant tous les autres tant que `inscription` est posée ; `inscris()` l'ouvre, `finInscription(entre)` la ferme. `Auth.tsx` ne garde que la connexion et le mot de passe oublié.
- La première bulle dans la langue apprise a sa voix : `public/audio/inscription/` (voix de la maquette ; à remplacer par Teddy et Leo quand « L'animal parle » les aura).
- Pour l'instant, une fois le compte créé, on arrive directement à l'accueil, leçon 1 : le test et le plan sont la tâche 5.

**Vérifié** : types bons, 672 tests réussis. Sous Chromium, dans la vraie app sur la base locale : le parcours jusqu'à l'accueil (renard vanille) ; réseau coupé avant et après chacun des cinq temps, avec « Réessayer » et page rechargée (20 cas) ; email déjà pris ; ancien compte jamais modifié ; Retour ; moins de 13 ans.

## Ce qui reste de la tâche 4
1. **Contrôles coupés en route, donc sans résultat** : `--partie recharge` et `--partie tailles`.
2. **À regarder** : au choix, le chat blanc et l'image du « double » n'étaient pas encore affichés (ciel bleu vide) sur une capture. Sans doute le serveur, ralenti par le tournage des films : à revoir films finis. Si ça revient, ne montrer la page qu'une fois l'image chargée.
3. Le bouton « Son double » (en haut à droite) vient d'être refait pour ne plus cacher l'animal : jamais vu avec son image.
4. Pas encore joué : WebKit, sombre, thèmes Rose et Corail, mouvements réduits, les trois langues, `--partie tout` en entier (corrigé depuis, il attendait un texte qui n'existe pas à l'accueil).
5. Textes devenus inutiles dans `i18n.ts` : `capyName`, `capyLearn`, `capyAccount`, `step`… Vérifier puis retirer. `tools/connexion_check.py` parle encore de l'ancienne inscription.
6. `npx oxlint src`, `node tools/check_lessons.mjs`, `npm run build`, commit, puis **le lien local à Glady**.

## À savoir pour la tâche 5
- Après `fin: 'ok'`, `cree` (`Conversation.tsx`) appelle `finInscription(true)` : c'est là que le test et le plan s'insèrent. Prendre la langue dans `etat.me.learning`, pas dans les réponses (un ancien compte sans animal garde la sienne).
- `lis` rend déjà au plan une inscription quittée pendant le test. Page rechargée avec un compte : l'écran relance `cree('')`, à ne faire qu'à l'étape `secret`.
- `echelle`, `suivant`, `commence`, `leconPour` : `js/niveau.js`. `api.poseDepart` existe, personne ne l'appelle encore.
- « Choisie pour toi, juste après » devient « un peu plus loin ».

## Les films (tâche 6)
- Serveur : `npx vite --port 5351 --config tools/vite-apercu.config.mjs`, puis `python film.py dort <look>` et `python film.py parle <look>` : 1 à 2 min chacun, un à la fois. Sans les maisons au loin, exprès (on les découvre chez lui).
- **Tournés** : chat-blanc, chat-gris, renard-vanille, renard-roux, alpaga-beige, lemur-cendre, cygne. **Restent** : alpaga-noir, lemur-roux, caneton.
- `python range.py` les copie dans `public/film/`, tire l'image « debout » et écrit la place de la tête dans `films.ts`. Films refaits : changer `V` dans `films.ts`.
- But : 5 Mo par apparence. **Trop lourds** : lemur-cendre (6,8 Mo), alpaga-beige (5,1 Mo) : `python serre.py <look>-<film>`, puis `range.py`.
- À regarder de près : les paupières (renard vanille, lémur), rien qui traverse.
- **`public/film/<look>-*` et `film/*-{dort,parle}.*` ne sont pas dans git, exprès** : un seul commit, avec les vingt films définitifs. Ne pas nettoyer cette copie de travail (`git clean`) : ils seraient à retourner.

## Pour travailler ici
- **L'inscription dans la vraie app, sans la base en ligne** : `APERCU_CACHE=node_modules/.vite-inscription npx vite --port 5352 --config tools/vite-apercu.config.mjs`, `node tools/faux_supabase.mjs`, puis `python tools/inscription_local.py --partie tout|recharge|retour|jeune|connu|coupe|tailles [--moteur webkit] [--look …] [--langue …] [--taille 360x640,844x390] [--sombre] [--calme] [--captures <dossier>]`. Deux en même temps au plus. Un fichier ajouté dans `public/` : relancer le serveur.
- App de test : `TRICHE_CACHE=node_modules/.vite-triche-pp npx vite --config tools/triche/vite.config.mjs --port 5297 --strictPort`. Le 5188 est à Glady. Dans cette copie, ce serveur ne voit pas les modifications : le relancer après chacune.
- L'ordinateur a peu de mémoire libre (1 à 4 Go). Commandes d'environ une minute. Tous les serveurs de cette session sont arrêtés.
- Tout outil qui ouvre l'app : `import silence`. Tout mouvement : `cinetic:cinetic-studio` d'abord.
- **Mise en ligne, avec le oui explicite de Glady** : vérifier que le numéro 054 est toujours libre, migration 054, puis l'app. Mettre alors `CLAUDE.md` à jour (parcours, leçon de départ, écran `Conversation`).

## Ensuite, la seconde sortie
La maison : la visite, réunie avec la rencontre de « L'animal parle » (branche `animal-parle`), et les réponses que Glady peut voir. Pas de plan écrit. Avant, s'accorder avec ce chantier sur la marque « déjà réveillé, déjà nommé ».
