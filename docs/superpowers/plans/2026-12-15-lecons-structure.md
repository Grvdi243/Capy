# Leçons par structure de phrase : plan d'implémentation (phase 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif** : remplacer le quiz de mots par des leçons organisées par structure de phrase (explication, découpage, QCM, étiquettes, transformations), avec la progression stockée dans Supabase.

**Architecture** :
- Le contenu est dans `js/lessons.js`, en données pures.
- La logique est dans `js/course.js`, en fonctions pures testées avec `node --test`, sans dépendance externe.
- L'interface est dans `app.js` et `index.html`.
- La progression passe par deux RPC ajoutées par une migration additive.
- Les récompenses restent `feed()`, sans changement.

**Stack** : JS vanilla avec modules ES, `node:test` (Node 24, intégré), Supabase (PL/pgSQL).

**Spec** : `docs/superpowers/specs/2026-12-15-lecons-structure-design.md`.
Précision par rapport à la spec : les `drills` ont un champ `wrong` (2 ou 3 mauvaises réponses écrites à la main). C'est plus pédagogique que des leurres tirés au hasard, par exemple « Soy cansado » face à « Estoy cansado ».

## Fichiers
- Créer : `js/course.js` (logique), `tests/course.test.mjs`, `js/lessons.js` (contenu), `tools/check_lessons.mjs`, `supabase/migrations/002_lessons.sql`.
- Modifier :
  - `js/store.js` : 2 wrappers ;
  - `js/app.js` : accueil, écran leçon, session, fin ;
  - `index.html` : écran `lesson`, zone étiquettes, styles ;
  - `supabase/schema.sql` : bloc leçons et nettoyage ;
  - `CLAUDE.md` et `FUTUR_FEATURES.md`.
- Supprimer : `js/words.js`, une fois que `app.js` ne l'importe plus.

---

### Tâche 1 : logique pure `js/course.js` (TDD)

**Fichiers** : créer `tests/course.test.mjs` et `js/course.js`.

- [ ] **Étape 1 : écrire les tests**

```js
// tests/course.test.mjs : lancer avec `node --test tests/`
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, tileWords, currentLesson, isCorrectTiles, makeTiles, buildSession, SESSION_SIZE, REVIEW_COUNT, MAX_TILES } from "../js/course.js";

const rng = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const item = (t, tr, alt) => ({ t, tr, ...(alt ? { alt } : {}) });
const mk = (id, verified, n = 10) => ({
  id, verified, title: id, explain: "", breakdown: [],
  items: Array.from({ length: n }, (_, i) => item(`${id} mot${i} fin`, `${id} trad${i}`)),
  drills: [{ q: `${id} q`, a: `${id} a`, wrong: [`${id} w1`, `${id} w2`] }],
});
const course = { lessons: [mk("a", true), mk("b", true), mk("c", false), mk("d", true)] };

test("normalize enlève casse, ponctuation et espaces superflus", () => {
  assert.equal(normalize("  ¿Qué  TAL? "), "qué tal");
  assert.equal(normalize("¡Hola!"), "hola");
});

test("tileWords garde la casse mais retire la ponctuation", () => {
  assert.deepEqual(tileWords("¿Dónde estás?"), ["Dónde", "estás"]);
});

test("currentLesson : première leçon visible non réussie, ignore les non vérifiées", () => {
  assert.equal(currentLesson(course, new Set()).id, "a");
  assert.equal(currentLesson(course, new Set(["a"])).id, "b");
  assert.equal(currentLesson(course, new Set(["a", "b"])).id, "d"); // c non vérifiée
  assert.equal(currentLesson(course, new Set(["a", "b", "d"])).id, "d"); // tout réussi : dernière
  assert.equal(currentLesson({ lessons: [mk("x", false)] }, new Set()), null);
});

test("isCorrectTiles accepte la phrase, ses variantes, sans casse ni ponctuation", () => {
  const it = item("Quiero comer", "Je veux manger", ["Yo quiero comer"]);
  assert.ok(isCorrectTiles("quiero comer", it));
  assert.ok(isCorrectTiles("Yo quiero comer", it));
  assert.ok(!isCorrectTiles("comer quiero", it));
});

test("makeTiles : tous les mots, leurres hors réponses acceptées, au plus MAX_TILES", () => {
  const it = item("Quiero comer", "Je veux manger", ["Yo quiero comer"]);
  const others = [it, item("Yo tengo hambre", "J'ai faim"), item("Quiero agua", "Je veux de l'eau")];
  for (let s = 1; s < 30; s++) {
    const tiles = makeTiles(it, others, rng(s));
    assert.ok(tiles.includes("Quiero") && tiles.includes("comer"));
    assert.ok(!tiles.map(normalize).includes("yo"), "« yo » rendrait une variante correcte");
    assert.ok(tiles.length <= MAX_TILES);
  }
});

test("buildSession : 10 exercices, dont 3 révisions si des leçons sont réussies", () => {
  const passed = new Set(["a"]);
  const ex = buildSession(course, course.lessons[1], passed, rng(3));
  assert.equal(ex.length, SESSION_SIZE);
  const fromA = ex.filter(e => e.prompt.startsWith("a ")); // les leurres peuvent venir de « a », pas la question
  assert.equal(fromA.length, REVIEW_COUNT);
});

test("buildSession sans révision : tout vient de la leçon", () => {
  const ex = buildSession(course, course.lessons[0], new Set(), rng(5));
  assert.equal(ex.length, SESSION_SIZE);
  for (const e of ex) assert.ok(JSON.stringify(e).includes('"a '), JSON.stringify(e));
});

test("QCM et drills : la réponse fait partie de choix uniques", () => {
  for (const e of buildSession(course, course.lessons[0], new Set(), rng(7))) {
    if (e.kind === "tiles") continue;
    assert.ok(e.choices.includes(e.answer));
    assert.equal(new Set(e.choices).size, e.choices.length);
  }
});
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `node --test tests/`. Résultat attendu : FAIL, avec « Cannot find module … js/course.js ».

- [ ] **Étape 3 : implémenter `js/course.js`**

```js
// ============================================================
//  Logique des leçons, sans DOM ni réseau (testée par node --test).
// ============================================================
export const PASS_SCORE = 8;     // sur 10 : leçon réussie
export const SESSION_SIZE = 10;
export const REVIEW_COUNT = 3;   // phrases des leçons déjà réussies par session
export const MAX_TILES = 7;

