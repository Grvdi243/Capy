# Mettre l'app en ligne

## Supabase (déjà fait ✅)
- Le schéma `supabase/schema.sql` est exécuté et la confirmation d'email est désactivée.
- ⚠️ Réexécuter `schema.sql` **efface toutes les données** (comptes de jeu, animaux).
- Duel : `supabase/migrations/003_duel.sql` est appliqué ✅ et « Allow public access » est désactivé dans **Realtime → Settings** ✅ (à garder ainsi, sinon n'importe qui peut rejoindre le canal du duel).
- Ménage : supprime les comptes `mbote.test…@gmail.com` dans **Authentication → Users**.

## GitHub Pages : l'adresse du site
1. Crée un dépôt sur GitHub (avec un compte gratuit, il doit être **public** pour Pages).
2. Pousse ce dossier dessus.
3. Dans le dépôt : **Settings → Pages → Source : Deploy from a branch → main / root**.
4. L'adresse ressemble à `https://TON_PSEUDO.github.io/NOM_DU_DEPOT/`.

## Sur vos iPhones
1. Ouvre l'adresse dans **Safari** → bouton **Partager** → **Sur l'écran d'accueil**.
2. Crée ton compte (prénom, langue, email, mot de passe).
3. Crée un code et envoie-le à l'autre, qui le saisit.
4. Choisissez l'animal l'un de l'autre 🎁
