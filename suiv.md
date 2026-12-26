# Suivi : l'animal parle sa langue, à la maison

Mis à jour le 26/12/2026, pour continuer dans une nouvelle conversation. Les contrôles de la tâche 6 sont finis : **on attend l'essai de Glady**.

## Où travailler
`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\animal-parle` (attention : `Capy\.worktrees`, pas `Capy.worktrees`), branche `animal-parle`. **Rien n'est poussé, rien n'est en ligne.** `public/models/compagnons` est un lien (`node_modules`, une copie) : jamais de `rm -rf`. Le `suivi.md` à la racine appartient à un autre chantier.

- Conception : `docs/superpowers/specs/2026-12-26-animal-parle-maison-design.md`
- Plan, huit tâches : `docs/superpowers/plans/2026-12-26-animal-parle-maison.md` (cases pas cochées ; l'avancement est ici)

## Décidé par Glady
- Teddy (espagnol) et Leo (lingala, anglais) **pour les cinq animaux** : « garder comme t'as dit, parce que c'est trop sinon » (26/12). C'était la réponse à la question « valides-tu cette conception » ; la conception est donc prise comme validée.
- À la maison, il ne parle que la langue apprise ; à l'inscription, français.
- La maison d'abord ; notifications et leçons plus tard. Rien ne déborde, rien n'est trop petit. Jamais professeur, jamais de reproche.
- Voix d'enfant propre, +2 demi-tons, jamais ralentie.

## Où on en est
| Tâche du plan | État |
|---|---|
| 1. Règles, `js/parole.js` | faite, `tests/parole.test.mjs` |
| 2. Voix | faites ; **22 nouvelles phrases que Glady n'a pas encore écoutées** |
| 3. Scène et son | faite |
| 4. Bulle à l'accueil | faite |
| 5. Vie à la maison | faite, `CLAUDE.md` compris |
| 6. Contrôles, puis essai de Glady | contrôles finis ; **essai de Glady attendu** |
| 7. Rencontre et phrase secrète du premier jour | pas commencée |
| 8. Mise en ligne | pas commencée |

Page d'écoute privée des 22 phrases : https://claude.ai/artifact/FpYwWhQ3ipspL6yMQXTucg (source `design/animal-parle/ecoute-maison.html`). Le lien n'a pas encore été donné à Glady avant ce fichier. Scribe comprend toutes les phrases espagnoles et anglaises ; en lingala, seule l'oreille de Glady peut juger.

## Ce qui est vérifié
- **Vie à la maison, sans rien forcer** (iPhone Safari 390 × 664, Chromium) : bonjour avant tout toucher ; le premier toucher le fait entendre ; annonce « Mango parle espagnol, maintenant » ; silence après le bonjour et menu ouvert ; faim ; « Gracias » après le repas ; pas de second bonjour ; phrase secrète avec son sens, une seule fois ; longue caresse ; malade qu'on touche.
- **Place de la bulle**, mesurée à chaque image, aucun défaut : iPhone SE (normal et texte 130 %), Safari (normal et 130 %), 430 × 932, Android 360 × 640, téléphone couché, tablette, ordinateur en sombre ; trois langues, trois lieux, bébé et adulte. Pas toutes les combinaisons.
- 645 tests, `tsc`, `oxlint` (26 avertissements, comme avant), `check_lessons`, construction, `memoire_check` (+403 Mo, limite 500), onze gestes d'`accueil_gestes`, WebKit, 393 × 852, mouvement réduit, nuit : tout passe le 26/12.

## Réglé le 26/12 (reprise)
- **Les deux outils de l'accueil** : aucun défaut, ni sur `152ac90` ni ici, soin et rideau répétés quatre fois. C'était l'ordinateur chargé par trois contrôles à la fois. Deux à la fois au plus.
- **Bulle qui clignotait une image** : il partait chasser entre la décision et la bulle. Il s'arrête maintenant dès la décision, et reste jusqu'à la fin de sa phrase (`--partie coupe`).
- **Sens qui disparaissait avant d'être lu** (iPhone SE, texte à 130 %, animal adulte) : la bulle passe sous sa tête en dernier recours.

## La suite
1. Donner à Glady la page d'écoute et le lien Wi-Fi pour l'essayer sur son iPhone. **Attendre son avis.**
2. Tâche 7, second essai de Glady, puis tâche 8. Pousser : seulement sur un oui explicite.

## Comment c'est fait
- `js/parole.js` (pur) : phrases, moments, délais, `secretDe`, `lisGarde`, `placeBulle`, `gene`. Une phrase nouvelle vient d'une leçon relue, sinon elle va dans `NEUVES`, avec l'accord de Glady.
- `src/lib/useParole.ts` : une horloge de 250 ms décide s'il parle. `src/lib/parole.ts` : le son (sortie des bruitages) et la mémoire de l'appareil, `parole_<userId>`. `src/components/Parole.tsx` : la bulle.
- `js/animals.js` : `tete()`, `etat()`, `setParle()`, `viens()`. La bulle **interroge** la scène à chaque image, rien à rebrancher au retour d'une leçon. Ses cris passent par `crie()`, muets quand il parle. `rig.coiffe` (`js/squelette.js`) : la tête avec les oreilles.
- Bandeau `parle` (`js/bandeau.js`), texte `speaksNow` (`i18n.ts`). Fenêtre de triche, onglet Moments : « Il parle » et « Comme la première fois qu'il parle ».
- Pour la rencontre, déjà prêts : `garde.rencontre` (1 à 8, « finie » ou `null`), les phrases `salut`, `contente`, `quelnom`, `monnom`, `tonnom` et leurs voix, `cadenas` dans la bulle. Restent `rencontre(pose)` dans la scène, `Rencontre.tsx`, et la marque posée par `Choose.tsx`.

## Commandes
```
# un serveur par contrôle, chacun son port et son cache ; à relancer après chaque modification du code
TRICHE_CACHE=node_modules/.vite-parole-5371 npx vite --config design/accueil/essai.config.mjs --port 5371
python tools/parole_check.py --port 5371 --partie place --ecran safari --langue lingala --animal chat-gris --age 400 --captures <dossier>
python tools/parole_check.py --port 5371 --partie ouverture|repas|secret|caresse|malade
node tools/gen_paroles.mjs --env ../../.env [--redo "<texte>" --modele esau], puis python tools/paroles.py, puis … --ecoute
```

## Pièges
- « il se tait » dans `parole_check` n'est pas un défaut en soi : il chassait, courait, dormait, ou la bulle n'avait pas la place. La raison est écrite à côté.
- Mes serveurs d'essai (5371 à 5373) sont arrêtés.
- Les prises de voix brutes sont dans `design/voix/brut/animal/`, hors git, sur cet ordinateur seulement.
- « Ven aquí » était mal comprise à partir de la leçon : relue « ¡Ven aquí! » par Esaú (`AUTREMENT` dans `gen_paroles.mjs`).

## Autres chantiers liés
- Inscription (« La conversation ») : branche `premiers-pas`, `design/connaitre/suivi.md`. Ne pas y toucher.
- Carnet de lingala à jour ici (`docs/lingala/carnet.md`) : à la fusion, garder celui-ci.
