# Le carnet allégé

Date : 2026-12-24 · Statut : validé par Glady sur maquette (`design/apercu-carnet.html`) · Branche : `coach`

## Pourquoi
Glady : « trop de choses, trop de phrases à lire », puis « imagine 10 chapitres, on va scroller indéfiniment ». « Ma séance
du jour » et « Surtout : construire » n'étaient pas compris : l'accueil dit déjà « Leçon du jour ».

## Approches
- **Une liste** ou **des vignettes** : sans fin avec 10 chapitres. **Deux onglets, à revoir / solides** : une leçon acquise
  se cherche dans une longue liste.
- **Des chapitres à dérouler** : retenu. Dix chapitres fermés tiennent sur un écran.

## Ce qu'on voit
- Retour et titre, puis **un seul bouton : « Réviser »**, « 13 phrases choisies pour toi » (la séance du coach). Déjà fait
  aujourd'hui, ou rien d'urgent : le même bouton, plus discret, le dit. Même mot sur l'accueil quand tout est réussi.
- **Une ligne pour les points** : solide, fragile, à revoir (ajoutée après essai par Glady).
- **Les chapitres**, fermés en arrivant (ouvert s'il n'y en a qu'un), un seul ouvert à la fois. Son nom (« Les bases »,
  « Tous les jours »), et la pastille de sa leçon la plus faible.
- **Une leçon = une ligne** : nom, pastille, note. L'état en toutes lettres reste pour les lecteurs d'écran.
- Au retour d'une leçon, son chapitre est encore ouvert, au même endroit.

## Retiré
Le cadre du haut (compte, solides / fragiles, point fort, point faible), « Refaire mes erreurs » de toutes les leçons (il
reste dans chaque leçon ; la séance commence par elles), « Juste 3 phrases ». `profil` de `js/coach.js` reste : il servira
à la courbe de progrès (étape 3).

## Ne change pas
La page d'une leçon, les notes, la séance elle-même.
