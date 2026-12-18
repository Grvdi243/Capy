# Mode solo et se délier : conception

Date : 18/12/2026. Contexte : Capy devient une vraie app publique (voir `FUTUR_FEATURES.md`, « Vers une vraie app publique »). On peut l'utiliser seul ou lié ; les groupes jusqu'à 4 viendront dans un chantier séparé.

## Décisions
1. **Chacun choisit son propre animal**, juste après l'inscription, seul ou lié. Plus de « l'autre choisit pour toi », y compris pour une ancienne paire où l'un attendait encore : il choisit le sien. Les animaux existants ne changent pas.
2. **Parcours** : inscription (prénom → langue → email) → choix de l'animal → accueil. La liaison n'est plus obligatoire ; plus d'écran d'attente.
3. **Seul** : sur l'accueil, une tuile « Inviter quelqu'un » remplace Duels et Espionner ; farces, mots doux, animal qui nargue au quiz et notifications liées à l'autre sont absents.
4. **Se délier** depuis le menu, avec confirmation. Chacun garde animal, pièces, leçons, objets.
5. **Approche A** : on garde le modèle « 2 places par lien ». Règle pour préparer les groupes : aucun nouveau RPC ne renvoie « le partenaire » au singulier.

## Serveur : `supabase/migrations/020_solo.sql` (additive, relançable) + `schema.sql`
- **`events.pair_id` facultatif**, clé étrangère `on delete set null` (au lieu de `not null … on delete cascade`). Sans ça, `feed`, `pet`, `buy_item`, `eat` échouent pour un compte seul ; et supprimer une paire effaçait le journal qui sert au plafond de 100 pièces/jour et à l'anti-spam (faille : créer un code puis en rejoindre un autre remettait le compteur à zéro).
- **`choose_pet(p_species)`** : crée l'animal de l'appelant (`owner_id = auth.uid()`), refusé s'il en a déjà un ; 3 portions offertes comme aujourd'hui ; ne demande plus de lien. Événement `choose` noté avec `pair_id` éventuellement null.
- **`create_pair` / `join_pair`** : inchangés. La paire vide qu'on quitte en rejoignant un code est supprimée ; son journal reste désormais (`set null`).
- **`leave_pair()`** (nouveau) : refusé si on n'est pas lié. **La paire est dissoute** : un duel terminé mais pas encore réglé l'est d'abord (`_settle_duels`) ; un duel `live` rend sa mise à chacun ; puis les deux membres repassent à `pair_id` / `slot` null et la paire est supprimée (duels, farces, cadeaux, lettres partent avec la cascade existante ; le journal reste). Dissoudre plutôt que laisser l'autre dans la paire : aucune place à recalculer, aucune lettre ou farce orpheline.
- Limite connue (acceptée, anti-triche plus tard) : se délier puis se relier remet à zéro ce qui est compté par paire (cadeau de duel toutes les 20 h, 3 portions offertes par jour, 5 pièces par lettre par jour).
- Révocations / droits comme les autres RPC (`authenticated` seulement).
- **Test** : `tools/sql_solo_test.mjs` (PGlite, `auth.uid()` simulé). Scénarios : (1) seul du début à la fin : inscription, animal, feed, pet, buy, eat ; (2) deux seuls avec animaux qui se lient, puis jouent (duel) ; (3) plafond de pièces conservé après avoir rejoint un code ; (4) lié puis délié : duel live remboursé, bazar disparu, chacun garde son animal, les deux voient `partner` null ; chacun peut se relier à quelqu'un d'autre ; (5) ancienne paire sans animal pour l'un : il choisit le sien.

## App
- **`screenOf`** (`src/app/context.tsx`) : pas de profil → `profile` ; pas d'animal → `choose` ; sinon `home`. Les écrans `pair` et `waiting` ne sont plus des étapes.
- **`ChooseScreen`** (`Setup.tsx`) : « Choisis ton compagnon », bouton « C'est lui ! » (plus de nom de partenaire). La fiche `NamePetSheet` s'ouvre ensuite d'elle-même sur l'accueil (déjà le cas sans nom).
- **Liaison** : le contenu de `PairScreen` devient une vue `invite` (passive, avec retour : `PageHead`), ouverte par la tuile « Inviter quelqu'un ». Une fois lié, retour à l'accueil.
- **Accueil** (`Home.tsx`) : seul → tuile « Inviter quelqu'un » (icône Lucide, pleine largeur, à la place des deux tuiles). Lié sans animal chez l'autre → tuiles Espionner et Duels désactivées avec « <prénom> choisit son animal… » (l'arène du duel a besoin des deux animaux). Lié avec animaux → inchangé. Les vues `spy` / `games` / `duel` ouvertes sans partenaire (déliaison pendant qu'on y est) ramènent à l'accueil.
- **Menu** (`SideMenu`, `ui.tsx`) : ligne « Se délier de <prénom> » si lié → fiche de confirmation (conséquences listées) → `leave_pair` → toast. L'autre redevient seul au prochain rafraîchissement.
- **Quiz** : sans `partner_pet`, pas de narguer (déjà le cas).
- **Textes** fr/es dans `i18n.ts`. Pas d'emoji ; couleurs par variables de `global.css`.

## Tests et vérification
- `node tools/sql_solo_test.mjs` + les tests SQL existants (social, urgences, push, rappels) toujours verts.
- Compte de test C, seul (`CAPY_TEST_C_EMAIL` dans `.env`, créé par `tools/test_accounts.mjs`) ; `tools/app_shot.py --as c` pour voir choix de l'animal, accueil seul, vue Inviter. Les comptes A et B restent liés : ne pas les délier (sauf pour un essai suivi d'une nouvelle liaison).
- Avant livraison : `npx tsc -b`, `npx oxlint src`, `npm test`, `node tools/check_lessons.mjs`, `npm run build`.
- Mise en ligne : coller `020_solo.sql` dans Supabase, puis pousser l'app aussitôt. Entre les deux, l'ancienne app reste utilisable par les comptes qui ont déjà un animal (tous les comptes réels aujourd'hui) ; seul l'ancien écran « choisir pour l'autre » donnerait l'animal à soi-même.

## Hors périmètre (plus tard)
Groupes jusqu'à 4 ; règle des mots doux entre personnes qui apprennent la même langue ; notification « X s'est délié » ; supprimer son compte, signaler / bloquer.
