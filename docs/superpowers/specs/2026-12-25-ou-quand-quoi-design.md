# Capy tracking : où, quand et sur quel appareil

Demande de Glady (25/12/2026) : pour chacun, où et quand était la dernière connexion, sur quel appareil et quel modèle ; puis, en statistiques, dans quels pays et villes, à quels moments et sur quoi Capy sert le plus. « C'est très important. » Approche et maquette en mots approuvées par Glady (« go »).

## Ce qui est noté en plus, par visite (`app_visits.info`)
- `tz` : le fuseau de la visite. Sans lui, un voyage décalait les heures de toutes les visites passées.
- `telephone` : `iPhone`, `iPad`, `Android`, `ordinateur` (avant : un iPad récent, qui se dit Mac, passait pour un ordinateur).
- `ecran` : taille de l'écran, `393x852@3`, sur iPhone et iPad seulement. Apple ne dit pas le modèle : le tableau en tire un groupe (« iPhone 14 Pro, 15, 15 Pro ou 16 »). Garder la taille, pas le groupe : une liste corrigée vaut aussi pour les visites passées.
- `modele` : sur Android, le modèle donné par le navigateur (`userAgentData.getHighEntropyValues`), `SM-S921B`, `Pixel 8`. Absent sous Firefox.
- `lieu` : `{ pays: "BE", ville?: "Liège", rayon?: 20 }`, au début de la visite. **Jamais l'adresse IP**, ni latitude, ni opérateur.

## Approches pour la ville
1. **D'après la connexion (choisie par Glady)** : rien à faire pour la personne ; estimation, souvent fausse en 4G/5G.
2. GPS : précis, mais une demande d'autorisation qui inquiète. 3. Demander la ville : fiable, ne suit pas les voyages.

Qui fait la recherche : une Edge Function `lieu`, pas l'app. Le service extérieur ne reçoit alors que l'adresse IP, sans navigateur ni compte, et on peut en changer sans refaire l'app. Service : **GeoJS** (données MaxMind GeoLite, sans compte, donne `accuracy` en km). Écarté pour l'instant : MaxMind en direct (un compte et une clé à créer ; même données), à préférer avant l'ouverture au public.

Ville gardée seulement si `accuracy` ≤ 50 km ; sinon le pays seul. Écrite « vers Liège ».

## L'accord
- Le premier texte ne parlait ni du lieu ni du modèle. `profiles.usage_lieu` (null, true, false) note la réponse à celui d'aujourd'hui. À qui avait déjà dit oui, une seule question de plus ; **en attendant, ou s'il dit non, le reste continue comme avant**.
- Le **serveur** retire `lieu`, `ecran`, `modele` et `tz` d'une visite sans ce oui, et `claim_lieu()` refuse la recherche (et plus d'une toutes les 2 minutes par personne).
- Allumer « Aider Capy » au menu montre d'abord la fiche ; tout couper, puis redire oui depuis une vieille app : le lieu est redemandé.
- Fiche, menu et `confidentialite.html` le disent ; GeoJS y est nommé.
- `my_usage()` et `set_usage(boolean)` restent pour les apps pas à jour.

## Le tableau
- « Qui fait quoi » : sous le prénom, « Aujourd'hui à 14 h 10 », puis « iPhone 15 ou proche, vers Liège ». Aussi dans la page d'une personne et au pas à pas d'une visite.
- Un bloc « Où, quand et sur quoi » juste après « Qui fait quoi » : pays et villes, appareils ; à côté, la course du soleil, qui quitte « Plus de détails ». Comptés en visites. Une visite sans lieu ou d'avant ne compte pas, et le bloc dit combien sont connues.
- Heures : celles de la personne, comme partout.

## Règles nées de la critique (agent devils-advocate, 25/12/2026)
- Chaque nouvelle visite cherche son lieu, aussi quand l'app est restée ouverte en arrière-plan (`nouvelle` de `creerUsage`) ; une réponse arrivée après coup ne va jamais dans la visite suivante.
- La fonction passe l'adresse de la personne à GeoJS ; sans adresse, rien (sinon, on noterait la ville du serveur). Pas de pays de secours. Rien de journalisé.
- Chaque ligne du tableau dit aussi combien de personnes : une seule, très active, ne fait pas une tendance.
- GeoJS n'a pas de contrat de traitement des données : à remplacer avant l'ouverture au public (`WAY_TO_STORE.md`).

## Échec même si ça marche
Une ville fausse prise pour vraie ; un lieu noté sans accord ; l'app ralentie (la recherche ne bloque jamais rien).

## Tâches
1. `js/support.js` (pur) : `supportDe({ ua, plateforme, touches, largeur, hauteur, densite, modele })` → champs ; `nomSupport(info)` → `{ sorte, nom }`. Test `tests/support.test.mjs`.
2. `051_usage_lieu.sql` + `schema.sql` : colonne, `usage_accords()`, `reponds_lieu(p_ok)`, `claim_lieu()`, `save_visit` qui retire. Test `tools/sql_usage_test.mjs`.
3. Fonction `lieu` et sa règle pure `lieu.js`, testée (`tests/lieu.test.mjs`).
4. `src/lib/usage.ts`, `supabase.ts`, textes, page de confidentialité. Essai : `tools/usage_check.py`.
5. Tableau : `analyse.mjs`, `main.tsx`, `ou.tsx`, exemple. Essai : `essai.py`.
6. Mise en ligne, **avec l'accord de Glady** : 051, fonction `lieu`, app ; puis `usage:installer`.