const PUNCT = /[¿?¡!.,;:]/g;
export const normalize = s => s.toLowerCase().replace(PUNCT, "").replace(/\s+/g, " ").trim();
export const tileWords = s => s.replace(PUNCT, "").split(/\s+/).filter(Boolean);
const isPhrase = s => s.trim().includes(" ");

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const visibleLessons = course => course.lessons.filter(l => l.verified);

// Première leçon visible pas encore réussie (sur l'ensemble des ids, pas un index :
// ajouter une leçon plus tard ne reverrouille rien). Tout réussi : la dernière.
export function currentLesson(course, passed) {
  const v = visibleLessons(course);
  return v.find(l => !passed.has(l.id)) || v[v.length - 1] || null;
}

export function isCorrectTiles(built, item) {
  const b = normalize(built);
  return [item.t, ...(item.alt || [])].some(x => normalize(x) === b);
}

// Étiquettes : les mots de la phrase + 1 ou 2 leurres pris dans la leçon,
// jamais un mot qui rendrait une variante acceptée (ex. « yo »).
export function makeTiles(item, lessonItems, rnd = Math.random) {
  const words = tileWords(item.t);
  const forbidden = new Set([item.t, ...(item.alt || [])].flatMap(s => normalize(s).split(" ")));
  const candidates = [...new Set(lessonItems.filter(i => i !== item).flatMap(i => tileWords(i.t)))]
    .filter(w => !forbidden.has(normalize(w)));
  const room = Math.max(0, Math.min(2, MAX_TILES - words.length));
  return shuffle([...words, ...shuffle(candidates, rnd).slice(0, room)], rnd);
}

const canTile = it => { const n = tileWords(it.t).length; return n >= 2 && n <= MAX_TILES - 1; };

function qcm(item, pool, rnd) {
  const reverse = rnd() < 0.5;            // une fois sur deux : « comment on dit… »
  const side = reverse ? "t" : "tr";
  const answer = item[side];
  const others = [...new Set(shuffle(pool.map(i => i[side]), rnd))].filter(x => x !== answer);
  const same = others.filter(x => isPhrase(x) === isPhrase(answer)); // leurres du même type
  const picked = [...new Set([...same, ...others])].slice(0, 3);
  return { kind: "qcm", reverse, prompt: reverse ? item.tr : item.t, answer, choices: shuffle([answer, ...picked], rnd) };
}
const tiles = (item, lessonItems, rnd) => ({ kind: "tiles", prompt: item.tr, item, tiles: makeTiles(item, lessonItems, rnd) });
const drill = (d, rnd) => ({ kind: "drill", prompt: d.q, answer: d.a, choices: shuffle([d.a, ...d.wrong], rnd) });

