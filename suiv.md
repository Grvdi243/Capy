# Suivi : l'animal parle sa langue, à la maison

Mis à jour le 26/12/2026 (troisième session). Tout est **en ligne depuis le 26/12/2026** (« pousse » de Glady). Reste son avis sur un vrai iPhone.

## Où travailler
`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\animal-parle` (attention : `Capy\.worktrees`, pas `Capy.worktrees`), branche `animal-parle`. Poussée sur `main` le 26/12/2026. `public/models/compagnons` est un lien (`node_modules`, une copie) : jamais de `rm -rf`. Le `suivi.md` à la racine appartient à un autre chantier.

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
| 7. La rencontre et la phrase secrète du premier jour | faite, tous les contrôles passés |
| 8. Mise en ligne | faite le 26/12/2026 |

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

## Ce qui reste
1. L'avis de Glady sur son iPhone. Pour revoir la rencontre : `npx vite --config design/accueil/essai.config.mjs --port 5371`, fenêtre de triche, onglet Moments, « Revivre la rencontre ».
2. L'inscription (branche `premiers-pas`, autre session) : l'animal y est déjà réveillé et nommé. Elle part de l'étape 2 (`retiens(m, { rencontre: 2 })`, une fois connecté, avant `route`) ; 6 et 7 se sautent d'elles-mêmes, il a un nom.

Relecture par un regard neuf : trois petits défauts corrigés (fin qui attendait un réseau muet, erreurs affichées pendant la caresse sans réseau, notifications jamais proposées tant que l'app vit ; `rencontre_check.py --reseau muet|coupe`). Trouvé en vérifiant en ligne : malade, avec sa fête de croissance en attente, il restait muet (`parole_check.py --partie fete`). Laissé, jamais vu : un bonjour qui n'aurait aucune place à l'écran est retenté sans fin.

Pas vérifié : un vrai iPhone (clavier, son au premier toucher).

## Réglé le 26/12
- L'échec de `--partie secret` était un **vrai défaut** : à l'ouverture, le hasard pouvait l'envoyer se promener ou dormir avant son bonjour ou sa phrase secrète. Il reste maintenant près de nous tant qu'il a l'un ou l'autre à dire (`setReste`). Reproduit et tenu par `--promeneur`.
- Les textes de la rencontre disaient « il » à une femelle : accordés.
- Le vrai début (inscription, vitrine, fête, voile, chez lui) a été joué à l'écran : angora blanc et lémur roux.
- `accueil_check.py` et `accueil_gestes.py` regardaient trop tôt (écran de chargement, vue pas encore posée) : ils attendent `vue_posee`.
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
