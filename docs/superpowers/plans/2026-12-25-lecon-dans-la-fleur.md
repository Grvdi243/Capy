# La leçon dans la fleur : plan

> Exécution : directement dans la session, étape par étape (superpowers:executing-plans). Cocher au fur et à mesure.

**But :** l'exercice et la fin de leçon se jouent dans une fleur qui se colore à chaque bonne réponse, avec les deux animaux dedans.
**Architecture :** un écran `SeanceScreen` tient la fleur et une seule scène 3D transparente ; `QuizScreen` et `EndScreen` se remplacent par-dessus. Les règles (places, ressorts, attente de la voix) sont pures et testées ; la fleur est pilotée hors de React, par une poignée.
**Outils :** React 19, Motion, Three.js 0.170, Web Animations, Web Audio, `node --test`, Playwright (Python).
**Conception :** `docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md` (en cas de doute, la démo `design/maquettes-reussite/lecon.js` a raison).

## Contraintes
- Une part = le premier essai, comme la note. Jamais une couleur que le score ne dit pas.
- La question suivante attend l'animation **et** la voix, puis **0,8 s** ; jamais plus de **6 s** pour une voix.
- Voix automatique **0,48 s** après l'arrivée ; jamais sur « À toi de dire » ni dans la scène ; annulée dès qu'on répond, touche le micro ou quitte.
- 6 couronnes ; l'animal ne descend pas sous **88 px** ; aucun écran ne défile (iPhone SE, petit Android, texte à 130 %).
- `NERF` = **1,32**, passage d'une attitude à l'autre en **0,13 s** ; jamais une pose posée d'un coup.
- Un seul contexte 3D pour toute la séance, ouvert et fermé par `js/rendu.js`. 30 images/s au repos, 60 en mouvement.
- Contenu, notes, pièces, xp, mémoire des phrases, hors ligne : inchangés. Aucune migration.
- Couleurs par `--fleur-*` dans `global.css`. Textes : français et espagnol, `fr()`. Jamais « jeu ». Rien ne part en ligne sans l'accord de Glady.

## À surveiller (chacun a son contrôle dans l'étape indiquée)
1. On quitte pendant l'attente (animation, voix, 0,8 s) : rien ne doit avancer ni parler ensuite (étape 7).
2. Voix coupée, fichier absent, lecture refusée : la leçon continue sans rester bloquée (étape 3).
3. Leçon reprise alors que la question en cours a déjà un premier essai raté : sa part reste vide même si on réussit (étapes 1 et 7).
4. Modèle 3D lent, absent ou carte graphique en panne : la fleur et la leçon marchent sans animal (étape 4).
5. Le micro est touché avant le départ de la voix automatique : rien n'est joué dans l'enregistrement (étape 7).

## Étapes

### 0. Préalable : la mémoire des scènes
- [x] Fusionner `memoire-scenes` (f489fbf) : `js/rendu.js` (`creerRendu(options)` → rendu avec `fermer()`), exigé par `tests/rendu.test.mjs` pour toute scène. `npm test` passe.

### 1. `js/fleur.js` et `tests/fleur.test.mjs` (pur)
**Donne :**
- `couronnes(n): number[]` : parts par couronne, celles du centre servies d'abord ; moins de 6 questions : une part par couronne.
- `place(n, i): { c, p }` : la couronne et la part de la question `i`.
- `partDe(run, step): number` : rang de l'exercice parmi les notés qui ne sont pas des rattrapages (par `root`), `-1` pour une carte non notée.
- `etat(run, fleur?): { n, justes: number[], ratees: number[] }` : la fleur d'un déroulé (reprise, fin) ; `fleur = { n, justes, places: number[][] }` pour des erreurs refaites.
- `partsDe(run, step, fleur?): number[]` : les parts qu'une réponse colore (plusieurs si le même exercice était raté deux fois).
- `pleine(n, c, justes): boolean` : couronne sans trou.
- `placesDe(run, erreurs, nom): number[][]` : pour chaque erreur à refaire, ses parts dans la fleur d'origine ; `nom` = `exoDe` de `js/notes.js`.
- [x] Tests d'abord : `couronnes(15)` = `[3,3,3,2,2,2]`, `(11)` = `[2,2,2,2,2,1]`, `(4)` = `[1,1,1,1]`, `(0)` = `[]` ; la somme vaut toujours `n` ; `place(15, 0)` = `{c:0,p:0}`, `place(15, 9)` = `{c:3,p:0}` ; un rattrapage rend la part de sa racine ; une carte « Nouveau » rend -1 ; premier essai raté puis réussi : la part est dans `ratees` ; deux parts du même exercice raté : `placesDe` rend les deux ; après des erreurs refaites, `justes` = anciennes + nouvelles, sans doublon.
- [x] Écrire, tests verts, commit.

