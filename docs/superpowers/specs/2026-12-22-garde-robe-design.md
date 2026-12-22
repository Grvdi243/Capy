# La garde-robe des compagnons

## Intention
Que chaque compagnon, femelle ou mâle, ait ses propres jouets, décos, vêtements et bijoux, et qu'on puisse l'habiller. Tout doit s'accorder aux trois lieux, bien se poser sur l'animal et bien se voir.

## Décidé par Glady
- 5 jouets, 5 décos, 5 vêtements et 5 bijoux pour chacun des 10 compagnons, d'après les planches de `design/garde-robe/` (« c'est parfait tout ça »).
- Tous les modèles faits dans Blender.
- Voir le résultat avant toute mise en ligne.

## Approches
1. **Accessoires posés sur un point d'ancrage** : simple, mais une cape ou un pull ne suivent pas les pattes et traversent le corps assis ou couché.
2. **Tenues taillées sur le corps et cousues aux os** (retenue) : chaque point du tissu est mesuré sur la peau, puis suit les mêmes os. Tous les mouvements existants marchent sans rien ajouter.
3. **Simulation de tissu** : trop lourde pour un téléphone.

## Choix faits par Claude
- Un objet par emplacement : tête, yeux, oreilles, cou, corps, dos, broche, pattes, queue.
- Prix en pièces, progressifs : jouets 15 à 180, décos 25 à 280, vêtements 20 à 240, bijoux 25 à 300 ; ouverts de 0 à 11 leçons réussies. Les trois plus chers de chaque sorte sont Rare, Épique et Légendaire.
- La cabine essaie plusieurs objets à la fois ; retoucher un objet l'enlève.
- On essaie avant d'acheter ; un vêtement acheté est mis aussitôt.
- « Ranger » pour les décos et les jouets : avec 5 décos de plus, une pièce peut être trop pleine.
- Les bracelets du canard se passent à l'aile : ses pattes sont cachées sous son ventre.

## Mise en ligne, dans cet ordre
1. Essai sur iPhone.
2. `supabase/migrations/032_garde_robe.sql` (l'app en ligne n'y voit aucune différence).
3. L'app.
4. `supabase/migrations/033_garde_robe_objets.sql`.
