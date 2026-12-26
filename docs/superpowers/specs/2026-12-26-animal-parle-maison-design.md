# L'animal parle sa langue, étape 1 : la maison

26/12/2026. **Validée par Glady le 26/12/2026**, Teddy et Leo pour les cinq animaux. Démo validée le même jour (« C'est parfait comme ça. Tout est bien dit, tout est bien prononcé, les voix sont belles ») : https://claude.ai/artifact/3imuHAvNMGdUT8mGDwcj5Z, source `design/animal-parle/`. Relue par un constructeur et un avocat du diable, corrigée d'après eux.

## Pourquoi
Glady veut de l'émotion dès le premier écran, s'attacher à son animal en quelques secondes, y penser hors de l'app, et que ça dure plus d'une semaine. L'idée : **l'animal ne parle que la langue qu'on apprend. On apprend pour le comprendre.** Aujourd'hui il ne dit rien à l'accueil et parle français ailleurs : apprendre ne change rien à la relation.

## Ce qu'on fait, ce qu'on ne fait pas
**Cette étape**
1. **La rencontre** : juste après avoir choisi son animal, on la vit chez lui, dans la vraie pièce en 3D.
2. **La vie à la maison** : sur l'accueil, il dit de temps en temps ce qu'il ressent, dans la langue apprise.
3. **La phrase secrète** : dite le premier jour, non traduite ; on la comprend quand on réussit sa leçon.

**Plus tard** (décidé par Glady : la maison d'abord) : notifications, leçons et leur fin, Espionner, urgences. Ils restent en français. Soif et sommeil aussi : à voir après quelques semaines d'usage.

**Jamais** : un professeur ; un reproche ou un chantage (« tu m'as abandonné ») ; une série de jours qu'on perd ; un besoin raté parce qu'on n'a pas compris ; une bulle qui dérange ce qu'on est en train de faire ; une répétition des jauges (c'est ce qui avait fait retirer la bulle d'humeur le 24/12).

## Décidé par Glady
- Il ne parle que la langue apprise à la maison. À l'inscription (« La conversation », autre chantier), il parle français.
- Voix d'enfant, jamais robotique. Pour le renard : Teddy en espagnol, Leo en lingala et en anglais, montées de 2 demi-tons sans être ralenties.
- C'est lui qui demande un nom, puis dit comment il s'appelle, puis demande le nôtre.
- **Le placement** : rien ne déborde de l'écran, rien n'est trop petit.

## Les façons de faire
- **A. La maison d'abord** (choisie) : on vit l'idée quelques jours avant de toucher aux notifications.
- B. Tout d'un coup : plus fort, plus long, et une notification pas comprise peut faire rater un besoin.
- C. Seulement la rencontre : rapide, mais il reparle français le lendemain.

Pour la scène de la rencontre : **la vraie pièce 3D**, pas le film de la démo. Le film ne montre qu'un renard bébé ; la vraie pièce marche avec les cinq animaux, et l'accueil qui suit est le même endroit.

## 1. La rencontre
Elle remplace le champ du nom de la vitrine (`Choose.tsx`) : il est adopté, fait la fête, puis on arrive chez lui. La fête reste à l'écran tant que sa pièce n'est pas prête.

**Quand** : l'adoption d'un nouvel animal pose une marque sur l'appareil, par compte : à faire, puis l'étape en cours, puis finie. **Elle seule décide.** Pas de marque (compte d'avant, icône réinstallée, autre appareil) : pas de rencontre, et la fiche du nom s'ouvre comme aujourd'hui s'il n'a pas de nom.

**Pendant la rencontre**, l'accueil ne montre que la pièce : ni menu, ni jauges, ni leçon, ni aucune fiche ; **ni coup de folie, ni envie, ni promenade**. En bas, une phrase en français dit quoi faire. Un petit « Passer » en haut à droite, toujours là.

| | Il fait | Il dit | On fait |
|---|---|---|---|
| 1 | dort dans la pièce | | on le touche doucement |
| 2 | se réveille, nous regarde | Hola / Mbote / Hi | on devine le sens parmi trois, puis on lui répond d'un toucher |
| 3 | va à sa gamelle vide, ou regarde par terre | Tengo hambre / Nazali na nzala / I want to eat | on lui donne à manger (trois objets, un seul se mange) |
| 4 | mange, revient vers nous | | on le caresse |
| 5 | se couche contre nous | Estoy contento ou contenta / Nazali malamu / I'm full | on touche la bulle pour le sens, ou n'importe où pour continuer |
| 6 | attend | Dame un nombre / Pesa ngai kombo / Give me a name | on écrit son nom dans sa bulle |
| 7 | saute de joie | ¡Me llamo…! / Kombo na ngai… ! / My name is…! puis ¿Cómo te llamas? / Kombo na yo nani ? / What's your name? | on touche la réponse, déjà remplie avec notre prénom |
| 8 | tout doux | Hola, <prénom>, puis **la phrase secrète** | « Tu la comprendras à la leçon 6 » |

Puis le menu, les jauges et la leçon apparaissent en fondu : on est chez lui.

- **Aucune voix ne connaît les prénoms** : le nom écrit s'allume sur le petit cri de l'animal, comme dans la démo.
- **Ce qu'il sait déjà, il ne le redemande pas.** Quand « La conversation » donnera les deux noms, elle posera la même marque, et les étapes 6 et 7 sauteront.
- **Repas et caresse sont vrais** : une des trois portions offertes part (`eat`), la caresse compte (`pet`). Sans réseau, la scène continue et l'erreur est dite à la fin.
- **Une erreur ne coûte rien** : il penche la tête et redit. Après deux erreurs, sa bulle montre le sens.
- **Quittée en route** : elle reprend à l'étape où elle en était, la phrase secrète comprise.
- **« Passer »** : la marque est finie ; sans nom, la fiche du nom s'ouvre à la prochaine ouverture.
- **Rien ne suit la phrase secrète ce jour-là** : la proposition des notifications attend l'ouverture suivante.
- « Le lendemain soir » de la démo (le message sur l'écran verrouillé) n'y est pas : c'est l'étape des notifications.

## 2. La vie à la maison
**Ce qu'il dit** : seulement des phrases de leçons relues, vérifié par un test. Trois exceptions, et aucune autre sans l'accord de Glady : « donne-moi un nom », « je m'appelle… », et « Come here » (l'anglais n'a pas « viens ici »).

| Moment | Espagnol | Lingala | Anglais |
|---|---|---|---|
| on ouvre l'app | Buenos días / Buenas tardes / Buenas noches | Mbote na yo | Good morning / afternoon / evening |
| il a faim (ventre sous 35) | Tengo hambre ; Quiero comer | Nazali na nzala ; Nalingi kolia | I want to eat |
| il a mangé, ou on vient de le soigner | Gracias | Matondo mingi | Thank you |
| il s'ennuie (amour sous 35) | Ven aquí | Yaka awa | Come here |
| longue caresse | Estoy bien ; la phrase secrète une fois comprise | Nazali malamu ; la phrase secrète une fois comprise | I like it ; la phrase secrète une fois comprise |
| malade, on le touche | Estoy un poco enfermo ou enferma | Nazali malamu te | I'm tired |

**Accord en espagnol** : une version sur deux de chaque animal est une femelle. « Contenta » et « enferma » sont enregistrés aussi ; tout le reste est neutre.

**À quelle dose** : le bonjour d'abord, toujours, une fois par ouverture et pas deux en moins de 4 h ; ensuite **au plus un besoin par ouverture**, la faim avant l'ennui, 20 s au moins après le bonjour. Répondre à un geste (repas, soin, longue caresse, toucher un malade) est permis en plus, une fois toutes les 2 minutes au plus. La règle est pure et testée (`js/parole.js`).

**Quand il se tait** : Aménager, une fiche ou le menu ouvert, urgence, farce, coup de folie, lettre qui arrive, promenade hors du cadre, message flottant à l'écran, retour d'un autre écran depuis moins de 2 s.

**La bulle**
- La phrase seule, en grand, chaque mot s'allume avec la voix. Elle reste le temps de la voix plus 3 s, puis s'efface.
- **Toucher la bulle** : le sens en français apparaît dessous, il redit, elle reste 4 s de plus.
- Le besoin reste compris sans la bulle : la jauge en français, le bouton Nourrir qui sautille, le bandeau. Rien de tout cela ne change.
- Pendant qu'il parle, ses bulles d'émotion et ses cris se taisent : une seule bulle, une seule voix.

**Le son** : c'est sa voix, elle suit le réglage **Bruitages** du menu et son volume (même sortie que les bruitages), baisse la musique, et ne coupe jamais une voix de leçon. L'iPhone interdit tout son avant le premier toucher : le bonjour s'affiche alors sans voix, et **le premier toucher, n'importe où, le fait entendre** si sa bulle est encore là.

**Les comptes d'avant** (Glady, Christina…) : à la première ouverture, une ligne à la place du bandeau : « Biscuit parle espagnol, maintenant. Touche sa bulle pour le comprendre. » Une seule fois.

## 3. La phrase secrète
| | Il dit | Leçon | Le sens, le jour où on la comprend |
|---|---|---|---|
| Espagnol | Te quiero | 6 | « Je t'aime. Tu me comprends, maintenant. » |
| Lingala | Nalingi yo | 5 | « Je t'aime. Tu me comprends, maintenant. » |
| Anglais | I like your smile | 10 | « J'aime ton sourire. Tu me comprends, maintenant. » |

- Le jour de la rencontre, elle n'a pas de sens au toucher, seulement un cadenas et « leçon 6 ».
- Tant que la leçon n'est pas réussie, il ne la redit pas : une promesse, pas un rappel.
- Leçon réussie : à l'accueil suivant, il vient vers nous et la redit, le sens apparaît tout seul. Une seule fois, puis elle rejoint les longues caresses.
- Un compte d'avant qui a déjà réussi cette leçon, ou quelqu'un qui a passé la rencontre, vit ce moment une fois aussi.

## 4. Le placement
Règle : **la bulle est toujours entière, lisible, et ne cache ni sa tête ni un bouton.**
- Elle vit entre les jauges et sa tête, sa pointe vers lui, et le suit doucement quand il bouge.
- Largeur : 86 % de l'écran au plus, 460 px au plus ; au téléphone tenu droit, 40 % au moins. Texte : 28 px, 22 px si la phrase est longue, jamais moins de 20. Deux lignes au plus.
- Pas assez de place au-dessus de lui : elle passe à côté, du côté opposé aux boutons, puis elle rapetisse, puis elle passe **sous sa tête** (ajouté le 26/12 : iPhone SE en grand texte, le sens disparaissait avant d'être lu). Toujours pas : il se tait, plutôt qu'une bulle coupée. Pendant la rencontre il ne peut pas se taire : la vue lui réserve sa place d'avance.
- Téléphone couché et ordinateur : la bulle reste dans la partie de la scène, jamais sur la leçon.
- Rencontre : la phrase en français et les choix tiennent en bas, sous son museau, sans défiler. Clavier ouvert : le champ est dans la bulle, en haut, au-dessus du clavier.
- Le calcul est une fonction pure (`placeBulle`), testée avec la phrase la plus longue de chaque langue.

**Contrôle à l'écran**, sous Chromium et WebKit. L'outil **mesure** tous les cas et échoue si la bulle sort de l'écran, touche sa tête, un bouton ou les jauges, ou est trop petite : 375 × 667, 390 × 664 (Safari et ses barres), 393 × 852, 430 × 932, Android 360 × 640, téléphone couché, ordinateur ; texte à 130 % ; bébé et adulte ; trois lieux ; animal au bord de la pièce ; nom et prénom de 20 lettres. **Une dizaine de pires cas sont regardés à l'œil**, en clair et en sombre.

## 5. Dans le code
- `js/parole.js` (pur, testé) : les phrases par moment et par langue, quand il parle, `placeBulle`, la phrase secrète, la marque de la rencontre.
- `src/components/Parole.tsx` : la bulle, en HTML par-dessus la scène, comme les avions des lettres. Sert à l'accueil et à la rencontre.
- `src/components/Rencontre.tsx` : les huit étapes, **un calque dans `HomeScreen`**, pas un écran : la scène est la même, rien n'est rechargé à la fin.
- `js/animals.js` : donner la place de **sa tête** à chaque image (`onVise` donne le milieu du corps, seulement pour la caméra cachée) ; `reprendre` doit rebrancher ce suivi, sinon la bulle ne suit plus au retour d'une leçon ; prévenir quand il a fini de manger ; dormir et se réveiller sur commande ; une option « calme » (ni folies, ni envies, ni promenade).
- Voix : jouées par `sfxOutput()` de `js/sfx.js`. Les mots s'allument sur la durée du son, comme dans la démo ; `Dits.tsx` reste lié au lecteur des leçons.
- Fichiers : `public/audio/animal/<voix>/<langue>/<clé>.mp3`, fabriqués par `tools/gen_paroles.mjs` (repris de `design/animal-parle/voix.mjs`, `voix.py`, `son_propre.py`), réécoutés par Scribe. Une quinzaine de phrases par langue ; l'appareil ne télécharge que sa langue.
- **Serveur : rien.** Ni migration, ni donnée nouvelle. Ce qui est déjà dit ou vu est gardé sur l'appareil, par compte (clés avec l'identifiant, voir `js/oubli.js`). Sur un second appareil, un moment peut se revoir une fois.
- Mouvement réduit : pas de rebond ni de suivi, la bulle apparaît en fondu. Lecteur d'écran : la bulle dit la phrase, sa langue et son sens.
- Fenêtre de triche : « Il parle » (chaque moment), « Revivre la rencontre », « Phrase secrète ».
- `CLAUDE.md` : l'exception à « pas de message d'humeur sur l'accueil » y est écrite.

## 6. Avec l'inscription (autre chantier)
« La conversation » (branche `premiers-pas`) s'arrête à la porte de la maison ; la rencontre commence là. Sa visite de la maison viendra **après** la rencontre, ou se fondra dedans : à régler dans sa conception. Cette étape marche sans elle, avec l'inscription d'aujourd'hui.

## 7. Ordre de fabrication
1. `js/parole.js`, ses tests, et les voix. Le renard n'a que les 7 phrases de la démo : une dizaine de nouvelles par langue, **à faire écouter à Glady**.
2. La bulle et son placement à l'accueil, avec l'outil de contrôle.
3. La vie à la maison. **Glady l'essaie sur son iPhone.**
4. La rencontre et la phrase secrète. **Second essai de Glady.**
5. Mise en ligne, sur son accord.

## 8. Les voix des quatre autres animaux : tranché
**Glady, 26/12/2026 : Teddy et Leo pour les cinq (« c'est trop sinon »).** Ce qui lui était proposé :

**La voix des quatre autres animaux** (chat, alpaga, lémur, canard).
- **Conseillé : Teddy et Leo pour les cinq au départ**, puis une voix à chacun plus tard. On n'a qu'un animal : personne n'entend deux fois la même voix, sauf en comparant avec un proche.
- Sinon, une voix à chacun avant la mise en ligne : jusqu'à 36 essais à écouter (4 animaux, 3 langues, 3 propositions), et tout attend le dernier choix.

## Comment saura-t-on que c'est réussi
- Glady et Christina comprennent « j'ai faim » dans leur langue sans toucher la bulle, après une semaine.
- Personne ne demande à couper la voix.
- Parmi les nouveaux comptes, la part qui fait une leçon un autre jour que le premier, avant et après : ces dates existent déjà côté serveur, rien de nouveau n'est noté. Avec aussi peu de comptes, c'est une indication, pas une preuve.

## Choix de Claude, à relire
La proposition des notifications ne suit plus la rencontre ; un seul besoin dit par ouverture ; soif et sommeil retirés du lancement ; « contenta » et « enferma » ajoutés ; en anglais, la phrase secrète reste celle de la démo (« J'aime ton sourire »). Le « devine parmi trois » du premier mot reste, car il est dans la démo validée ; l'avocat du diable le trouve un peu scolaire.