### 2. `js/mouvement.js` et `tests/mouvement.test.mjs` (pur)
La démo déménage ; `design/maquettes-reussite/mouvement.js` devient `export * from '../../js/mouvement.js'` et `paquet.sh` copie le vrai fichier.
**Donne en plus :** `attitude(nom, { ferme }): { duree, pose(t) }` (`duree` infinie pour `repos`, `ecoute`, `fier`, `danse`, et les nouvelles `desole`, `couche`), `melange(a, b, k)` (fondu de deux poses, champs absents = neutres : `e` et `gros` 1, le reste 0), `vexePose` rend aussi `gros`.
- [x] Tests : `NERF` = 1,32 ; `VEXE`, `PASSAGE`, `SAUT` finissent sur la pose de repos (écart < 0,05) ; aucun saut entre deux images à 60 i/s (< 0,12 par canal, hors `phase`) pour toutes les attitudes ; une boucle finit où elle commence ; `melange(a,b,0)` = a, `(a,b,1)` = b.
- [x] Écrire, tests verts, commit.

### 3. `voiceEnd()` et `debloqueVoix()` dans `js/voice.js`
- `voiceEnd({ max = 6000 }): Promise<void>` : tenue quand plus aucune voix ne parle. Une voix remplacée ne libère pas l'attente de la suivante (jeton `seq`). Tenue aussi à l'arrêt, en cas d'échec, voix coupée, ou après `max`. Ne pas s'appuyer sur `pause` : l'événement de l'ancienne voix arrive après le départ de la nouvelle.
- `debloqueVoix()` : dans un toucher, joue une fois un silence (`blob:`, permis par la CSP) sur le lecteur partagé, sans baisser la musique. Appelé par `setView` (`context.tsx`) quand la vue suivante est `quiz` : tous les chemins vers un exercice y passent.
- [x] Tests avec un faux `Audio` : tenue à `ended` ; pas tenue par la fin de la première quand une seconde l'a remplacée ; tenue à `stopVoice`, à une lecture refusée, voix coupée, sans voix ; tenue après `max` si rien n'arrive ; `debloqueVoix` ne rejoue pas son silence et n'interrompt jamais une voix.
- [x] Écrire, tests verts, commit.

