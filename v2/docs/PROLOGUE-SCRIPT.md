# Prologue : « Une oreille attentive » (script)

> Tâche T2. Écrit par Claude le 20/12/2026. **À valider par Glady.** Après validation, Claude le convertit en `jeu/contenu/es/prologue.json` (espagnol) et `jeu/contenu/es/fr/prologue.json` (traductions et gloses en français). Les règles R1 à R8 viennent de [`JEU.md`](JEU.md).
> **C'est la version espagnole** d'un prologue qui sera adapté à chaque langue apprise. Ce qui reste commun et ce qui s'adapte : §8.
> Durée visée : ~20 minutes pour un grand débutant en espagnol.

---

## 0. La bible (ce que le joueur ne sait pas encore)

Ce que l'auteur doit savoir pour que tout tienne. Le joueur n'en découvre qu'une partie dans le prologue.

- **Inés** était « l'oreille » de la vallée. Elle écoutait chacun et écrivait les histoires de tous dans des cahiers. C'est elle qui a fondé la tradition du beffroi : **« Cada llegada, una campanada »** (à chaque arrivée, un coup de cloche). Chaque nouvel habitant sonnait la cloche une fois pour que toute la vallée sache qu'il était là.
- Il y a douze ans, Inés a passé une annonce dans le journal : *« Cherche une oreille attentive… »*. **Personne n'est venu.** Peu après, elle est partie sans dire au revoir. Elle a caché ses quatre cahiers au-delà des ponts et laissé une lettre sous la cloche.
- **Ilario**, le gardien du pont, l'aimait. Il ne l'a jamais dit. Après son départ, il a fermé le beffroi et confié la clé à Junior en lui faisant promettre que personne ne sonnerait plus. La cloche se tait depuis.
- **Le joueur** a trouvé la vieille annonce dans un journal d'occasion et y a répondu, sans savoir qu'elle avait douze ans. Sa lettre est arrivée chez Ilario, qui ramasse le courrier d'Inés. Le joueur y avait rayé trois fois « hola », par peur de mal l'écrire. Ce détail a touché Ilario, qui a répondu à la place d'Inés : *« Entonces sabrás escuchar. »* (Alors tu sauras écouter.) Il a aussi envoyé la clé de la maison du Verger, l'ancienne maison d'Inés.
- **Merveille** est arrivée dans la vallée il y a douze ans. C'est la dernière personne pour qui la cloche a sonné, sonnée par Inés elle-même, la veille de son départ.
- **Junior** a gardé la clé du beffroi pendant douze ans, cachée sous le pont « pour ne pas avoir envie de s'en servir ».

**Ce que la suite du jeu révélera** (pas dans le prologue) : pourquoi Inés est partie, où elle est, et ce que racontent les quatre cahiers. Chaque chapitre ramène un cahier, dans une nouvelle région de la vallée qui s'ouvre grâce à ce que le joueur sait dire.

---

## 1. Ce que le joueur apprend

À la fin, la page du carnet **« Ce que je sais dire maintenant »** contient :

