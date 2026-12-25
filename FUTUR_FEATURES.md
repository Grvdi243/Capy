# Futures fonctionnalités : Mboté Hola

Les idées pour la suite, par ordre de priorité proposé. On avance une étape à la fois, et chaque étape doit tourner avant de passer à la suivante.

---

## 🌍 Vers une vraie app publique (direction décidée le 18/12/2026)
Le détail, étape par étape : `WAY_TO_STORE.md`.
Capy n'est plus une app pour deux : un vrai produit, App Store à terme. Par ordre :
1. ✅ **Mode solo** (livré le 18/12/2026, migration 020) : on s'inscrit et on choisit son propre animal, tout marche seul ; on se lie quand on veut (tuile « Inviter quelqu'un ») et on peut se délier (menu).
2. **Groupes jusqu'à 4** : couple, amis, famille (aujourd'hui un lien = 2 personnes).
3. **Obligations App Store / RGPD** : ✅ se délier ; ✅ supprimer son compte et page de confidentialité (en ligne depuis le 25/12/2026) ; restent signaler / bloquer (lettres) et les CGU.
4. **Relecture du contenu** : outil pour relecteurs (valider / refuser phrases et mots) + correction plus souple des réponses de l'élève.
5. Plus tard : anti-triche côté serveur (duel, réparations), vrai service d'envoi d'emails (domaine), autres langues, modèle économique (freemium ou achat unique, à trancher).

