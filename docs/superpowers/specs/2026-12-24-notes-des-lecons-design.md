# Le niveau d'une leçon : une note sur 15 qui vit

Date : 2026-12-24 · Statut : validé par Glady (« go ») · Branche : `notes-carnet`

## Pourquoi
Le carnet montrait tout « fragile », même les leçons à 10/10 : l'amorçage de la mémoire des phrases ignorait
la note, et « solide » demandait plusieurs jours. Glady veut un système juste, qui tient compte de chaque
faiblesse et de chaque force.

## Règle de Glady
| Note actuelle | État |
|---|---|
| 12 à 15 | solide |
| 10 ou 11 | fragile |
| moins de 10 | à revoir |

La note n'est jamais définitive : on refait ses erreurs, ou la leçon, et on remonte jusqu'à 15.

## Approches
- **A. La meilleure note seulement.** Simple, mais une leçon réussie resterait solide pour toujours.
- **B. Une note par leçon et la liste de ses erreurs pas encore rattrapées.** Retenu.
- **C. Un journal de chaque réponse et un calcul de l'oubli.** Trop lourd ; la mémoire des phrases (042) suffit
  pour savoir *quand* revoir. Elle ne sert plus qu'à ça.

## Comment
- `js/notes.js` (pur) : une note = `{ n, e, t, at }` : note sur 15, erreurs (`construire:p12ab34cd` : sorte
  d'exercice et phrases), exercices faits par sorte, date.
- **Leçon entière** (leçon, ou « Refaire la leçon ») : la dernière note remplace la précédente, même plus basse.
- **Refaire ses erreurs, phrases du jour, 3 phrases** : une erreur rattrapée rend son point (toutes : 15) ; une
  nouvelle erreur en enlève un à la leçon de la phrase. Un exercice au moins aussi dur sur la même phrase rattrape.
- 12 = réussie (8/10 au serveur) : solide ouvre la leçon suivante, même en refaisant ses erreurs. Une leçon
  ouverte ne se referme jamais, même redevenue fragile.
- Anciennes leçons : note tirée de la meilleure note connue (8/10 → 12, 9 → 14, 10 → 15). La base n'a pas gardé leurs erreurs ;
  à la première ouverture, chaque appareil reprend (une fois) les phrases ratées et pas rattrapées de sa mémoire des
  phrases : elles expliquent les points manquants, celles en plus en retirent un chacune.
- **Forces et faiblesses** : comprendre, retrouver, construire, transformer ; comparés en taux de réussite, jamais
  en nombre d'erreurs, et rien n'est dit sous 8 exercices d'une sorte.
- Le lendemain : une phrase ratée reste « à revoir tout de suite » dans la mémoire des phrases, même rattrapée
  juste après la leçon ; elle revient donc à la révision suivante.
- Serveur (046, additive, avant l'app) : colonnes de `lesson_progress`, `get_progress` les renvoie,
  `note_lessons` les enregistre (la plus récente gagne). Sans elle, les notes restent sur l'appareil.

## Hors but
Prononciation (approximative en lingala), duels, pièces (« refaire ses erreurs » garde les 5 pièces de 045).
