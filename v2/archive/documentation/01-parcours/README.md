# 01 · Du premier capybara à la vallée

[Sommaire](../README.md) · [Origines des idées](../02-recherches-et-inspirations/README.md) · [Jeu actuel](../03-presentation-du-jeu/README.md)

Le premier geste de Capy consistait à nourrir un animal en répondant à une question. Aujourd’hui, pour aider Lina, il faut comprendre ce qu’elle demande, traverser la vallée et parler au vendeur. Le plaisir de prendre soin de quelqu’un est resté. La langue intervient désormais dans la manière de le faire.

Les dates et les identifiants courts renvoient à l’historique Git local. Les raisons des changements viennent aussi des demandes de Glady et des documents de conception. Les anciennes captures montrent des états successifs du jeu.

## 15 décembre 2026 · Une raison de revenir à deux

Le projet s’appelle encore **Mboté Hola**. Deux personnes apprennent chacune une langue, l’espagnol ou le lingala. Elles ont un capybara en commun. Une bonne réponse le nourrit, une caresse lui donne de l’affection et l’expérience le fait grandir. C’est le premier lien entre apprentissage et attachement.

| Ce qui a changé | Ce que ça a apporté | Repères Git |
| --- | --- | --- |
| Un capybara en 3D, puis un chat et un chien | Un compagnon visible dont on prend soin | `ef63292`, `cdb13e4` |
| Comptes liés et animal choisi pour l’autre | Une raison de revenir voir ce que fait son partenaire | `7317d34` |
| Du quiz aux leçons par structures de phrases | Des expressions qu’on peut décomposer, reconstituer et transformer | `dc13a31`, `dcdc8fe`, `a9f949e` |
| Un duel de tir à la corde | Un exercice qu’on peut partager à deux | `ab2a9ee` |
| Interface React et Vite, puis nom Capy | Un accueil et un nom communs à plusieurs langues | `14f9f05`, `a663799` |

Le mot « v2 » apparaît déjà dans certains titres de commits du 15 décembre. Il concernait alors la liaison des comptes. La version du village dans le dossier `v2/` commence quatre jours plus tard.

## Du 16 au 18 décembre · Des phrases aux conversations

Le parcours en escalier introduit les expressions par petits groupes, puis demande de les reconnaître et de les reconstruire. Les scènes à deux voix donnent ensuite une raison d’écouter comment les mots s’enchaînent. La V1 compte alors dix scènes relues en lingala et onze en espagnol. Le mode solo rend le partenaire facultatif.

**Ce que la V2 en garde** — le thème de chaque leçon, la progression par petites étapes et les deux voix d’une conversation. La première version reste jouable séparément.

Repères Git · `187976c`, `809fa07`, `c8bead6`, `425d84b`.

## 19 décembre · Premier village, puis nouvelle carte

Le [premier prototype](../../../docs/superpowers/specs/2026-12-19-village-design.md) imagine un capybara qui quitte sa pièce. On teste la caméra à la troisième personne, les déplacements en paysage et des bâtiments modélisés sous Blender. La fontaine sert de point de repère.

![Ancien prototype, capybara devant une fontaine entourée de bâtiments](prototype-place.png)

*Le premier quartier rapprochait tous les lieux. Glady voulait avoir une vraie raison de partir en promenade.*

La V2 est isolée sur la branche `capy-v2`. La vallée s’étend sur deux rives, reliées par deux ponts. Il faut suivre les sentiers et repérer les panneaux. La place revient plus tard sous la forme d’une halte au bord de l’eau, avec les cerfs-volants de Lina. Une visite permet de revenir plus vite au lieu découvert.

![Le capybara sur l’un des premiers ponts de la vallée](premier-pont.png)

*Première vallée à sept destinations, avant l’ajout de la place et le passage aux personnages humains.*

Repères Git · vocation multilingue `640bf65`, prototype `441fb57`, Blender `3a95fcf`, séparation `40801d1`, sentiers `aa9103a`, place `f10438e`, conversations `80c9223`.

## Le village se souvient

Le joueur prend les traits d’un nouvel habitant. Le futur compagnon pourra être adopté après l’arrivée. Pour donner du poids aux conversations, Merveille réagit à un refus volontaire et se rappelle les excuses. Une erreur de langue reste un essai que l’on peut corriger.

| Besoin exprimé | Réponse dans le jeu | Repères Git |
| --- | --- | --- |
| Donner une raison de traverser le pont | Un panier à porter, une tarte et une rencontre avec Junior | `e75828f`, `be3a8a2` |
| Pouvoir pousser les portes | Six intérieurs, un vendeur, un fauteuil livré au Verger | `02dd944`, `9e95dc2` |
| Sortir de la monotonie et des pièces trop étroites | Dimensions au sol doublées et six silhouettes de bâtiments différenciées | `ded8a39` |
| Avancer, courir et sauter sur téléphone | Gestion des contacts simultanés et correction de la caméra après rotation | `073df11` |
| Trouver une histoire en chemin | La quête facultative de Lina et son cadeau pour la maison | `3384a03` |
| Donner une voix aux habitants | Écriture française, quatre personnages jouables, Alma et doublage des voix | `b7d1381`, `add360c`, `13b69f2` |

## L’école trouve sa place

L’idée initiale associait un bâtiment à chaque leçon. Puis six situations d’espagnol ont été regroupées dans le carnet. Il manquait une distinction claire entre le moment où l’on apprend une expression et celui où elle sert à quelqu’un.

![Ancien catalogue des six leçons du beffroi](six-lecons.png)

Alma enseigne au beffroi. Le carnet indique où aller. Ce que l’on dit à un habitant valide la mise en pratique et ouvre la leçon suivante. Le parcours passe de six à neuf leçons, dont trois nouvelles sur le prénom, le refus poli et les quantités. Une partie déjà avancée conserve les situations réussies.

Repères Git · espagnol `4b0f6c3`, école `12197f2`, neuf leçons `75bf60e`.

## Derniers changements avant les essais

| Chantier | Effet observable | Repère Git |
| --- | --- | --- |
| C1 · Comprendre la situation | La question du panier, la personne à identifier, les quantités et la commande de Lina varient. Le tirage survit au rechargement. | `0c1b213` |
| C2 · Aider par étapes | Réécoute, texte espagnol, mots expliqués et traduction à la demande. | `0e470c3` |
| C3 · Observer les essais | Le joueur peut copier son journal local avec ses jours de visite, ses erreurs et ses aides. | `8e5d5bc` |

**19 décembre 2026 · Dernière vérification en paysage.** Un journal laissé ouvert pouvait encore afficher la date de la veille. Il se met maintenant à jour au réveil et signale les données incomplètes si le navigateur bloque le stockage (`4abaea0`).

En rejouant les neuf leçons, on a constaté que l’école pouvait souffler « Agua, por favor » juste avant une visite où Lina avait faim. Les [exemples de commande et la sortie de classe](../03-presentation-du-jeu/README.md#exemple-de-la-leçon-8) montrent le changement. Alma présente plusieurs possibilités et le joueur écoute le vendeur pour choisir. La commande personnelle et la livraison de Lina restent distinctes.

Les cinq essais restent à faire. Que comprend une personne qui revient le lendemain sans qu’on lui souffle la réponse ?

Pour retrouver une décision, la commande `git show --stat 12197f2` affiche par exemple le passage du carnet à l’école. Pour la suite, ajouter ici la date, le problème rencontré, le changement joué et son repère Git.
