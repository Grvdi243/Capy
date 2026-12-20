# Faire essayer Capy à cinq personnes

[Présentation du jeu](README.md) · [Ce qu’on cherche à comprendre](../02-recherches-et-inspirations/README.md)

**Question de départ.** Est-ce que le joueur a envie de revenir dans la vallée et peut-il expliquer ce qu’un habitant lui a demandé ?

## Avant de donner le téléphone

- Le serveur de développement doit rester accessible sur le même Wi-Fi. [Ouvrir la démo locale](http://192.168.129.2:5173/Capy/v2/). Cette adresse a été vérifiée sur le PC le 19 décembre 2026. Elle peut changer avec le réseau. Le chemin de la démo est `/Capy/v2/`.
- Prévoir un appareil ou un profil de navigateur distinct par personne. Utiliser le même navigateur et exactement la même adresse le lendemain. Éviter la navigation privée pour conserver la partie.
- Attribuer un numéro de 1 à 5. Le numéro facultatif apparaît dans le texte copié. Il ne crée ni compte ni sauvegarde séparée.
- Expliquer que les dates, les étapes, les nombres d’erreurs et les aides demandées restent dans le navigateur. Le joueur peut refuser de partager son journal.

## Texte à lire au joueur

> Tu viens d’arriver dans une vallée dont tu apprends la langue. Tu peux aller à l’école, rencontrer quelqu’un ou partir en promenade. Choisis ce qui te donne envie de continuer. Si une phrase t’échappe, essaie les aides du jeu. Tu peux arrêter quand tu veux. C’est le jeu qu’on essaie.

Laisser la personne chercher son chemin. Si elle hésite, lui demander ce qu’elle pense que l’habitant vient de dire. Éviter de traduire à sa place ou de désigner une réponse. Noter séparément les problèmes de caméra, de déplacement, de son et de lecture.

## Quand la personne a fini

Demander d’abord ce qu’elle aimerait retrouver dans la vallée. Lui proposer ensuite de raconter une scène avec ses propres mots. Si elle préfère ne rien partager, l’essai peut s’arrêter là.

Si elle accepte de partager son journal, elle ouvre **Carnet → Journal de test**, choisit son numéro, relit le texte et touche **Copier le journal**. Sur un navigateur qui refuse la copie automatique, le texte est sélectionné. La commande « Copier » du téléphone permet alors de le récupérer. Rien n’est envoyé automatiquement.

![Exemple de journal sur un profil fictif de vérification](journal.png)

*Capture de vérification avec un profil simulé. Elle ne représente pas un participant réel.*

## Comment interpréter le lendemain

Le premier jour est la première ouverture observée par cette version du journal. Le retour correspond au jour civil suivant sur l’appareil, y compris si l’onglet est rouvert. Une ouverture à 23 h 55 puis une autre à 8 h comptent comme deux jours. Un onglet laissé au premier plan toute la nuit ne suffit pas.

**Attendre le surlendemain pour demander le journal actualisé.** Par exemple, après un essai le lundi, laisser le mardi libre et demander le bilan le mercredi. Ouvrir le jeu le mardi pour envoyer le journal suffirait à compter une visite. Si la personne revient sur demande, noter que la visite a été sollicitée.

Un export du premier jour indique « en attente ». Au retour dans un onglet laissé en arrière-plan, le journal se met à jour même si le panneau était déjà ouvert. Copier le bilan ne crée aucune visite supplémentaire. Sans nouvel export, le retour reste **inconnu**. Si le jeu indique « Journal incomplet », conserver seulement les observations disponibles. Les aides et les erreurs peuvent disparaître à la fermeture de l’onglet. Proposer au joueur de copier le texte avant de quitter s’il souhaite le partager.

| Testeur | Dernière étape | Retour spontané, sollicité ou inconnu | Réplique traduite ou obstacle rencontré | Ce que la personne a compris |
| --- | --- | --- | --- | --- |
| 1 | — | — | — | — |
| 2 | — | — | — | — |
| 3 | — | — | — | — |
| 4 | — | — | — | — |
| 5 | — | — | — | — |

**Lecture des chiffres.** Le journal cumule les erreurs de chaque étape. Pour chaque réplique, il retient l’aide la plus avancée demandée depuis le début du suivi. Le niveau 1 correspond à une réécoute, le 2 à la lecture volontaire d’un indice, le 3 au sens d’un mot et le 4 à la traduction complète. Les extraits espagnols proviennent du scénario. Les réponses tapées ne sont pas conservées. Les résultats servent à choisir les scènes à revoir, sans classer les joueurs.
