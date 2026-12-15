# Mettre Capy en ligne et le partager (≈ 15 min)

## 1. Supabase : le capybara partagé
1. Sur https://supabase.com → **New project** (gratuit). Note le mot de passe de la base, même s'il ne servira pas ici.
2. **SQL Editor** → colle tout le contenu de `supabase/schema.sql` → **Run**.
3. **Authentication → Users → Add user → Create new user**. Crée 2 comptes, le tien et le sien (email + mot de passe), en cochant *Auto Confirm User*.
4. Retourne dans **SQL Editor** et exécute ceci, en remplaçant les emails et son prénom :
   ```sql
   insert into public.members (user_id, name, deck)
   select id, 'Glady', 'espagnol' from auth.users where email = 'TON_EMAIL';
   insert into public.members (user_id, name, deck)
   select id, 'SON_PRENOM', 'lingala' from auth.users where email = 'SON_EMAIL';
   ```
5. **Project Settings → API** : copie *Project URL* et la clé *anon public* dans `config.js`.
   ⚠️ Ne copie **jamais** la clé `service_role`.

Tant que `config.js` est vide, l'app marche quand même, mais en mode local (Capy vit seulement sur un téléphone).

## 2. GitHub Pages : l'adresse du site
1. Pousse ce dossier sur un dépôt GitHub. ⚠️ Avec un compte gratuit, il doit être **public** pour utiliser Pages : vos listes de mots seront donc visibles par tous. Ce n'est pas grave, et la clé anon est faite pour être publique.
2. Dans le dépôt : **Settings → Pages → Source : Deploy from a branch → main / root**.
3. L'adresse ressemble à `https://TON_PSEUDO.github.io/NOM_DU_DEPOT/`.

## 3. Sur vos iPhones
Ouvrir l'adresse dans **Safari** → bouton **Partager** → **Sur l'écran d'accueil**. Ensuite, se connecter avec son compte.
