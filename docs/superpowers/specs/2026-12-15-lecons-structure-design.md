# Leçons par structure de phrase : design

Date : 2026-12-15 · Statut : validé par Glady (phase 1)

## Objectif
Remplacer le quiz de mots isolés par un apprentissage utile : des phrases du quotidien
(principe 80/20), regroupées par **structure de grammaire**, pour comprendre comment une
phrase se construit et pouvoir réutiliser ce qu'on apprend. Sans redondance.
Vaut pour les deux langues : lingala (Christina, explications en espagnol) et espagnol
(Glady, explications en français).

## 1. Contenu : `js/lessons.js` (remplace `js/words.js`)
```js
export const COURSES = {
  lingala: {            // clé = profiles.learning
    flag: "🇨🇩",
    lessons: [
      {
        id: "lin-ser",          // identifiant stable : NE JAMAIS le renommer
        verified: false,        // lingala : visible seulement quand Glady a validé
        title: "Ser y estar: -zala",
        explain: "En lingala, la persona va pegada al verbo: na- = yo, o- = tú…",
        breakdown: [["Na", "yo"], ["zali", "estoy"], ["malamu", "bien"]],
        items: [
          { t: "Nazali malamu", tr: "Estoy bien", alt: ["Ngai nazali malamu"] },
          // …8 à 12 phrases
        ],
        drills: [               // transformations, posées en QCM
          { q: "En negativo: Nazali malamu", a: "Nazali malamu te" },
        ],
      },
    ],
  },
  espagnol: { flag: "🇪🇸", lessons: [ /* verified: true par défaut */ ] },
};
```
- Une seule langue d'explication par cours (celle de l'apprenant) : chaînes simples, pas d'objet `{fr, es}`.
- **Pas de redondance** : une phrase (`t`) n'apparaît que dans une leçon. Elle revient ensuite uniquement en révision.
- `alt` : autres réponses acceptées dans l'exercice d'étiquettes (pronom facultatif, etc.).

### Programme (ordre 80/20)
- **Lingala** : 1 saluer · 2 *-zala* + préfixes sujets (na/o/a/to/bo/ba) · 3 négation *te* ·
  puis : questions (*wapi, nini, nani, boni*) · *-linga* + *ko-*verbe · *-zala na* (avoir) ·
  *nazali ko-* (en train de) · possessifs *na ngai / na yo* · impératif · futur *nako-*.
- **Espagnol** : 1 saludos · 2 *estar* · 3 *ser* · puis : *no* · preguntas · *quiero* + infinitif ·
  *tengo* · *voy a* + infinitif · *me gusta* · *mi/tu* · impératif.
- **Phase 1 : les 3 premières leçons de chaque langue.** Les suivantes arrivent ensuite, par lots de 2 ou 3.

## 2. Écrans et exercices
- **Accueil** : le bouton de quiz devient « Continuer : <titre de la leçon en cours> ».
- **Carte de leçon** (avant les exercices) : explication + découpage coloré morceau par morceau.
- **Session = 10 exercices** : 7 de la leçon en cours et 3 de révision tirés des leçons déjà réussies
  (10 de la leçon s'il n'y a rien à réviser).
- Types d'exercices :
  1. **QCM** (l'existant) : sens de la phrase, dans un sens ou dans l'autre, avec des leurres du même type.
  2. **Étiquettes** : reconstruire la phrase en touchant des étiquettes (toucher = placer, retoucher = retirer).
     6 ou 7 étiquettes au maximum, dont 1 ou 2 pièges. On compare sans tenir compte des majuscules ni
     de la ponctuation, et on accepte `t` ou n'importe laquelle des réponses `alt`.
  3. **Transformation** (`drills`) : QCM « mets au négatif / à la forme tú… ».
- Les récompenses ne changent pas : `feed(bonnes réponses)` en fin de session.

## 3. Progression
- Une leçon est réussie à partir de **8/10**.
- La leçon en cours est **la première leçon visible qui n'est pas encore réussie** (calcul sur l'ensemble des ids
  réussis, pas sur un index). Ajouter une leçon plus tard ne reverrouille donc rien.
- Leçon visible = `verified: true`. Si aucune leçon n'est visible, un message
  « Lecciones en preparación » s'affiche.

## 4. Supabase
- **`supabase/migrations/002_lessons.sql`, purement additif** (à lancer une seule fois, sans DROP) :
  - table `lesson_progress(user_id → profiles, lesson_id text, best smallint, passed_at timestamptz, updated_at, PK (user_id, lesson_id))` ;
  - RLS activée sans policy + `REVOKE ALL` (même modèle que les autres tables) ;
  - `complete_lesson(p_lesson text, p_good int, p_total int) returns json` en `security definer` + `auth.uid()` :
    met à jour le meilleur score et fixe `passed_at` au premier passage à 8/10 ou plus ;
  - `get_progress() returns json` : renvoie la liste `{lesson_id, best, passed}` de l'utilisateur ;
  - exécution réservée à `authenticated`.
- Le même bloc est ajouté à `schema.sql` (installation neuve).
- `get_state()` ne change pas.
- Le score vient du client, donc il peut être trafiqué. C'est accepté (usage à deux, enjeu nul).
- Si l'appel échoue, un toast s'affiche et les récompenses `feed()` sont tout de même tentées.

## 5. Garde-fous
- **Relecture du lingala** : je présente chaque leçon à Glady dans le chat (explication, découpage, phrases).
  Il répond « ok » ou corrige, et je passe `verified: true`. Glady ne touche jamais au code.
- **Script de contrôle** `tools/check_lessons.mjs` (node), lancé à chaque modification du contenu :
  - ids uniques ;
  - phrases uniques entre toutes les leçons ;
  - le découpage, une fois recollé (sans espaces, tirets ni casse), correspond à l'une des phrases `items` de la leçon ;
  - chaque `drill.a` est différent de `drill.q` ;
  - 8 à 12 phrases par leçon.
- `CLAUDE.md` : rappeler que relancer `schema.sql` efface aussi la progression des leçons.

## Hors périmètre (plus tard)
Le message au partenaire (« Christina a débloqué la leçon 3 »), la voix, les leçons 4 et suivantes,
la répétition espacée fine (phrases ratées) et l'ajout de phrases depuis l'app.
