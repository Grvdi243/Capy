# Prononciation notée : « À toi de dire »

Décidé avec Glady le 20/12/2026 (les dernières questions lui ont été retirées : « fais tout », il a délégué). But : **parler à voix haute** pendant la leçon et **être noté**, en espagnol comme en lingala. Glady est abonné à ElevenLabs (formule Creator) : la transcription passe par **Scribe**.

## Le principe (formulé par Glady)
On dit la phrase au micro → Scribe la transforme en texte → l'app **compare ce texte à la phrase attendue** (qu'elle connaît déjà : c'est celle de l'exercice) → une note. **Pas d'IA pour juger** : une comparaison simple, instantanée, gratuite, toujours la même.

Limite assumée : le juge ne voit que du texte. La note dit si l'on a été **compris**, pas si l'accent est parfait (Scribe « répare » les petits défauts d'accent).

## Essai préalable (20/12/2026, 8 phrases lues par les voix de l'app, `scribe_v3`)
- **Espagnol** (`language_code: "es"`) : 4/4 exacts, confiance 1.00. Fiable.
- **Lingala** : Scribe ne connaît pas la langue (avec `"lin"`, il détecte de l'italien, du malais, de l'espagnol), mais transcrit **à l'oreille** : « Nazali na libonza mpo na yo » exact, « Ndenge nini » exact, « Ozali wapi » → « **U**zali wapi », « Talo boni » → « **Hallo**, Boni ». Phrases longues bien, phrases courtes fragiles. La note du lingala est **indicative** ; d'où une comparaison indulgente et une note **à part**.

## Approches considérées
1. **(choisie) Notre fonction Supabase fait l'intermédiaire** : l'app envoie l'enregistrement à une Edge Function `speech`, qui vérifie l'utilisateur, la taille, le quota du jour, appelle Scribe avec la clé (secrète, côté serveur) et renvoie le texte entendu. On contrôle tout ce qui coûte.
2. Ticket à usage unique ElevenLabs (`POST /v1/single-use-token/batch_scribe`) et l'app envoie directement à ElevenLabs : la voix ne transite pas par Supabase, mais on ne peut plus borner la durée (un ticket = n'importe quel fichier jusqu'à 15 min sur le compte de Glady). Écartée.
3. Clé ElevenLabs dans l'app : n'importe qui la lirait. Écartée (sécurité).
- Pour juger : **comparaison simple** (choisie par Glady) plutôt qu'une IA (coût d'une clé API Anthropic, latence, note variable, risque d'explications inventées : l'app s'interdit toute correction qui ne vient pas du contenu).
- Transcription sur l'appareil (reconnaissance vocale du navigateur) : possible pour l'espagnol seulement, aucun appareil ne reconnaît le lingala. Écartée (deux chemins, deux comportements).

## Ce qu'on voit
Une carte **« À toi de dire »** (badge comme « Nouveau » / « Scène ») dans la leçon en escalier :
```
  À toi de dire
  Nazali na libonza mpo na yo
  Je suis reconnaissant envers toi        ← sens, en français
  [▶ Écouter]
        ( ● )  Maintiens pour parler
  ───────────────────────────────
  9/10  Très bien !
  Nazali  na  libonza  mpo  na  yo      ← chaque mot vert / rouge
  J'ai entendu : « Nazali na libonza mpo na yo »
  [Réessayer]                 [Suivant]
```
- **Toucher pour commencer, toucher pour arrêter** (comme Duolingo ; « maintenir » est fragile sur iPhone : la demande de permission s'ouvre sous le doigt et le relâchement se perd) ; arrêt automatique à **12 s**. « Parle » ne s'affiche qu'une fois l'enregistrement vraiment parti (`onstart` : `MediaRecorder` démarre avec 200 à 500 ms de retard) ; l'enregistrement continue **~400 ms après le toucher d'arrêt** (la dernière syllabe). Le bouton micro ne joue **pas** le « toc » de `Button` (le micro l'enregistrerait). Un enregistrement de moins de 0,5 s est ignoré.
- Pendant l'envoi : indicateur d'attente clair sur la carte (2 à 4 s possibles : démarrage à froid de la fonction + Scribe).
- Résultat : la **note sur 10** + un mot (Parfait ≥ 9, Très bien ≥ 7, Presque ≥ 4, sinon « Pas compris, réessaie »), **chaque mot de la phrase attendue en vert (compris) ou rouge (pas compris)**, et la phrase entendue par Scribe en petit.
- **Réessayer** : jusqu'à **3 essais par carte** ; la meilleure note est gardée. **Suivant** est toujours disponible (même sans avoir parlé).
- Bruitages existants : carillon si ≥ 7, deux notes graves sinon (`playSfx`, mêmes sons que le quiz).
- **« Je ne peux pas parler maintenant »** (lien sous le bouton) : saute cette carte et toutes les cartes « À toi de dire » des **15 minutes** suivantes (`localStorage.speech_off_until`), comme Duolingo.
- La carte est **sautée d'office** (comme une scène non relue) quand : micro refusé, navigateur sans micro, quota du jour atteint, ou « Je ne peux pas parler » actif. Hors ligne / erreur serveur : message court sur la carte, « Suivant » reste.
- **Première fois** : une fiche (`Sheet`) explique en 2 phrases que la voix est envoyée à ElevenLabs pour être transformée en texte, n'est pas gardée par Capy, et propose « D'accord » / « Pas maintenant » (= « Je ne peux pas parler »). Accord gardé sur l'appareil (`localStorage.speech_ok`). **La permission du micro est demandée au toucher de « D'accord »** (hors du geste d'enregistrement), les pistes aussitôt arrêtées ; iOS peut la redemander à chaque lancement de l'app installée (à vérifier à l'étape 1).

## Où et combien
> **Révisé le 20/12/2026 à la demande de Glady** (« au lieu de rallonger, mettre là où c'est bénéfique ») : dans une nouvelle leçon, **le micro est posé sur chaque carte « Nouveau »** (facultatif, phrases de 2 à 6 mots) : on répète ce qu'on vient d'entendre, sans carte en plus. La carte « À toi de dire » ne reste que là où il n'y a pas de cartes « Nouveau » : en tête de chaque paquet d'une leçon déjà réussie, et au début d'une révision. Quota personnel porté à **80** essais par jour. Ce qui suit décrit la première version.

- **Leçon** : **2 cartes par leçon**, une par paquet, **juste après les cartes « Nouveau » du paquet** (avant les exercices du paquet) : on vient d'entendre les phrases. Leçon déjà réussie (rejouée) : les 2 cartes restent (pas de cartes « Nouveau », mais on peut toujours s'exercer à parler).
- **Révision** (`buildReview`) : **1 carte**, au début.
- Phrase choisie : une phrase du paquet qui **a un audio** (`canTile(it)` : 2 à 6 mots, sans « / »), **de 3 mots ou plus en priorité** (plus de la moitié des phrases n'ont que 2 mots, et Scribe est fragile sur le très court), 2 mots à défaut, au hasard parmi elles ; sinon pas de carte. Le choix ne touche pas au compteur `seen` de `buildSession` (la carte n'est pas un exercice noté). Le mot seul est exclu.
- Étape `{ kind: "say", item }` dans `js/course.js` ; `UNGRADED` devient `new Set(["new", "scene", "say"])` : **ne compte ni dans la note de la leçon, ni dans les ~15 exercices, ni dans les pièces**, n'est jamais rattrapée. `runFits` accepte `say` (sa phrase doit exister).
- **Écran de fin** (leçon et révision) : une ligne « Prononciation : 8/10 » (moyenne des meilleures notes des cartes faites), absente si aucune carte n'a été faite. Gardée dans le déroulé (`run.speech = { [stepId]: note }`), donc reprise avec la leçon (`quizSave`). ⚠️ `advance()` reconstruit aujourd'hui `{ queue, pos, first, tries }` : il doit garder les autres champs (`...run`), test à l'appui.
- Quota du jour atteint (réponse 429) : retenu pour la session (`left: 0`), les cartes suivantes sont sautées.
- **Rien n'est enregistré côté serveur à part le décompte des essais** (pas de note en base, pas de progression). Plus tard, peut-être : la note compte dans la réussite, une fois vue avec de vraies voix.

## Comparaison (pure, testée : `js/speech.js` + `tests/speech.test.mjs`)
`scoreSpeech(course, heard, expected, alts = [])` → `{ score, words: [{ w, ok }] }`. **Une règle par langue** : Scribe est exact en espagnol (une tolérance y laisserait passer de vraies fautes : « pero » / « perro », « cosa » / « casa ») et approximatif en lingala.
- Commun : minuscules, ponctuation retirée (`normalize` de `js/course.js`), apostrophes et tirets → espaces. Calculé contre `item.t` et chaque `item.alt` : la meilleure note gagne. Les mots en trop ne pénalisent pas (Scribe ajoute parfois « eh »). `score = round(10 × mots attendus compris / mots attendus)`.
- **Espagnol** : accents retirés **sauf le ñ** (« difícil » = « dificil », mais « ano » ≠ « año ») ; mots alignés **dans l'ordre** (plus longue sous-suite commune), **égalité exacte**.
- **Lingala** (tel que construit) : lettres alignées au moindre coût (distance d'édition, limites de mots peu coûteuses car Scribe colle ou coupe les mots), après normalisation phonétique des deux côtés (`phonetic` : accents retirés, h muet, j→y, y/i, u→o, i→e, n avant g/d/k/t et m avant b/p retirés, doubles réduites, même d'un mot à l'autre) ; un mot est compris si toutes ses lettres sont retrouvées, une lettre de travers tolérée à partir de 6 lettres **sauf dans les 2 premières** (les préfixes portent la grammaire) ; une lettre entendue collée en trop à un mot compte contre lui ; voyelle avalée entre deux mots (élision) tolérée. L'espagnol passe par le même alignement, sans tolérance ni normalisation phonétique.
- La note lingala est présentée comme **indicative** : même affichage, avec une petite mention « La note du lingala est approximative » sur la carte (une fois par session).
- Chiffres écrits en lettres / en chiffres : hors champ (les phrases des leçons n'ont pas de chiffre à dire ; à revoir si ça change).
- Chiffres écrits en lettres / en chiffres : hors champ (les phrases des leçons n'ont pas de chiffre à dire ; à revoir si ça change).

## Serveur
### Migration `supabase/migrations/022_speech.sql` (+ `schema.sql`)
- Table `speech_tries (user_id uuid, day date, n int, primary key (user_id, day))`, RLS sans policy, `REVOKE ALL`.
- RPC `claim_speech()` (`security definer`, `authenticated`) : jour **UTC** (le fuseau du profil se change à volonté : on gagnerait un « jour ») ; refuse si l'appelant a atteint `_speech_per_day()` **ou si tous les utilisateurs réunis ont atteint `_speech_global_per_day()`** (disjoncteur : l'inscription est libre et sans confirmation d'email, un script pourrait créer des centaines de comptes) ; sinon `n + 1`, renvoie `{ ok: true, left }`, sinon `{ ok: false, left: 0, reason: "mine" | "all" }`. Atomique.
- `_speech_per_day()` = **40**, `_speech_global_per_day()` = **500** (≈ 30 min d'audio par jour au pire ; décidé par Claude, Glady ayant délégué le 20/12/2026) (révoquées pour `authenticated`, comme les autres fonctions internes). 40 essais ≈ 40 × ~4 s ≈ 2,7 min d'audio par personne et par jour.
- Un essai est décompté **avant** l'appel à Scribe ; si Scribe échoue, il est perdu (accepté, rare).
- Test PGlite : `tools/sql_speech_test.mjs` (quota personnel, disjoncteur global, jour suivant, deux utilisateurs, appel non connecté refusé).

### Edge Function `supabase/functions/speech/index.ts`
- Déployée comme `notify` (`--no-verify-jwt` : la vérification intégrée et les nouvelles clés de Supabase ne font pas toujours bon ménage, à confirmer dans la doc) : **c'est `claim_speech()`, appelé avec le jeton de l'utilisateur avant tout appel à Scribe, qui refuse quiconque n'est pas connecté** (test : « non connecté → refus, Scribe jamais appelé »).
- Reçoit un `multipart/form-data` : `audio` (fichier), `course` (`lingala` | `espagnol`).
- Refuse : fichier > **250 Ko** (12 s enregistrées à 64 kbit/s ≈ 100 Ko ; l'app fixe `audioBitsPerSecond`), type non audio, `course` inconnu → 400. La durée n'est pas vérifiable côté serveur : un fichier très compressé peut durer plus longtemps, d'où le disjoncteur global.
- Appelle `claim_speech()` **en tant qu'utilisateur** (client Supabase créé avec l'en-tête `Authorization` reçu) → non connecté : 401 ; quota dépassé : 429 `{ error: "quota", reason }`.
- Appelle `POST https://api.elevenlabs.io/v1/speech-to-text` (`model_id: "scribe_v3"`, `language_code: "es"` pour l'espagnol ; lingala : réglage retenu à l'étape 1, voir plus bas ; **pas de `keyterms`** : ils pousseraient Scribe à « entendre » la phrase attendue même mal dite).
- Renvoie `{ text, left }` (le texte entendu, les essais restants). Ne renvoie jamais la réponse brute d'ElevenLabs ; ne journalise pas le texte.
- Secret : `ELEVENLABS_STT_KEY` (Edge Functions → Secrets) : **une clé ElevenLabs dédiée, limitée à la transcription** si le tableau de bord ElevenLabs le permet (sinon la clé actuelle) ; jamais dans le front ni dans git.
- CORS comme `notify`.
- **La note est calculée dans l'app**, pas dans la fonction : elle n'influe sur rien (ni pièces ni réussite), inutile de la protéger ; et la logique reste testée sous Node avec le reste du contenu.

### App
- `src/lib/speech.ts` : enregistrement (`getUserMedia` + `MediaRecorder`, format par défaut du navigateur : mp4/AAC sur iPhone, webm/Opus ailleurs ; Scribe accepte les deux), arrêt à 12 s, envoi par `supabase.functions.invoke("speech", { body: FormData })` (à vérifier dans la doc supabase-js au moment de coder), libération du micro après chaque essai (le témoin rouge d'iOS s'éteint).
- `src/components/Say.tsx` (+ `Say.module.css`) : la carte, branchée dans `QuizScreen` comme `Scene`.
- Musique et voix coupées pendant l'enregistrement (`duckMusic` / `stopVoice`), sinon le micro les capte.
- Textes fr/es dans `i18n.ts` ; aucune emoji ; couleurs par les variables de `global.css` (vert = `--forest`, rouge = `--tomato`).

## Étapes (une à la fois, chacune testée par Glady)
1. **Serveur** : migration 022 + test PGlite, Edge Function `speech` + secret ; vérifiée avec `curl` et le compte de test (un vrai iPhone ne peut pas tester le micro sur le serveur local : `getUserMedia` exige HTTPS).
2. **Essai sur iPhone avec de vraies voix** : *(changé à la construction, 20/12/2026 : pas d'écran d'essai caché, la carte elle-même affiche ce que Scribe a entendu et la note ; seuils d'abord calibrés sur les phrases de l'app lues par leurs voix : espagnol 103/103, lingala 85/91 à 7 ou plus, `language_code: "sw"` pour le lingala, la règle « 75 % des lettres » remplacée par un alignement au moindre coût avec les 2 premières lettres strictes, car elle acceptait « Ozali » pour « Nazali »)*. Il vérifie : (a) le micro dans Capy **installé** et dans Safari, et si la permission est redemandée à chaque lancement ; (b) **la session audio** : passer `navigator.audioSession.type` à `"play-and-record"` juste avant le micro, revenir à `"playback"` après, puis vérifier que musique, voix et bruitages repartent sans toucher, au bon volume, par le haut-parleur (bug WebKit connu : son affaibli ou dans l'écouteur après `getUserMedia`) ; (c) la qualité de Scribe sur les voix de Glady et Christina, le meilleur réglage lingala (`language_code` absent ou `"lin"`) et les seuils de la comparaison lingala. **Critère pour le lingala** : Glady dit 10 phrases lingala qu'il sait bien prononcer ; si au moins 8 obtiennent 7/10 ou plus, le lingala garde ses cartes, sinon on le coupe (`SPEECH_COURSES` dans `js/speech.js`) et on livre l'espagnol seul. En attendant, le lingala est **activé** avec sa mention « approximative », seuils calibrés sur les voix de l'app.
3. Logique : `js/speech.js` (comparaison, seuils issus de l'étape 2) + étape `say` dans `js/course.js`, tests.
4. Écran : carte « À toi de dire », fiche de première fois, ligne de l'écran de fin ; captures `app_shot.py` (375×667 compris : rien ne défile). L'écran d'essai disparaît.
5. Documentation : `CLAUDE.md` (Parcours, Règles du jeu, Sécurité : nouvelle fonction et clé), `FUTUR_FEATURES.md`.

## Sécurité et vie privée
- Clé ElevenLabs côté serveur uniquement. Fonction réservée aux connectés, quota par personne, disjoncteur global par jour, taille bornée : même un script qui crée des comptes en masse ne dépasse pas le plafond global du jour.
- Côté ElevenLabs (vérifié le 20/12/2026 par l'API) : formule Creator **sans dépassement possible** (`can_extend_character_limit: false`) ; une transcription de 3 s n'a pas touché au compteur de crédits des voix. Rester attentif : la facturation au-delà du forfait doit rester coupée, et vérifier dans le tableau de bord si la transcription puise dans les **mêmes crédits** que la génération des voix (`gen_audio`) : un pic d'usage empêcherait alors de régénérer les voix jusqu'au mois suivant.
- La voix part chez ElevenLabs (États-Unis), qui **conserve** les requêtes (le mode « zéro conservation » est réservé à l'offre entreprise) ; la doc ne dit pas si elle s'en sert pour entraîner ses modèles : la fiche ne promet donc rien là-dessus (« Ta voix est envoyée à ElevenLabs pour être transformée en texte. Capy ne la garde pas. »). Capy ne garde ni l'audio ni le texte. Fiche d'accord à la première utilisation (accord gardé sur l'appareil) ; à mentionner dans la future politique de confidentialité (étape « Obligations App Store / RGPD » de la feuille de route).
- iOS : `playThroughSilentSwitch` met la session audio en « playback » ; l'enregistrement demande « play-and-record » (voir l'étape 2).

## Laissé au constructeur
- Le dessin exact de la carte (dans la D.A. du carnet : autocollant, bord d'encre, ombre décalée) et l'animation du bouton pendant l'enregistrement.
- Le message exact de chaque erreur.

## Hors champ
- Juger l'accent (il faudrait analyser le son lui-même, pas le texte).
- Note qui compte dans la réussite ou les pièces.
- Prononciation dans le duel, les scènes ou l'écran d'explication.