| # | Tournure | Sens | Où elle revient (R6 : 3 fois minimum) |
|---|---|---|---|
| 1 | **Buenas tardes / Buenas noches** | Bonjour (l'après-midi) / Bonsoir | Ilario au pont (tardes) · les sœurs au balcon (tardes) · Ilario au beffroi (noches) |
| 2 | **Me llamo…** | Je m'appelle… | Merveille se présente · le joueur répond · Junior « ¿Y tú, cómo te llamas? » |
| 3 | **¿Puede repetir?** | Vous pouvez répéter ? | Post-scriptum de la lettre · disponible avec chaque habitant |
| 4 | **Más despacio, por favor** | Plus lentement, s'il vous plaît | Post-scriptum · Merveille parle vite · révélation d'Ilario à la fin |
| 5 | **¿Dónde está…?** | Où est… ? | « ¿Dónde está el mercado? » · « ¿Dónde está la llave? » · « ¿Dónde está Inés? » |
| 6 | **Sí, gracias / No, gracias** | Oui merci / Non merci | La soupe de Merveille · la promesse à Junior · les petits échanges |

Il **comprend** aussi : *debajo de* (sous), *al lado de* (à côté de), *arriba / abajo* (en haut / en bas), *azul, roja, amarilla* (bleue, rouge, jaune), *la carta, la llave, el puente, la campana*.

---

## 2. Proposition de mécanique : l'aide dite par le personnage

Les deux premières marches de l'échelle d'aide (R4) deviennent **des phrases que le joueur dit lui-même** :
- **« ¿Puede repetir? »** : l'habitant répète la même réplique.
- **« Más despacio, por favor. »** : l'habitant la redit plus lentement, souvent avec un geste.

Ces deux choix sont proposés dans **toutes** les conversations, à côté des réponses. L'aide fait donc partie de l'apprentissage : en demandant de l'aide, le joueur pratique deux phrases utiles dans la vraie vie. Les marches suivantes (③ lire le texte, ④ mot à mot, ⑤ traduire) restent des boutons de l'interface.

*Pourquoi « ¿Puede repetir? » (vouvoiement) alors que les habitants tutoient le joueur ?* Parce que c'est la forme qui marche avec n'importe qui dans la vraie vie, y compris un inconnu ou une personne âgée.

**Voix lente** : chaque réplique d'habitant existe en deux versions, normale et lente. La façon de la produire (réglage de vitesse ElevenLabs ou deuxième génération) sera vérifiée en T3.

**Le joueur n'a pas de voix** dans le prologue. Ses répliques s'affichent sans être lues, parce qu'elles contiennent son prénom et que son genre n'est pas fixé. Les habitants, eux, ont toujours une voix.

---

## 3. Les personnages et leurs voix

| Qui | Voix (à choisir par Glady dans ElevenLabs) | Façon de parler |
|---|---|---|
| **Ilario** | homme âgé, grave, lent, un peu rauque | Peu de mots, des silences. Tendre sous la méfiance. |
| **Merveille** | femme, 40 ans environ, chaleureuse | Vite, avec beaucoup d'élan : c'est elle qui donne envie de dire « más despacio ». |
| **Junior** | homme jeune, énergique, maladroit | Il s'excuse, se coupe, rit de lui-même. |
| **Rocío et Pilar** | deux femmes âgées, deux timbres bien distincts | Les commères du balcon. Elles finissent les phrases l'une de l'autre. |

---

## 4. Le script

**Conventions**
- `id` : identifiant stable de la réplique (R8).
- **ES** : ce qui est dit (doublé). *FR* : la traduction (marche ⑤, jamais affichée d'office).
- **Voix intérieure** : narration en français, la pensée du joueur. Elle dit ce qu'il ressent et ce qu'il cherche, **jamais la réponse** (R1).
- `[R]` / `[L]` : le joueur peut toujours demander « ¿Puede repetir? » ou « Más despacio, por favor ». Ce n'est pas répété à chaque ligne.
- Choix ✅ = bonne réponse ; choix ↺ = l'habitant réagit, puis on réessaie, sans pénalité (R3) ; choix ◆ = **choix volontaire**, tous valides, retenu dans la mémoire de l'habitant.

### Scène 0 : l'ouverture (écran noir, puis la route au crépuscule)

Avant le jeu, le joueur tape son **prénom** (interface en français).

**Voix intérieure** (texte sur fond noir, lu lentement) :
> J'ai trouvé l'annonce dans un vieux journal. « Cherche une oreille attentive pour recueillir les histoires de la vallée. Maison fournie. »
> J'ai répondu que je connaissais à peine la langue. J'ai rayé trois fois le premier mot.
> La réponse tenait sur une ligne.

**Objet : la lettre de réponse** (affichée en gros plan, écrite à la main) :

| id | ES | FR |
|---|---|---|
| `intro.lettre.corps` | Entonces sabrás escuchar. | Alors tu sauras écouter. |
| `intro.lettre.pd` | P.D. Si no entiendes, di: «¿Puede repetir?» o «Más despacio, por favor». | P.-S. Si tu ne comprends pas, dis : « Vous pouvez répéter ? » ou « Plus lentement, s'il vous plaît ». |

**Voix intérieure** : *J'ai recopié le post-scriptum dans mon carnet, avec ce qu'il veut dire. Je l'ai relu tout le long du voyage.*
→ Le carnet s'ouvre et montre ces deux phrases avec leur traduction. **C'est la seule traduction donnée d'office dans tout le prologue** : c'est l'outil du joueur, pas une réponse.

Le joueur prend la main. La route descend vers le pont. Le soleil se couche, et une lanterne brille au milieu du pont.

---

### Scène 1 : le pont (porte n°1)

**Lieu** : le pont du sud. Ilario, debout au milieu, lanterne levée, barre le passage.
**Déclencheur** : s'approcher à moins de 3 m.

| id | Qui | ES | FR |
|---|---|---|---|
| `pont.ilario.salut` | Ilario | Buenas tardes. | Bonjour. (l'après-midi, en fin de journée) |

**Choix (le joueur répond au salut) :**
- ✅ `pont.joueur.salut_soir` : « Buenas tardes. »
- ↺ `pont.joueur.salut_matin` : « Buenos días. » → Ilario lève la lanterne vers le ciel rouge : `pont.ilario.regarde_ciel` « ¿Días? Mira el cielo. Buenas tardes. » *(Bonjour du matin ? Regarde le ciel. Bonjour du soir.)*
- ↺ `pont.joueur.salut_nuit` : « Buenas noches. » → `pont.ilario.pas_encore` « Todavía no. Buenas tardes. » *(Pas encore. Bonjour du soir.)*

*Pourquoi ces choix tiennent (R2)* : trois salutations de même forme. Il faut avoir **entendu** ce qu'il a dit pour le lui rendre.

| id | Qui | ES | FR |
|---|---|---|---|
| `pont.ilario.montre_lettre` | Ilario | ¿Vienes por la carta? A ver… muéstramela. | Tu viens pour la lettre ? Voyons… montre-la-moi. |

Il tend la main ouverte. Le sac du joueur s'ouvre sur trois objets.

**Choix (montrer un objet) :**
- ✅ `pont.montrer.lettre` : **la lettre**
- ↺ `pont.montrer.carte` : **la carte de la vallée** → `pont.ilario.pas_carte` « No, no. Eso es un mapa. La carta. » *(Non, non. Ça, c'est une carte. La lettre.)* Il tapote le sac.
- ↺ `pont.montrer.journal` : **le vieux journal** → `pont.ilario.pas_journal` « No. Eso es un periódico. La carta. » *(Non. Ça, c'est un journal. La lettre.)*

*Pourquoi c'est bien* : « carta » ressemble au français « carte ». Le joueur qui devine au lieu d'écouter montre la carte, et Ilario le corrige gentiment. C'est le premier « faux ami » de sa vie d'apprenant, et il s'en souviendra.

Ilario lit la lettre. **Longtemps.** Son pouce passe sur l'écriture.

| id | Qui | ES | FR |
|---|---|---|---|
| `pont.ilario.passe` | Ilario | Bien. Adelante. Puedes pasar. | Bien. Avance. Tu peux passer. |
| `pont.ilario.merveille` | Ilario | Merveille te espera. Arriba, en la Treille. | Merveille t'attend. En haut, à la Treille. |

Il lève la lanterne vers le haut du village (geste vers « arriba »), puis s'écarte.

**Voix intérieure** : *Il a regardé ma lettre trop longtemps pour un simple gardien.*

---

### Scène 2 : la Treille (Merveille)

**Lieu** : une terrasse sous les glycines, en haut du hameau. Une grosse marmite fume. Merveille remue la soupe.
**Déclencheur** : entrer sous la treille.

| id | Qui | ES | FR |
|---|---|---|---|
| `treille.merveille.accueil` | Merveille | ¡Hola, hola! ¡Llegaste! Yo me llamo Merveille. ¿Y tú? ¿Cómo te llamas? | Salut, salut ! Tu es arrivé(e) ! Moi, je m'appelle Merveille. Et toi ? Comment tu t'appelles ? |

*Elle parle vite* : c'est le premier vrai besoin de « Más despacio, por favor ». La version lente découpe la phrase et ajoute un geste (la main sur son cœur à « Merveille », puis vers le joueur à « ¿y tú? »).

**Choix :**
- ✅ `treille.joueur.prenom` : « Me llamo {prénom}. »
- ↺ `treille.joueur.viens_pont` : « Vengo del puente. » *(Je viens du pont.)* → `treille.merveille.ton_nom` « Sí, sí… pero ¿tu nombre? Yo: Merveille. ¿Tú? » *(Oui, oui… mais ton nom ? Moi : Merveille. Toi ?)* Elle se montre, puis te montre.
- ↺ `treille.joueur.ai_lettre` : « Tengo una carta. » *(J'ai une lettre.)* → même réplique `treille.merveille.ton_nom`.

| id | Qui | ES | FR |
|---|---|---|---|
| `treille.merveille.joli_nom` | Merveille | {prénom}… ¡Qué bonito! ¿Tienes hambre? Hay sopa. | {prénom}… C'est joli ! Tu as faim ? Il y a de la soupe. |

**Choix volontaire ◆** (mémoire de Merveille : `merveille.soupe`) :
- ◆ `treille.joueur.oui_merci` : « Sí, gracias. » → elle sert un bol : `treille.merveille.mange` « ¡Come, come! » *(Mange, mange !)* Le joueur tient le bol un instant, et la vapeur monte.
- ◆ `treille.joueur.non_merci` : « No, gracias. » → `treille.merveille.plus_tard` « Bueno. Más tarde. » *(D'accord. Plus tard.)* Elle garde un bol de côté, couvert d'une assiette. *(On le retrouvera au chapitre 1.)*

| id | Qui | ES | FR |
|---|---|---|---|
| `treille.merveille.ilario` | Merveille | Ilario no habla mucho, ¿eh? Desde que la campana no suena… habla menos. | Ilario ne parle pas beaucoup, hein ? Depuis que la cloche ne sonne plus… il parle encore moins. |

Elle regarde le beffroi. Pour la première fois, elle ne sourit pas.

**Le joueur peut demander (questions de même forme, toutes valides) :**
- `treille.joueur.ou_cloche` : « ¿Dónde está la campana? » → `treille.merveille.beffroi_ferme` « Allí, en el campanario. Pero está cerrado. » *(Là-bas, dans le beffroi. Mais il est fermé.)* Elle montre la tour.
- `treille.joueur.ou_cle` : « ¿Dónde está la llave? » → `treille.merveille.junior_cle` (ci-dessous).
- `treille.joueur.ou_ilario` : « ¿Dónde está Ilario? » → `treille.merveille.sur_pont` « En su puente. Siempre. » *(Sur son pont. Toujours.)*

Toutes les questions mènent à :

| id | Qui | ES | FR |
|---|---|---|---|
| `treille.merveille.junior_cle` | Merveille | Junior tiene la llave. Está en el mercado. | C'est Junior qui a la clé. Il est au marché. |

**Le joueur peut demander :**
- `treille.joueur.ou_marche` : « ¿Dónde está el mercado? » → `treille.merveille.en_bas` « Abajo, al lado del río. » *(En bas, à côté de la rivière.)* Elle montre l'escalier qui descend.

*Si le joueur part sans demander*, l'escalier et le bruit du marché suffisent à le guider (R5).

---

### Scène 3 : en chemin (dialogue entendu, facultatif)

**Lieu** : un balcon de bois au-dessus de la ruelle qui descend au marché. Rocío et Pilar étendent du linge.
**Déclencheur** : passer sous le balcon. Ce n'est pas un dialogue avec le joueur. Il peut s'arrêter pour écouter, ou passer son chemin.

| id | Qui | ES | FR |
|---|---|---|---|
| `balcon.rocio.tu_as_vu` | Rocío | ¿Viste? Llegó alguien por el puente. | Tu as vu ? Quelqu'un est arrivé par le pont. |
| `balcon.pilar.lettre` | Pilar | ¿Con una carta? | Avec une lettre ? |
| `balcon.rocio.comme_avant` | Rocío | Sí. Como antes. | Oui. Comme avant. |
| `balcon.pilar.ines` | Pilar | Como cuando estaba Inés… | Comme quand Inés était là… |

Elles remarquent le joueur et se taisent d'un coup.

| id | Qui | ES | FR |
|---|---|---|---|
| `balcon.rocio.salut` | Rocío | ¡Ay! Buenas tardes. | Oh ! Bonjour. |
| `balcon.pilar.salut` | Pilar | Buenas tardes, buenas tardes… | Bonjour, bonjour… |

**Choix** : « Buenas tardes. » (elles sourient et rentrent le linge très vite), ou ne rien dire.
**C'est la première fois qu'on entend le nom d'Inés.** Le carnet le note de lui-même : « Inés ? »

**Objet examinable sur le trajet : la porte du beffroi.** Deux affiches superposées.

| id | ES (écrit) | FR |
|---|---|---|
| `beffroi.affiche.vieille` | CADA LLEGADA, UNA CAMPANADA. | À chaque arrivée, un coup de cloche. |
| `beffroi.affiche.ferme` | CERRADO. | Fermé. |

La vieille affiche est peinte à la main, à moitié effacée. L'autre est clouée par-dessus, de travers.

---

### Scène 4 : le marché (Junior, porte n°2)

**Lieu** : les halles, sous un auvent safran, au bord de la rivière. Des sacs de farine. Junior en a partout.
**Déclencheur** : s'approcher de l'étal.

| id | Qui | ES | FR |
|---|---|---|---|
| `marche.junior.pardon` | Junior | ¡Ah! ¡Hola! Perdón, perdón… la harina. | Ah ! Salut ! Pardon, pardon… la farine. |
| `marche.junior.ton_nom` | Junior | Yo soy Junior. ¿Y tú, cómo te llamas? | Moi, c'est Junior. Et toi, comment tu t'appelles ? |

**Choix** : ✅ « Me llamo {prénom}. » (2ᵉ fois : R6) / ↺ « Vengo del puente. » / ↺ « Tengo una carta. » → `marche.junior.je_sais` « Sí, ya sé, ¡todo el pueblo lo sabe! Pero… ¿tu nombre? » *(Oui, je sais, tout le village le sait ! Mais… ton nom ?)*

| id | Qui | ES | FR |
|---|---|---|---|
| `marche.junior.besoin` | Junior | ¡{prénom}! ¿Qué necesitas? | {prénom} ! Qu'est-ce qu'il te faut ? |

**Voix intérieure** : *Je ne suis pas venu pour la farine.*

**Choix (le joueur demande ce qu'il cherche ; même forme) :**
- ✅ `marche.joueur.ou_cle` : « ¿Dónde está la llave? »
- ↺ `marche.joueur.ou_soupe` : « ¿Dónde está la sopa? » → `marche.junior.soupe` « ¿La sopa? ¡Con Merveille, arriba! » *(La soupe ? Chez Merveille, en haut !)* Il rit.
- ↺ `marche.joueur.ou_merveille` : « ¿Dónde está Merveille? » → `marche.junior.merveille` « Arriba, en la Treille. ¿No la viste? » *(En haut, à la Treille. Tu ne l'as pas vue ?)*

*Pourquoi c'est juste (R1)* : la voix intérieure dit ce que le joueur **veut** (pas la farine), mais pas le mot espagnol. « Llave » a été entendu chez Merveille (« Junior tiene la llave ») : il faut s'en souvenir.

Junior arrête de rire.

| id | Qui | ES | FR |
|---|---|---|---|
| `marche.junior.garder_cle` | Junior | La llave… Ilario me pidió guardarla. Nadie toca la campana desde que ella se fue. | La clé… Ilario m'a demandé de la garder. Personne ne sonne la cloche depuis qu'elle est partie. |

**Le joueur peut demander (interrogatifs de même forme, toutes valides, dans l'ordre qu'il veut) :**
- `marche.joueur.qui` : « ¿Quién? » *(Qui ?)* → `marche.junior.ines` « Inés. » Un silence. « Pregúntale a Ilario. » *(Demande à Ilario.)*
- `marche.joueur.quand` : « ¿Cuándo? » *(Quand ?)* → `marche.junior.douze_ans` « Hace doce años. » *(Il y a douze ans.)* Il montre dix doigts, puis deux.
- `marche.joueur.pourquoi` : « ¿Por qué? » *(Pourquoi ?)* → `marche.junior.sait_pas` « No sé. Nadie sabe. » *(Je ne sais pas. Personne ne sait.)*

Après au moins une question :

| id | Qui | ES | FR |
|---|---|---|---|
| `marche.junior.signe` | Junior | Pero hoy alguien llegó por el puente. Es una señal, ¿no? | Mais aujourd'hui, quelqu'un est arrivé par le pont. C'est un signe, non ? |
| `marche.junior.cache` | Junior | La llave está debajo del puente. En la barca azul. | La clé est sous le pont. Dans la barque bleue. |

**C'est la phrase-clé du prologue.** La version lente détache les deux morceaux : « Debajo… del puente. » puis « En la barca… azul. » **Sans geste, même à la version lente** : il faut comprendre les mots.

| id | Qui | ES | FR |
|---|---|---|---|
| `marche.junior.secret` | Junior | Pero… no le digas nada a Ilario, ¿sí? | Mais… ne dis rien à Ilario, d'accord ? |

**Choix volontaire ◆** (mémoire de Junior : `junior.promesse`) :
- ◆ `marche.joueur.promets` : « Lo prometo. » *(Je le promets.)* → `marche.junior.merci` « ¡Gracias! » Il te serre la main et te laisse de la farine sur les doigts.
- ◆ `marche.joueur.peux_pas` : « No puedo. » *(Je ne peux pas.)* → `marche.junior.merci_franchise` « Bueno… Gracias por decírmelo. » *(Bon… Merci de me l'avoir dit.)* Il a l'air soulagé d'avoir été prévenu.

---

### Scène 5 : sous le pont (la recherche)

**Lieu** : la berge sous le pont du sud, accessible par un escalier de pierre depuis le marché. Elle est déjà dans l'ombre, avec un peu de brume sur l'eau turquoise.
**Quatre barques**, toutes examinables :

| Endroit | Barque | Ce qu'on trouve (voix intérieure, neutre) |
|---|---|---|
| **sous** l'arche | **rouge** | *Des filets mouillés. De l'eau de pluie au fond.* |
| **sous** l'arche | **jaune** | *Une rame cassée. Un vieux seau.* |
| **sous** l'arche | **bleue** ✅ | *Sous une corde enroulée, une vieille clé de fer, nouée d'un ruban jade.* |
| **à côté** du pont, dehors | **bleue** | *Une barque toute neuve. Quelqu'un l'a repeinte cette semaine.* |

*Pourquoi deux barques bleues* : pour trouver la bonne, il faut avoir compris **les deux** morceaux de la phrase, « debajo del puente » **et** « azul ».

**Si le joueur revient voir Junior sans la clé** (aide progressive, sans reproche) :
1. 1ᵉʳ retour : `marche.junior.dessous` « ¿No está? Debajo del puente. ¡Debajo! » *(Elle n'y est pas ? Sous le pont. Sous !)* Il fait le geste de passer sous quelque chose.
2. 2ᵉ retour : `marche.junior.bleue` « Azul… como el agua. » *(Bleue… comme l'eau.)* Il montre la rivière.
3. 3ᵉ retour : il descend avec le joueur jusqu'à l'escalier et montre l'arche du doigt : `marche.junior.la_bas` « Allí. » *(Là.)*

**Quand le joueur trouve la clé** : **la nuit tombe** en une vingtaine de secondes. Le ciel passe du corail au bleu nuit, et les lanternes du village s'allument une à une.
**Voix intérieure** : *Douze ans sous un pont. Elle est à peine rouillée. Quelqu'un est venu la voir, de temps en temps.*

---

### Scène 6 : le beffroi (le moment « waouh »)

**Lieu** : la porte du beffroi, puis l'escalier en colimaçon, puis la chambre de la cloche, ouverte aux quatre vents.
La clé ouvre la porte. Les affiches tombent. L'escalier est court, avec une meurtrière par palier qui montre le village de plus en plus bas.

**En haut** : la cloche de bronze vert-de-gris et une corde.
**Interaction** : tenir le bouton pour tirer la corde.

**La cloche sonne.** C'est le son le plus fort du prologue. Des oiseaux s'envolent. Partout dans le village, des fenêtres s'ouvrent et des silhouettes sortent sur les balcons. La caméra recule lentement et montre, pour la première fois, **toute la vallée** de nuit : d'autres ponts, un aqueduc, des terres qu'on ne peut pas encore atteindre (`ref/da/02-beffroi-nuit.jpg`).

Coincée dans le joug de bois de la cloche, une enveloppe jaunie : *« Para la próxima persona que toque la campana. »* (Pour la prochaine personne qui sonnera la cloche.)

**La lettre d'Inés** (écrite à la main ; échelle d'aide complète disponible) :

| id | ES | FR |
|---|---|---|
| `beffroi.ines.1` | Si lees esto, la campana suena otra vez. Gracias. | Si tu lis ceci, la cloche sonne de nouveau. Merci. |
| `beffroi.ines.2` | Las historias del valle están en cuatro cuadernos. | Les histoires de la vallée sont dans quatre cahiers. |
| `beffroi.ines.3` | Están más allá de los puentes. | Ils sont au-delà des ponts. |
| `beffroi.ines.4` | Encuéntralos. Escúchalos. | Trouve-les. Écoute-les. |
| `beffroi.ines.signature` | Inés | Inés |

Des pas lourds dans l'escalier. Ilario arrive, essoufflé, la lanterne tremblante.

| id | Qui | ES | FR |
|---|---|---|---|
| `beffroi.ilario.douze_ans` | Ilario | La campana… Doce años. | La cloche… Douze ans. |
| `beffroi.ilario.qui_donne` | Ilario | ¿Quién te dio la llave? | Qui t'a donné la clé ? |

**Choix volontaire ◆** (mémoire d'Ilario et de Junior : `beffroi.qui_cle`) :
- ◆ `beffroi.joueur.junior` : « Junior. » → `beffroi.ilario.ce_garcon` « Ese muchacho… » *(Ce garçon…)* Pour la première fois, l'ombre d'un sourire. *(Si le joueur avait promis, Junior s'en souviendra au chapitre 1.)*
- ◆ `beffroi.joueur.personne` : « Nadie. » *(Personne.)* → Ilario regarde la farine sur la manche du joueur (si la promesse a été faite) ou le regarde simplement. `beffroi.ilario.bien_sur` « Claro. Nadie. » *(Bien sûr. Personne.)* Il a compris, et il ne dira rien.
- ◆ `beffroi.joueur.trouvee` : « La encontré. » *(Je l'ai trouvée.)* → `beffroi.ilario.bien_sur` « Claro. »

Il lit la lettre d'Inés par-dessus l'épaule du joueur. Un long silence.

| id | Qui | ES | FR |
|---|---|---|---|
| `beffroi.ilario.annonce` | Ilario | El anuncio… lo escribió ella. Hace mucho. Nadie vino. | L'annonce… c'est elle qui l'a écrite. Il y a longtemps. Personne n'est venu. |
| `beffroi.ilario.ai_repondu` | Ilario | Yo contesté tu carta. | C'est moi qui ai répondu à ta lettre. |
| `beffroi.ilario.rature` | Ilario | Tachaste «hola» tres veces. Por eso. | Tu avais rayé « hola » trois fois. C'est pour ça. |
| `beffroi.ilario.plus_lentement` | Ilario | Y por eso escribí: más despacio. | Et c'est pour ça que j'ai écrit : plus lentement. |

**Le joueur peut demander (interrogatifs de même forme, toutes valides) :**
- `beffroi.joueur.ou_ines` : « ¿Dónde está Inés? » *(Où est Inés ? Troisième « ¿Dónde está…? » : R6.)* → `beffroi.ilario.sait_pas` « No lo sé. Nadie lo sabe. » *(Je ne sais pas. Personne ne le sait.)*
- `beffroi.joueur.qui_ines` : « ¿Quién es Inés? » → `beffroi.ilario.ecoutait` « Ella escuchaba. Escribía las historias de todos. » *(Elle écoutait. Elle écrivait les histoires de tout le monde.)*
- `beffroi.joueur.pourquoi_partie` : « ¿Por qué se fue? » → `beffroi.ilario.demain` « … Mañana. Hoy no. » *(… Demain. Pas aujourd'hui.)*

Puis, quel que soit le choix :

| id | Qui | ES | FR |
|---|---|---|---|
| `beffroi.ilario.chaque_arrivee` | Ilario | Cada llegada, una campanada. | À chaque arrivée, un coup de cloche. |
| `beffroi.ilario.d_ici` | Ilario | Ahora eres de aquí. | Maintenant, tu es d'ici. |
| `beffroi.ilario.autre_pont` | Ilario | Mañana te muestro el otro puente. Buenas noches, {prénom}. | Demain, je te montre l'autre pont. Bonne nuit, {prénom}. |

**Choix** : « Buenas noches. » (la première fois que le joueur le dit lui-même : R6).
Ilario redescend. Sa lanterne s'éloigne dans l'escalier.

---

### Scène 7 : le carnet (fin du prologue)

Le joueur s'assoit sur le rebord du beffroi, au-dessus de la vallée. Le carnet s'ouvre.

**Page 1 : « Ce que je sais dire maintenant »**, les 6 tournures du §1. Chacune est accompagnée d'une petite vignette du lieu où elle a été apprise (le pont, la Treille, le marché, le beffroi). Toucher une tournure rejoue la voix qui l'a dite.

**Page 2 : « Ce que je ne sais pas encore »** (le fil du mystère, écrit à la main) :
- *Qui est Inés ? Pourquoi est-elle partie ?*
- *Quatre cahiers, au-delà des ponts.*
- *Ilario m'emmène demain à l'autre pont.*

**Voix intérieure (dernière ligne)** : *Je suis venu recueillir les histoires de la vallée. Je crois que la première, c'est la sienne.*

Fondu au noir, puis le titre du jeu, puis **« À suivre »**.

---

## 5. Plan du hameau (pour la mise en formes simples, T3)

```
                         N
                         ↑
        [LA TREILLE]                    [BEFFROI] (tour ~22 m)
        terrasse, glycines   ←— 25 m —→  porte + affiches
              ↑                              ↑
         escalier (8 m de dénivelé)         |
              |                              |
        ——— PLACETTE + fontaine (Ø 4 m) ———————
              |               \
              |                \ ruelle en pente (40 m), balcon de Rocío et Pilar
              |                 \
        chemin (60 m)          [MARCHÉ] halles, auvent safran, au bord de l'eau
              |                     |
              |                escalier de pierre ↓ vers la berge
   ~~~~~~~~~~ [PONT DU SUD] ~~~~~~~ arche (portée 18 m, 7 m au-dessus de l'eau) ~~~~~~~~~
   rivière turquoise    berge sous l'arche : barques ROUGE, JAUNE, BLEUE ✅
                        dehors, à 10 m à l'est du pont : barque BLEUE (leurre)
              |
        route d'arrivée (80 m, descend vers le pont, falaises d'ocre de chaque côté)
                         S
```

- Le hameau tient dans environ **120 × 120 m**. À la marche, on va du pont à la Treille en 40 secondes environ.
- Depuis le pont, on doit **voir le beffroi** dès l'arrivée : c'est le repère, et il donne envie d'y aller.
- Depuis la chambre de la cloche, il faut **une percée vers le nord** pour que la vallée lointaine se découvre (des ponts et des terres à l'horizon : un décor de fond, pas jouable).
- La berge sous l'arche est **dans l'ombre**, légèrement brumeuse. La barque bleue du leurre est **en pleine lumière**, pour qu'on la voie en premier.

---

## 6. Récapitulatif des choix volontaires (mémoire des habitants)

| Clé | Valeurs | Se souvient | Effet prévu au chapitre 1 |
|---|---|---|---|
| `merveille.soupe` | accepte / refuse | Merveille | Si refusée : le bol gardé de côté, « ¿Ahora sí tienes hambre? » |
| `junior.promesse` | promet / refuse | Junior | Recoupé avec `beffroi.qui_cle` : Junior sait si on l'a protégé. |
| `beffroi.qui_cle` | Junior / Nadie / La encontré | Ilario, Junior | Ilario fait plus ou moins confiance ; Junior est vexé ou reconnaissant. |

Aucun de ces choix ne bloque la suite ni ne retire quoi que ce soit (R3). Ils colorent seulement les retrouvailles.

## 7. Points à valider par Glady

1. **L'histoire d'Inés** (§0) comme fil rouge du jeu entier : quatre cahiers, un par chapitre, chacun dans une région qui s'ouvre.
2. **L'aide dite par le personnage** (§2) : « ¿Puede repetir? » et « Más despacio, por favor » comme choix de dialogue permanents.
3. **Le joueur sans voix** dans le prologue.
4. **Le faux ami « carta »** comme toute première épreuve.
5. Le ton de la fin (Ilario, la lettre rayée, « Ahora eres de aquí »).
6. **L'adaptation par langue** (§8) : un squelette commun, et un script adapté pour chaque langue apprise, relu par un natif.

---

## 8. Adapter le prologue à une autre langue apprise

Le jeu proposera plusieurs langues. Une nouvelle langue, c'est **une adaptation de ce script** par quelqu'un qui la parle, relue par un natif. On garde le squelette et les émotions, et on change ce qui ne tient qu'en espagnol.

**Le squelette commun (ne change jamais) :**
- les 7 scènes, les lieux, les personnages et leur rôle, la bible du §0 (Inés, les quatre cahiers, Ilario qui a répondu à la lettre) ;
- les deux épreuves qui débloquent : **montrer le bon objet** au pont, **trouver la bonne barque** (un lieu + une couleur) ;
- les trois choix volontaires et leurs clés de mémoire (§6) ;
- les fonctions apprises : saluer, se présenter, faire répéter, faire ralentir, demander où est quelque chose, accepter ou refuser.

**Ce que chaque langue adapte :**

| Élément de la version espagnole | Pourquoi il dépend de la langue | Ce que l'adaptation doit trouver |
|---|---|---|
| Le salut selon l'heure (*tardes / días / noches*) | Toutes les langues ne distinguent pas l'heure (le lingala dit « mbote » à toute heure). | Une première épreuve de salut propre à la langue : rendre la bonne salutation selon la personne, le moment ou la politesse. |
| Le faux ami *carta* / carte | Il dépend de la **langue du joueur** (il marche pour un francophone, pas pour un anglophone). | Des leurres plausibles. S'il existe un faux ami entre les deux langues, tant mieux, sinon de simples objets proches. |
| « Hola » rayé trois fois | C'est le premier mot de la langue apprise. | Le premier salut de cette langue. |
| Le proverbe *« Cada llegada, una campanada »* | C'est une rime en espagnol. | Une formule courte et sonore dans la langue, au même sens (à chaque arrivée, la cloche sonne). |
| Les prénoms Ilario, Rocío, Pilar, Inés | Ce sont des prénoms hispaniques. | À décider à la deuxième langue : garder les mêmes ou les adapter. Merveille et Junior peuvent rester. |
| L'ordre des mots de « debajo del puente, en la barca azul » | La grammaire change d'une langue à l'autre. | La même information (sous le pont + bleue), dite naturellement dans la langue. Les deux barques bleues restent. |
| Le tutoiement (habitants) et le vouvoiement (« ¿Puede repetir? ») | La politesse varie selon les cultures. | Ce qui sonne juste dans la langue. |

**Côté langue du joueur** (aujourd'hui le français) : la voix intérieure, les traductions et les gloses sont dans un fichier à part, pour qu'un anglophone puisse un jour apprendre l'espagnol avec ses propres traductions. Le genre du joueur est déjà gêné en français (« Tu es arrivé(e) ») : la forme inclusive suffit pour le prologue. Un vrai choix de genre sera conçu à la deuxième langue.
