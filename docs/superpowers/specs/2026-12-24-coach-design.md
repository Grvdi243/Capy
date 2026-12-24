# Le coach : une app qui connaît son joueur

Date : 2026-12-24 · Statut : vision validée par Glady (« let's go ») · Branche : `coach` · Étape 2 sur 3

## Pourquoi
Glady : « un système intelligent qui garde les notes après chaque exercice, qui calcule et trouve les forces et
faiblesses, qui pousse vers l'amélioration continue, que rien ne reste figé, un genre d'algorithme qui connaît son
utilisateur ». Règles de calcul seulement : ni IA ni coût, marche sans réseau.

## Étapes
1. ✅ Note sur 15 par leçon, erreurs à refaire (spec 2026-12-24-notes-des-lecons), en ligne.
2. **Ici** : mémoire de chaque exercice, profil, séance du jour, érosion.
3. Ensuite : difficulté qui s'adapte (compléter, puis écrire sans aide), courbe de progrès (« 60 % il y a deux
   semaines, 78 % aujourd'hui »).

## Approches pour garder chaque réponse
- **A. Un journal en base** (une ligne par réponse). Complet, mais il grossit sans fin et garde plus de données
  personnelles que nécessaire.
- **B. Dans la note de la leçon.** La note la plus récente gagne : deux appareils effaceraient l'un l'autre.
- **C. Dans la mémoire de chaque phrase (`phrase_memory`, 042).** Retenu : la file hors ligne, les lots, le rejeu et
  les deux appareils y sont déjà réglés. Une colonne `hist` : les 12 dernières réponses de la phrase.

## 1. Mémoire de chaque exercice
Une réponse = un mot `<sorte><résultat>:<seconde>` (`c2:1766600000`) : sorte `s` sens, `d` dire, `c` construire,
`t` traduire, `p` paires, `g` grammaire ; résultat 2 juste du premier coup, 1 au deuxième essai, 0 raté. 12 par phrase.
Les mots se **fusionnent** par (sorte, seconde), le meilleur résultat gardé : un lot rejoué ou en retard ne change rien.
- Notée dès le premier essai (rien ne se perd si on quitte) ; réussie au deuxième, une note `fix` à la même heure passe 0 à 1.
- Une bonne réponse moins d'une heure après un raté compte dans l'historique, sans toucher l'échéance : on vient de lire
  la correction. Les erreurs refaites suivent donc la règle de tout le monde.
- Une transformation a sa ligne (clé de sa question). Paires ratées : rien (on ne sait pas laquelle punir).
- Migration 047 : colonne `hist`, `note_phrases`, `get_memory`. À appliquer avant l'app.

## 2. Profil (`js/coach.js`, pur)
Moyenne de 1 / 0,5 / 0, une réponse perdant la moitié de son poids tous les 14 jours : les vieilles erreurs s'effacent.
Sans les paires, jamais ratées dans l'historique (« comprendre » serait faussement fort). Rien sous 8 réponses.
Par famille (comprendre, retrouver, construire, transformer), et la leçon où le point faible pèse le plus (4 réponses
au moins). Remplace `analyse` de `js/notes.js`.

## 3. Séance du jour
13 phrases au plus, chacune une fois : **à travailler** (erreurs pas rattrapées, avec l'exercice raté ; phrases au score
bas, avec leur pire exercice), **à ne pas oublier** (échues, les plus en retard), **faciles**. Dans chaque tiers, les
échues d'abord : avec un seul tiers d'échues, un joueur régulier perdrait 3 points par leçon (simulé). Un tiers vide va aux
autres. Deux faciles pour commencer, deux pour finir. Sans historique ni erreur : la révision d'avant (`buildReview`).

## 4. Érosion
Affichée dans le carnet seulement, jamais enregistrée. Une phrase échue depuis plus de 7 jours s'efface, entièrement 21
jours plus tard ; la leçon perd jusqu'à 5 points selon la part effacée, **jamais sous 10 à cause du temps** (une note
déjà plus basse ne bouge pas). Une phrase sans historique (amorcée) ne s'efface pas : sinon toutes les anciennes leçons
redeviendraient fragiles. Le carnet ajoute « à rafraîchir ». Revoir ses phrases la remonte.

## Hors but
Notifications, pièces, ordre des leçons nouvelles, prononciation, duels.