### 4. La scène des deux animaux
**Fichiers :** `js/scene-fleur.js`, `js/squelette.js` (`fache`), `design/apercu-fleur.html`.
- `pose({ …, fache })` : paupières inclinées de ±0,55 vers le nez (ordre `ZYX`), comme `filmer-fluide.html`.
- `createSceneFleur(container, { moi, autre })` ; `moi`, `autre` = `{ species, look, tenue, age, malade? } | null`. Rend :
  `coeur(nom, ensuite = 'repos')`, `moque(cote, dos): Promise<void> | null` (null : personne), `appelle()` (charge l'autre), `place({ x, y, taille, autre: { y, taille } })` en px, `calme()` (coupe la colère), `dispose()`.
- Chaque animal est dessiné dans son carré (`setViewport`) avec la caméra des films (angle 24, à 3,35 fois sa hauteur) : même image que la démo, sans déformation sur les côtés. Le côté inverse `cap`, `headYaw`, `headRoll`, `z`.
- Malade : `couche` au centre, ni saut ni colère. Mouvements réduits : pose fixe, l'autre apparaît sur place. Échec de chargement ou de contexte : tout répond, rien ne s'affiche (`console.warn`).
- [x] Aperçu sans compte (choisir les deux animaux, chaque attitude, moquerie des deux côtés, malade, mouvements réduits), captures des dix compagnons sous Chromium et WebKit, regardées. Commit.

### 5. La fleur : dessin, couleur, effets, sons
**Fichiers :** `src/components/Fleur.tsx` + `Fleur.module.css`, `js/fleur-son.js`, `js/fx.js` (formes `petale`, `anneau`), `src/styles/global.css` (`--fleur-*`), `tests/palette.test.mjs`.
**Donne :** `<Fleur ref>` et sa poignée :
`montre({ n, justes, ratees })` (sans animation), `juste(parts, ou: { x, y }): Promise<void>`, `ratee(parts)`, `vexe(): void` (l'autre vient, le mien se vexe), `desole()`, `attitude(nom)`, `cadre(rect | null)`.
- Valeurs de la démo : flot 330 ms, 90 ms, 430 ms ; part 460 ms + 34 ms par pétale ; couronne finie : +1300 ms ; puis 640 ms. Tours de 38 + 9c s, sens alternés, 5 s pendant la fête.
- `js/fleur-son.js` : `accord(n, vol)`, `souffle()`, par `sfxOutput()` : coupés avec les bruitages.
- La veine et le « Pfff ! » sont posés en HTML à côté de la tête, comme la démo ; `HA HA` aussi.
- [x] Palette : texte du bouton sur `--fleur-1` ≥ 4,5 et contour vide ≥ 3 sur le fond, dans les trois thèmes. Aperçu complété (une leçon de 15 parts qu'on colore au doigt). Commit.

### 6. `SeanceScreen` et les hauteurs
**Fichiers :** `src/screens/Seance.tsx`, `src/App.tsx`, `src/screens/Lesson.tsx`.
- `App.tsx` : une seule clé `seance` pour les vues `quiz` et `end`. Les deux animaux sont **figés à l'ouverture** (`useState`).
- `SeanceScreen` reçoit `view` en propriété (figée par `AnimatePresence` pendant la sortie), jamais par `useApp()` ; pas d'`AnimatePresence` à l'intérieur : `QuizScreen` et `EndScreen` sont montés tour à tour.
- `useFleur()` donne la poignée ; `<PlaceFleur />` réserve la hauteur dans le flux de l'écran et transmet son cadre. Hauteurs : 215 px, puis 185, 155 et 133 aux crans `data-serre` 1, 2, 3 ; taille de la fleur = 2,03 × hauteur, au plus 1,12 × largeur ; animal = 0,664 × hauteur. **Aucune transition sur cette hauteur** (`ajuste.ts` lirait une valeur en cours). Place lue par `offsetLeft` / `offsetTop` : l'écran entre en glissant, `getBoundingClientRect` serait décalé.
- Dernier recours, si l'écran défilerait encore au cran 3 (`data-defile`) : plus de fleur, plutôt qu'un écran qui défile.
- Les cartes `simple` (étape 7) et `defilement_check.py` (étape 8) sont faits ici : mesurer les anciennes cartes ne dirait rien.
- App installée (iOS 26) : `html` prend la couleur de la nuit, comme `Welcome.module.css`.
- Pas de fleur : carte `scene`, téléphone couché (≤ 500 px de haut).
- L'écran de fin garde son papier actuel jusqu'à l'étape 9.
- [x] Essai aussitôt avec les cartes les plus longues : iPhone SE, Safari 390 × 664, petit Android, texte à 130 %. Commit.

### 7. L'exercice dans la fleur
**Fichiers :** `src/screens/Lesson.tsx`, `src/components/Carte.tsx` (mode `simple`), `Tiles.tsx`, `Pairs.tsx`, leurs CSS ; `js/taunt.js`, `Taunt.tsx`, `apercu-narguer.html` supprimés.
- Cartes de la démo : blanche, consigne en haut, réponses dessous ; « Nouveau » garde son dos et son retournement.
- `answer` reçoit l'élément touché (départ du flot). Suite = `Promise.all([fleur.juste(…), voiceEnd()])` puis 800 ms. Réussie au deuxième essai ou paires ratées : pas de part, deux notes douces, 700 ms, même attente. Un jeton annule tout au départ de l'écran.
- Enregistrée dès la réponse : juste, on sauve `advance(run, true, pool)` (sinon la même question reviendrait à la reprise) ; ratée, `noteFirst`. Quitter pendant l'attente de la dernière question : la leçon se termine (`finish`).
- Voix qui part seule, liste fermée : `new`, `qcm` sans `reverse`, `tiles` `native`. Jamais la phrase à construire : elle donnerait la réponse. `SayPanel` prévient au toucher du micro (`onMic`).
- « comment dit-on » et transformation dans la langue apprise : la bonne réponse est lue quand on la touche, si elle a sa voix.
- Moquerie : `tauntDue`. L'autre absent ou malade : `desole()`. La série de 3 garde `streak`, sans venue dans un coin (`cheerDue` ne sert plus qu'au son).
- Vibrations de la démo (`navigator.vibrate`).
- [x] Contrôle `tools/fleur_check.py` : une leçon jouée en entier, parts = note, quitter pendant l'attente, reprise avec un premier essai raté, micro touché avant 0,48 s, rythme (jamais une question avant la fin de la voix + 0,6 s, sous Chromium). Commit.

### 8. Outils adaptés, puis essai de Glady
- [x] `defilement_check.py` et `habitudes_check.py` attendent la question suivante au lieu d'un délai fixe ; `apercu-cartes.tsx` dans `SeanceScreen` ; `memoire_check.py --quoi lecon` (10 leçons de suite).
- [ ] Tous les contrôles, puis **lien donné à Glady pour son iPhone (chaleur, fluidité, voix). Attendre son avis avant l'étape 9.**

### 9. La fin et « Refaire mes erreurs »
- `finish` lit l'ancienne note **avant** `noteSeance` ; la vue `end` reçoit `fleur: { n, justes }` et `avant?: number` ; la vue des erreurs, `fleur: { n, justes, places }` (leçon entière seulement).
- `Fleur` : `fete({ justes, n, grande }): Promise<void>` ; grande à 8/10 ou plus, douce sinon (ni éclats ni jingle).
- Erreurs refaites avec leur fleur : note, verdict, son et fête viennent de `fleur.justes.length / fleur.n` ; `good` / `total` restent ceux des erreurs pour `finir` et les pièces.
- `EndScreen`, de haut en bas : note et « La dernière fois / Aujourd'hui » (leçon entière déjà notée), verdict, « Tu sais maintenant dire », pièces et prononciation, boutons actuels.
- [ ] Refaire ses erreurs colore les trous et affiche la note de la leçon (14/15) ; contrôles de hauteur sur la fin. Commit.

### 10. Finitions
- [ ] Trois thèmes, clair et sombre, mouvements réduits, mémoire sur 10 leçons, iPad et ordinateur ; `CLAUDE.md` (parcours, structure, règle de la rosace), `FUTUR_FEATURES.md`, `suivi.md`. Puis Glady décide de la mise en ligne.
