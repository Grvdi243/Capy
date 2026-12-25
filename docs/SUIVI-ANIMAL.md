# Suivi : l'animal parle sa langue

Mis à jour le 26/12/2026, pour continuer dans une nouvelle conversation.

## Où travailler
`C:\Users\Grvdi\Documents\Projets_Perso\Capy\.worktrees\animal-parle`, branche `animal-parle` (la version en ligne `059a49f` y est réunie). `node_modules` et `public/models/compagnons` : jamais de `rm -rf`, ce sont peut-être des jonctions. **Rien n'est poussé, rien n'est codé dans l'app.** Le `suivi.md` à la racine appartient à un autre chantier.

## Où on en est
1. Démo « la rencontre » : **validée** (« C'est parfait comme ça. Tout est bien dit, tout est bien prononcé, les voix sont belles »). https://claude.ai/artifact/3imuHAvNMGdUT8mGDwcj5Z
2. Ordre : **la maison d'abord** (son « oui »), notifications et leçons plus tard.
3. Conception écrite : `docs/superpowers/specs/2026-12-26-animal-parle-maison-design.md`. **Pas encore validée par Glady.**

## À faire, dans l'ordre
1. Présenter la conception à Glady en version courte et **attendre son accord**. Son « oui » d'avant portait sur la maison d'abord, pas sur ce document. **Une seule question à lui poser** (partie 8) : au départ, Teddy et Leo pour les cinq animaux (conseillé), ou une voix à chacun avant la mise en ligne ? Lui dire aussi les « choix de Claude » de la fin du document.
2. Plan (`superpowers:writing-plans`), puis code, dans l'ordre de la partie 7.
3. Faire écouter à Glady les nouvelles phrases, puis lui faire essayer sur son iPhone : la vie à la maison d'abord, la rencontre ensuite. Pousser : seulement sur un oui explicite.

## Relectures de la conception
Faites le 26/12 (un constructeur, un avocat du diable), **intégrées au document**. Ne pas les refaire. Ce qu'elles ont évité, à garder en tête en codant :
- un coup de folie ou la fiche des notifications en pleine rencontre ;
- une rencontre qui se perd si on la quitte après avoir donné le nom : c'est une marque sur l'appareil qui décide, pas « a-t-il un nom » ;
- un animal qui ne répète que « j'ai faim » (le ventre passe sous 35 en 5 h 30) ;
- « contento » dit par une femelle ;
- ses cris (`hello_…`, `pet_…`) par-dessus sa voix ;
- une bulle qui ne suit plus au retour d'une leçon (`reprendre` dans `js/animals.js`).

## Décidé par Glady
- À la maison il ne parle que la langue apprise. À l'inscription (« La conversation »), il parle français.
- Voix : Teddy en espagnol, Leo en lingala et en anglais, au cran « Plus aiguë » (+2 demi-tons). Une voix d'enfant propre ; monter de 4 demi-tons puis ralentir « sonne robotique », refusé.
- Il demande un nom, dit comment il s'appelle, puis demande notre prénom.
- **Placement** : rien ne déborde de l'écran, rien n'est trop petit.
- La différence avec Duolingo doit se sentir : jamais professeur, jamais de reproche, jamais de série perdue.
- Il avait retiré la bulle d'humeur de l'accueil le 24/12 (« inutile ») : la nouvelle n'apparaît que quand il parle.

## À savoir pour coder
- Voix du renard : `design/animal-parle/voix/<langue>-<n>-petit.mp3` (dans git), seulement les 7 phrases de la démo. Les prises brutes sont dans `design/animal-parle/voix/essais/` (**hors git, sur cet ordinateur seulement**). Identifiants des voix dans `voix.mjs`, choix et hauteur dans `voix.py`, son sans abîmer dans `son_propre.py`.
- Une voix lit elle-même dans sa langue ; ailleurs elle reprend la prononciation des leçons avec son timbre (`eleven_voice_changer_v2`). `pitch_shift_semitones` y est refusé pour la parole. En lingala, la lecture directe déraille.
- Réécouter chaque voix par Scribe après la hausse : une phrase bien lue peut devenir mal comprise (« I'm full » a dû être refait deux fois). Scribe ne juge pas le lingala.
- Phrases absentes des leçons anglaises : « I'm hungry », « Come here », « Good night », « I'm sick ». Tout le reste du tableau de la conception existe, vérifié le 26/12.
- `onVise` (le milieu de son corps, pas sa tête) n'est appelé aujourd'hui que pour la caméra cachée d'Espionner.
- Ventre et amour valent 70 à la naissance : le premier repas est accepté pour de vrai.
- Contrôles de la démo : un seul navigateur WebKit à la fois, sinon il peut planter. Aucun bruit (`import silence`).

## Autres chantiers liés
- **Inscription**, branche `premiers-pas`, `design/connaitre/suivi.md` : Glady a choisi « La conversation » ; sa conception reste à écrire. Message envoyé le 25/12 à la session « Maquettes de l'inscription » (voix et échange des noms), sans réponse. Ne pas toucher à sa branche.
- Carnet de lingala à jour ici (`docs/lingala/carnet.md`) ; celui de `.worktrees/lecons-quotidien` est en retard. À la fusion, garder celui-ci.
- `CLAUDE.md` : ligne `design/animal-parle/` à jour ; à compléter quand le code arrive.
