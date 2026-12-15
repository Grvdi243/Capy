# Voix : prononciation des mots et des phrases

> **Décisions prises pendant l'implémentation (15/12), elles priment sur le reste du document :**
> - **Voix gratuites.** L'API refuse les voix de la bibliothèque (Mbayo, Joshua) en formule gratuite (erreur 402). On a donc **Alice** (`Xb7hH8MSUJpSbSDYk0k2`, eleven_v3, `ln`) pour le lingala, choisie par Glady après le refus de George, et **Matilda** (`XrExE9yKIg1WjnnlVkGX`, eleven_v4, `es`) pour l'espagnol. C'est provisoire.
> - **Audio seulement dans l'exercice à étiquettes du quiz.**
>   - Un 🔊 joue la phrase entière dès le début, autant de fois qu'on veut.
>   - Chaque mot est prononcé quand on le tape, et la phrase est relue après « Vérifier ».
>   - Pas d'audio en QCM, dans les transformations ni dans le duel.
> - **On ne génère que les textes joués.** Ce sont les phrases à étiquettes (`canTile`) et les mots de toutes les phrases des leçons visibles, soit 443 fichiers, 3 920 caractères, 3,4 Mo.
> - Après une bonne réponse dans l'exercice à étiquettes, la question suivante arrive au bout de 1,8 s, le temps d'entendre la phrase.

## But
Entendre comment se prononce ce qu'on apprend : chaque mot (étiquette) et chaque phrase, dans le quiz et dans le duel, avec réécoute illimitée. Des voix IA naturelles, pas les nôtres (remplace l'idée « 🎙️ Vos voix » de `FUTUR_FEATURES.md`).

## Voix retenues
| Langue (`profiles.learning`) | Voix ElevenLabs | voice_id | Modèle |
|---|---|---|---|
| `lingala` | Mbayo (français, accent d'Afrique centrale) | `W7cPrdsmulsYkUzeQZYe` | `eleven_v3` |
| `espagnol` | Joshua – Spanish Teacher | `VruOb5dShCEHVlBLW07h` | `eleven_v4` |

Choisies à l'oreille par Glady (essais dans `voix-test/`, ignoré par git). Provisoire pour le lingala : à revoir avant la version finale.

## Coût
1 crédit par caractère. Contenu actuel : environ 5 400 caractères (lingala 145 phrases et 103 mots ; espagnol 169 phrases et 162 mots). La formule gratuite (10 000 crédits/mois) suffit. Elle impose d'afficher « Voix : ElevenLabs ».

## Expérience
- **Quiz, étiquettes** : taper une étiquette (réserve ou phrase construite) prononce le mot. À la validation, la phrase attendue (`item.t`) est lue. Le bouton 🔊 la rejoue autant de fois qu'on veut.
- **Quiz, QCM** : 🔊 à côté de la consigne quand elle est dans la langue apprise (`!reverse`). Après la réponse, la phrase dans la langue apprise est lue, avec le 🔊 pour la rejouer.
- **Duel** : les mots au tap seulement. Pas de lecture automatique de la phrase (un point par seconde la couperait sans cesse). 🔊 disponible sur la phrase en cours une fois qu'elle est validée.
- **🔇** dans la barre du quiz et du duel, mémorisé en `localStorage`. Nécessaire parce que `HTMLAudioElement` joue même en mode silencieux sur iPhone.
- Seuls les textes de la langue apprise sont lus, jamais les consignes (« Responde: … ») ni les traductions.
- Une réponse acceptée via `alt` : on lit la phrase canonique `item.t`.

## Architecture
1. **`js/voice.js`**
   - **Partie pure**, utilisée aussi par Node :
     - `spoken(text)` : le texte envoyé à la voix (« / » devient « , »).
     - `audioKey(text)` : la clé stable. Hash FNV-1a 32 bits, en hexadécimal, du texte normalisé. Pour les mots, c'est le texte de l'étiquette sans ponctuation, en minuscules.
     - `audioUrl(course, text)` donne `audio/<course>/<clé>.mp3`.
     - Les fonctions de découpage des étiquettes viennent de `course.js` (`tileWords`, `normalize`) : une seule normalisation pour le script et l'app.
   - **Partie navigateur** :
     - `say(course, text)` utilise un seul `Audio` réutilisé, coupe le son précédent et appelle `play()` de façon synchrone dans le geste (sans `await` avant). Erreur ou 404 : silence, sans casser l'exercice.
     - `warm(course, texts)` fait un `fetch()` des fichiers de l'exercice pour remplir le cache HTTP (`preload` est ignoré sur iPhone).
     - `isMuted()` et `setMuted()` gèrent le 🔇.
2. **Fichiers** : `audio/lingala/*.mp3` et `audio/espagnol/*.mp3`, commités, servis par GitHub Pages. Format `mp3_22050_32`, environ 10 Mo au total. Pas de manifeste : le nom se calcule à partir du texte.
3. **`tools/gen_audio.mjs`** (Node, `ELEVENLABS_API_KEY` lu depuis `.env`, jamais affiché ni commité)
   - Collecte, pour chaque cours :
     - les phrases : `items[].t`, `alt`, `drills[].a` et `drills[].wrong` ;
     - les mots : `tileWords` de toutes ces phrases.
   - Ne génère que les fichiers absents.
   - Options :
     - `--dry-run` : nombre de fichiers et de caractères.
     - `--redo "<texte>"` : régénère une prise.
     - `--prune` : supprime les fichiers orphelins.
     - `--only lingala|espagnol`
     - `--limit N` : petit lot d'essai.
   - Appel REST `POST /v1/text-to-speech/{voice_id}?output_format=mp3_22050_32` avec `model_id`. Signature exacte à vérifier dans la doc officielle avant d'écrire le code.
4. **`tools/check_lessons.mjs`** : signale tout texte (phrase ou mot) sans son fichier audio.

## Hors périmètre
Audio dans l'écran d'explication de la leçon, choix de la voix dans l'app, voix féminine pour le lingala, mode hors ligne (pas de service worker, choix déjà fait).

## Tests
- `node --test tests/*.mjs` :
  - `audioKey` est stable et ne dépend ni de la casse ni de la ponctuation pour les mots ;
  - `spoken` remplace « / » ;
  - la collecte ne prend ni les consignes ni les traductions.
- `check_lessons.mjs` passe : aucun texte sans audio.
- Manuel sur iPhone : un tap joue le mot, validation puis 🔊 rejoue la phrase, 🔇 coupe tout, le duel n'est pas ralenti.
- Glady écoute tous les mots lingala courts et refait les prises ratées avec `--redo`.

## Étapes
1. `voice.js` (partie pure), les tests, puis le script avec `--dry-run` et un lot `--limit 10`, que Glady écoute.
2. Génération complète, puis contrôle dans `check_lessons`.
3. Branchement dans le quiz : tap, validation, 🔊, QCM.
4. Duel, 🔇, crédit « Voix : ElevenLabs », mise à jour de `CLAUDE.md` et `FUTUR_FEATURES.md`.
