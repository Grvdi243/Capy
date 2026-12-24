# Il sait à quoi sert chaque objet, et rien ne se traverse

Demande de Glady (24/12/2026) : « que rien ne passe à travers les choses », « si je prends une gamelle, qu'il sache que c'est une gamelle », « qu'il se couche dessus, pas par terre », « qu'il soit conscient de là où il est ». Seulement le **comportement** : aucun dessin, modèle, prix ni jauge ne change, rien côté serveur. Accord de Glady sur les trois étapes le 24/12/2026 ; il essaie après chacune.

## Ce qui a été mesuré (version en ligne, f592a76)
- L'animal en marchant ne traverse aucun meuble (0 relevé sur ~1 050, trois animaux).
- Papillon et plume sont dans un meuble 4 à 18 % du temps : leur vol ne connaît pas les meubles.
- Les plantes et rochers du premier plan (dans le modèle du lieu) ne sont des obstacles pour rien ni personne.
- Les canards passent là où l'écran laisse la place : z = 6,8 à 7,2 sur un écran de 844 px, 4,4 à 4,8 sur 667 px, donc dans les massifs (z 4,8 à 6) et les meubles de devant.
- Un plat choisi est toujours posé par terre, même avec une gamelle. Il ne boit jamais.
- Lit libre, il se couche par terre 52 % du temps le jour, 24 % la nuit, 100 % s'il est triste.
- 54 décorations sur 84 n'ont pas d'usage.

## Étape 1 : gamelle, lit, traversées
- **Gamelle** : le plat est servi dedans (côté nourriture), il mange le museau au-dessus. Les quatre gamelles doubles ont de l'eau : il y boit de lui-même, et souvent après un repas. Les mangeoires et le panier de fruits n'ont pas d'eau. Il se place de préférence derrière la gamelle : on voit sa tête. Pas de gamelle, renversée ou inaccessible : par terre, comme avant.
- **Lit** : tout ce qui le fait se coucher l'envoie dans un de ses couchages (lit, maison, arbre), endormi ou simplement au repos, triste ou malade compris. Par terre seulement sans couchage accessible, ou sous les caresses. Malade, il y reste jusqu'au soin.
- **Nouvel objet** : posé, sorti ou déplacé, il va le voir dès qu'il est libre et s'en sert ; un objet sans usage, il le renifle.
- **Papillon, plume** : ils passent au-dessus des meubles, jamais dedans ; ils contournent le tronc du palmier.
- **Premier plan** : les massifs et la plante deviennent des obstacles (marche, jouets, Aménager). Un meuble déjà posé dedans est montré à la place libre la plus proche ; sa place enregistrée ne change pas.
- **Canards** : une rangée libre ; aucune : un autre coup de folie.

## Étape 2 : les maisons
Tente, cabine, cabane : il entre ; nid : il y grimpe. Modèle trop petit ou fermé : le dire à Glady, ne pas tricher.

## Étape 3 : le reste
Banc, barque, trampoline, pont, balançoires, griffoirs, feu, fontaine, puits, plantes, phare, horloge… Chaque usage est une valeur de `use` dans le catalogue, jouée par une seule fonction de `js/animals.js`.

## Approches
1. **Étendre `use`** (choisie) : l'usage est écrit dans le catalogue, la scène sait jouer chaque sorte. Peu de code, deux joueurs voient pareil, un nouvel objet = un mot.
2. Deviner l'usage d'après la forme du modèle : aucun mot à écrire, mais un banc et une jardinière se ressemblent ; erreurs invisibles.
3. Moteur physique : réglerait les traversées, pas la compréhension, et coûterait cher sur iPhone.

## À ne pas casser
Urgences, farces, soins et coups de folie passent avant. Mouvements réduits : il ne se déplace pas de lui-même. Le soin reste faisable quand il est au lit. Espionner montre la même chose.
