# Suivi : l'animal parle sa langue, à la maison

Mis à jour le 26/12/2026 (seconde session), pour continuer dans une nouvelle conversation. Glady a demandé l'arrêt pendant les contrôles de la tâche 7 : la rencontre est écrite et branchée, il reste à finir de la contrôler et à la lui montrer.

## Où travailler
`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\animal-parle` (attention : `Capy\.worktrees`, pas `Capy.worktrees`), branche `animal-parle`. **Rien n'est poussé, rien n'est en ligne.** `public/models/compagnons` est un lien (`node_modules`, une copie) : jamais de `rm -rf`. Le `suivi.md` à la racine appartient à un autre chantier.

- Conception : `docs/superpowers/specs/2026-12-26-animal-parle-maison-design.md` (partie 1 : la rencontre)
- Plan : `docs/superpowers/plans/2026-12-26-animal-parle-maison.md` (cases pas cochées ; l'avancement est ici)
- Démo validée de la rencontre, la référence : `design/animal-parle/rencontre.js` et `rencontre.css`

## Décidé par Glady
- **La vie à la maison** : « c'est bon comme ça » (26/12), après le lien Wi-Fi et la page d'écoute des 22 phrases. Prise comme validée, voix comprises.
- Teddy (espagnol) et Leo (lingala, anglais) pour les cinq animaux. Voix d'enfant propre, +2 demi-tons, jamais ralentie.
- À la maison, il ne parle que la langue apprise ; à l'inscription, français.
- La maison d'abord ; notifications et leçons plus tard. Rien ne déborde, rien n'est trop petit. Jamais professeur, jamais de reproche.
- Pousser : seulement sur un oui explicite. « C'est bon comme ça » n'en est pas un.

## Où on en est
| Tâche du plan | État |
|---|---|
| 1 à 6. Règles, voix, scène, bulle, vie à la maison, contrôles | faites, validées (commit `137f52b`) |
| 7. La rencontre et la phrase secrète du premier jour | **écrite et branchée** (commit `2f69eb6`), contrôles à finir, **Glady ne l'a pas encore vue** |
| 8. Mise en ligne | pas commencée |

## Tâche 7 : ce qui est fait
649 tests et `tsc` passent. Une rencontre dure environ une minute.
- `src/lib/useRencontre.ts` : le déroulé des huit étapes, annulable, l'étape retenue sur l'appareil (`parole_<userId>`, `rencontre`). Retrouvé malade : pas de rencontre, on le soigne.
- `src/components/Rencontre.tsx` et `.module.css` : `RencontreScene` (dans la scène : ce qui arrête le doigt, le voile à ses couleurs, sa bulle) et `RencontreEcran` (« Passer » et le bas, de hauteur fixe).
- `Home.tsx` : pendant la rencontre, ni menu, ni jauges, ni leçon, ni fiche, ni farce, ni urgence, ni lettre ; à la fin l'accueil apparaît en fondu, sans fiche du nom ni notifications à la suite.
- `Choose.tsx` : un nouvel animal n'a plus de champ du nom, l'adoption pose `rencontre: 1` ; un ancien sans nom garde le champ.
- `js/animals.js` : **la vue est tout près de lui** (`pres`, `distanceIntime`), lui au milieu, puis recule et découvre la maison. Sans cela, le bébé faisait 60 px de large.
- `Parole.tsx` : `devine` (la toucher la redit sans donner le sens), `fois` (il redit), `sort` (elle s'en va), et la bulle passe au-dessus du clavier. `src/lib/parole.ts` : la mémoire est lue dès l'ouverture de l'app, et oubliée si le compte change.
- `js/parole.js` (testé) : `SALUT`, `maReponse`. Textes `meet…` dans `i18n.ts`, fr et es.
- Fenêtre de triche, onglet Moments : « Revivre la rencontre » (`premierJour`, `nommer`, `prenom` dans `base.mjs`).
- `tools/rencontre_check.py`, et `tools/parole_commun.py`, partagé avec `parole_check.py`.

**Contrôles passés** (`rencontre_check.py`) : parcours entier (renard espagnol, chat lingala) ; avec erreurs (iPhone SE, texte à 130 %) ; quitté et repris à chaque étape (Android) ; « Passer », puis la fiche du nom à l'ouverture suivante ; noms de 20 lettres ; clavier ouvert (simulé, pas un vrai iPhone) ; téléphone couché, étapes 1 à 3 ; ordinateur en mouvements réduits, étapes 1 à 4 ; moteur de Safari, étapes 1-2 et 5-8. Vie à la maison : `ouverture`.

## Tâche 7 : ce qui reste
1. **À éclaircir d'abord : `parole_check.py --partie secret`** a échoué une fois (« rien en 35 s », il marchait), pendant qu'un autre contrôle tournait. Cause inconnue : hasard d'une promenade, ou effet des retouches de la bulle et de la scène. Deux relances ont été coupées avant leur résultat. Le rejouer seul, deux ou trois fois ; s'il échoue encore, comparer avec le commit `b59b4ec`.
2. Relancer le reste de la vie à la maison : `repas`, `caresse`, `malade`, `coupe`, `place`.
3. `rencontre_check.py` : Safari étapes 3-4, téléphone couché étapes 5-8 (échec corrigé, pas rejoué), ordinateur étapes 5-8, une fois de nuit (`--nuit`). Regarder les captures du lémur et de l'ordinateur, prises mais pas regardées.
4. **Le vrai début n'a jamais été vu** : adopter un animal dans la vitrine, voir la fête, le voile à ses couleurs, puis la rencontre. `tools/inscription_local.py` contourne la vitrine (il appelle `choose_pet` lui-même) : le compléter pour adopter à l'écran, puis le lancer.
5. `accueil_check.py`, `accueil_gestes.py`, `memoire_check.py`, `check_lessons.mjs`, `npm run build` : pas relancés depuis `137f52b`.
6. `CLAUDE.md` : la rencontre n'y est pas encore (paragraphe « L'animal parle, à la maison », et l'étape « Son animal » du Parcours, qui parle encore du nom donné à la vitrine).
7. Lien Wi-Fi à Glady. **Arrêt : son avis.** Ensuite tâche 8, avec une relecture de la branche par un regard neuf.

## Réglé le 26/12
- Les défauts signalés par `accueil_check.py` et `accueil_gestes.py` : ils ne se reproduisent ni sur `152ac90` ni ici. Cause la plus probable, l'ordinateur chargé par trois contrôles à la fois.
- La bulle qui clignotait une image : il partait chasser entre la décision et la bulle (`parole_check.py --partie coupe`).
- Le sens qui disparaissait avant d'être lu (iPhone SE, texte à 130 %, animal adulte) : la bulle passe sous sa tête en dernier recours.
- Au commit `137f52b` : construction, `check_lessons`, `memoire_check` (+403 Mo, limite 500), les onze gestes de l'accueil et WebKit passaient.

## Comment c'est fait
- `src/lib/useParole.ts` : une horloge de 250 ms décide s'il parle. `src/lib/parole.ts` : le son et la mémoire de l'appareil, `parole_<userId>`. `src/components/Parole.tsx` : la bulle, qui interroge la scène à chaque image (`tete()`, `etat()`).
- Une phrase nouvelle vient d'une leçon relue, sinon elle va dans `NEUVES`, avec l'accord de Glady.
- Tout ce qui bouge : charger `cinetic:cinetic-studio` (demande de Glady).

## Commandes
```
# deux serveurs au plus, chacun son port et son cache ; à relancer après chaque modification du code
TRICHE_CACHE=node_modules/.vite-parole-5371 npx vite --config design/accueil/essai.config.mjs --port 5371
python tools/parole_check.py --port 5371 --partie place --ecran safari --langue lingala --animal chat-gris --age 400 --captures <dossier>
python tools/rencontre_check.py --port 5371 --etapes 1-4 --captures <dossier avec des / et non des \\>   # puis 5-8 sur 5372 ; --parcours erreurs|passe|reprise, --moteur webkit, --clavier
python tools/parole_check.py --port 5371 --partie ouverture|repas|secret|caresse|malade|coupe
node tools/gen_paroles.mjs --env ../../.env [--redo "<texte>" --modele esau], puis python tools/paroles.py, puis … --ecoute
```

## Pièges
- L'ordinateur chargé ralentit tout : la caresse semblait durer 15 s, elle en dure moins de 5 quand il est libre. Rejouer seul avant de croire à un défaut.
- **Contrôles : couper en parts d'environ une minute, lancées en parallèle, deux navigateurs au plus, un seul WebKit**, sans sauter de contrôle.
- « il se tait » dans `parole_check` n'est pas un défaut en soi : il dormait, courait, ou la bulle n'avait pas la place. La raison est écrite à côté.
- Mes serveurs d'essai (5371, 5372) sont arrêtés : aucun lien Wi-Fi ne marche en ce moment. Celui du port 5290 n'est pas à ce chantier : ne pas l'arrêter.
- Les prises de voix brutes sont dans `design/voix/brut/animal/`, hors git, sur cet ordinateur seulement.

## Autres chantiers liés
- Inscription (« La conversation ») : branche `premiers-pas`, `design/connaitre/suivi.md`. Ne pas y toucher.
- Carnet de lingala à jour ici (`docs/lingala/carnet.md`) : à la fusion, garder celui-ci.
