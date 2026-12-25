# L'animal parle sa langue, étape 1 : la maison

26/12/2026. **À valider par Glady.** Démo validée le même jour (« C'est parfait comme ça. Tout est bien dit, tout est bien prononcé, les voix sont belles ») : https://claude.ai/artifact/3imuHAvNMGdUT8mGDwcj5Z, source `design/animal-parle/`.

## Pourquoi
Glady veut de l'émotion dès le premier écran, s'attacher à son animal en quelques secondes, y penser hors de l'app, et que ça dure plus d'une semaine. L'idée : **l'animal ne parle que la langue qu'on apprend. On apprend pour le comprendre.** Aujourd'hui il ne dit rien à l'accueil et parle français ailleurs : apprendre ne change rien à la relation.

## Ce qu'on fait, ce qu'on ne fait pas
**Cette étape**
1. **La rencontre** : juste après avoir choisi son animal, on la vit chez lui, dans la vraie pièce en 3D.
2. **La vie à la maison** : sur l'accueil, il dit de temps en temps ce qu'il ressent, dans la langue apprise.
3. **La phrase secrète** : dite le premier jour, non traduite ; on la comprend quand on réussit sa leçon.

**Plus tard** (décidé par Glady : la maison d'abord) : notifications, leçons et leur fin, Espionner, urgences animées. Ils restent en français.

**Jamais** : un professeur qui interroge ; un reproche ou un chantage (« tu m'as abandonné ») ; une série de jours qu'on perd ; un besoin raté parce qu'on n'a pas compris ; une bulle qui dérange ce qu'on est en train de faire.

## Décidé par Glady
- Il ne parle que la langue apprise à la maison. À l'inscription (« La conversation », autre chantier), il parle français.
- Voix d'enfant, jamais robotique. Pour le renard : Teddy en espagnol, Leo en lingala et en anglais, montées de 2 demi-tons sans être ralenties.
- C'est lui qui demande un nom, puis dit comment il s'appelle, puis demande le nôtre.
- **Le placement** : rien ne déborde de l'écran, rien n'est trop petit.

## Les façons de faire
- **A. La maison d'abord** (choisie) : on vit l'idée quelques jours avant de toucher aux notifications.
- B. Tout d'un coup : plus fort, plus long, et une notification pas comprise peut faire rater un besoin.
- C. Seulement la rencontre : rapide, mais il reparle français le lendemain.

Pour la scène de la rencontre : **la vraie pièce 3D**, pas le film de la démo. Le film ne montre qu'un renard bébé ; la vraie pièce marche avec les cinq animaux, et l'accueil qui suit est le même endroit, sans coupure.

## 1. La rencontre
Elle remplace le champ « Comment veux-tu l'appeler ? » de la vitrine (`Choose.tsx`) : il fait la fête, puis on arrive chez lui.

**Quand** : mon animal n'a pas de nom **et** n'a jamais gagné d'xp. Un compte d'avant ne la revit jamais (« Changer son nom » et la fiche du nom restent pour lui).

**Pendant la rencontre**, l'accueil ne montre que la pièce : ni menu, ni jauges, ni leçon, ni fiche. En bas, une phrase en français dit quoi faire. Un petit « Passer » en haut à droite, toujours là.

| | Il fait | Il dit | On fait |
|---|---|---|---|
| 1 | dort dans la pièce | | on le touche doucement |
| 2 | se réveille, nous regarde | Hola / Mbote / Hi | on devine le sens parmi trois, puis on lui répond d'un toucher |
| 3 | va à sa gamelle vide, ou regarde par terre | Tengo hambre / Nazali na nzala / I want to eat | on lui donne à manger (trois objets, un seul se mange) |
| 4 | mange, revient vers nous | | on le caresse |
| 5 | se couche contre nous | Estoy contento / Nazali malamu / I'm full | on touche « J'ai compris », ou la bulle pour le sens |
| 6 | attend | Dame un nombre / Pesa ngai kombo / Give me a name | on écrit son nom dans sa bulle |
| 7 | saute de joie | ¡Me llamo…! / Kombo na ngai… ! / My name is…! puis ¿Cómo te llamas? / Kombo na yo nani ? / What's your name? | on touche la réponse, déjà remplie avec notre prénom |
| 8 | tout doux | Hola, <prénom>, puis **la phrase secrète** | « Tu la comprendras à la leçon 6 » |

Puis le menu, les jauges et la leçon apparaissent en fondu : on est chez lui.

- **Ce qu'il sait déjà, il ne le redemande pas.** Quand « La conversation » existera et donnera les deux noms, les étapes 6 et 7 deviennent « Hola, Glady ».
- **Repas et caresse sont vrais** : une des trois portions offertes part (`eat`), la caresse compte (`pet`). Sans réseau, la scène continue et l'erreur est dite à la fin.
- **Une erreur ne coûte rien** : il penche la tête et redit. Après deux erreurs, sa bulle montre le sens.
- **Quittée en route** : elle reprend à l'étape 6 s'il a mangé, sinon au début (gardé sur l'appareil, par compte). « Passer » : la fiche du nom reviendra à la prochaine ouverture, comme aujourd'hui.
- « Le lendemain soir » de la démo (le message sur l'écran verrouillé) n'y est pas : c'est l'étape des notifications.

## 2. La vie à la maison
**Ce qu'il dit** : seulement des phrases de leçons relues (vérifié par un test), sauf quatre : « donne-moi un nom », « je m'appelle… », « Come here » (l'anglais n'a pas « viens ici »), et rien d'autre sans l'accord de Glady.

| Moment | Espagnol | Lingala | Anglais |
|---|---|---|---|
| on ouvre l'app | Buenos días / Buenas tardes / Buenas noches | Mbote na yo | Good morning / afternoon / evening |
| il a faim (ventre sous 35) | Tengo hambre ; Quiero comer | Nazali na nzala ; Nalingi kolia | I want to eat |
| il a mangé | Gracias ; Estoy lleno | Matondo mingi ; Nalie malamu | Thank you ; I'm full |
| il s'ennuie (amour sous 35) | Ven aquí | Yaka awa | Come here |
| longue caresse | Estoy contento | Nazali malamu | la phrase secrète une fois comprise, sinon rien |
| il va boire | Tengo sed | Nazali na posa ya komela | I'm thirsty |
| il va dormir | Tengo sueño ; Buenas noches | Nalingi kolala ; Butu malamu | I want to sleep |
| malade, on le touche | Estoy un poco enfermo | Nazali malamu te | I'm tired |
| on vient de le soigner | Gracias | Matondo mingi | Thank you |

**Quand il se tait** : Aménager, une fiche ou le menu ouvert, urgence, farce, coup de folie, lettre qui arrive, promenade hors du cadre, message flottant à l'écran, retour d'un autre écran depuis moins de 2 s.

**À quelle dose** : une seule phrase à la fois ; 90 s au moins entre deux phrases dites de lui-même ; un même besoin toutes les 10 minutes au plus ; un seul bonjour par ouverture, pas deux en moins de 4 h ; s'il a faim en ouvrant, il dit sa faim au lieu du bonjour. Répondre à un geste (repas, soin, longue caresse) ne compte pas dans les 90 s. La règle est pure et testée (`js/parole.js`).

**La bulle**
- La phrase seule, en grand, chaque mot s'allume avec la voix. Elle reste le temps de la voix plus 3 s, puis s'efface.
- **Toucher la bulle** : le sens en français apparaît dessous, il redit, elle reste 4 s de plus.
- Le besoin reste compris sans la bulle : la jauge en français, le bouton Nourrir qui sautille, le bandeau. Rien de tout cela ne change.
- Pendant qu'il parle, ses petites bulles d'émotion (gamelle, note…) s'effacent : une seule bulle à la fois.

**Le son** : c'est sa voix, elle suit le réglage **Bruitages** du menu et son volume, baisse la musique, et ne coupe jamais une voix de leçon. L'iPhone interdit tout son avant le premier toucher : dans ce cas le bonjour s'affiche sans voix, et toucher la bulle la fait entendre.

**Les animaux** : chacun des cinq (chat, renard, alpaga, lémur, canard) a sa voix par langue ; ses deux versions la partagent. Le renard est fait. **Les quatre autres : trois voix proposées chacun, Glady choisit à l'oreille.** Rien ne part en ligne avant que les cinq soient prêts, sinon un chat resterait muet à côté d'un renard bavard.

**Les comptes d'avant** (Glady, Christina…) : à la première ouverture, une ligne à la place du bandeau : « Biscuit parle espagnol, maintenant. Touche sa bulle pour le comprendre. » Une seule fois.

## 3. La phrase secrète
« Te quiero » (leçon 6), « Nalingi yo » (leçon 5), « I like your smile » (leçon 10).
- Le jour de la rencontre, elle n'a pas de sens au toucher, seulement un cadenas et « leçon 6 ».
- Tant que la leçon n'est pas réussie, il ne la redit pas : une promesse, pas un rappel.
- Leçon réussie : à l'accueil suivant, il vient vers nous et la redit. Le sens apparaît tout seul : « Je t'aime. Tu me comprends, maintenant. » Une seule fois, puis elle rejoint les phrases des longues caresses.
- Un compte d'avant qui a déjà réussi cette leçon vit ce moment une fois, après la ligne d'annonce.

## 4. Le placement
Règle : **la bulle est toujours entière, lisible, et ne cache ni sa tête ni un bouton.**
- Elle vit entre les jauges et sa tête, sa pointe vers lui, et le suit doucement quand il bouge.
- Largeur : de 40 % à 86 % de l'écran, 460 px au plus. Texte : 28 px, 22 px si la phrase est longue, jamais moins de 20. Deux lignes au plus.
- Pas assez de place au-dessus de lui : elle passe à côté, du côté opposé aux boutons. Toujours pas : la vue recule un peu ; sinon il se tait, plutôt qu'une bulle coupée.
- Téléphone couché et ordinateur : la bulle reste dans la partie de la scène, jamais sur la leçon.
- Rencontre : la phrase en français et les choix tiennent en bas, sous son museau, sans défiler. Clavier ouvert : le champ est dans la bulle, en haut, au-dessus du clavier.
- Le calcul est une fonction pure (`placeBulle`), testée avec la phrase la plus longue de chaque langue.

**Contrôle à l'écran**, sous Chromium et WebKit, captures regardées une par une : 375 × 667, 390 × 664 (Safari et ses barres), 393 × 852, 430 × 932, Android 360 × 640, téléphone couché, ordinateur ; texte à 130 % ; clair et sombre ; bébé et adulte ; dans les trois lieux ; animal au bord de la pièce ; un nom et un prénom de 20 lettres. L'outil échoue si la bulle sort de l'écran, touche sa tête, un bouton ou les jauges, ou fait moins de 40 % de large.

## 5. Dans le code
- `js/parole.js` (pur, testé) : les phrases par moment et par langue, quand il parle, `placeBulle`, la phrase secrète.
- `src/components/Parole.tsx` : la bulle, en HTML par-dessus la scène, comme les avions des lettres. Sert à l'accueil et à la rencontre.
- `src/screens/Rencontre.tsx` : les huit étapes, par-dessus la **même** scène que l'accueil (elle n'est pas refaite en sortant).
- `js/animals.js` : dire où est sa tête à chaque image hors de la caméra cachée aussi (`onVise` ne sert qu'à elle aujourd'hui) ; prévenir quand il va boire, dormir, a fini de manger ; dormir et se réveiller sur commande.
- Voix : `public/audio/animal/<animal>/<langue>/<clé>.mp3`, fabriquées par `tools/gen_paroles.mjs` (repris de `design/animal-parle/voix.mjs` et `voix.py`), réécoutées par Scribe. Environ 20 phrases par langue ; l'appareil ne télécharge que celles de son animal et de sa langue.
- **Serveur : rien.** Ni migration, ni donnée nouvelle. Ce qui est déjà dit ou vu est gardé sur l'appareil, par compte (à ajouter aux clés de `js/oubli.js`). Sur un second appareil, un moment peut se revoir une fois.
- Mouvement réduit : pas de rebond ni de suivi, la bulle apparaît en fondu.
- Lecteur d'écran : la bulle dit la phrase, sa langue et son sens.
- Fenêtre de triche : « Il parle » (chaque moment), « Revivre la rencontre », « Phrase secrète ».

## 6. Avec l'inscription (autre chantier)
« La conversation » (branche `premiers-pas`) s'arrête à la porte de la maison ; la rencontre commence là. Elle fournira les deux noms, et sa visite de la maison viendra **après** la rencontre, ou se fondra dedans : à régler dans sa conception. Cette étape marche sans elle, avec l'inscription d'aujourd'hui.

## 7. Ordre de fabrication
1. `js/parole.js`, ses tests, et les voix du renard.
2. La bulle et son placement à l'accueil, avec l'outil de contrôle.
3. La vie à la maison. **Glady l'essaie sur son iPhone.**
4. Les voix des quatre autres animaux : page d'écoute, son choix.
5. La rencontre et la phrase secrète. **Second essai de Glady.**
6. Mise en ligne, sur son accord.

## Comment saura-t-on que c'est réussi
- Glady et Christina comprennent « j'ai faim » dans leur langue sans toucher la bulle, après une semaine.
- Personne ne demande à couper la voix.
- Capy tracking, pour qui l'accepte : on revient le lendemain de l'inscription plus souvent qu'avant. Aucune donnée nouvelle n'est notée.