export function buildSession(course, lesson, passed, rnd = Math.random) {
  const done = visibleLessons(course).filter(l => passed.has(l.id) && l.id !== lesson.id);
  const reviews = shuffle(done.flatMap(l => l.items.map(it => ({ it, l }))), rnd).slice(0, REVIEW_COUNT);
  const drills = shuffle(lesson.drills || [], rnd).slice(0, 2);
  const items = shuffle(lesson.items, rnd).slice(0, SESSION_SIZE - reviews.length - drills.length);
  const pool = [...lesson.items, ...done.flatMap(l => l.items)];
  return shuffle([
    ...items.map((it, i) => (i % 2 && canTile(it) ? tiles(it, lesson.items, rnd) : qcm(it, pool, rnd))),
    ...drills.map(d => drill(d, rnd)),
    ...reviews.map(({ it, l }) => (canTile(it) && rnd() < 0.5 ? tiles(it, l.items, rnd) : qcm(it, pool, rnd))),
  ], rnd);
}
```

- [ ] **Étape 4 : vérifier que les tests passent**

Lancer : `node --test tests/`. Résultat attendu : tous les tests sont PASS.

- [ ] **Étape 5 : commit** : `git add js/course.js tests/course.test.mjs` puis `git commit -m "Leçons : logique pure (session, étiquettes, progression) + tests"`

---

### Tâche 2 : contenu `js/lessons.js` + script de contrôle

**Fichiers** : créer `js/lessons.js` et `tools/check_lessons.mjs`.

- [ ] **Étape 1 : écrire `tools/check_lessons.mjs`**

```js
// Contrôle des leçons : `node tools/check_lessons.mjs` (code de sortie 1 si erreur)
import { COURSES } from "../js/lessons.js";
import { normalize } from "../js/course.js";

