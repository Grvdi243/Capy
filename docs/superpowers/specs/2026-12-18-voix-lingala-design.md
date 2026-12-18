# Voix du lingala : deux voix, son nettoyé, voix dans la théorie

Décidé avec Glady le 18/12/2026. Trois chantiers livrés dans l'ordre ; le 3e (mini-scénarios Mbayo ↔ Abi) aura sa propre fiche.

## 1. Deux voix pour le lingala, son nettoyé

**Voix.** `VOICES` devient une liste par langue :
- lingala : Mbayo (`W7cPrdsmulsYkUzeQZYe`) et Abi (`XTAYpp1U7l1afYLNuHII`), modèle `eleven_v4` (lit mieux le lingala que v3, sans les ~3 s de silence que v3 ajoutait après un mot sur deux) ;
- espagnol : Matilda seule (`eleven_v4`), régénérée au nouveau format pour avoir le même son que les autres.

**Fichiers.** Un dossier par voix : `public/audio/<langue>/<voix>/<clé>.mp3` (`mbayo`, `abi`, `matilda`). `wordUrl(course, w, voice)` / `phraseUrl(course, p, voice)` ; sans `voice`, la première voix de la langue.

**Au hasard.** `sayWord` / `sayPhrase` tirent une voix de la langue à chaque écoute (`pickVoice`). Le préchargement (`warm`) charge le fichier de chaque voix.

**Nettoyage (local, ffmpeg).** ElevenLabs rend du MP3 44,1 kHz 64 kbit/s (au lieu de 22 kHz 32 kbit/s, qui ajoutait du grain). L'original est gardé dans `design/voix/brut/<langue>/<voix>/` (hors git), puis `tools/gen_audio.mjs` le passe dans ffmpeg avant de l'écrire dans `public/` :
1. silences coupés au début et à la fin (un peu de marge gardée) ;
2. passe-haut à 70 Hz (grondements, souffle grave) ;
3. réduction de bruit douce (`afftdn`) ;
4. volume ramené au même niveau pour toutes les voix (`loudnorm`, cible commune) ;
5. sortie MP3 mono 64 kbit/s.

Nettoyer sans régénérer : `node tools/gen_audio.mjs --clean-only` repart des originaux. Avant de tout traiter, un avant / après est ajouté à `design/apercu-voix.html` pour validation à l'oreille. Si Abi reste moins propre, essai de l'isolateur de voix d'ElevenLabs sur elle seule.

**Contrôles.** `tools/check_lessons.mjs` vérifie chaque texte pour chaque voix. `tests/voice.test.mjs` : chemins par voix, liste de voix non vide par langue.

**Coût.** ~1 800 caractères × 2 voix (lingala) + ~2 100 (espagnol) ≈ 5 700 sur 125 000 par mois.

## 2. La voix dans la théorie

L'écran d'explication du début de leçon (texte + mot à mot) devient écoutable : chaque mot du mot à mot qui a un fichier se touche pour l'entendre (voix tirée au hasard), comme une étiquette. Seulement pour la langue apprise ; rien ne se joue tout seul.

## 3. Mini-scénarios (fiche à venir)

Courts dialogues Mbayo ↔ Abi par leçon, pour montrer dans quelle situation employer les phrases. Contenu en lingala nouveau : visible seulement après relecture de Glady (comme `verified`).
