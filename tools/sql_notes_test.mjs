// Test de la migration 046 (notes des leçons) contre un vrai Postgres en mémoire : node --test tools/sql_notes_test.mjs
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { duServeur } from "../js/notes.js";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", C = "33333333-3333-3333-3333-333333333333";
const appel = (uid, sql, args = [], role = "authenticated") => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
  await tx.exec(`set local role ${role}`);
  return (await tx.query(`select ${sql} as r`, args)).rows[0].r;
});
const T = Date.now() - 60_000, E = "construire:p12ab34cd";
const P = "phrase:p12ab34cd";
const noter = (uid, notes) => appel(uid, "public.note_lessons($1::json)", [JSON.stringify(notes)]);
const note = (o = {}) => ({ lesson: "es-l1", n: 13, e: [E], t: { construire: 4 }, at: T, ...o });
const une = (rows, id = "es-l1") => rows.find(r => r.lesson_id === id);

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');`);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8")); // contient déjà 046
  const m = readFileSync(ROOT + "migrations/046_notes_lecons.sql", "utf8");
  await db.exec(m); await db.exec(m); // relançable
});
beforeEach(async () => {
  await db.exec("delete from public.profiles");
  await appel(A, "public.register('Glady', 'espagnol')");
  await appel(B, "public.register('Christina', 'lingala')");
});

test("réservée aux connectés qui ont un profil", async () => {
  await assert.rejects(appel(A, "public.note_lessons('[]'::json)", [], "anon"), /permission denied/);
  await assert.rejects(noter("", [note()]), /not authenticated/);
  await assert.rejects(noter(C, [note()]), /profil manquant/);
});

test("une leçon d'avant : sa meilleure note reste, sans note sur 15 ; l'app en tire 12, 14 ou 15", async () => {
  await appel(A, "public.complete_lesson('es-l1', 12, 15)");
  const r = await appel(A, "public.get_progress()");
  assert.deepEqual([r[0].best, r[0].passed, r[0].note, r[0].noted_at], [8, true, null, null]);
  assert.equal(duServeur(r)["es-l1"].n, 12);
});

test("la note revient telle quelle, chez soi seulement", async () => {
  const r = une(await noter(A, [note()]));
  assert.deepEqual([r.note, r.misses, r.exos, Date.parse(r.noted_at)], [13, [E], { construire: 4 }, T]);
  assert.deepEqual(duServeur([r])["es-l1"], { n: 13, e: [E], t: { construire: 4 }, at: T });
  assert.deepEqual(await appel(B, "public.get_progress()"), []);
});

test("la plus récente gagne, même plus basse ; une ancienne qui arrive en retard est ignorée", async () => {
  await noter(A, [note()]);
  assert.equal(une(await noter(A, [note({ n: 9, e: [P], at: T + 5 })])).note, 9);
  assert.equal(une(await noter(A, [note({ n: 15, at: T + 2 })])).note, 9);
});

test("12 réussit la leçon ; redescendre ne la referme jamais", async () => {
  assert.equal(une(await noter(A, [note({ n: 11 })])).passed, false);
  assert.equal(une(await noter(A, [note({ n: 12, at: T + 1 })])).passed, true);
  const r = une(await noter(A, [note({ n: 4, at: T + 2 })]));
  assert.deepEqual([r.passed, r.note, r.best], [true, 4, 8]);
});

test("une heure en avance est ramenée à maintenant : elle ne bloque pas les notes suivantes", async () => {
  const r = une(await noter(A, [note({ at: Date.now() + 9 * 864e5 })]));
  assert.ok(Date.parse(r.noted_at) <= Date.now() + 1000);
});

test("illisible : sautée, le reste passe ; lot trop gros refusé", async () => {
  const fausses = [{ lesson: "X Y" }, { lesson: null }, { n: 16 }, { n: -1 }, { n: "12" }, { n: 12.5 }, { at: null }, { e: "x" }, { e: ["<b>"] }, { e: Array(41).fill(E) },
    { t: [] }, { t: { construire: "4" } }, { t: { autre: 1 } }].map(o => note({ lesson: "faux", ...o }));
  assert.deepEqual((await noter(A, [...fausses, 3, null, note()])).map(r => r.lesson_id), ["es-l1"]);
  for (const x of [{}, null, Array(61).fill(note())]) await assert.rejects(noter(A, x), /lot illisible/);
});

test("300 leçons par personne au plus ; les mises à jour passent", async () => {
  await db.query("insert into public.lesson_progress (user_id, lesson_id, best) select $1, 'es-x' || i, 5 from generate_series(1, 300) i", [A]);
  assert.equal(une(await noter(A, [note()])), undefined);
  assert.equal(une(await noter(A, [note({ lesson: "es-x1" })]), "es-x1").note, 13);
});
