# Le chemin des leçons, dans le carnet

Demande de Glady, 25/12/2026 : « une vue sur ce qu'on a déjà accompli et sur ce qu'on va accomplir, un peu comme sur Duo ». Démo jouée et corrigée avec lui avant de construire : `design/chemin/` (https://claude.ai/artifact/4Jo6xUBXeUjkfPEV7wuiUa).

## Pourquoi
Le carnet ne montrait que les leçons déjà essayées. Rien ne disait combien il y en a, ni ce qu'on y apprendra.

## Ce qu'on voit
- Le chemin remplace la liste des chapitres du carnet. « Réviser » reste en haut ; « 6 sur 25 » à côté du titre.
- **Une fleur par leçon**, avec autant de pétales colorés que sa note sur 15 (règle inchangée, `js/notes.js`).

| État | Note | À l'écran |
|---|---|---|
| Nouvelle | jamais faite | fleur grise |
| Solide | 12 à 15 | rien d'écrit |
| Fragile | 10 ou 11 | « fragile » |
| À revoir | moins de 10 | « à revoir » |

On n'écrit un mot que s'il y a quelque chose à faire : la ligne qui expliquait les points a disparu.
- **Mon animal** (vraie 3D, son âge, ses habits) attend sur la leçon en cours, même ratée.
- **Un chapitre** replié montre ses petites fleurs et « 2 à revoir ». Pas encore atteint : **un verrou** (demande de Glady) et ce qui l'ouvre ; on peut quand même le dérouler pour regarder.

## Ce qu'on touche
- Leçon essayée : sa page, comme avant. Leçon en cours jamais faite : elle s'ouvre d'un toucher (ou reprend). À venir : une fiche « Tu sauras dire », sans pouvoir commencer.
- « Où j'en suis » quand l'animal est hors de vue.

## Ce qui bouge
L'appareil retient ce qu'on a vu la dernière fois (`chemin_vu_<compte>_<langue>`). À l'ouverture on repart de là : les pétales gagnés s'ouvrent, les perdus tombent, le verrou s'ouvre, l'animal saute. Rien ne bloque le doigt ; parti au milieu, tout est à sa place au retour. Première visite, ou partie recommencée : aucune fête. Mouvements réduits : tout est posé d'un coup.

## Approches
1. **Dans le carnet** (choisie) : un seul endroit, l'accueil reste dégagé.
2. Une page à part, un paysage qu'on monte de la nuit au matin : plus belle, mais les leçons faites seraient à deux endroits et l'accueil aurait un bouton de plus. Jouable dans la démo.

## Hors sujet
Pas de série de jours, pas de saut de leçon, rien côté serveur, rien de la progression de l'autre.
