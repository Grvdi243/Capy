# Suivi : l'animal parle sa langue, à la maison

Mis à jour le 26/12/2026, pour continuer dans une nouvelle conversation. Glady a demandé l'arrêt au milieu de la tâche 7 (la rencontre).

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
| 7. La rencontre et la phrase secrète du premier jour | **commencée**, voir ci-dessous |
| 8. Mise en ligne | pas commencée |

## Tâche 7 : ce qui est écrit
648 tests et `tsc` passent. **Rien n'appelle encore la rencontre : l'app se comporte comme avant.** Pas encore vu à l'écran, ni la vie à la maison recontrôlée depuis ces retouches de la bulle.
- `js/parole.js` (testé) : `etapeApres`, `etapeReprise` (quittée en route), `avecNom` (le nom à la place des points), `SENS_SALUT` (les trois sens du premier mot).
- `js/animals.js` : `setRencontre("dort" | "ecoute" | "faim" | "couche" | null)`, la pose où il attend (ni promenade, ni envie, ni coup de folie, ni vue qu'on déplace) ; `emeut("joie" | "saut" | "doute")`.
- `src/components/PetStage.tsx` : prop `rencontre`, commande `emeut`.
- `src/components/Parole.tsx` : la bulle accepte `tenue` (elle reste), `qui` (un nom qui s'allume sur son petit cri), `champ` (on écrit dedans), `sens` (le montrer maintenant), `onDit` (sa voix a fini).
- `src/lib/parole.ts` : `memoireConnue()`, `finitRencontre(m)`, `rencontreVecue()`.

## Tâche 7 : ce qui reste
1. **`src/lib/useRencontre.ts`** (à créer) : les huit étapes, l'une après l'autre, annulables ; noter l'étape avec `retiens(m, { rencontre: n })`.
   - Repas et caresse vrais (`api.eat`, `api.pet`), nom vrai (`api.namePet`). Une erreur de réseau n'arrête rien, elle est dite à la fin.
   - Mauvaise réponse : il doute ou détourne la tête (`refuse`) et redit ; après deux, la bulle montre le sens.
   - Réponse à son salut : la voix des leçons, `wordUrl(langue, "Hola")` (les fichiers `wordUrl` existent, pas les `phraseUrl`).
   - Étape 7 : notre réponse est un bouton déjà rempli, avec la phrase qu'il vient de dire (« Me llamo Glady »).
2. **`src/components/Rencontre.tsx` et `.module.css`** (à créer) : le bas de l'écran, « Passer » en haut à droite, un calque qui bloque le doigt sur la scène sauf pendant la caresse, un voile aux couleurs de l'animal (`COULEURS`, `Pagne`) jusqu'à ce que la pièce soit prête.
   - Trois objets, un seul se mange : le dessin de la portion (`FoodIcon`) et deux objets du lieu (`chat-balle-grelot` et `chat-panier-osier` ; `chien-ballon-pagne` et `chien-coussin-pagne` ; `capybara-ballon-pagne` et `capybara-parasol`).
   - Bas de hauteur fixe, pour que la vue ne bouge pas ; à la scène, donner des marges avec plus de place en haut, pour la bulle. Téléphone couché : garder les deux colonnes de l'accueil.
3. **`Home.tsx`** : pendant la rencontre, seulement la pièce (ni menu, ni jauges, ni leçon, ni fiche, ni urgence, ni farce) ; `useParole` avec `pret: false`. Après : pas de proposition de notifications (`rencontreVecue()`), pas de fiche du nom s'il en a un. « Passer » : finie, et `sessionStorage.name_later`.
4. **`Choose.tsx`** : nouvel animal, plus de champ du nom ; l'adoption pose `rencontre: 1`. Un ancien animal sans nom garde le champ.
5. Textes fr et es (`i18n.ts`) ; fenêtre de triche : « Revivre la rencontre » (`base.mjs` : nom effacé, xp 0, ventre 70 ; `panneau.js` : `parole_<id>` à `{"rencontre":1}`).
6. **`tools/rencontre_check.py`** : parcours juste, avec erreurs, quitté à chaque étape, passé, mouvement réduit, noms de 20 lettres, clavier ouvert ; Chromium et WebKit. `tools/inscription_local.py` à relancer.
7. Relancer **toute** la vie à la maison (`parole_check.py`, toutes les parties) : la bulle a changé.
8. `CLAUDE.md`, puis lien Wi-Fi à Glady. **Arrêt : son avis.** Ensuite tâche 8, avec une relecture de la branche par un regard neuf.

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
python tools/parole_check.py --port 5371 --partie ouverture|repas|secret|caresse|malade|coupe
node tools/gen_paroles.mjs --env ../../.env [--redo "<texte>" --modele esau], puis python tools/paroles.py, puis … --ecoute
```

## Pièges
- **Contrôles : couper en parts d'environ une minute, lancées en parallèle, deux navigateurs au plus, un seul WebKit** (demande de Glady : des commandes plus rapides, sans rien sauter).
- « il se tait » dans `parole_check` n'est pas un défaut en soi : il dormait, courait, ou la bulle n'avait pas la place. La raison est écrite à côté.
- Mes serveurs d'essai sont arrêtés : le lien Wi-Fi donné à Glady (port 5371) ne marche plus.
- Les prises de voix brutes sont dans `design/voix/brut/animal/`, hors git, sur cet ordinateur seulement.

## Autres chantiers liés
- Inscription (« La conversation ») : branche `premiers-pas`, `design/connaitre/suivi.md`. Ne pas y toucher.
- Carnet de lingala à jour ici (`docs/lingala/carnet.md`) : à la fusion, garder celui-ci.
