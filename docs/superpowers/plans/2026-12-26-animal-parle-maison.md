# L'animal parle sa langue, la maison : plan

> **Pour qui exécute :** `superpowers:executing-plans`, dans la session (choix de Claude : les tâches partagent les mêmes interfaces, et Glady veut avancer sans être sollicité entre les étapes). Cocher au fur et à mesure.

**But :** à la maison, l'animal parle avec sa vraie voix dans la langue apprise ; on le rencontre le premier jour ; sa phrase secrète se comprend le jour de la bonne leçon.

**Architecture :** toutes les règles (quoi dire, quand, où poser la bulle, la phrase secrète, la marque de la rencontre) sont pures, dans `js/parole.js`. La scène ne connaît pas la parole : elle répond à deux questions (`tete()`, `etat()`) et obéit à trois ordres (`parle(on)`, `viens()`, `rencontre(pose)`). `Parole.tsx` interroge la scène à chaque image, au lieu d'attendre qu'elle prévienne : rien à rebrancher quand la scène est reprise après une leçon.

**Technique :** React 19, Three.js, Web Audio (`sfxOutput`), ElevenLabs (`eleven_voice_changer_v2`), ffmpeg, Playwright.

**Conception :** `docs/superpowers/specs/2026-12-26-animal-parle-maison-design.md`

## Règles communes
- Il ne dit que des phrases de leçons relues ; exceptions : « donne-moi un nom », « je m'appelle… », « Come here », et le féminin de « contento » et « enfermo ».
- Jamais professeur, jamais de reproche. Rien ne déborde de l'écran, rien n'est trop petit (texte : 28 px, 22 si la phrase est longue, jamais moins de 20 ; deux lignes au plus).
- Voix : Teddy en espagnol, Leo en lingala et en anglais, +2 demi-tons, jamais ralenties, **pour les cinq animaux**.
- Aucune migration, aucune donnée envoyée. Ce qui est vu est gardé sur l'appareil sous `parole_<userId>`.
- Couleurs, ombres et polices par les variables de `global.css`. Mouvement réduit : un fondu.
- Contrôles muets (`import silence`), un seul WebKit à la fois. Rien n'est poussé sans le oui de Glady.

## À surveiller (ce que la conception laisse deviner)
1. L'app reste ouverte en arrière-plan des heures (iPhone) : au retour, c'est une nouvelle ouverture, il redit bonjour. → test tâche 1.
2. Stockage refusé ou illisible (navigation privée) : il parle quand même, rien ne plante. → test tâche 1.
3. Fichier de voix absent ou réseau coupé : la bulle s'affiche, reste le temps de lire, puis s'en va. → tâche 3.
4. Il s'endort, part en promenade ou un coup de folie démarre pendant qu'il parle : la bulle s'efface proprement. → tâche 4.
5. Le nom de l'animal ou le prénom fait 20 lettres. → tâches 4 et 7.

---

### Tâche 1 : les règles, `js/parole.js`
**Fichiers :** créer `js/parole.js`, `tests/parole.test.mjs`.

**Produit :**
- `VOIX_ANIMAL = { espagnol: 'teddy', lingala: 'leo', anglais: 'leo' }`, `paroleUrl(langue, texte): string` (`audio/animal/<voix>/<langue>/<phraseKey>.mp3`)
- `DIT[langue][cle] = { t, tr, lu? }`, clés : `salut matin apresmidi soir faim faim2 merci ennui bien malade contente quelnom monnom tonnom secret`, et `malade_f`, `contente_f` en espagnol ; `NEUVES` : les textes hors leçons
- `phraseDe(langue, moment, { femelle, heure, rand }): { cle, t, tr }` ; moments : `bonjour faim ennui merci bien malade contente secret salut quelnom monnom tonnom`
- `secretDe(langue, course): { id, lecon, t, tr, sens }`
- `ouvre(garde, maintenant): Seance`, `prochain(seance, vu): Moment | null`, `repond(seance, moment, maintenant): boolean`, `aDit(seance, moment, maintenant)`
- `lisGarde(texte): Garde` et `Garde = { bonjour, annonce, secret, rencontre }` (`rencontre` : `null | 1..8 | 'finie'`)
- `placeBulle({ l, h, haut, bas, boutons, tete, bulle }): { x, y, cote, pointe } | null`

- [ ] Tests d'abord : chaque texte est dans une leçon `verified` de sa langue, sauf `NEUVES` ; son sens est celui de la leçon ; bonjour à 6 h, 13 h, 21 h ; bonjour une fois par ouverture et pas deux en 4 h ; un seul besoin par ouverture, la faim avant l'ennui, 20 s après le bonjour ; malade : aucun besoin ; réponses à 2 minutes d'écart ; secret : une seule fois, avant un besoin, jamais pendant la rencontre ; retour après 30 min cachée = nouvelle ouverture ; `lisGarde` d'un texte cassé = garde vide ; `placeBulle` : dessus, à côté du côté opposé aux boutons, `null` si rien ne tient, jamais hors du cadre ni sur la tête (balayage de positions).
- [ ] Les voir échouer (`node --test tests/parole.test.mjs`), écrire, les voir passer, commit.

### Tâche 2 : les voix
**Fichiers :** créer `tools/gen_paroles.mjs`, `tools/paroles.py`, `public/audio/animal/…`, `design/animal-parle/ecoute-maison.html` ; déplacer `son_propre.py` vers `tools/`.