✅ **Capy tracking** : où passe leur temps (en ligne depuis le 25/12/2026, logiciel à part, jamais dans l'app) : suivi d'usage avec accord ; le tableau de bord vit dans son propre dépôt privé. PostHog : à revoir quand il y aura du monde.

✅ **Le chemin des leçons** (25/12/2026, branche `chemin`, à essayer avant la mise en ligne) : dans le carnet, une fleur par leçon (sa note), l'animal sur celle en cours, un verrou sur le chapitre suivant.

✅ **Anglais** (en ligne le 23/12/2026, `040_anglais.sql`) : troisième langue, choisie à l'inscription, 25 leçons avec scènes et voix américaines. Suite possible : changer de langue avec un compte existant (la progression est déjà gardée par leçon).

✅ **Android** (en ligne depuis le 23/12/2026) : « Installer Capy » dans le menu, touche Retour, badge des notifications. Reste : essai sur un vrai téléphone Android (fluidité de la 3D, clavier, barre de gestes, micro, notifications). Pas de Play Store (Glady).

✅ **Plats** (22/12/2026) : 25 aliments en 3D, 5 par animal, 3 simples (10 pièces) et 2 de fête (20 pièces, +50 ventre), choix du plat au moment de nourrir. En ligne, base comprise (`035_plats.sql`).

✅ **Parcours et couleurs** (22/12/2026, branche `essai-choix-animal`, pas encore en ligne) : vitrine animée du compagnon et de son double, retour dans l'autre sens, suite après une leçon, boutique par les pièces, code à partager, duel face à face, palette ravivée.

---

## 🤪 Coups de folie (conçu le 22/12/2026)
Des moments « c'est quoi ça ?! ». Conception : `docs/superpowers/specs/2026-12-22-coups-de-folie-design.md`.
- ✅ Étape 1 (en ligne depuis le 22/12/2026) : l'animal, chez soi et dans Espionner (8 coups de folie).
- ✅ Les visiteurs (en ligne depuis le 23/12/2026) : ovni, famille de canards et son intrus, pince de fête foraine, boule disco ; l'animal réagit (« hein ?! »). Six autres retirés par Glady, dont la vitre embuée.
- ✅ Invités légendaires (en ligne depuis le 23/12/2026) : Monsieur Racine, Madame Plume et ses cinq, Ananard, Trompinou, Madame Crochet et Câlinou, en 3D.
- 💡 Plus tard : autocollants et porte-clés des invités.
- Phrases absurdes dans les leçons : essayées, puis retirées à la demande de Glady (22/12/2026). Les leçons restent sérieuses.

## 🥣 Il sait à quoi sert chaque objet (24/12/2026)
Demande de Glady. Conception : `docs/superpowers/specs/2026-12-24-objets-utiles-design.md`. Glady essaie après chaque étape.
- ✅ Étape 1 (en ligne depuis le 24/12/2026) : il mange et boit dans sa gamelle, dort et se repose dans son lit, va voir chaque nouvel objet ; papillon, plume, canards, massifs : rien ne se traverse.
- Étape 2 : les maisons (tente, cabine, cabane : il entre ; nid : il grimpe).
- Étape 3 : tous les autres objets (banc, barque, trampoline, pont, balançoires, griffoirs, feu, fontaine, puits, plantes, phare, horloge…).

## 🦋 Des animaux libres (en ligne depuis le 23/12/2026)

Demande de Glady : l'animal a sa propre vie, notre présence est un plus. Conception : `docs/superpowers/specs/2026-12-23-animaux-libres-design.md`. Branche `animaux-libres`.

- ✅ Il chasse ce qui vole (papillon, plume du salon), court pour le plaisir, flâne.
- ✅ Il vient dire bonjour à l'ouverture et propose un jouet à lancer ; sans réponse, il joue seul.
- ✅ Caresse, jouet lancé, repas : 3 minutes d'entrain.
- À faire : l'essai de Glady sur son iPhone ; régler la fréquence des envies selon son avis.
- Idées pour la suite : chasser les lucioles la nuit dans la prairie, creuser, patauger au bord de l'eau (demandent de nouveaux mouvements de pattes), jouer à deux quand on espionne.

## ✅ ⚔️ Duels : Tir à la corde
- Défi en direct quand l'autre a l'app ouverte, mise 10/15/20 🪙, 60 s de phrases à reconstruire, le gagnant prend le pot.
- ✅ Les deux animaux tirent à la corde sur un terrain 3D (chaque point = un coup de corde, le foulard rouge glisse vers celui qui mène, le gagnant saute de joie, le perdant finit dans la boue).
- ✅ **Refait, en ligne depuis le 23/12/2026** : page Duels en affiches, tir à la corde à la kermesse (décor calculé dans Blender, public, bande-son, plongeon dans la boue, moquerie, revanche). Reste : essai sur vos deux iPhones.
- ✅ Renommé (16/12/2026) : le cadre s'appelle **Duels**, ce jeu **Tir à la corde** (« Jalar la cuerda »).
- ✅ Phrases de plus en plus longues pendant la partie ; seulement celles des leçons réussies (le niveau de chacun).
- ✅ Récompenses (16/12/2026) : en plus du pot, un cadeau tiré au hasard (nourriture, jouet, déco, rare), au plus un par 20 h (`migrations/008_duel_rewards.sql`).
- Plus tard : vêtements et accessoires de l'animal, à ajouter au tirage des cadeaux.
- Plus tard peut-être : historique des duels.

## 💣 Duels : d'autres jeux (depuis le 23/12/2026)
- ✅ **La Bombe** (idée de Glady) : **en ligne depuis le 23/12/2026** (`038_bombe.sql`). Reste : essai sur vos deux iPhones. Conception : `docs/superpowers/specs/2026-12-23-la-bombe-design.md`.
- Règle pour tous les jeux (« stimulants ») : on agit sur l'autre, on prend des risques, ça monte, rien n'est joué d'avance. Pas un quiz avec une animation autour.
- Idées suivantes : La Course (écouter un mot, toucher son sens), Pluie de mots, Les Paires.
- **En différé** : jouer quand l'autre n'est pas là, il a 24 h pour battre le score (pas pour La Bombe, qui se joue chacun son tour).

## 🎭 Farces et gentillesses (en cours, conçu le 16/12/2026)
Depuis Espionner, agir sur l'animal de l'autre « à la Monopoly Go », mais le but reste d'apprendre : on agit, on se protège et on répare grâce aux leçons (règles dans CLAUDE.md).
- ✅ Étape 1 : serveur (`migrations/010_social.sql`, testé sous PGlite).
- ✅ Étape 2. Dans Espionner, choisir une farce à 15, 25 ou 35 pièces, avec avertissement sur le bouclier, ou offrir à manger.
- ✅ Étape 3. Neuf scènes du Bazar en 3D, accessoires Blender, panique des animaux, arrêt par mini-quiz de trois phrases ou au prix du lancement, automatique après 48 h.
- ✅ Une vraie fin pour chaque farce (22/12/2026) : 5 à 6 s, vue des deux côtés, puis « La farce est finie ! ».
- ✅ Étape 4 : le mot doux, qui arrive comme une **lettre manuscrite dans une enveloppe** (on touche pour ouvrir, rabat qui se soulève, papier crème, écriture à la main, signée).
- ✅ Lettres en avion (en ligne depuis le 24/12/2026, remplacent le mot doux ; migration 041 ; aucune notification pour l'instant, demande de Glady) : la feuille se plie, vole de chez soi jusque chez l'autre, attend par terre ; boîte à lettres pour les relire.
- Étape 5 : bruitages (farce, cadeau, enveloppe), documentation.
- ✅ L'animal de l'autre vient **narguer** pendant une leçon quand on se trompe (17/12/2026 ; depuis la leçon dans la fleur, à côté du mien, qui se vexe) : il surgit, rit ou remue le derrière, puis repart. Il éclate de rire (4 rires découpés dans « Bruitage Rire funny #08 ») ou lâche un « fahhh ». Plus tard peut-être : le voir aussi pendant le duel.
- Plus tard (reporté le 16/12/2026) : **Cacher un jouet** (un jouet disparaît jusqu'à un mini-quiz) et **Réparer à sa place** (réparer le bazar de l'autre).

## 🚨 Urgences (en cours, conçu le 18/12/2026)
Des événements inattendus où il faut agir vite : averse sur la berge, chat coincé en haut du rideau, guêpes autour du chien, jouet perdu… Réglés tantôt par un geste dans la scène, tantôt par un petit jeu d'adresse, tantôt par un exercice. Conception : `docs/superpowers/specs/2026-12-18-urgences-design.md`.
- ✅ Étape 1 (18/12/2026) : serveur (`migrations/013_urgences.sql`, testé sous PGlite), fuseau envoyé par l'app, urgences ratées dans « Pendant ton absence ».
- ✅ Étape 2 (18/12/2026) : l'averse (capybara) : pluie, palmier de la berge à toucher pour l'abriter, bulle et compte à rebours sur l'accueil, Espionner (`migrations/014_urgence_averse.sql`).
- ✅ Étape 3 (18/12/2026) : le rideau (chat) : accroché en haut du rideau, on glisse le coussin sous lui (`migrations/015_urgence_rideau.sql`).
- ✅ Étape 4 (18/12/2026) : les guêpes (chien) : six guêpes autour de lui, à taper une par une (`migrations/016_urgence_guepes.sql`).
- Étape 5 : les autres, une par une (caïman, pelote, évasion, jouets perdus avec exercice).
- Étape 6 (avec l'étape 3 des notifications) : prévenir au début, fenêtre ramenée à 1 h, bouton « Prévenir » chez l'autre.

## 📡 Espionner en vrai direct (conçu le 18/12/2026)
**Le problème** : Espionner affiche « En direct », mais chaque téléphone invente la vie de l'animal de son côté (balade, sieste, jeu : tirés au hasard, `js/animals.js`). Seuls ventre, amour, objets, déco et urgence sont partagés (serveur). On ne voit donc pas le partenaire caresser son chien ou jouer avec, et l'espion ne voit pas le même animal que le maître.
**Choix (après l'avocat du diable)** : le **téléphone du maître fait autorité** ; l'espion affiche une **marionnette**. Écarté : rejouer les activités chez l'espion (deux simulations à garder identiques : elles divergeraient), ou ne diffuser que les événements (positions qui divergent).
- **Diffusion seulement quand on regarde** : en entrant dans Espionner, l'espion envoie « je regarde » sur le canal privé du couple (`joinPairChannel`, déjà là) par un message broadcast (pas par la présence : 5 changements / 30 s au plus). Si son animal est à l'écran (accueil ou agrandi), le maître envoie alors ~5 fois par seconde un état compact : place, cap, posture (assis, couché, dort…), activité, bulle, jouets (posés, dans la gueule, en vol), portion de nourriture, caresse en cours. Sinon rien (ni batterie, ni quota). Quota gratuit Supabase : 2 M de messages / mois, 100 / s (vérifié dans la doc) → environ 50 h d'espionnage par mois.
- **Marionnette** : un mode `puppet` de `createAnimal` : plus d'IA, il applique les états reçus en lissant ; le pas et la queue calculés d'après la vitesse.
- **Dans les deux sens** (choix de Glady) : les gestes de l'espion (toucher, lancer un jouet) ne sont plus simulés chez lui : ils sont envoyés au maître, dont l'animal réagit vraiment (esquive, rapporte ou garde la balle, câlin accepté…). Le maître voit Christina jouer avec son animal, le résultat revient par la diffusion.
- **Badge** : « En direct » seulement si un état est arrivé depuis moins de 2 s. Sinon l'espion voit juste l'animal vivre sa vie dans sa pièce (simulation locale, comme aujourd'hui), sans badge ; en cas de coupure, il repart de la dernière position connue, sans saut.
- Ne transporte que de l'affichage : rien ne touche aux pièces ni aux jauges (toujours par les RPC).
- Étapes : 1. maître → espion : la marionnette et le vrai badge. 2. bulles, cœurs, repas et jouets dans la diffusion. 3. les gestes de l'espion envoyés au maître (toucher, lancer). 4. **sa vie écrite par l'horloge** : quand le maître n'est pas là, sa journée (sieste de 14 h 02 à 14 h 05, puis gamelle…) se calcule à partir de l'heure et de l'animal (hasard à graine, comme `_event_slot` des urgences) : les deux téléphones montrent le même animal sans se parler, même app fermée. Gros changement de la « vie » d'`animals.js` ; sa vie seul ne réagit plus à ce qu'on fait, seulement les interactions.

## 1. 🛍️ La boutique et le lieu de vie à remplir (conçu le 15/12/2026)
- **Conception validée** : `docs/superpowers/specs/2026-12-15-lieu-de-vie-boutique-design.md`. On reçoit l'animal en cadeau dans un lieu vide ; meubles, jouets et nourriture s'achètent ; le lieu reflète le niveau.
- Étapes : 1. nourriture achetée → 2. boutique et inventaire → 3. lieux vides, meubles 3D à l'échelle, arrivée en cadeau → 4. déplacement à la Sims → 5. objets rares par exploits.
- ✅ **Étapes 1 et 2 livrées** (`migrations/004_shop.sql`) : croquettes achetées, bouton Nourrir dans l'animal agrandi, boutique (croquettes + les 4 jouets 3D existants, ouverts par leçons réussies, un rare à 300). Les lieux de vie restent les dioramas meublés jusqu'à l'étape 3.
- ✅ Étape 3 livrée autrement : lieux de vie construits en code (grands, qui remplissent le cadre) et 24 objets de déco 3D (8 par espèce) dans la boutique (`migrations/005_deco.sql`), posés à une place fixe ; l'animal dort dans son couchage et mange à sa gamelle.
- ✅ En plus : squelette en code (assis, couché, dort), promenades au fond du décor, rappel au toucher et bouton Appeler hors champ, lancer de jouet rapporté.
- ✅ Étape 4 livrée : déplacer sa déco (bouton Aménager, glisser, tourner), places enregistrées (`006_layout.sql`). Repas réaliste (gamelle ou portion par terre, fruits et légumes pour le capybara).
- **En local, migration 026 à déployer** — La lagune, le salon et la prairie ont des sols en relief et des paysages Blender. Dix nouveaux objets, dont le tapis tissé, portent la boutique à 34 décorations. La zone aménageable s’agrandit et la caméra passe en vue plongeante pour déplacer les meubles.
- Prochaine étape — L’animation d’arrivée en cadeau et les objets rares par exploits (étape 5).
- Idées d'origine ci-dessous (l'offre de cadeau à l'autre est reportée) :
- Les pièces 🪙 gagnées au quiz (2 par bonne réponse, plafond 100/jour) servent à acheter des objets.
- **D'abord pour son propre animal** : nourriture, accessoires, et plus tard son évolution.
- **En option, offrir à l'animal de l'autre** (un cadeau, ce n'est pas une obligation). Bouton « Pour mon animal » / « Offrir à son animal ».
- Les prix sont fixés côté serveur (catalogue en SQL) pour qu'on ne puisse pas tricher.
- Un événement visible : « Glady a offert une écharpe au chat de Christina 🎁 ».

## 2. 👒 Accessoires 3D
- ✅ **En ligne (22/12/2026)** : la garde-robe, 200 objets 3D (20 par compagnon), cabine d'essayage dans la boutique (plusieurs objets à la fois), prix progressifs et raretés, Mettre / Enlever, Sortir / Ranger, tenue visible sur l'accueil, dans Espionner, au duel et dans la moquerie. Migrations 033 et 034 appliquées. Reste : essai sur iPhone (fluidité avec une tenue complète).
- Des accessoires simples faits de formes Three.js : chapeau, écharpe, nœud, lunettes.
- Posés sur des points d'ancrage tête/cou définis pour chaque espèce.
- Des variantes de couleur pour multiplier le catalogue à moindre coût.
- Un seul accessoire équipé par emplacement.

## 3. 🔊 Voix (livrée)
- ✅ **Livré** : voix IA ElevenLabs dans l'exercice « remets les mots en ordre ». Chaque mot est prononcé au tap, le 🔊 joue la phrase dès le début, la phrase est relue après « Vérifier », et un 🔇 coupe tout.
- **Voix actuelles** (formule Creator depuis le 18/12/2026, choix de Glady) : Mbayo et Abi pour le lingala, Matilda et Esaú pour l'espagnol (`eleven_v4`, tirés au hasard à chaque écoute). Son retouché par voix (`tools/clean_audio.mjs`).
  - Marche à suivre : changer `VOICES` dans `js/voice.js`, puis lancer `node tools/gen_audio.mjs --redo-all`.
- ✅ **Voix dans la théorie** : l'écran d'explication fait entendre les mots du mot à mot et la phrase entière.
- ✅ **Mini-scènes Mbayo ↔ Abi** (`docs/superpowers/specs/2026-12-18-scenes-design.md`) : un court dialogue en situation par leçon de lingala, après les cartes « Nouveau ». Les 10 scènes sont écrites et **relues par Glady (18/12/2026)** : visibles dans les leçons. Nouvelle scène : `verified: false`, relecture sur `design/apercu-scenes.html`, puis `verified: true`.
- ✅ **Espagnol aussi** : 2e voix Esaú (équatorien, tirée au hasard avec Matilda) et 11 scènes Matilda ↔ Esaú.
- ✅ **Prononciation notée** (20/12/2026, spec `docs/superpowers/specs/2026-12-20-prononciation-design.md`) : micro facultatif sur les cartes « Nouveau » (on répète ce qu'on vient d'entendre), carte « À toi de dire » seulement en révision et dans une leçon déjà réussie ; transcription par ElevenLabs Scribe (Edge Function `speech`, quota 80 / personne / jour, 500 en tout), note à part (ni réussite ni pièces). À faire : essai sur iPhone avec vos vraies voix (micro dans l'app installée, son qui repart après le micro) ; si 8 phrases lingala bien dites sur 10 n'ont pas 7/10, retirer le lingala de `SPEECH_COURSES`. Plus tard peut-être : la note compte dans la réussite.
- **Plus tard** : exercice « complète la réplique ».
- **Piste** : cloner la voix d'un vrai locuteur lingala (avec son accord ; la formule Creator le permet).
- **À rediscuter** : des voix dans le duel, aujourd'hui volontairement absentes (deux téléphones côte à côte, un point par seconde). Le duel a désormais des bruitages courts (`js/sfx.js`).
- **Option** : la voix de Glady sur les mots lingala, enregistrée avec MediaRecorder et stockée dans un bucket Supabase privé.

## 4. 🤒 Santé, maladies et soins (conçu le 21/12/2026)
Conception : `docs/superpowers/specs/2026-12-21-sante-maladies-design.md`.
- **Étape 1 en ligne (21/12/2026)** (socle + fièvre) : jauge Santé, fièvre par négligence, animal malade (repas refusé, caresses sans effet), trousse de soins (15 pièces) posée d'un geste, surprise en pièces à la guérison, notification (`migrations/024_sante.sql`, puis `025_maladie_fievre.sql` une fois l'app en ligne).
- Étape 2, à venir : séquelles des urgences ratées (patte, rhume, piqûres).
- Étape 3, à venir : maladies au hasard.
- Étape 4, à venir : offrir un soin depuis Espionner, la maladie dans « Pendant ton absence », objet rare en surprise.
- **Avant une sortie publique** : un mode vacances (sinon une absence rend l'animal malade).

## 5. 💀 Barre de vie et mort
- Une barre de vie qui baisse si l'animal est négligé trop longtemps.
- Une agonie visible pendant plusieurs jours (il maigrit, il devient triste) et des avertissements clairs avant la mort.
- Après la mort, une renaissance qui garde l'historique des mots appris.
- ⚠️ Garde-fou à concevoir : empêcher qu'on laisse mourir son animal exprès pour en changer.
- Point d'attention pour le couple : rester taquin, pas culpabilisant.

## 6. 🌱 Évolution de l'animal
- **Prêt, pas encore en ligne (24/12/2026)** : bébé, petit, ado, adulte, sur les dix compagnons, avec une fête à chaque étape (spec `docs/superpowers/specs/2026-12-24-animaux-grandissent-design.md`).
- Suite possible : prévenir l'autre quand l'animal change d'âge ; un vrai cygne adulte à long cou (nouveau modèle).

## 7. 🎮 Mini-jeux avec son animal
- De temps en temps, à côté du quiz, pour l'affection.
- L'apprentissage reste le cœur : les mini-jeux sont un plus.
- Leur place est prête : la page **Duels** de l'accueil (`src/screens/Games.tsx`).

## 8. ⚔️ Défis entre vous deux (en partie couvert par le Duel)
- S'envoyer des défis et des scores à battre, pour la chamaillerie.
- Exemple : « Glady a fait 9/10, à toi de faire mieux ! »

## 9. 🐒 Plus d'animaux
- Singe, tortue, rat, et d'autres animaux mignons.
- Pour chaque espèce : un `MODELS.x()` dans `js/animals.js`, une entrée dans `SPECIES`, et l'ajouter au `check` de `pets.species` dans le SQL.

## 10. ✍️ Ajouter des mots depuis l'app
- Chacun ajoute des phrases de sa langue directement dans l'app, sans modifier `js/lessons.js`.
- Les listes passeraient alors dans une table Supabase.

## Notifications (Web Push), par étapes
- ✅ Étape 1 (17/12/2026) : interrupteur dans le menu, abonnement de l'appareil, Edge Function `notify` + « Envoyer un essai » (valide la chaîne iPhone).
- Étape 2 : défi en duel (le client appelle `notify` après `create_duel` ; défier l'autre même hors ligne, invitation valable 2 min au lieu de 30 s, à changer dans 003 et dans le client).
- ✅ Étape 3 (18/12/2026, `018_push_reminders.sql`) : l'animal parle à la 1re personne (faim, délaissé, malade, urgence), plus la lettre reçue, le bazar, le cadeau, « l'autre vient de réussir une leçon » et le rappel du soir (l'étape 4, avancée). pg_cron toutes les 15 min → `notify` (`CRON_SECRET`). Une par passage, rien la nuit ni si l'app sert depuis < 30 min, 3 par jour hors urgence, 2 h d'écart.
- Proposées sur l'accueil (24/12/2026, `NotifySheet`) quand l'appareil n'en a pas, avec un essai envoyé aussitôt. **En ligne le 24/12/2026.**
- Rappels (24/12/2026, `044_rappels.sql`) : 5 par jour au lieu de 3, faim et ennui répétés chaque jour (7 jours au plus sans ouvrir l'app). **En ligne le 24/12/2026.**
- Farces (22/12/2026, `032_farce_notifiee.sql`) : une notification ironique à chaque farce, dès qu'elle est lancée. **En ligne le 22/12/2026** (migration appliquée, `notify` redéployée).
- Heures (22/12/2026, `036_heures_notifications.sql`) : silence de 0 h à 7 h au lieu de 22 h à 8 h. **En ligne le 22/12/2026.**
- Suite possible : toucher la notification ouvre la bonne vue (lettre, Espionner, l'urgence) ; réglage « moins de notifications » dans le menu ; textes relus par Christina en espagnol.
- ✅ Étape 4 (avec l'étape 3) : rappel de leçon entre 18 h et 21 h s'il n'y en a pas eu (dit par l'animal).

## 11. 🧠 Apprentissage plus riche
**Habitudes : donner envie de revenir** (24/12/2026, d'après les six fiches de `psycology of Application/`, spec `docs/superpowers/specs/2026-12-24-habitudes-lecon-design.md`) :
- ✅ Étape 1, la leçon (en ligne depuis le 24/12/2026) : reprise en un toucher, erreurs à revoir, résultat jamais perdu, carillon toutes les 3 bonnes réponses.
- Étape 2, les phrases maîtrisées ou à revoir : faite par le carnet ci-dessous. Reste la trace du jour (« Aujourd'hui : 3 phrases revues »).
- Étape 3, les rappels (avec l'étape 2 d'« Apprendre pour de bon ») : une heure choisie, une vraie question, et le toucher ouvre l'exercice. À corriger aussi : le rappel du soir ignore les révisions du jour (`claim_pushes` ne regarde que `lesson_progress`).

**Apprendre pour de bon, en trois étapes** (conçu le 24/12/2026, spec `docs/superpowers/specs/2026-12-24-apprendre-design.md`) :
- ✅ **Le niveau de chaque leçon sur 15** (24/12/2026, règle de Glady ; en ligne, migration `046_notes_lecons.sql` appliquée) : solide dès 12, fragile à 10 et 11, à revoir en dessous ; refaire ses erreurs jusqu'à 15 ; point fort et point faible dans le carnet.
- ✅ **Le coach** (24/12/2026, en ligne, spec `docs/superpowers/specs/2026-12-24-coach-design.md`, migration `047_coach.sql` appliquée). Il garde chaque réponse, prépare la révision (à travailler, à garder, facile) et fait doucement baisser ce qu'on ne revoit plus. Ensuite : difficulté qui s'adapte (compléter, puis écrire sans aide) et courbe de progrès.
- ✅ **Le carnet allégé** (24/12/2026, demande de Glady ; en ligne) : un seul bouton « Réviser », les chapitres à dérouler.
- ✅ Étape 1, **le carnet et la mémoire** (24/12/2026, en ligne, migration `042_memoire.sql` appliquée) : page « Carnet » de tout ce qu'on sait, mémoire par phrase sur le compte qui pilote la révision, 4 constructions par leçon, « Tu sais maintenant dire » en fin de leçon.
- Étape 2, à venir : **les phrases du jour, écrire avec aide** (le rappel du soir parle des phrases à revoir, sans chiffre ; compléter le mot qui manque ; « Écris ce que tu entends »). **À régler d'abord** : avec 278 phrases, une révision de 13 phrases par jour ne suffit pas à tout faire mûrir ; allonger la révision ou étaler davantage avant d'ajouter le rappel du soir.
- Étape 3, à venir : **sans aide** (écrire la phrase de tête, marque « sans aide » dans le carnet, essai du clavier sur un vrai iPhone ; la récompense pour l'animal se décide avec Glady).
- À part, demandés par Glady le 24/12/2026 et laissés à une autre session : **l'interface en anglais** et **un vrai choix de langue** (une icône qu'on touche, puis on choisit dans une liste, au lieu des seuls boutons FR / ES).

- **La leçon en deux moitiés** (en ligne depuis le 25/12/2026, migration `053_moities.sql` ; spec `docs/superpowers/specs/2026-12-25-lecon-deux-moities-design.md`) : 7 exercices, une pause payée, 8 exercices ; écouter, compléter, écrire ce qu'on entend ; un demi-point pour une petite faute ; « Finir plus tard ».
- ✅ **La leçon dans la fleur** (en ligne le 25/12/2026, spec `docs/superpowers/specs/2026-12-25-lecon-dans-la-fleur-design.md`) : chaque bonne réponse devient un pétale, mon animal est au centre, la fin rejoue la fleur, compare à la dernière fois et laisse remplir ses trous. Reste : l'avis de Glady sur iPhone (chaleur, fluidité, voix). Ensuite : « Écouter et écrire » (`ETAPES.md`).
- ✅ Leçon en escalier façon Duolingo (17/12/2026) : cartes « Nouveau », reconnaître, comment dit-on, associer les paires, construire dans sa langue puis dans la langue apprise, erreurs qui reviennent à la fin.
- ✅ Cartes d'exercices refaites (23/12/2026) : un vrai paquet de cartes, une couleur par langue, retournement, tampon, éclats, étiquettes qui volent. Aperçu : `design/apercu-cartes.html`.
- **Fait, pas encore en ligne (24/12/2026, branche `accueil-propositions`)** : accueil « La pièce entière » (la scène remplit l'écran, un seul bandeau, leçon du jour qui se calme) et palette Falaise. Avant la mise en ligne : 10 min sur l'iPhone de Glady (chaleur, fluidité : la scène affiche environ 2,3 fois plus de points).
- ✅ Accueil et menu latéral accordés aux cartes (23/12/2026) : la leçon sur le paquet, tuiles Duels et Espionner dessinées, menu avec son animal et de vrais interrupteurs.
- ✅ Espionner par une caméra cachée (24/12/2026) : intrusion, vue d'en haut depuis un coin, on la tourne du doigt, elle change de coin si un meuble cache l'animal. Reste : essai sur iPhone (fluidité).
- ✅ Animal agrandi et Espionner (23/12/2026) : boutons aux objets dessinés, en bas à droite, et jauges sobres sans fond.
- Pour l'étape 2 : **Compléter le trou** (phrase avec un mot masqué, de préférence un mot du « mot à mot » ; la traduction toujours affichée ; jamais un leurre qui donnerait une phrase acceptée).
- ✅ Leçons par structure de phrase, phrases à reconstruire, révisions.
- ✅ Programme complet écrit : 10 leçons de lingala (toutes relues par Glady) et 11 d'espagnol.
- **En cours : chapitre 2, les mots de tous les jours** (22/12/2026, spec `docs/superpowers/specs/2026-12-22-lecons-quotidien-design.md`), 14 leçons par langue, toutes écrites avec leurs voix ; en ligne le 22/12/2026 : tout l'espagnol, et en lingala les leçons relues 1, 2 et 4 ; les autres attendent la relecture de Glady (il manque bleu, vert et jaune ; garder « niama » = animal pour la leçon des animaux). Ensuite : chapitre 3 (autour de moi), dessins pour les aliments, fruits et légumes.
- Message au partenaire quand une leçon est réussie (« Christina a appris à dire non »).
- ✅ Révision mélangée (17/12/2026) : phrases de toutes les leçons réussies ; depuis l'étape 1 elle part du carnet et suit la mémoire du compte.
- Suite possible : écrire de nouvelles leçons (le contenu s'épuise en quelques jours au rythme de 3-4 leçons par jour).
- Phrases solides comptées pour la croissance de l'animal (étape 3).

---

## Contenu à compléter (sans code)
- [x] Glady relit les leçons de lingala 1 à 3
- [x] Glady relit les leçons de lingala 4 à 10
- [ ] Christina relit les leçons d'espagnol
