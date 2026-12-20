# Capy V2 : tâches, dans l'ordre

> Une tâche à la fois, dans cet ordre. On passe à la suivante **seulement quand Glady a validé** la précédente. Le « fait » se juge sur les critères de chaque tâche et sur la checklist de vérification d'[`AGENTS.md`](../AGENTS.md).
> Qui fait quoi : **C** = Codex, **Cl** = Claude, **G** = Glady.

| # | Tâche | Qui | Statut |
|---|---|---|---|
| T0 | Essai technique Godot (3 jours max) | C | **fait sur PC, test iPhone en attente** ([revue](../revues/00-essai.md)) |
| T1 | Socle jouable en formes simples | C | **en cours** (lancé par Glady en parallèle du test iPhone) |
| T2 | Script complet du prologue ([PROLOGUE-SCRIPT.md](PROLOGUE-SCRIPT.md)) | Cl → G | **relecture de Glady** |
| T3 | Le prologue en formes simples, de bout en bout | C | à faire |
| T4 | **Revue de Glady : est-ce que c'est amusant ?** | G | à faire |
| T5 | Habillage : direction artistique | Cl + C | à faire |
| T6 | Carnet, journal de test, téléphone, 5 testeurs | C + G | à faire |

---

## T0. Essai technique Godot (3 jours maximum)

**But** : prouver que Godot 4.8 tient la route pour ce jeu **sur le téléphone de Glady**, avant de construire quoi que ce soit dessus.

**À faire :**
1. Créer le projet Godot dans `jeu/`, en rendu **Mobile**, puis vérifier que l'export web fonctionne (l'export web utilise le rendu Compatibility). Installer les modèles d'export web de Godot 4.8.
2. Construire dans Blender (`monde/essai.blend`) une petite zone en formes simples : un bout de chemin, un pont en arche au-dessus d'un creux, deux blocs de maison, un mur. Les collisions sont nommées avec `-col` et le point du gardien `pt-ilario`. Exporter en GLB et l'instancier dans Godot.
3. Un personnage jouable : un **mannequin humanoïde neutre**, déjà animé (marche, course, repos) et libre de droits (licence CC0, avec la source et la licence notées dans le rapport). C'est un pur outil de test, remplacé en T5. **N'utilise aucun ancien personnage de `archive/`.** Il marche et court avec une caméra à la 3e personne. Commandes tactiles : joystick virtuel à gauche, glisser à droite pour tourner la caméra, un bouton « parler ». Clavier et souris aussi, pour l'ordinateur.
4. Le gardien est une capsule. En s'approchant, on peut lui parler. **Mini-scène de test (texte définitif pour l'essai) :**
   - Ilario : « Buenas tardes. ¿Vienes por la carta? Muéstramela. » *(FR : Bonsoir. Tu viens pour la lettre ? Montre-la-moi.)* Voix ElevenLabs.
   - Le joueur choisit **un objet à montrer** : `la carta` (la lettre), `el mapa` (la carte), `la llave` (la clé). Ce sont des actions, pas des phrases.
   - Bonne réponse (la lettre) : Ilario dit « Adelante. Puedes pasar. » *(Avance. Tu peux passer.)*, s'écarte, et le pont s'ouvre.
   - Mauvaise réponse : Ilario dit « No, no… la carta. » *(Non, non… la lettre.)*, plus lentement, et montre ton sac. On peut réessayer, sans aucune pénalité.
   - Bouton « réécouter » sur chaque réplique.
5. Exporter en web (sans threads, le réglage par défaut) et donner à Glady une adresse à ouvrir sur son iPhone : en local sur le même Wi-Fi, ou une page de test.
6. Faire marcher le script de captures automatiques (`outils/`).

**Critères (tous obligatoires) :**
- [ ] Sur l'iPhone de Glady, dans Safari en paysage : la scène charge en moins de 15 s en Wi-Fi, **30 images/s ou plus** en marchant, et le tactile répond.
- [ ] Le premier chargement web pèse 30 Mo maximum.
- [ ] La voix se joue sur l'iPhone, même quand le bouton silencieux est activé, si Godot le permet. Sinon, noter la limite dans le rapport.
- [ ] Les captures automatiques sortent en `844×390` et `1280×720`, sans image noire.
- [ ] Rapport `revues/00-essai.md` : mesures (poids, images/s, temps de chargement), problèmes rencontrés, recommandation.

**Règle d'arrêt** : si, au bout de 3 jours, Safari sur iPhone ne tient pas les 30 images/s ou plante, **on ne revient pas à Three.js**. Tu documentes le problème et tu testes la même scène en **app installée** (export Android, ou iOS plus tard via un Mac). Claude tranche la suite.

---

## T1. Socle jouable en formes simples

**But** : toutes les mécaniques du prologue fonctionnent, sans aucun visuel fini.

