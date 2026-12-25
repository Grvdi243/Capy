# Way to store

Le chemin de Capy vers le Play Store et l'App Store. Écrit le 23/12/2026. Sortie visée : entre juin et décembre 2027.

- **Qui** : (G) = Glady, (C) = Claude, (G+C) = les deux.
- **[BLOQUANT]** = sans ça, refus du store ou risque juridique.
- Les règles des stores changent : les revérifier au début de l'étape 5 (liens en bas).
- Les nouveautés de l'app restent dans `FUTUR_FEATURES.md`. Ici, seulement ce qui mène aux stores.

**Le cap** : « le jeu à deux pour apprendre la langue de l'autre », qui marche aussi seul. Pas un Duolingo de plus.

**La règle** : on ne passe pas à l'étape 5 (fabriquer les apps) tant que l'étape 1 n'a pas montré que des gens reviennent.

## Où on en est (23/12/2026)

| | |
|---|---|
| Âge du projet | 8 jours |
| Utilisateurs réguliers | 3 : Glady, Christina, et Marine (seule, 5 jours actifs sur 8) |
| Leçons visibles | espagnol 25, lingala 13 (11 attendent la relecture de Glady) |
| Android | jamais vérifié |
| Suppression de compte, signalement, blocage, textes légaux | rien |

## Les 5 points à ne pas oublier

Découverts le 23/12/2026. Le détail est dans les étapes.

1. **Le « fahhh » et les 4 rires** n'ont pas de licence connue : à remplacer (étape 3).
2. **GitHub Pages** interdit d'héberger un service commercial : Capy devra déménager (étape 4).
3. **L'app iPhone se fabrique sur un Mac**, ou avec un service à distance (étape 5).
4. **Google exige 12 testeurs pendant 14 jours d'affilée** avant la mise en ligne (étape 6).
5. **La suppression de compte** est obligatoire sur les deux stores, et Capy ne l'a pas encore (étape 2).

## Étape 1 : prouver que les gens reviennent

- [ ] (C) **Android dans Chrome** : installation, fluidité de la 3D, son, micro, notifications, clavier, bouton retour. À essayer sur au moins 2 vrais téléphones, dont un modeste.
- [ ] (G) Demander aux collègues ce qui les a bloqués, et « quelle langue tu commencerais demain ? »
- [ ] (G) Relire les 11 leçons de lingala.
- [ ] (G) Trouver un relecteur à l'aise en néerlandais et un en anglais.
- [ ] (G+C) Chapitre 1 en néerlandais et en anglais. La suite seulement pour la langue où les gens reviennent.
- [ ] (C) Un petit relevé d'usage, tiré de la base : qui revient après 1, 7 et 21 jours, et à quelle leçon on s'arrête. Sans outil de suivi externe. *Le 25/12/2026 : un suivi d'usage maison, avec accord (`npm run usage`), dit le temps passé, les chemins et où l'on s'arrête. À déclarer dans les fiches des stores.*
- [ ] (G) Inviter 10 à 15 personnes, dont au moins 5 qui ne sont pas des proches. Les testeurs Android serviront aussi à l'étape 5.

**Objectif pour continuer** (seuils choisis par nous, à ajuster) : sur 10 personnes invitées, au moins 3 ouvrent encore Capy après 3 semaines sans qu'on le leur rappelle.
**Sinon** : on corrige l'expérience, on n'ajoute ni langue ni objet.

## Étape 2 : comptes, sécurité, vie privée

