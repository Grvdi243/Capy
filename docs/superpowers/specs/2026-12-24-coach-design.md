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
  les deux appareils y sont déjà réglés. Une colonne `hist` : les 30 dernières réponses de la phrase.

## 1. Mémoire de chaque exercice
Une réponse = un mot `<sorte><résultat>:<jour>` (`c2:20446`) : sorte `s` sens, `d` dire, `c` construire, `t` traduire,
`p` paires, `g` grammaire ; résultat 2 juste du premier coup, 1 au deuxième essai, 0 raté ; jour UTC depuis 1970.
Notée quand l'exercice est fini, dans les leçons, révisions et erreurs refaites. Paires ratées : rien (on ne sait pas
laquelle punir). Migration 047 : colonne, `note_phrases` et `get_memory`. L'échéance garde sa règle : seul le premier
coup compte comme réussi.

## 2. Profil (`js/coach.js`, pur)
Score d'un ensemble de réponses : moyenne de 1 / 0,5 / 0, une réponse perdant la moitié de son poids tous les 14 jours :
l'app oublie peu à peu les vieilles erreurs. Rien n'est dit sous 8 réponses. Par famille (comprendre, retrouver,
construire, transformer), par leçon, et famille × leçon (4 réponses au moins) pour dire « tu te trompes en construisant
Poser une question ». Remplace `analyse` de `js/notes.js`.

## 3. Séance du jour
13 phrases au plus, chacune une fois : un tiers **à travailler** (erreurs pas rattrapées, avec l'exercice raté ; puis
les phrases au plus bas score, avec leur pire exercice), un tiers **à ne pas oublier** (échues, les plus en retard),
un tiers **faciles**. Un tiers vide va aux autres. Ordre : deux faciles, le plus dur au milieu, une facile à la fin.
Le carnet dit ce qu'elle contient. Mêmes pièces qu'une révision. Les leçons nouvelles gardent leur ordre.

## 4. Érosion
Affichée, jamais enregistrée. Une phrase échue depuis plus de 7 jours s'efface, entièrement 21 jours plus tard ; la
leçon perd jusqu'à 5 points selon la part effacée, **jamais sous 10 à cause du temps**. Revoir ses phrases la remonte.
Le mot montré est « à rafraîchir », jamais un reproche. Une leçon ouverte ne se referme pas.

## Hors but
Notifications, pièces, ordre des leçons nouvelles, prononciation, duels.