**À faire :**
1. **Personnage et caméra** définitifs dans leur comportement (pas dans leur apparence) : marcher, courir, caméra fluide qui ne passe pas à travers les murs.
2. **Interaction** : un indice discret quand on peut parler à quelqu'un ou examiner un objet.
3. **Système de dialogue piloté par les données** (`jeu/contenu/es/*.json` pour l'espagnol, `jeu/contenu/es/fr/*.json` pour les traductions et les gloses en français), selon la règle R8 et les 6 points figés d'`AGENTS.md` : répliques à identifiant, choix de répliques **et** choix d'actions (montrer un objet, aller quelque part), branches selon l'identifiant choisi, mémoire des **choix volontaires** (R3).
4. **Échelle d'aide** (R4), sur chaque réplique : ① réécouter ② afficher le texte espagnol ③ toucher un mot pour voir sa glose ④ traduire en français. Le jeu retient localement, par identifiant de réplique, la marche la plus haute utilisée. **Jamais** le texte saisi.
5. **Recherche d'objets dans le monde** : des points examinables (`pt-…`), dont un seul contient l'objet. Fouiller au mauvais endroit ne donne aucun message d'échec, seulement une description neutre.
6. **Sauvegarde locale** : la progression reprend où on l'a laissée.
7. **Tests automatiques du contenu**, à lancer sur tout le contenu :
   - R1 : aucune consigne ou narration en français ne contient la bonne réponse ni sa traduction.
   - R2 : les choix d'une même question ont une forme proche (nombre de mots à ±2 près, même type : phrase ou action).
   - Chaque réplique a sa voix et sa traduction.

**Critères** : la mini-scène d'Ilario de T0 rejouée avec ce socle, les tests verts, des captures, et le rapport `revues/01-socle.md`.

---

## T2. Script complet du prologue (Claude, validé par Glady)

Claude écrit `jeu/contenu/es/prologue.json` et une version lisible `docs/PROLOGUE-SCRIPT.md` : toutes les répliques (espagnol, français, gloses), les choix, les branches et les endroits examinables, d'après le déroulé de `JEU.md` §6. Il fournit aussi un **plan du hameau** (croquis avec les distances) pour la mise en formes simples. Glady relit et valide. **Codex n'a rien à faire sur cette tâche.**

---

## T3. Le prologue en formes simples, de bout en bout

**But** : on peut jouer les 20 minutes du prologue, de l'arrivée au pont jusqu'au carnet, avec des formes simples.

**À faire** : construire le hameau dans `monde/prologue.blend` d'après le plan de T2 (pont, Treille, halles, beffroi, barques, fontaine, chemins), intégrer tout le script, générer les voix (`outils/`, voix choisies par Glady), et faire le moment du beffroi (la cloche sonne, la vue s'ouvre, la lettre). Ajouter une **première version du carnet** « Ce que je sais dire maintenant ».

**Critères** : une partie complète sans blocage ; une partie « je me trompe partout » qui va aussi jusqu'au bout grâce à l'échelle d'aide ; une vidéo de la partie complète (`--write-movie`) dans `revues/03-prologue.*`.

---

## T4. Revue de Glady

Glady joue le prologue en formes simples sur son téléphone. Les questions : **est-ce qu'on a envie de savoir la suite ? Est-ce qu'il faut vraiment comprendre l'espagnol pour avancer ?** Claude ajuste le script ou les mécaniques en fonction. **On ne passe à T5 que si la réponse est oui.**

---

## T5. Habillage : direction artistique

**But** : le prologue ressemble à `ref/da/01-pont-crepuscule.jpg` et `ref/da/02-beffroi-nuit.jpg`.

- **Personnages** (le joueur, Ilario, Merveille, Junior) : Claude génère les images de référence dans le style « peint et élancé », Glady choisit, puis on les convertit en 3D animée. La méthode de conversion et d'animation sera fixée par Claude à l'ouverture de cette tâche.
- **Décor** : on remplace les formes simples de `monde/prologue.blend` par le vrai décor (falaises d'ocre, chaux, auvents safran, fanions, pont de pierre, gorge turquoise), avec des textures peintes.
- **Lumière** : crépuscule à l'arrivée, nuit qui tombe pendant le prologue, lanternes qui s'allument.
- **Interface** : elle suit la palette de `JEU.md` §5.

Critères : des planches avant / après comparées à `ref/da/`, et les budgets d'`AGENTS.md` respectés sur l'iPhone.

---

## T6. Carnet, journal de test, téléphone, 5 testeurs

- Carnet final « Ce que je sais dire maintenant ».
- **Journal de test local**, exportable par le joueur s'il le veut : étapes atteintes, dates d'ouverture, nombre d'erreurs par étape, marche d'aide la plus haute. Aucune réponse brute, rien envoyé à un serveur.
- Une adresse stable pour les testeurs.
- Glady fait jouer 5 personnes qui apprennent l'espagnol. **Critère de succès : au moins 2 sur 5 rouvrent le jeu d'elles-mêmes le lendemain**, et le journal montre qu'elles ont compris sans tout traduire.