- [x] (C) [BLOQUANT] **Supprimer son compte dans l'app**, avec toutes ses données. Une simple désactivation ne suffit pas. Google demande en plus une page web pour le faire sans l'app. *En ligne depuis le 25/12/2026. Adresse à donner à Google : `/Capy/confidentialite.html#supprimer`.*
- [ ] (C) [BLOQUANT] **Mots doux et prénoms** : ce sont des contenus écrits par les utilisateurs. Il faut pouvoir signaler, bloquer quelqu'un, filtrer les contenus choquants, et afficher un contact.
- [ ] (G) Répondre aux signalements rapidement : décider qui les lit, et où ils arrivent.
- [ ] (G+C) [BLOQUANT] **Politique de confidentialité et conditions d'utilisation** : une page web et un lien dans l'app. Conditions acceptées avant d'écrire un premier mot doux (Google). À faire relire par quelqu'un de compétent. *La page de confidentialité est en ligne depuis le 25/12/2026. Glady ne veut pas son nom dessus : elle dit « Capy ». Le RGPD demande l'identité du responsable (Instagram nomme la société Meta) : à trancher à la relecture, par exemple avec le nom d'une société. Restent : la relecture (dont les transferts vers les États-Unis et ce qu'ElevenLabs fait des voix) et les conditions d'utilisation.*
- [ ] (G+C) [BLOQUANT] **Ville des visites : changer de service avant l'ouverture au public.** La fonction `lieu` interroge GeoJS, gratuit et sans contrat : convenable pour trois testeurs, pas pour des inconnus. Prendre un service avec un contrat de traitement des données (MaxMind, par exemple) ; seule la fonction change. Déclarer aussi la position approximative aux stores.
- [ ] (C) [BLOQUANT] **Voix et ElevenLabs** : la fiche d'accord nomme bien ElevenLabs, mais dit seulement que Capy ne garde pas la voix. Ajouter qu'ElevenLabs la conserve (*fait, en ligne depuis le 25/12/2026*), et permettre de revenir sur son accord.
- [ ] (G+C) **Âge minimum**. En Belgique, 13 ans pour consentir seul au traitement de ses données (15 en France). Avec ses animaux mignons, Capy attirera des enfants : fixer l'âge, le demander à l'inscription, et ne pas viser la catégorie Enfants, bien plus stricte.
- [ ] (C) **Vérifier l'adresse email** à l'inscription : aujourd'hui, on peut s'inscrire avec celle d'un autre.
- [x] (C) Audit de sécurité complet des fonctions de la base (24/12/2026, migration 048, `tools/securite_check.mjs`) ; à refaire avant d'ouvrir.

## Étape 3 : avoir le droit de tout utiliser

Apple et Google refusent les contenus dont on n'a pas les droits. Tout noter dans un seul fichier : source, licence, preuve d'achat.

- [ ] (C) [BLOQUANT] **Remplacer le « fahhh » et les 4 rires** : ils viennent de vidéos ou de sons trouvés en ligne, sans licence connue. En générer d'autres.
- [x] (G) **Musique « Calm Exploration »** (Suno) : créée avec un abonnement Pro (confirmé par Glady le 23/12/2026), donc utilisable commercialement, même après la fin de l'abonnement.
- [ ] (G) Garder la preuve : la facture Suno qui couvre la date de création du morceau.
- [ ] (G) **Animaux** (BlenderKit) : retrouver et garder la preuve de licence de chaque modèle. Vérifier que la protection des fichiers suffit une fois les modèles dans une app.
- [ ] (C) **Voix, images, objets 3D** (ElevenLabs, Higgsfield, Recraft) : confirmer l'usage commercial avec les formules utilisées.
- [ ] (G+C) **Le nom « Capy »** : chercher les apps et les marques déjà déposées (BOIP pour le Benelux, EUIPO pour l'Europe). À faire **avant** d'acheter un domaine. Prévoir un nom de store plus précis, 30 caractères au plus chez Apple.

## Étape 4 : tenir avec des inconnus

- [ ] (G) **Un nom de domaine** : pour l'app, les emails et les pages légales.
- [ ] (C) **Quitter GitHub Pages** : interdit pour un service commercial, et déconseillé pour des mots de passe. Limite indicative de 100 Go par mois.
- [ ] (G+C) **Supabase** : vérifier la formule. La gratuite n'a pas de sauvegarde automatique et se met en pause après une semaine sans activité. Passer en Pro (à partir de 25 $ par mois) avant d'ouvrir.
- [ ] (C) Sauvegarde : faire un vrai essai de restauration, pas seulement en activer une.
- [ ] (C) **Un vrai service d'envoi d'emails**, à la place du Gmail.
- [ ] (C) **Être prévenu des pannes** : erreurs de l'app et du serveur, notifications qui ne partent plus. La panne du 18/12 était silencieuse.
- [ ] (C) **Un environnement d'essai séparé** : aujourd'hui, les changements vont directement sur la base des vrais utilisateurs.
- [ ] (C) **Triche et abus** : gain de pièces par script (`feed`), scores de duel non vérifiés, inscriptions en masse.
- [ ] (C) **Coûts** : calculer le prix d'un utilisateur actif par mois. Le quota de prononciation est de 500 essais par jour **pour tout le monde** : trop peu avec du public, à relever avec un budget plafonné.
- [ ] (C) **Mode vacances** : sans lui, une absence rend l'animal malade.
- [ ] (G+C) **Rétention** : des leçons d'avance dans chaque langue proposée. Marine a fait 15 leçons sur 25 en 8 jours.

## Étape 5 : fabriquer les apps

**À trancher** (passer par l'avocat du diable avant) : garder l'app web et l'emballer avec **Capacitor**, qui produit les deux apps depuis le même code. C'est la piste la plus simple. À essayer d'abord : la fluidité de la 3D sur les deux systèmes.

- [ ] (C) Essai Capacitor jetable sur un vrai Android et un vrai iPhone : 3D, son, micro, mémoire.
- [ ] (G) [BLOQUANT] **Un Mac**, ou un service qui fabrique l'app iPhone à distance : l'outil d'Apple ne tourne que sur Mac et Glady est sous Windows.
- [ ] (C) **Notifications à refaire** : elles passent aujourd'hui par le navigateur. Dans une app, il faut le système d'Apple et celui de Google. Les textes et les horaires restent.
- [ ] (C) [BLOQUANT] **Ne pas être un simple site emballé** : Apple le refuse. Nos arguments : notifications, micro, vibrations, 3D, démarrage sans page de navigateur, message clair hors ligne.
- [ ] (C) Connexion : email et mot de passe suffisent. Ajouter Google ou Facebook obligerait à proposer aussi une connexion respectueuse de la vie privée, comme celle d'Apple.
- [ ] (C) Les comptes actuels continuent de marcher, sans rien perdre.
- [ ] (C) Liens du mot de passe oublié et code d'invitation : ils ouvrent l'app.
- [ ] (C) Versions exigées. Aujourd'hui : Android 16 (API 36) chez Google, Xcode 26 et SDK iOS 26 chez Apple. À revérifier.

## Étape 6 : Play Store d'abord

Android d'abord : moins cher, sans Mac, et les collègues y sont.

- [ ] (G) Compte développeur : 25 $, une fois. 18 ans minimum. Le nom légal et le pays sont publics ; l'adresse complète aussi si l'app rapporte de l'argent.
- [ ] (G) [BLOQUANT] **12 testeurs inscrits pendant 14 jours d'affilée** (comptes personnels récents), avant de demander la mise en ligne. En prévoir 20.
- [ ] (C) Formulaire « Sécurité des données » et lien de suppression de compte.
- [ ] (G+C) Questionnaire d'âge, en déclarant honnêtement les messages entre joueurs et les mises en pièces.
- [ ] (G+C) Fiche : icône 512 px, bandeau 1024 × 500, au moins 2 captures, description courte (80 caractères).

## Étape 7 : App Store

- [ ] (G) Compte développeur : 99 $ par an.
- [ ] (G) [BLOQUANT] **Statut professionnel (DSA)** à déclarer pour l'Europe. Un professionnel voit son adresse ou boîte postale, son téléphone et son email affichés sur la fiche : prévoir des coordonnées dédiées, pas celles de la maison.
- [ ] (G+C) TestFlight avec les testeurs iPhone.
- [ ] (C) [BLOQUANT] **Deux comptes de démonstration déjà reliés** pour l'équipe d'Apple, avec un mode d'emploi : sinon elle ne peut voir ni duel, ni farce, ni lettre.
- [ ] (G+C) Fiche : captures iPhone (et iPad si on le propose), données collectées, questionnaire d'âge. Pas de vrais noms ni de vraies lettres dans les captures.
- [ ] (C) Prévoir un refus : c'est courant, on corrige et on renvoie.

## Faire venir les gens (dès l'étape 1)

C'est le point le plus faible du projet, et aucun store ne le règle à notre place.

- [ ] (G) Choisir **un** canal et s'y tenir 2 mois. Piste : de courtes vidéos des farces, des duels et des coups de folie.
- [ ] (C) Fournir les séquences vidéo, tirées de l'app.
- [ ] (C) Une page simple qui présente Capy, avec une liste d'attente.
- [ ] (C) Rendre l'invitation virale : inviter quelqu'un doit prendre 10 secondes.
- [ ] (G) Noter ce que les gens disent, mot pour mot : ce sont les meilleures phrases pour la fiche.

## Argent

Rien n'est tranché, et rien n'est payant pour l'instant.

- Tout achat numérique dans l'app passe par le système de paiement d'Apple ou de Google, sauf exceptions selon les pays.
- **Ne jamais vendre de pièces tant qu'on peut les miser en duel** : de l'argent réel dans une mise ressemblerait à un jeu d'argent. Un objet tiré au hasard et payé obligerait aussi à afficher les probabilités.
- Piste cohérente : gratuit pour jouer, payant pour plus de contenu. Jamais payant pour soigner son animal.
- [ ] (G) Avant le premier euro : se renseigner sur le statut à prendre en Belgique (comptable ou guichet d'entreprises).

## Ce qu'on met en pause

Jusqu'à la fin de l'étape 1 : nouveaux animaux, objets, plats, maladies, jeux de duel et lieux. L'univers est en avance ; ce sont les leçons et Android qui manquent.

## Décisions attendues de Glady

1. L'âge minimum : 13 ans, 16 ans ou 18 ans ?
2. Un Mac : en acheter un, en emprunter un, ou payer un service à distance ?
3. Le nom : garder « Capy » s'il est déjà pris par une autre app ?
4. Le budget mensuel maximum.

## Sources (vérifiées le 23/12/2026)

- Apple : [règles de validation](https://developer.apple.com/app-store/review/guidelines/) (1.2 contenus, 2.1 démonstration, 3.1.1 achats, 4.2 site emballé, 4.8 connexion, 5.1 vie privée, 5.2 droits) · [suppression de compte](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [exigences à venir](https://developer.apple.com/news/upcoming-requirements/) · [statut professionnel](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/) · [prix](https://developer.apple.com/programs/whats-included/)
- Google : [12 testeurs](https://support.google.com/googleplay/android-developer/answer/14151465) · [version d'Android](https://support.google.com/googleplay/android-developer/answer/11926878) · [suppression de compte](https://support.google.com/googleplay/android-developer/answer/13327111) · [contenus des utilisateurs](https://support.google.com/googleplay/android-developer/answer/9876937) · [sécurité des données](https://support.google.com/googleplay/android-developer/answer/10787469) · [fiche](https://support.google.com/googleplay/android-developer/answer/9866151) · [paiements](https://support.google.com/googleplay/android-developer/answer/9858738) · [compte](https://support.google.com/googleplay/android-developer/answer/6112435) · [infos publiques](https://support.google.com/googleplay/android-developer/answer/13628312)
- Technique : [Capacitor](https://capacitorjs.com/docs/getting-started/environment-setup) · [limites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) · [prix Supabase](https://supabase.com/pricing) · [sauvegardes Supabase](https://supabase.com/docs/guides/platform/backups) · [droits Suno](https://help.suno.com/en/articles/2416769)
- Âge en Belgique : loi du 30 juillet 2018, article 7, connue par des sites juridiques ([exemple](https://www.legiscope.com/blog/rgpd-belgique-guide.html)). À confirmer avec le texte officiel.
