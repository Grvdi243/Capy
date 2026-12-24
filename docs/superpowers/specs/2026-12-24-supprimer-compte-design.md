# Supprimer son compte, et la page de confidentialité

Demande de Glady, 24/12/2026. Plan approuvé le même jour. Deux points bloquants de `WAY_TO_STORE.md` (étape 2).

## Pourquoi
Pouvoir publier Capy : le RGPD, Apple et Google demandent qu'on puisse effacer son compte dans l'app, et une page publique qui dit ce que l'app fait des données.

## Supprimer son compte
- Lien discret tout en bas du menu → fiche : ce qui sera perdu, puis le **mot de passe à retaper**.
- Effacement immédiat et définitif, sans délai ni corbeille. L'appareil oublie ce compte (session, leçon en cours, progression, modèles, notifications ; pas le thème ni le volume, ni un autre compte ou une autre app de la même adresse : `js/oubli.js`), retour à la connexion avec « Ton compte est supprimé ».
- Lié : l'autre garde animal, pièces, leçons et objets ; un duel en cours rend sa mise ; lettres, farces, cadeaux et duels disparaissent pour les deux (comme « se délier »).
- Un autre appareil encore ouvert sur ce compte : au prochain rafraîchissement, il se nettoie et revient à la connexion ; rouvert plus d'une heure après, il revient seulement à la connexion.

## Page de confidentialité
- Vraie page web, lisible sans compte ni JavaScript : `/Capy/confidentialite.html`, en français. Elle explique aussi comment supprimer son compte (Google veut une page web pour ça).
- Dans l'app, le même texte s'ouvre dans une fiche (une seule source) : menu, inscription (étape email), fiche d'accord du micro.
- Responsable : « Capy », sans le nom de Glady (sa demande, 25/12/2026) ; contact : l'adresse Gmail de Capy. 13 ans minimum (âge belge), annoncé, pas contrôlé.
- La fiche du micro dit maintenant qu'ElevenLabs conserve la voix.
- À relire par quelqu'un de compétent avant la sortie publique.

## Façons de faire
1. **Une fonction de la base (`delete_account`), choisie** : même modèle que tout le reste, une seule transaction. Vérifié sur la vraie base en lecture seule : `postgres` peut effacer dans `auth.users`, et toutes les tables suivent (`on delete cascade`).
2. Une Edge Function avec `auth.admin.deleteUser` : la voie de la doc Supabase, mais une pièce de plus à déployer, et le remboursement du duel se ferait hors de la transaction.
3. Désactiver le compte : refusé par Apple et Google.

Page : ouvrir la page web depuis l'app rechargerait Capy et ferait perdre l'inscription en cours, d'où la fiche.

## Hors sujet
Conditions d'utilisation, contrôle de l'âge, signaler / bloquer, revenir sur l'accord du micro depuis l'app, télécharger ses données (sur demande par email).
