# La Bombe : conception

Date : 2026-12-23. Deuxième jeu de la page Duels. Idée de Glady ; l'essai jetable (`design/essai-bombe.html`) a été joué et validé par lui (« C'est parfait »).

## But
Que la page Duels donne envie de jouer à deux, avec un jeu **stimulant** : on agit sur l'autre, on a peur, on rit, et on pratique ses mots sans y penser.

**Ce qui le raterait** : deux téléphones qui ne sont pas d'accord sur qui a la bombe ; des pièces perdues à cause du réseau ; une partie qui traîne ; une scène noire ou saccadée sur iPhone.

## Ce que Glady a décidé
- Une bombe passe d'un joueur à l'autre. Bonne réponse : elle part chez l'autre. Mauvaise réponse ou temps écoulé : elle explose, et on a moins de temps aux questions suivantes.
- Partie courte (15 s de mèche et plus de 2 min : « un peu longue »).
- Décor de cirque, beaucoup d'effets, ambiance sonore drôle, stressante et immersive.
- La bombe est clairement **chez** quelqu'un : sur la tête de celui qui joue.
- À la fin, la lumière sur le gagnant, qui nargue le perdant.

## Règles
- **Mèche** : 10 s avec 3 vies, 7 s avec 2, 3 s avec 1. À partir du 7e tour, une seconde de moins tous les deux tours, pour les deux ; jamais sous 2 s. Durée visée : environ 1 min 15, moins de 1 min 40 neuf fois sur dix.
- **Explosion** : une vie en moins, la nouvelle bombe part chez l'autre. Troisième explosion : partie perdue.
- **Qui commence** : tiré au hasard par le serveur.
- **Questions** : à choix (4 réponses), chacun dans la langue qu'il apprend, prises dans ses leçons réussies (sinon la leçon en cours), de plus en plus dures. Jamais deux bonnes réponses possibles.
- **Mise, pot, cadeau** : ceux du tir à la corde (10 / 15 / 20, le gagnant prend tout, un cadeau au plus par 20 h, tous jeux confondus). Aucune pièce créée.
- **En direct seulement** : les deux dans l'app.
- **Quitter** = abandonner, après confirmation (« Christina prend le pot »).
- **L'autre disparaît** (appel, réseau) : ses bombes explosent toutes seules, la partie se finit en moins d'une minute. **Les deux disparaissent** : mises rendues, sauf si celui qui tient la bombe n'avait plus qu'une vie (il a perdu : sinon, fermer l'app au dernier moment ferait récupérer sa mise).

## Approches
1. **Le serveur arbitre chaque tour (choisie).** Chaque réponse passe par une fonction de la base, qui dit à qui est la bombe et jusqu'à quand. Le canal en direct ne sert qu'à prévenir et à montrer. C'est la règle du projet (« Realtime = affichage, RPC = vérité »). Coût : un aller-retour réseau par tour, caché par le vol de la bombe.
2. **Les deux téléphones s'arrangent entre eux**, le serveur ne reçoit que le résultat. Plus rapide, mais en cas de message perdu chacun peut croire que l'autre a perdu, et il y a des pièces en jeu.
3. **Un serveur de jeu à part.** Le plus solide pour des milliers de parties, mais un service de plus à payer et à surveiller, pour un tour toutes les 5 secondes : inutile aujourd'hui.

## Serveur (`supabase/migrations/038_bombe.sql`, reporté dans `schema.sql`)
- `duels.game` : `'tug'` (défaut) ou `'bomb'`. Les vies sont dans `challenger_score` / `opponent_score` (3 au départ).
- Table `duel_bombs` (`duel_id` **`on delete cascade`**, sinon se délier échouerait ; `holder_id`, `turn`, `turn_starts`, `turn_ends`, `passes`), RLS sans policy et `REVOKE ALL`.
- `create_duel(p_stake, p_game default 'tug')` et `accept_duel(p_id, p_game default 'tug')` **remplacent** les anciennes (supprimées, sinon appel ambigu ; droits redonnés). `accept_duel` refuse si le jeu ne correspond pas : une app pas à jour ne peut pas accepter une bombe et y perdre sa mise ; elle continue de jouer au tir à la corde.
- Bombe acceptée : départ dans **8 s** (scène chargée, tirage au sort), fin de sécurité à 10 min.
- `bomb_answer(p_id, p_turn, p_ok)` : seulement le porteur, seulement le tour en cours (rejouée : sans effet). Tolérance réseau de 1,5 s après la fin de la mèche ; au-delà, c'est une explosion.
- `bomb_state(p_id)` : l'état, partie finie comprise ; fait exploser une bombe dont la mèche est finie depuis plus de 2 s. Appelée par celui qui attend.
- `bomb_quit(p_id)` : abandon, ses vies passent à 0.
- **Verrou, partout dans cet ordre** : le duel (`for update`, `status = 'live'`), puis `duel_bombs` lu dans une requête à part, puis le tour et l'échéance vérifiés. Sinon une même bombe pourrait coûter deux vies.
- **Fin de partie** : `ends_at = now() - 1 ms`, puis `_close_duel` (elle exige `now() > ends_at` et donne le pot à qui a le plus de vies). Le remboursement est une branche à part, sans passer par elle.
- `_settle_duels` : `turn_ends` dépassé de 30 s (personne n'a relu la partie) → remboursement, ou défaite du porteur à une vie. Revérifié après le verrou.
- `duel_point` refuse un duel de bombe. `_duel_json` (repris de 008, avec le cadeau) ajoute `game` et `bomb` { mine, turn, starts, ends, passes }.
- Le tour suivant commence 0,7 s après une bonne réponse (vol), 4,2 s après une explosion.
- Triche : comme au tir à la corde, le serveur ne sait pas si la réponse est juste (contenu côté téléphone). Accepté pour l'instant ; à revoir avant la sortie publique.
- Après 038, ne plus rejouer 003 ni 008 (à noter dans `CLAUDE.md`).

## En direct
Canal privé existant `duel:<pair_id>`. Messages, envoyés à l'écran de jeu et non à `refresh()` : `bomb` (question et réponses montrées à celui qui attend, puis la réponse touchée), `bomb_turn` (l'état rendu par le serveur, montré aussitôt puis confirmé par `bomb_state`), `taunt` (moquerie du gagnant ; une toutes les 3 s au plus, limitée aussi à la réception).
- Un message perdu n'abîme rien : celui qui attend relit l'état toutes les secondes. Un état plus ancien que celui affiché est ignoré (la bombe ne revient jamais en arrière).
- **Horloge** : celle du serveur, calée sur l'aller-retour le plus court (moitié du trajet comptée), pour que les mèches de 2 à 3 s restent justes. L'arrière-plan n'arrête pas la mèche.
- Textes affichés par React, jamais en HTML.

## App
- **Page Duels** : une carte par jeu (Tir à la corde, La Bombe). L'invitation dit de quel jeu il s'agit. Fin de partie : « Revanche » revient d'abord à la page Duels, puis relance le même jeu à la même mise (depuis l'écran de fin, l'app n'enverrait pas le joueur dans la nouvelle partie).
- **Autre app pas à jour** : la version est annoncée dans la présence (tous ses appareils doivent être à jour) ; sinon la carte de la Bombe dit « Christina doit rouvrir l'app ». Simple confort : le vrai verrou est dans `accept_duel`.
- Même vue `duel` pour les deux jeux ; `App.tsx` choisit l'écran selon `duel.game`.
- **Départ** : scène préparée dès l'invitation ; la question s'affiche même si la 3D n'est pas prête.
- **Fichiers** : `js/bombe.js` (règles et questions, pur, testé), `js/bombe-scene.js`, `js/cirque.js`, `js/fx.js`, `js/bombe-son.js` (couches d'ambiance ; suit le réglage Bruitages et son volume ; musique coupée pendant la partie), `src/screens/Bomb.tsx`. Tenues portées, taille selon l'xp, comme au tir à la corde.
- **Sons** : `public/audio/bombe/`, chargés à l'ouverture de la page Duels, jamais au lancement de l'app. Un son manquant ne bloque pas la partie.
- **iPhone** : la recopie de l'image sous Safari est gardée (scène noire sinon) ; allègement automatique si l'image ralentit.
- **Mouvements réduits** : ni secousse, ni éclair, ni image penchée. Un seul éclair par explosion dans tous les cas.
- **Textes** en français et en espagnol ; tailles d'écran du projet (iPhone SE, couché, iPad, ordinateur).

## Étapes
1. Serveur : migration et test PGlite (partie complète et clôture à la 3e explosion, retards, réponse et relecture sur le même tour, abandon, disparition d'un ou des deux, remboursement à vies inégales, ancienne app, se délier après une partie). PGlite n'a qu'une connexion : les verrous se vérifient à la relecture et à l'essai réel.
2. Le jeu dans l'app, sorti de l'essai, avec un aperçu sans compte.
3. La partie à deux : canal, page Duels, invitation, revanche, moqueries.
4. **Accord de Glady**, puis migration en ligne, essai réel avec les deux comptes de test, puis l'app en ligne.
5. `CLAUDE.md`, `FUTUR_FEATURES.md`, suppression de l'essai jetable.

## Hors périmètre
Les autres jeux (Course, Pluie de mots, Paires), le différé, les duels à plus de deux, l'anti-triche.