const errors = [];
const ids = new Set();
for (const [key, course] of Object.entries(COURSES)) {
  const seen = new Map();
  for (const l of course.lessons) {
    const where = `${key}/${l.id}`;
    if (ids.has(l.id)) errors.push(`${where} : id en double`);
    ids.add(l.id);
    if (!/^[a-z]{2,3}-[a-z0-9-]+$/.test(l.id)) errors.push(`${where} : id invalide`);
    if (l.items.length < 8 || l.items.length > 12) errors.push(`${where} : ${l.items.length} phrases (8 à 12 attendues)`);
    for (const it of l.items) {
      const k = normalize(it.t);
      if (seen.has(k)) errors.push(`${where} : « ${it.t} » déjà dans ${seen.get(k)}`);
      seen.set(k, l.id);
    }
    const glued = s => normalize(s).replace(/[\s-]/g, "");
    const bd = glued(l.breakdown.map(p => p[0]).join(""));
    if (!l.items.some(it => glued(it.t) === bd)) errors.push(`${where} : le découpage ne correspond à aucune phrase`);
    for (const d of l.drills || []) {
      if (d.a === d.q) errors.push(`${where} : drill identique à sa question`);
      if (!d.wrong || d.wrong.length < 2 || d.wrong.includes(d.a)) errors.push(`${where} : drill « ${d.q} » : mauvais choix incorrects`);
    }
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK : ${ids.size} leçons vérifiées`);
```

- [ ] **Étape 2 : lancer le script pour vérifier l'échec**

Lancer : `node tools/check_lessons.mjs`. Résultat attendu : erreur « Cannot find module … lessons.js ».

- [ ] **Étape 3 : écrire `js/lessons.js`**

Les leçons de lingala ont `verified: false` jusqu'à la relecture de Glady (tâche 6).

```js
// ============================================================
//  LES LEÇONS : une leçon = une structure de phrase.
//  Règles : une phrase n'apparaît que dans UNE leçon ; ne jamais renommer un id ;
//  lingala : verified: true seulement après relecture de Glady.
//  Après toute modification : node tools/check_lessons.mjs
// ============================================================
export const COURSES = {
  // Christina apprend le lingala : explications en espagnol
  lingala: {
    flag: "🇨🇩",
    lessons: [
      {
        id: "lin-saludos", verified: false,
        title: "Saludar",
        explain: "Mbote sirve a cualquier hora. Para pedir noticias se dice Sango nini? (¿qué hay de nuevo?). Na yo significa «a ti».",
        breakdown: [["Mbote", "hola"], ["na", "a"], ["yo", "ti"]],
        items: [
          { t: "Mbote", tr: "Hola" },
          { t: "Mbote na yo", tr: "Hola a ti" },
          { t: "Sango nini ?", tr: "¿Qué hay de nuevo?" },
          { t: "Sango te", tr: "Nada nuevo" },
          { t: "Ndenge nini ?", tr: "¿Qué tal?" },
          { t: "Malamu", tr: "Bien" },
          { t: "Ngai malamu, bongo yo ?", tr: "Yo bien, ¿y tú?" },
          { t: "Olalaki malamu ?", tr: "¿Dormiste bien?" },
          { t: "Matondi mingi", tr: "Muchas gracias" },
          { t: "Limbisa ngai", tr: "Perdón" },
          { t: "Tikala malamu", tr: "Adiós (al que se queda)" },
          { t: "Kende malamu", tr: "Adiós (al que se va)" },
        ],
        drills: [
          { q: "Responde: Sango nini ?", a: "Sango te", wrong: ["Mbote na yo", "Kende malamu"] },
          { q: "Responde: Ndenge nini ?", a: "Malamu", wrong: ["Limbisa ngai", "Tikala malamu"] },
        ],
      },
      {
        id: "lin-zala", verified: false,
        title: "Estar / ser: -zala",
        explain: "La persona va pegada al verbo: na- (yo), o- (tú), a- (él/ella), to- (nosotros), bo- (vosotros), ba- (ellos), e- (una cosa). Nazali = estoy / soy.",
        breakdown: [["Na", "yo"], ["zali", "estoy"], ["malamu", "bien"]],
        items: [
          { t: "Nazali malamu", tr: "Estoy bien", alt: ["Ngai nazali malamu"] },
          { t: "Ozali malamu ?", tr: "¿Estás bien?" },
          { t: "Azali malamu", tr: "Él / ella está bien" },
          { t: "Tozali malamu", tr: "Estamos bien" },
          { t: "Nazali awa", tr: "Estoy aquí" },
          { t: "Ozali wapi ?", tr: "¿Dónde estás?" },
          { t: "Bazali awa", tr: "Están aquí" },
          { t: "Azali na ndako", tr: "Está en casa" },
          { t: "Ozali kitoko", tr: "Eres guapo / guapa" },
          { t: "Ezali elengi", tr: "Está rico" },
        ],
        drills: [
          { q: "Para «tú»: Nazali awa", a: "Ozali awa", wrong: ["Azali awa", "Tozali awa"] },
          { q: "Para «nosotros»: Nazali malamu", a: "Tozali malamu", wrong: ["Bazali malamu", "Ozali malamu"] },
          { q: "Para «ellos»: Azali awa", a: "Bazali awa", wrong: ["Bozali awa", "Nazali awa"] },
        ],
      },
      {
        id: "lin-te", verified: false,
        title: "Decir que no: te",
        explain: "Para negar, se añade te al final de la frase. Nada más cambia: Nayebi (lo sé) → Nayebi te (no lo sé).",
        breakdown: [["Na", "yo"], ["yebi", "sé"], ["te", "no"]],
        items: [
          { t: "Nayebi", tr: "Lo sé" },
          { t: "Nayebi te", tr: "No lo sé" },
          { t: "Nayoki", tr: "Entiendo" },
          { t: "Nayoki te", tr: "No entiendo" },
          { t: "Nazali malamu te", tr: "No estoy bien" },
          { t: "Ezali malamu te", tr: "No está bien" },
          { t: "Azali awa te", tr: "No está aquí" },
          { t: "Ee", tr: "Sí" },
          { t: "Te", tr: "No" },
          { t: "Te, matondi", tr: "No, gracias" },
        ],
        drills: [
          { q: "En negativo: Nayoki", a: "Nayoki te", wrong: ["Te nayoki", "Nayoki mingi"] },
          { q: "En negativo: Ozali awa", a: "Ozali awa te", wrong: ["Te ozali awa", "Ozali te awa"] },
        ],
      },
    ],
  },

  // Glady apprend l'espagnol : explications en français
  espagnol: {
    flag: "🇪🇸",
    lessons: [
      {
        id: "es-saludos", verified: true,
        title: "Saluer",
        explain: "La salutation dépend du moment : buenos días (matin), buenas tardes (après-midi), buenas noches (soir). ¿Qué tal? est la façon la plus courante de demander si ça va.",
        breakdown: [["Buenos", "bons"], ["días", "jours"]],
        items: [
          { t: "Hola", tr: "Salut" },
          { t: "Buenos días", tr: "Bonjour (le matin)" },
          { t: "Buenas tardes", tr: "Bonjour (l'après-midi)" },
          { t: "Buenas noches", tr: "Bonsoir / Bonne nuit" },
          { t: "¿Qué tal?", tr: "Ça va ?" },
          { t: "Muy bien, ¿y tú?", tr: "Très bien, et toi ?" },
          { t: "Gracias", tr: "Merci" },
          { t: "De nada", tr: "De rien" },
          { t: "Perdón", tr: "Pardon" },
          { t: "Hasta luego", tr: "À plus tard" },
          { t: "Hasta mañana", tr: "À demain" },
        ],
        drills: [
          { q: "Réponds : ¿Qué tal?", a: "Muy bien, ¿y tú?", wrong: ["De nada", "Hasta luego"] },
          { q: "Réponds : Gracias", a: "De nada", wrong: ["Perdón", "Buenas tardes"] },
        ],
      },
      {
        id: "es-estar", verified: true,
        title: "Être (état, lieu) : estar",
        explain: "Estar sert pour un état qui peut changer (fatigué, content, malade) et pour dire où l'on est. Estoy, estás, está, estamos, estáis, están. Le « je » (yo) est souvent omis : la terminaison suffit.",
        breakdown: [["Estoy", "je suis"], ["cansado", "fatigué"]],
        items: [
          { t: "Estoy bien", tr: "Je vais bien", alt: ["Yo estoy bien"] },
          { t: "Estoy cansado", tr: "Je suis fatigué", alt: ["Yo estoy cansado"] },
          { t: "¿Cómo estás?", tr: "Comment vas-tu ?" },
          { t: "Estoy en casa", tr: "Je suis à la maison", alt: ["Yo estoy en casa"] },
          { t: "¿Dónde estás?", tr: "Où es-tu ?" },
          { t: "Está aquí", tr: "Il / elle est ici" },
          { t: "Estamos juntos", tr: "Nous sommes ensemble" },
          { t: "Estoy contento", tr: "Je suis content", alt: ["Yo estoy contento"] },
          { t: "Estoy un poco enfermo", tr: "Je suis un peu malade" },
          { t: "La comida está rica", tr: "Le repas est délicieux" },
        ],
        drills: [
          { q: "Avec « tú » : Estoy bien", a: "Estás bien", wrong: ["Está bien", "Estamos bien"] },
          { q: "Avec « nosotros » : Estoy en casa", a: "Estamos en casa", wrong: ["Están en casa", "Estás en casa"] },
        ],
      },
      {
        id: "es-ser", verified: true,
        title: "Être (identité) : ser",
        explain: "Ser sert pour ce qui te définit : nom, origine, caractère, l'heure. Soy, eres, es, somos, sois, son. Astuce : ce qui peut changer d'ici demain → estar ; ce qui te définit → ser.",
        breakdown: [["Eres", "tu es"], ["muy", "très"], ["guapa", "belle"]],
        items: [
          { t: "Soy Glady", tr: "Je suis Glady", alt: ["Yo soy Glady"] },
          { t: "Eres muy guapa", tr: "Tu es très belle" },
          { t: "Eres muy amable", tr: "Tu es très gentille" },
          { t: "Es mi novia", tr: "C'est ma copine" },
          { t: "¿De dónde eres?", tr: "D'où viens-tu ?" },
          { t: "Somos una pareja", tr: "Nous sommes un couple" },
          { t: "Es muy fácil", tr: "C'est très facile" },
          { t: "Es difícil", tr: "C'est difficile" },
          { t: "Es tarde", tr: "Il est tard" },
          { t: "¿Quién es?", tr: "Qui est-ce ?" },
        ],
        drills: [
          { q: "Je suis fatigué :", a: "Estoy cansado", wrong: ["Soy cansado", "Es cansado"] },
          { q: "Tu es très belle :", a: "Eres muy guapa", wrong: ["Es muy guapa", "Soy muy guapa"] },
          { q: "Je suis à la maison :", a: "Estoy en casa", wrong: ["Soy en casa", "Somos en casa"] },
        ],
      },
    ],
  },
};
```

- [ ] **Étape 4 : lancer le contrôle**

Lancer : `node tools/check_lessons.mjs`. Résultat attendu : `OK : 6 leçons vérifiées`.

- [ ] **Étape 5 : commit** : `git add js/lessons.js tools/check_lessons.mjs` puis `git commit -m "Leçons : contenu phase 1 (3 lingala à relire, 3 espagnol) + script de contrôle"`

---

### Tâche 3 : Supabase (migration additive + `schema.sql` + `store.js`)

**Fichiers** : créer `supabase/migrations/002_lessons.sql` ; modifier `supabase/schema.sql` et `js/store.js:44-52`.

- [ ] **Étape 1 : écrire `supabase/migrations/002_lessons.sql`**

```sql
-- ============================================================
--  Migration 002 : progression des leçons. ADDITIVE (aucun DROP de données) :
--  à lancer UNE fois dans Supabase → SQL Editor, sur la base existante.
-- ============================================================
create table if not exists public.lesson_progress (
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  lesson_id  text not null check (lesson_id ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$'),
  best       smallint not null default 0 check (best between 0 and 10),
  passed_at  timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
alter table public.lesson_progress enable row level security;
revoke all on public.lesson_progress from anon, authenticated;

create or replace function public.get_progress() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('lesson_id', lesson_id, 'best', best, 'passed', passed_at is not null)), '[]'::json)
    from public.lesson_progress where user_id = auth.uid();
$$;

create or replace function public.complete_lesson(p_lesson text, p_good int, p_total int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  n int := greatest(1, least(coalesce(p_total, 10), 20));
  g int := greatest(0, least(coalesce(p_good, 0), n));
  score smallint := round(10.0 * g / n);
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'pas de profil'; end if;
  insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at)
  values (auth.uid(), p_lesson, score, case when score >= 8 then now() end)
  on conflict (user_id, lesson_id) do update
    set best = greatest(lp.best, excluded.best),
        passed_at = coalesce(lp.passed_at, excluded.passed_at),
        updated_at = now();
  return public.get_progress();
end $$;

revoke all on function public.get_progress(), public.complete_lesson(text, int, int) from public, anon;
grant execute on function public.get_progress(), public.complete_lesson(text, int, int) to authenticated;
```

- [ ] **Étape 2 : `schema.sql`**
  - Ajouter `public.get_progress(), public.complete_lesson(text, int, int)` à la ligne `drop function if exists …`.
  - Ajouter `public.lesson_progress` en tête de la ligne `drop table if exists …`.
  - Coller le contenu de la migration (sans son en-tête) juste avant le bloc « Droits d'exécution ».
  - Ajouter dans l'en-tête : `--  Les leçons : voir aussi supabase/migrations/002_lessons.sql (base existante).`

- [ ] **Étape 3 : `js/store.js`** : dans `api`, ajouter :

```js
  progress: () => rpc("get_progress"),
  completeLesson: (lesson, good, total) => rpc("complete_lesson", { p_lesson: lesson, p_good: good, p_total: total }),
```

- [ ] **Étape 4 : appliquer la migration** : Glady colle `002_lessons.sql` dans Supabase → SQL Editor → Run. Ensuite, vérifier avec Playwright : un compte de test appelle `complete_lesson('es-saludos', 9, 10)` puis `get_progress()`. Résultat attendu : `[{lesson_id:"es-saludos", best:9, passed:true}]`.

- [ ] **Étape 5 : commit** : `git add supabase js/store.js` puis `git commit -m "Leçons : table lesson_progress + RPC get_progress/complete_lesson (migration additive)"`

---

### Tâche 4 : interface (écran leçon, session, étiquettes, fin)

**Fichiers** : modifier `index.html` (styles, écran `lesson`, zone `q-tiles`) et `js/app.js` (import, textes, accueil, quiz, fin) ; supprimer `js/words.js`.

- [ ] **Étape 1 : `index.html`**
  - Après la section `home`, ajouter :

```html
  <!-- LEÇON (explication avant les exercices) -->
  <section id="lesson" class="screen">
    <div class="hud"><span id="l-step"></span><button class="pill" id="l-quit">✕</button></div>
    <h2 id="l-title"></h2>
    <div id="l-breakdown"></div>
    <p id="l-explain"></p>
    <div class="spacer"></div>
    <button class="primary" id="l-start"></button>
  </section>
```

  - Dans `#quiz`, après `<div id="q-choices"></div>` :

```html
    <div id="q-tiles" hidden>
      <div id="q-built"></div>
      <div id="q-pool"></div>
      <button class="primary" id="q-check"></button>
    </div>
```

  - Dans `#end`, après `#e-fed` : `<p id="e-lesson" class="center"></p>`
  - Styles, à ajouter avant `</style>` :

```css
    #l-breakdown { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 8px; }
    .part { background: var(--card); border-radius: 14px; padding: 10px 12px; text-align: center; }
    .part b { display: block; font-size: 1.4rem; color: var(--yellow); }
    .part small { color: var(--muted); }
    #l-explain { font-size: 1.05rem; line-height: 1.5; }
    #q-tiles { display: grid; gap: 14px; }
    #q-built { min-height: 64px; border-bottom: 2px dashed #ffffff33; display: flex; flex-wrap: wrap; gap: 8px; align-content: flex-start; padding-bottom: 8px; }
    #q-pool { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
    .tile { background: var(--card); border: 2px solid #ffffff22; padding: 10px 14px; font-size: 1.05rem; border-radius: 12px; }
    .tile.used { visibility: hidden; }
    #q-built.good .tile { background: var(--green); color: #00210f; }
    #q-built.bad .tile { background: var(--red); }
    #q-solution { text-align: center; color: var(--green); font-weight: 800; min-height: 1.4rem; margin: 0; }
```

  - Dans `#q-tiles`, avant `#q-check` : `<p id="q-solution"></p>`

- [ ] **Étape 2 : `js/app.js`, imports et textes**
  - Remplacer `import { DECKS } from "./words.js";` par :

```js
import { COURSES } from "./lessons.js";
import { buildSession, currentLesson, visibleLessons, isCorrectTiles, shuffle, PASS_SCORE } from "./course.js";
```

  - Supprimer `MAX_QUESTIONS` ainsi que la fonction `shuffle` locale du bloc Quiz (elle vient maintenant de `course.js`).
  - Dans `T.fr`, remplacer `words: n => \`${n} mots\`,` par :

```js
    continueLesson: title => `▶ ${title}`,
    lessonOf: (i, n) => `Leçon ${i} / ${n}`,
    noLessons: "Leçons en préparation… 🛠️",
    start: "C'est parti !", check: "Vérifier", build: "Construis la phrase :", transform: "✏️ Transforme",
    passed: next => (next ? `🎉 Leçon réussie ! Prochaine : ${next}` : "🎉 Leçon réussie !"),
    retry: `Encore un essai : ${PASS_SCORE}/10 pour passer à la suite 💪`,
```

  - Dans `T.es`, remplacer `words: n => \`${n} palabras\`,` par :

```js
    continueLesson: title => `▶ ${title}`,
    lessonOf: (i, n) => `Lección ${i} / ${n}`,
    noLessons: "Lecciones en preparación… 🛠️",
    start: "¡Vamos!", check: "Comprobar", build: "Construye la frase:", transform: "✏️ Transforma",
    passed: next => (next ? `🎉 ¡Lección superada! Siguiente: ${next}` : "🎉 ¡Lección superada!"),
    retry: `Otro intento: ${PASS_SCORE}/10 para pasar a la siguiente 💪`,
```

- [ ] **Étape 3 : `js/app.js`, progression et accueil**
  - Près de `let state = null;`, ajouter :

```js
let passed = new Set(); // ids des leçons réussies (serveur)
const setProgress = list => { passed = new Set(list.filter(p => p.passed).map(p => p.lesson_id)); };
async function loadProgress() {
  try { setProgress(await api.progress()); } catch (e) { fail(e); }
}
```

  - Dans `boot()`, remplacer `await refresh();` par `await loadProgress(); await refresh();`
  - Dans `renderHome`, remplacer les 3 lignes du bloc « Le quiz » par :

```js
  // Les leçons : uniquement la langue qu'on apprend
  const course = COURSES[s.me.learning];
  const lesson = currentLesson(course, passed);
  const vis = visibleLessons(course);
  $("deck-btn").disabled = !lesson;
  setText("deck-title", lesson ? `${course.flag} ${L.continueLesson(lesson.title)}` : `${course.flag} ${L.noLessons}`);
  setText("deck-count", lesson ? L.lessonOf(vis.indexOf(lesson) + 1, vis.length) : "");
```

  - Remplacer `$("deck-btn").onclick = …` par :

```js
$("deck-btn").onclick = () => openLesson(state.me.learning);
```

- [ ] **Étape 4 : `js/app.js`, écran leçon + session**. Remplacer le bloc `let quiz = null; function startQuiz… function nextQuestion…` (jusqu'avant `function answerQuestion`) par :

```js
let quiz = null;

function openLesson(courseKey) {
  const L = t();
  const course = COURSES[courseKey];
  const lesson = currentLesson(course, passed);
  if (!lesson) return;
  const vis = visibleLessons(course);
  setText("l-step", L.lessonOf(vis.indexOf(lesson) + 1, vis.length));
  setText("l-title", lesson.title);
  setText("l-explain", lesson.explain);
  const bd = $("l-breakdown");
  bd.replaceChildren();
  for (const [word, gloss] of lesson.breakdown) {
    const d = document.createElement("div");
    d.className = "part";
    const b = document.createElement("b"); b.textContent = word;
    const sm = document.createElement("small"); sm.textContent = gloss;
    d.append(b, sm);
    bd.appendChild(d);
  }
  setText("l-start", L.start);
  $("l-start").onclick = () => startQuiz(course, lesson);
  show("lesson");
}
$("l-quit").onclick = () => { show("home"); if (state) route(state); };

function startQuiz(course, lesson) {
  quiz = { course, lesson, questions: buildSession(course, lesson, passed), i: 0, good: 0, streak: 0, locked: false };
  show("quiz");
  nextQuestion();
}

function nextQuestion() {
  const q = quiz;
  const L = t();
  if (q.i >= q.questions.length) return endQuiz();
  const ex = q.questions[q.i];

  setText("q-count", L.question(q.i + 1, q.questions.length));
  $("q-bar").style.width = `${(q.i / q.questions.length) * 100}%`;
  setText("q-label", ex.kind === "tiles" ? L.build : ex.kind === "drill" ? L.transform : ex.reverse ? L.howSay : L.whatMeans);
  setText("q-prompt", ex.prompt);
  setText("q-streak", q.streak >= 2 ? L.streak(q.streak) : "");

  const box = $("q-choices");
  box.replaceChildren();
  $("q-tiles").hidden = ex.kind !== "tiles";
  box.hidden = ex.kind === "tiles";
  if (ex.kind === "tiles") renderTiles(ex);
  else {
    for (const c of ex.choices) {
      const b = document.createElement("button");
      b.className = "choice";
      b.textContent = c;
      b.onclick = () => answerQuestion(b, c === ex.answer, ex.answer);
      box.appendChild(b);
    }
  }
  q.locked = false;
}

// Étiquettes : toucher = placer, retoucher (dans la phrase) = retirer
function renderTiles(ex) {
  const built = $("q-built"), pool = $("q-pool");
  built.replaceChildren(); pool.replaceChildren();
  built.classList.remove("good", "bad");
  setText("q-solution", "");
  setText("q-check", t().check);
  for (const w of ex.tiles) {
    const src = document.createElement("button");
    src.className = "tile";
    src.textContent = w;
    src.onclick = () => {
      if (quiz.locked || src.classList.contains("used")) return;
      src.classList.add("used");
      const placed = document.createElement("button");
      placed.className = "tile";
      placed.textContent = w;
      placed.onclick = () => { if (quiz.locked) return; placed.remove(); src.classList.remove("used"); };
      built.appendChild(placed);
    };
    pool.appendChild(src);
  }
  $("q-check").onclick = () => {
    if (quiz.locked) return;
    const sentence = [...built.children].map(b => b.textContent).join(" ");
    const ok = isCorrectTiles(sentence, ex.item);
    built.classList.add(ok ? "good" : "bad");
    if (!ok) setText("q-solution", ex.item.t);
    answerQuestion(null, ok, ex.item.t);
  };
}
```

- [ ] **Étape 5 : `answerQuestion` accepte `btn = null`** (cas des étiquettes). Dans `answerQuestion`, entourer chaque `btn.classList.add(...)` de `if (btn)`. Allonger le délai après une erreur sur les étiquettes, pour laisser lire la solution : `setTimeout(nextQuestion, ok ? 600 : 1500)` devient `setTimeout(nextQuestion, ok ? 600 : btn ? 1500 : 2500)`.

- [ ] **Étape 6 : fin de session**. Remplacer `endQuiz` par :

```js
async function endQuiz() {
  const L = t();
  const { course, lesson, good, questions } = quiz;
  setText("e-score", L.correct(good, questions.length));
  setText("e-fed", L.fed(good));
  setText("e-lesson", "");
  setText("e-back", L.back);
  show("end");
  try {
    setProgress(await api.completeLesson(lesson.id, good, questions.length));
    const next = currentLesson(course, passed);
    setText("e-lesson", passed.has(lesson.id) ? L.passed(next && next.id !== lesson.id ? next.title : null) : L.retry);
  } catch (e) { fail(e); }
  try { route(await api.feed(good)); } catch (e) { fail(e); }
}
```

- [ ] **Étape 7 : `route()`**. Ajouter `"lesson"` aux écrans qu'on n'interrompt pas, ligne `if (["quiz", "end"].includes(current))` → `["quiz", "end", "lesson"]`, et dans le `setInterval` → `["quiz", "end", "choose", "lesson"]`.

- [ ] **Étape 8 : supprimer `js/words.js`** : `git rm js/words.js`. Vérifier qu'il ne reste aucune référence avec `grep -rn "words.js\|DECKS" js index.html`. Résultat attendu : rien.

- [ ] **Étape 9 : vérifier**
  - `node --test tests/` et `node tools/check_lessons.mjs` : PASS / OK.
  - Lancer `python -m http.server 8765`, puis un test Playwright avec un compte de test « espagnol » déjà lié et une migration appliquée. Le test vérifie :
    1. l'accueil affiche « ▶ Saluer · Leçon 1 / 3 » ;
    2. l'écran leçon montre le découpage « Buenos | días » ;
    3. 10 exercices s'enchaînent, dont au moins un QCM et une étape d'étiquettes ;
    4. à 10/10, la fin affiche « Leçon réussie ! Prochaine : Être (état, lieu) : estar » et l'accueil passe à la leçon 2 ;
    5. aucune erreur dans la console.
  - Avec un compte « lingala » : le bouton est désactivé et affiche « Lecciones en preparación ».

- [ ] **Étape 10 : commit** : `git add -A index.html js` puis `git commit -m "Leçons : écran d'explication, exercices QCM/étiquettes/transformations, progression"`

---

### Tâche 5 : docs

- [ ] **`CLAUDE.md`**
  - Structure : remplacer la ligne `js/words.js` par `js/lessons.js` (contenu, une leçon = une structure, `verified`) et `js/course.js` (logique pure, tests `node --test tests/`). Ajouter `tools/check_lessons.mjs`.
  - Parcours, étape 4 : « le quiz de SA langue » devient « la leçon en cours de SA langue (explication + 10 exercices, 3 en révision) ».
  - Règles : « Leçon réussie à 8/10 ; la suivante s'ouvre ».
  - Supabase : `migrations/002_lessons.sql` est additive, `schema.sql` repart de zéro **et efface aussi la progression**.
  - Lingala : aucune leçon visible sans relecture de Glady.
- [ ] **`FUTUR_FEATURES.md`**
  - Marquer « leçons par structure (phase 1) » comme livré.
  - Ajouter « leçons 4 et suivantes » et « message au partenaire quand une leçon est réussie ».
- [ ] **Commit** : `git commit -am "Docs : leçons par structure"`

---

### Tâche 6 : relecture du lingala par Glady

- [ ] Présenter à Glady, dans le chat, les 3 leçons de lingala (explication, découpage, phrases, transformations).
- [ ] Appliquer ses corrections, relancer `node tools/check_lessons.mjs`, puis passer les leçons validées à `verified: true`.
- [ ] Commit : `git commit -am "Lingala : leçons 1-3 relues par Glady"`. Ne pas pousser sans son accord.
