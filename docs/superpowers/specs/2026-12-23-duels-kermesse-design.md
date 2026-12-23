# Page Duels et tir à la corde : conception

Date : 2026-12-23. Demande de Glady : la page Duels fait « n'importe comment », les jeux doivent être mieux présentés ; ensuite, la scène du tir à la corde, « trop fade », à refaire dans l'esprit de La Bombe.

## Ce que Glady a décidé
- Décor du tir à la corde : **la kermesse** en plein jour, choisie sur trois essais (soir de fête, kermesse, cirque). Le premier essai était « trop géométrique » : il veut quelque chose de travaillé, fait dans Blender.
- La page Duels et le déroulé ci-dessous lui ont été proposés ; il a répondu sur le décor seulement. **À confirmer avec la scène.**

## Le décor (fait, « parfait » : Glady, 23/12/2026)
- Modelé et calculé dans Blender (`tools/kermesse/`, moteur Cycles) : chapiteau, stands, grande roue, montgolfières, arbres, barrière décorée, bottes de paille, fosse de boue, et huit bêtes du village à fourrure, chacune en deux attitudes (elle regarde, elle acclame).
- **Approches** : formes en code (essai refusé) ; modèles 3D affichés en direct (lourd au téléphone, moins beau) ; **images calculées d'avance, posées en couches dans la scène** (retenu : rendu de film d'animation, quelques images à afficher sur l'iPhone). Les animaux, la corde, le foulard, la boue qui vole et les ombres restent en vraie 3D.
- Conséquence : la caméra ne tourne pas autour de la scène. Elle glisse, se rapproche et tremble un peu.

## La bande-son (faite dans l'essai, à valider à l'oreille)
Joyeuse, puis pressante : l'orgue de Barbarie et la fête ; à chaque coup « hooo-hey », corde qui claque, pattes qui dérapent, mottes, foule ; à dix secondes de la fin, l'orgue s'emballe et les tambours prennent le relais ; sifflet, foule, fanfare ou trombone. Sans paroles : l'app sert toutes les langues.

## La page Duels (proposée)
- Une affiche par jeu, avec les deux vrais animaux dans le décor du jeu, le nom et la durée. On touche : une fiche s'ouvre (règle, mise, ce que prend le gagnant, un seul bouton « Défier X »). Fini le défi lancé d'un seul toucher sur une mise.
- Invitation reçue : l'affiche du jeu en grand, Accepter / Refuser. L'autre absent : affiches visibles, mot doux proposé.

## Le tir à la corde (proposé)
- Scène d'un bord à l'autre, phrase et étiquettes dessous. Chaque point : coup de corde, mottes, l'autre dérape, la foule acclame ; séries annoncées. Dix dernières secondes : tambour, cœur, caméra plus près. Fin : le perdant plonge dans la boue, éclaboussures à l'écran, le gagnant nargue ; « Nargue ! » et « Revanche ».
- Règles, 60 secondes, mises, cadeaux et base de données : inchangés.
