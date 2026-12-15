# Lieu de vie, boutique et nourriture achetée : conception

Date : 2026-12-15. Statut : validé par Glady (brainstorming), relu par l'agent `devils-advocate`. Étapes 1 et 2 livrées le jour même (`supabase/migrations/004_shop.sql`).

Précisions prises à l'implémentation :
- Déblocage = **nombre de leçons réussies** (pas une leçon précise) : indépendant de la langue apprise.
- Une seule table `inventory` (quantité) pour les consommables et les objets uniques (`max_qty = 1`) ; l'emplacement viendra à l'étape 3.
- Premier catalogue : croquettes + les 4 jouets 3D déjà existants par espèce (30 / 50 / 80 / 300 pièces, ouverts après 1 / 2 / 4 / 6 leçons).

## Idée

On reçoit son animal en cadeau, dans un carton, et **on ne possède rien d'autre**. Son lieu de vie est vide. Tout ce qui le remplit (meubles, jouets, déco) et tout ce qu'il mange s'achète avec les pièces gagnées en apprenant (leçons, duels). **Le lieu de vie devient le reflet visible du niveau dans la langue** : en espionnant, l'autre voit une pièce vide (débutant) ou un salon plein (beaucoup de travail), sans score.

## Décisions

| Sujet | Décision |
|---|---|
| Nourriture | L'animal ne mange **que ce qu'on achète**. Une bonne réponse ne remplit plus le ventre : elle rapporte des pièces (et de l'xp). |
| Départ | Rien sauf l'animal + un petit sac de croquettes offert. |
| Eau | Pas de jauge de soif. La gamelle d'eau est un meuble (déco/confort), pas une nouvelle règle. |
| Déblocage | Un objet s'ouvre dans la boutique quand une leçon donnée est réussie, puis s'achète en pièces. Objets verrouillés visibles avec cadenas (« Réussis la leçon 4 »). |
| Objets rares | Prix élevé (v1) ; plus tard aussi des exploits (10/10, 7 jours d'affilée, niveau terminé). |
| Lieu de vie | **Différent par espèce**, sol carré avec murs ou clôture : salon en coin (chat), jardin clôturé (chien), berge (capybara). |
| Échelle | Échelle réelle commune en centimètres pour animaux, meubles, jouets, gamelles. Objets dimensionnés pour l'animal adulte (échelle 1.25). |
| Placement | v1 : emplacements prédéfinis par lieu. Ensuite : déplacement libre « à la Sims » (appui long, glisser sur une grille, rotation par quarts de tour) et animal qu'on soulève. |
| Vue agrandie | Le cadre agrandi (vue `pet`) devient le mode « s'occuper » : colonne de boutons à droite (Nourrir, Aménager, Boutique, d'autres plus tard). La petite vue de l'accueil reste sans boutons. |
| Comptes existants | À l'étape 3, Glady et Christina revivent l'ouverture du cadeau et repartent d'un lieu vide ; pièces et leçons conservées. |

## Économie (à valider en jeu)

- Ventre : −2/h, soit −48/jour.
- Portion de croquettes : **10 pièces, +25 ventre** → 2 portions/jour ≈ 20 pièces/jour.
- Une leçon parfaite = 10 bonnes réponses = 20 pièces : **une leçon par jour nourrit l'animal, le reste sert à décorer.**
- Stock de croquettes plafonné (**10 portions**) pour empêcher de faire une réserve et d'arrêter d'apprendre.
- Plafond de gain inchangé : 100 pièces/jour (hors duels).
- Toutes ces valeurs vivent côté serveur ; les constantes d'affichage de `src/lib/supabase.ts` restent alignées.

## Étapes (une spec de détail + un plan par étape)

### Étape 1 : nourriture achetée
- `feed()` ne touche plus au ventre : pièces + xp seulement (même plafond, même anti-spam).
- Stock de croquettes par joueur (quantité, plafond 10). Sac de départ : 3 portions (à créer aussi pour les comptes existants).
- RPC `buy_food()` (débite 10 pièces, +1 portion si stock < 10) et `eat()` (consomme 1 portion, +25 ventre, anti-spam).
- Vue agrandie : bouton **Nourrir** (avec le nombre de portions) et achat rapide de croquettes en attendant la boutique.
- L'animal va à sa gamelle et mange (animation + bulle).
- Migration additive `supabase/migrations/004_…sql` (jamais `schema.sql`, qui efface tout) ; `schema.sql` mis à jour en parallèle pour les installations neuves.

### Étape 2 : boutique et inventaire
- Catalogue côté serveur (table SQL) : id, espèce (ou toutes), catégorie, prix, leçon requise. Les prix ne sont jamais décidés par le client.
- Catalogue de géométrie côté client (`js/catalog.js`) : même id, modèle GLB, taille réelle en cm, emprise, type d'objet.
- **Test de correspondance** SQL ↔ JS (à la manière de `check_lessons`) : aucun id orphelin.
- Deux sortes d'objets : **consommables** (quantité : croquettes) et **objets uniques** (une ligne par objet possédé, avec son emplacement ou rangé).
- RPC `buy_item(id)` : vérifie le déblocage et les pièces, débite, ajoute à l'inventaire. `get_state` renvoie l'inventaire.
- Écran Boutique (bouton de la vue agrandie) : onglets par catégorie, objets verrouillés avec cadenas et condition.

### Étape 3 : lieux de vie vides, meubles 3D, arrivée en cadeau
- Génération (Higgsfield) : d'abord des références d'images dans `design/`, Glady choisit, puis la 3D. 3 lieux vides carrés + environ 6 à 8 objets par espèce, même style, puis `tools/optimize_models.mjs`.
- Échelle réelle : chaque modèle est mis à sa taille en cm au chargement (`placeModel` lit la taille du catalogue) ; un **test de cohérence** vérifie que les objets « pour se coucher » contiennent l'animal adulte, que les gamelles sont à hauteur de museau, etc.
- Emplacements prédéfinis par lieu (extension de `TOY_SPOTS`). RPC `place_item(item, slot)` / ranger.
- La carte de marche (`buildWalkMap`) se reconstruit après chaque pose en incluant les meubles posés dans les rayons : rien à recopier.
- Mode **Aménager** : toucher un emplacement libre → choisir un objet de l'inventaire ; toucher un objet posé → le ranger.
- **Animation d'arrivée** : un paquet cadeau s'ouvre, confettis, l'animal sort d'un carton dans son lieu vide. Jouée une fois par animal (drapeau côté serveur), y compris pour les comptes existants.
- Les anciens dioramas meublés et `TOY_SPOTS` fixes sont retirés.
- Mémoire iPhone : surveiller le nombre de textures quand un lieu est plein (accueil + espionner).

### Étape 4 : déplacement à la Sims
- Position libre (case x, case y, rotation) au lieu de l'emplacement ; grille de 25 cm ; objet rouge et refusé s'il chevauche.
- Appui long : soulever l'objet ou l'animal ; glisser ; bouton tourner. Neutraliser le menu contextuel de Safari (`-webkit-touch-callout: none`) et distinguer l'appui long de la caresse (glisser) et du toucher simple.
- Collisions vérifiées côté client seulement (tricher n'y gagne rien).

### Étape 5 : objets rares par exploits
- Suivi des séries (jours d'affilée), des 10/10, des niveaux terminés ; conditions supplémentaires dans le catalogue.

## Hors périmètre (pour l'instant)
- Jauge de soif, offrir un objet à l'animal de l'autre, objets gagnés au hasard, trophées de duel.

## Risques
1. **Cohérence des modèles générés** (style, échelle) : c'est le risque principal ; les références images passent avant toute 3D.
2. **Économie** : prix et gains à ajuster après quelques jours de jeu réel.
3. **Catalogue en deux endroits** : couvert par le test de correspondance.
4. **Base existante** : uniquement des migrations additives et relançables.

## Tests
- Logique pure testée en `node --test` : calcul de l'économie côté client, placement (emplacements puis grille et collisions), échelle et cohérence des tailles.
- `tools/duel_smoke.mjs` comme modèle pour un test de fumée des RPC d'achat et de repas contre le vrai Supabase.
- Avant chaque livraison : `npx tsc -b`, `npx oxlint src`, `npm test`, `node tools/check_lessons.mjs`, `npm run build`, puis lien local à Glady.