- [ ] `gen_paroles.mjs` : source = le MP3 de la leçon (Matilda, Abi, Abigail), ou une lecture neuve pour `NEUVES` ; puis `voice-changer` vers Teddy ou Leo ; brut gardé dans `design/animal-parle/voix/essais/` (hors git) ; ne refait que ce qui manque. Les 7 phrases déjà validées repartent de leur brut, sans nouvel appel.
- [ ] `paroles.py` : `egal(monte(x, 2))`, écrit les MP3 publics. Le test de la tâche 1 vérifie que chaque phrase a son fichier.
- [ ] Réécoute par Scribe (espagnol, anglais) : refaire ce qui est mal compris. Lingala : à l'oreille de Glady.
- [ ] Page d'écoute privée pour Glady (nouvelles phrases seulement). Commit.

### Tâche 3 : la scène et le son
**Fichiers :** modifier `js/animals.js`, `js/emotes.js`, `src/components/PetStage.tsx` ; créer `src/lib/parole.ts`.

**Produit :** sur la scène et `PetStageHandle` :
- `tete(): { x, y, haut, r } | null` (px dans le cadre : milieu de la tête, son sommet, sa demi-largeur)
- `etat(): { libre, dort, mange, soigne, touche, cri } | null` (`libre` : rien de ce qui le fait taire ; `touche`, `cri` : secondes écoulées depuis)
- `parle(on: boolean)` : bulles d'émotion et cris (`hello_`, `pet_`, `whimper_`) muets, pas de coup de folie, il s'arrête et nous regarde s'il flânait
- `viens(): boolean` : il vient devant nous
- `src/lib/parole.ts` : `prepare(urls)`, `joue(url): { duree } | null`, `tais()`, `sonPret()`, `garde` lue et écrite par compte

- [ ] `emotes.muet` ; cris par une seule fonction `crie()` ; `tranquille` refuse pendant qu'il parle.
- [ ] `joue` : par `sfxOutput()`, baisse la musique, la remonte à la fin ; `null` si le son n'est pas prêt, coupé ou absent.
- [ ] Vérifier dans la vraie app : `tete()` suit la tête (bébé, adulte, trois lieux), encore juste au retour d'une leçon. Commit.

### Tâche 4 : la bulle à l'accueil
**Fichiers :** créer `src/components/Parole.tsx`, `Parole.module.css` ; modifier `src/screens/Home.tsx`, `src/lib/i18n.ts`, `js/bandeau.js` et son test, `tools/triche/panneau.js`.

**Produit :** `<Parole stage marges langue femelle parole onFin />` ; `parole: { cle, t, tr, sens?, ouvert?, cadenas? } | null`.

- [ ] Taille essayée 28, 24, 22, 20 px (en `rem`) jusqu'à deux lignes et une place ; mots allumés sur la durée du son ; reste le temps de la voix + 3 s ; toucher : sens dessous, il redit, + 4 s ; pas de place : il se tait.
- [ ] Sans son au départ (iPhone) : le premier toucher le fait entendre si la bulle est là.
- [ ] Elle s'efface dès que `etat().libre` devient faux, ou s'il n'a plus de place pendant 0,4 s.
- [ ] Fenêtre de triche : ligne « Il parle » (chaque moment). Commit.

### Tâche 5 : la vie à la maison
**Fichiers :** créer `src/lib/useParole.ts` ; modifier `Home.tsx`, `CLAUDE.md`.

- [ ] Une horloge de 250 ms : silence si fiche, menu (`[role=dialog]`), message flottant, arrivée en cours, retour depuis moins de 2 s, ou `!etat().libre` ; sinon `prochain`.
- [ ] Gestes : repas fini et soin fini → `merci` ; trois caresses comptées de suite → `bien` ou la phrase secrète comprise ; malade touché → `malade`. En attente 12 s au plus.
- [ ] Phrase secrète comprise : `viens()`, puis le sens tout seul. Annonce des comptes d'avant à la place du bandeau (`parle`, juste avant `caresse`), une seule fois.
- [ ] Commit.

### Tâche 6 : le contrôle à l'écran, puis l'essai de Glady
**Fichiers :** créer `tools/parole_check.py`.

- [ ] Mesure chaque cas de la partie 4 de la conception et échoue si la bulle sort, touche la tête, un bouton ou les jauges, ou est trop petite. Lancer par écran, plusieurs à la fois sous Chromium, un seul WebKit.
- [ ] Regarder une dizaine de captures, clair et sombre. `tsc`, `oxlint`, tests, `check_lessons`, `build`, `accueil_check`, `accueil_gestes`, `memoire_check`.
- [ ] Lien Wi-Fi pour l'iPhone et page d'écoute à Glady. **Arrêt : son avis.**

### Tâche 7 : la rencontre et la phrase secrète du premier jour
**Fichiers :** créer `src/components/Rencontre.tsx`, `.module.css` ; modifier `js/animals.js` (`rencontre(pose)` : `dort | ecoute | faim | couche | null`, ni folie, ni envie, ni promenade), `Home.tsx`, `Choose.tsx` (plus de champ du nom pour un nouvel animal ; pose la marque), `panneau.js`.

- [ ] Les huit étapes de la partie 1 de la conception, reprise à l'étape gardée, « Passer » toujours là, étapes 6 et 7 sautées si le nom est connu ; `eat` et `pet` vrais ; erreur réseau dite à la fin.
- [ ] La place de la bulle est réservée d'avance (marges de la rencontre).
- [ ] `tools/rencontre_check.py` : parcours juste, avec erreurs, quitté à chaque étape, passé, mouvement réduit, noms de 20 lettres, clavier ouvert ; Chromium et WebKit. Relancer aussi `inscription_local.py`.
- [ ] Second essai de Glady. **Arrêt : son avis.**

### Tâche 8 : mise en ligne
- [ ] Fusionner `origin/main`, tout relancer, une relecture de la branche par un regard neuf, `CLAUDE.md` à jour. Pousser **seulement sur un oui explicite**.
