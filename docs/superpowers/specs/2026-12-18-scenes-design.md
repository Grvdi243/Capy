# Mini-scènes : Mbayo et Abi en situation

Décidé avec Glady le 18/12/2026. But : voir **dans quelle situation** on emploie les phrases d'une leçon de lingala, par un court dialogue entre les deux voix de l'app.

## Ce qu'on voit
- Une **carte « Scène »** dans la leçon en escalier, **après les deux paquets de cartes « Nouveau »** (toutes les phrases présentées et pratiquées), avant le mélange noté. Non notée, comme « Nouveau » ; sautée si la leçon est déjà réussie (comme « Nouveau »).
- En haut : la situation, en français (« Au marché, Abi achète des tomates à Mbayo »).
- Puis le dialogue en bulles de BD, Mbayo à gauche, Abi à droite : chaque bulle = la réplique en lingala + son sens en français dessous (tout ce qui aide est en français).
- **Au plus 3 répliques chacun** (4 à 6 bulles). **Révisé le 18/12 à la demande de Glady** : chaque scène est une vraie petite histoire cohérente (situation, enchaînement logique, une fin), qui met en avant la grammaire de la leçon ; des mots nouveaux sont permis (plus de relecture). `check_lessons` signale chaque réplique hors des phrases des leçons.
- **Bulles de message vocal** (par défaut ; la bulle de BD reste disponible, `look="text"`, pour comparer) : lecture / pause, forme d'onde qui avance, durée ; **la réplique et son sens sont cachés**, un petit œil par bulle les affiche juste dessous (demande de Glady : on écoute d'abord). La conversation défile dans la carte comme une messagerie et suit la bulle qui parle : la carte ne dépasse jamais l'écran.
- Lecture : **chaque message se joue par son propre bouton lecture** (re-toucher : pause), **dans la voix de son personnage** (pas de hasard ici), la bulle qui parle est surlignée. Rien ne se joue tout seul. Le bouton « Écouter la scène » (tout enchaîner) a été retiré à la demande de Glady. Voix coupée (réglage du quiz) : rien ne joue, la scène se lit quand même.
- « Suivant » (pleine largeur) passe à la suite. Pas de consigne au-dessus de la carte (le badge « Scène » suffit) et prénom à la première réplique de chacun seulement : la plus longue scène tient sans défiler sur iPhone SE (vérifié, 375 × 667).

## Données (`js/lessons.js`)
Une scène par leçon, facultative :
```js
scene: {
  verified: false,               // lingala : visible seulement après relecture de Glady
  where: "Au marché, Abi achète des tomates à Mbayo",
  lines: [
    { who: "abi", t: "Mbote, tata !", tr: "Bonjour, monsieur !" },
    { who: "mbayo", t: "Mbote na yo", tr: "Bonjour à toi" },
  ],
}
```
`who` = un id de `VOICES` de la langue. Une scène n'est montrée que si sa leçon est visible **et** `scene.verified`.

## Voix
`collectTexts` ajoute les répliques des scènes visibles aux phrases : **générées dans toutes les voix** comme le reste (un seul cas, `--prune` et `check_lessons` inchangés ; surcoût négligeable), jouées dans la voix du personnage (`phraseUrl(course, t, who)`). Une réplique identique à une phrase de leçon réutilise son fichier (même clé). `check_lessons` vérifie : `who` valide, 2 à 6 répliques, au plus 3 par personnage, alternance, `t` et `tr` non vides ; avertit pour une réplique absente des phrases des leçons.

## Logique (`js/course.js`, testée)
- `sceneOf(lesson)` : la scène si elle est montrable, sinon `null`.
- `buildSession` ajoute `{ kind: "scene", lesson: id }` après les paquets si `!review && sceneOf(lesson)`. L'étape ne garde que l'id : la scène est lue au moment de l'afficher.
- **Étapes non notées** : un seul ensemble `UNGRADED = new Set(["new", "scene"])` remplace les tests `kind !== "new"` (`graded()` de `buildSession`, `isGraded`) : la scène ne compte ni dans les ~15 exercices notés ni dans la note.
- `runFits` (reprise d'une leçon quittée) accepte une étape `scene` ; si la scène n'est plus montrable (repassée à `verified: false`), l'étape est **sautée** à l'affichage, la sauvegarde reste valable.

## Écran (`src/components/Scene.tsx`)
Carte de quiz `kind: 'scene'` dans `QuizScreen` ; bulles aux couleurs du carnet (variables de `global.css`), sans emoji. Lecture enchaînée : `playSequence(urls, onLine)` dans `js/voice.js`, sur le lecteur partagé, avec un **jeton d'annulation** (compteur de séquence) : `stopVoice()` au démontage de la carte, au toucher d'une bulle et à tout `sayWord` / `sayPhrase` ; l'écouteur `ended` d'une séquence annulée ne fait rien. La musique reste baissée pendant toute la séquence (pas de remontée entre deux répliques). iPhone : toutes les répliques sont préchargées (`warm`) dès l'affichage de la carte ; si `play()` est refusé en cours de route, la séquence s'arrête et chaque bulle reste jouable au toucher (à vérifier sur un vrai iPhone).

## Contenu et relecture
Claude écrit une scène par leçon de lingala visible (`verified: false`) ; Glady relit le lingala avec son sens français (page `design/apercu-scenes.html` : toutes les scènes, écoutables) et passe chaque scène relue à `verified: true`. Puis `gen_audio` + `check_lessons`.

## Espagnol (ajouté le 18/12)
Même chose en espagnol : 2e voix Esaú (choisie par Glady), 11 scènes Matilda ↔ Esaú en espagnol d'Équateur, écrites et vérifiées par Claude (Glady ne relit pas l'espagnol), `verified: true` d'emblée.

## Prénoms des personnages (18/12)
Les personnages ne portent ni le nom des voix ni celui de vraies personnes (demande de Glady) : `cast` par langue dans `js/lessons.js` (voix → prénom). Lingala : Junior (voix Mbayo), Merveille (voix Abi) ; espagnol : Andrés (voix Esaú), Gabriela (voix Matilda). Pas de vrai prénom non plus dans les exercices (« Soy Glady » → « Soy estudiante »).

## Hors champ (pour plus tard)
- Exercice « complète la réplique d'Abi ».
