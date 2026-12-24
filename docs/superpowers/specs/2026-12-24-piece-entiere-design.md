# L'accueil « La pièce entière »

Choisi par Glady le 24/12/2026 parmi cinq maquettes (`design/accueil/cinq.html`). Maquette retenue : `design/accueil/index.html`, neuf situations.

## Pourquoi
L'animal est ce qui distingue Capy, et il était petit dans un cadre. La leçon, les Duels et Espionner se disputaient le regard. Nourrir demandait deux touchers. Voir `psycology of Application/` : premier geste, une seule priorité, une vraie fin.

## Ce qu'on voit
- **La scène** va d'un bord à l'autre de l'écran. La vue `pet` (« agrandi ») disparaît.
- **En haut** : menu ; boîte à lettres, bouclier, pièces (boutique). Dessous, les trois jauges.
- **À droite** : Nourrir, l'autre (Espionner), Duels. **À gauche** : Aménager.
- **En bas** : la leçon, seule grande surface de couleur, puis la ligne Carnet. Leçon du jour réussie : la carte devient calme, « C'est bon pour aujourd'hui », avec « Encore une ».
- **Pas de message d'humeur** (demande de Glady : les jauges le disent). Ventre bas : la jauge rougit, Nourrir devient framboise et sautille.
- **Un seul bandeau** au-dessus de la leçon, pour ce que les jauges ne disent pas : urgence > fièvre > farce > défi. Fièvre sans trousse et farce ensemble : la farce passe devant, sinon on ne pourrait plus l'arrêter.
- **Un défi se voit toujours** (30 s pour répondre) : le bouton Duels devient framboise et sautille même si un autre bandeau est affiché.
- **Pendant une urgence**, les boutons des côtés s'effacent : le coussin, le palmier et les guêpes passent dessous.
- **Seul** : Inviter à la place de l'autre et de Duels. L'autre sans animal : son bouton attend, avec un sablier.

## Ce que la bulle portait en plus
- Changer le nom de l'animal : dans le menu, à côté de son nom.
- « X a grandi », l'explication du soin, la lettre à ouvrir : un message qui passe, au même endroit que le bandeau.
- « Parti se promener » : inutile, on le voit ; Appeler apparaît dès qu'il n'est plus dans la partie visible (carte du bas déduite).

## Contraintes
- **Marges de la scène** : le flacon du soin, les visiteurs, les lettres et le cadrage comptent aujourd'hui sur 58 à 88 px en bas (`js/animals.js`, `js/visiteurs.js`, `js/lettres.js`). Une seule option `marges { haut, bas }`, mesurée sur l'écran, lue par tous. Sans elle, le flacon passe sous la carte et l'animal ne peut plus être soigné.
- Superposition en colonne normale dans `Screen` (seule la scène est en absolu) : `ajuste.ts` ne voit pas ce qui est en absolu.
- `zoom` reste au-dessus de 1, sinon on ne peut plus déplacer la pièce.
- Aménager compte comme occupé (`setOccupe`) : pas de rechargement de l'app en plein geste.
- Écran couché et ordinateur : deux colonnes, comme aujourd'hui.
- La scène s'affiche sur environ 2,3 fois plus de points que dans le cadre actuel : essai de 10 min sur l'iPhone de Glady avant la mise en ligne.

## Approches
1. **Faire grandir l'accueil et retirer `pet`** (retenue) : la scène agrandie existe et se garde d'un écran à l'autre ; un écran de moins à entretenir.
2. Ouvrir l'app sur la vue `pet` et y ajouter la leçon : plus rapide, mais deux accueils à maintenir.
3. Garder le cadre et l'étirer : peu de travail, mais le menu et la leçon restent hors de la pièce, ce n'est pas ce qui a été choisi.

## Ordre
1. `marges` dans la scène, avec ses tests. 2. Le nouvel écran, bandeau et boutons. 3. Retirer `pet` (`from: 'pet'`, `nav.js`, fin de leçon). 4. Petits écrans, texte agrandi, écran couché. 5. Essai sur iPhone, puis mise en ligne avec l'accord de Glady.

## Pas dans ce chantier
Leçons, boutique, Espionner, duels, base de données : inchangés.
