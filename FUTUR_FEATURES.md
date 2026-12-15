# Futures fonctionnalités : Mboté Hola

Les idées pour la suite, par ordre de priorité proposé. On avance une étape à la fois, et chaque étape doit tourner avant de passer à la suivante.

---

## 1. 🛍️ La boutique
- Les pièces 🪙 gagnées au quiz (2 par bonne réponse, plafond 100/jour) servent à acheter des objets.
- **D'abord pour son propre animal** : nourriture, accessoires, et plus tard son évolution.
- **En option, offrir à l'animal de l'autre** (un cadeau, ce n'est pas une obligation). Bouton « Pour mon animal » / « Offrir à son animal ».
- Les prix sont fixés côté serveur (catalogue en SQL) pour qu'on ne puisse pas tricher.
- Un événement visible : « Glady a offert une écharpe au chat de Christina 🎁 ».

## 2. 👒 Accessoires 3D
- Des accessoires simples faits de formes Three.js : chapeau, écharpe, nœud, lunettes.
- Posés sur des points d'ancrage tête/cou définis pour chaque espèce.
- Des variantes de couleur pour multiplier le catalogue à moindre coût.
- Un seul accessoire équipé par emplacement.

## 3. 🎙️ Vos voix
- Chacun enregistre la prononciation des mots de sa langue : Glady en lingala, Christina en espagnol.
- L'autre l'écoute pendant le quiz, avec un bouton 🔊.
- Technique : MediaRecorder dans Safari (probablement `audio/mp4`, à vérifier avec `MediaRecorder.isTypeSupported`), stocké dans un bucket Supabase Storage **privé**.

## 4. 🤒 État malade visible
- Déjà calculé côté serveur (ventre ou amour < 20 depuis plus de 6 h).
- À ajouter : un rendu 3D malade (teinte, thermomètre, animation plus lente).

## 5. 💀 Barre de vie et mort
- Une barre de vie qui baisse si l'animal est négligé trop longtemps.
- Une agonie visible pendant plusieurs jours (il maigrit, il devient triste) et des avertissements clairs avant la mort.
- Après la mort, une renaissance qui garde l'historique des mots appris.
- ⚠️ Garde-fou à concevoir : empêcher qu'on laisse mourir son animal exprès pour en changer.
- Point d'attention pour le couple : rester taquin, pas culpabilisant.

## 6. 🌱 Évolution de l'animal
- L'animal grandit et évolue avec l'apprentissage, au-delà de la taille actuelle : nouvelles apparences, nouveaux niveaux.

## 7. 🎮 Mini-jeux avec son animal
- De temps en temps, à côté du quiz, pour l'affection.
- L'apprentissage reste le cœur : les mini-jeux sont un plus.

## 8. ⚔️ Défis entre vous deux
- S'envoyer des défis et des scores à battre, pour la chamaillerie.
- Exemple : « Glady a fait 9/10, à toi de faire mieux ! »

## 9. 🐒 Plus d'animaux
- Singe, tortue, rat, et d'autres animaux mignons.
- Pour chaque espèce : un `MODELS.x()` dans `js/animals.js`, une entrée dans `SPECIES`, et l'ajouter au `check` de `pets.species` dans le SQL.

## 10. ✍️ Ajouter des mots depuis l'app
- Chacun ajoute les mots de sa langue directement dans l'app, sans modifier `js/words.js`.
- Les listes passeraient alors dans une table Supabase.

## 11. 🧠 Apprentissage plus riche
- Petites leçons, phrases à reconstruire.
- Revoir plus souvent les mots ratés (répétition espacée).
- Mots « maîtrisés » comptés pour la croissance de l'animal.

---

## Contenu à compléter (sans code)
- [ ] Vérifier la traduction de **Sanza** (soleil/année ? ou lune/mois ?)
- [x] Ajouter des mots en lingala : 59 mots et phrases (Wiktionary + Lexilogos), les ⚠️ sont à confirmer par Glady
- [ ] Christina remplace la liste espagnole provisoire par ses propres mots
