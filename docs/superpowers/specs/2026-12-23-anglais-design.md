# L'anglais, troisième langue à apprendre : design

Date : 2026-12-23 · Statut : approuvé par Glady (« oui, je te laisse faire ») · Branche : `anglais` (partie de `origin/main`)

## Pourquoi
Ouvrir Capy à plus de monde : l'anglais est la langue la plus demandée. Glady l'a demandé avant l'outil de
relecture prévu dans `FUTUR_FEATURES.md` ; Claude écrit et vérifie l'anglais lui-même, comme l'espagnol.

## Ce qui est décidé
- **Choisi à l'inscription seulement** (décision de Glady) : un troisième bouton « L'anglais ». Pas de
  changement de langue dans le menu ; les comptes existants gardent leur langue.
- **Anglais américain** : drapeau dessiné des États-Unis, vocabulaire et prix en dollars.
- **Formes courantes** (« I'm », « don't ») enseignées, forme longue (« I am ») acceptée partout.
- **25 leçons**, mêmes thèmes que l'espagnol, pensées pour des francophones : 11 de base, 14 du quotidien,
  chacune avec sa scène. Tout ce qui aide reste en français.
- **Deux voix américaines**, une femme et un homme, tirées au hasard comme pour les autres langues.
- **Micro** : noté aussi strictement que l'espagnol.
- Duels, farces et mots doux marchent, même si l'autre apprend une autre langue.
- Rien n'est mis en ligne (base, fonction `speech`, app) sans l'accord explicite de Glady.

**Hors but :** changer de langue après l'inscription, interface en anglais, nouveaux exercices.

## Approches
- **A. Une entrée de plus dans le format actuel** (`COURSES.anglais`) : tout le reste suit. **Retenu.**
- **B. Contenu dans la base** : utile pour l'outil de relecteurs, trop gros pour ce besoin.
- **C. Un fichier de leçons par langue** : seulement pour l'anglais (`js/lessons-anglais.js`, importé par
  `js/lessons.js`), ce fichier dépassant déjà 1 700 lignes ; les deux autres langues ne bougent pas. **Retenu avec A.**

## Choix de Claude
- « you » : le sens français est « tu » ; l'explication dit une fois que « you » veut aussi dire « vous ».
- Scribe écrit parfois les nombres en chiffres (« 25 », « $5 ») : ils sont remis en lettres avant la note.
- Ordre de mise en ligne : migration 040 et fonction `speech`, **puis** l'app (sinon l'inscription échoue).
