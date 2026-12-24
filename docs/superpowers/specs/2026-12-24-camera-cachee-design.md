# Espionner : la caméra cachée

Demande de Glady (24/12/2026) : « une infiltration de caméra… en haut, en coin ». Essai validé (« c'est parfait comme ça, tu peux donc remplacer ») : `design/essai-camera-espion.html`.

**But** : entrer chez l'autre doit se sentir. Avant, Espionner ressemblait à l'accueil avec un autre animal.

**Ce qu'on voit**
- À l'ouverture : l'écran grésille, « Chut… on se glisse chez X » ; l'image s'allume, la caméra cherche l'animal, le trouve, le suit.
- La caméra est fixée en haut, dans un coin. Elle ne se déplace pas : elle tourne, avec un petit moteur (départ et arrêt doux), seulement quand il s'éloigne du centre.
- Bords assombris, fines lignes, repères blancs autour de l'animal, « Caméra 1 · Salon » et l'heure.

- **Glisser le doigt** à côté de l'animal fait tourner la caméra : on regarde partout dans la pièce (demande de Glady, même jour), sans jamais voir derrière le décor. Sans geste pendant 5 s, elle revient sur l'animal.

**Approches**
1. Seulement le coin : simple, mais un meuble peut cacher l'animal, et les coups de folie (réglés pour la vue de face) sortent du cadre.
2. **Trois caméras (retenu)** : coin droit, coin gauche, face (l'ancienne vue). Un court grésillement passe de l'une à l'autre.
3. Garder les deux vues avec un bouton : écarté, un bouton de plus sans rien apporter.

**Quand on change de caméra**
- Animal caché plus de 2 s et mieux vu d'ailleurs : l'autre coin, sinon la face (dans sa niche, par exemple). Pas deux changements en moins de 6 s, jamais pendant un geste.
- Coup de folie : la face avant qu'il commence, le coin ensuite.

**À ne pas faire** : aucun message « signal perdu » (retiré par Glady le 23/12/2026) ; pas d'effet calculé sur l'image (l'iPhone peine déjà sur le nombre de points) : le style est en CSS.

**Mouvements réduits** : pas de grésillement animé ni de recherche ; la vue change d'un coup.

**Code** : `js/cameras.js` (places, choix, moteur : testé), branché dans `js/animals.js` par l'option `cachee` ; `src/components/Camera.tsx` (ce qui est posé sur l'image).
