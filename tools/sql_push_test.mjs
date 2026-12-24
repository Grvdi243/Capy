// ============================================================
//  Test de la migration 012 (abonnements aux notifications) contre un vrai Postgres en mémoire (PGlite),
//  auth.uid() simulé. Pas dans `npm test` (PGlite n'est pas une dépendance du projet) :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_push_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 012 deux fois (relançable).
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  return db.query(sql, params);
}
const subs = async () => (await db.query("select endpoint, user_id, lang, tz from public.push_subscriptions order by endpoint")).rows;
const save = (uid, ep, lang = "fr", tz = "Europe/Brussels") =>
  as(uid, "select public.save_push($1, 'p', 'a', $2, $3)", [ep, lang, tz]);

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime;
    create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/012_push.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
});

test("save_push : enregistre, met à jour, et un endpoint suit le compte connecté", async () => {
  await save(A, "https://web.push.apple.com/1", "fr", "Europe/Brussels");
  await save(A, "https://web.push.apple.com/1", "es", "America/Guayaquil"); // même appareil : mis à jour
  assert.deepEqual(await subs(), [{ endpoint: "https://web.push.apple.com/1", user_id: A, lang: "es", tz: "America/Guayaquil" }]);
  await save(B, "https://web.push.apple.com/1"); // même téléphone, autre compte
  assert.equal((await subs())[0].user_id, B);
});

test("save_push : fuseau inconnu remplacé, endpoint non https refusé, pas connecté refusé", async () => {
  await save(A, "https://web.push.apple.com/2", "fr", "Pas/Un_Fuseau");
  assert.equal((await subs()).find(s => s.endpoint.endsWith("/2")).tz, "Europe/Brussels");
  await assert.rejects(save(A, "http://push.example/3"));
  await assert.rejects(save(A, "https://web.push.apple.com/4", "de"));
  await assert.rejects(as("", "select public.save_push('https://x', 'p', 'a', 'fr', 'UTC')"), /pas connecté/);
});

test("save_push : au plus 5 appareils, les plus anciens partent", async () => {
  for (let i = 10; i < 17; i++) await save(A, `https://web.push.apple.com/${i}`);
  const mine = (await subs()).filter(s => s.user_id === A);
  assert.equal(mine.length, 5);
  assert.ok(mine.some(s => s.endpoint.endsWith("/16")));
});

test("delete_push : seulement le sien", async () => {
  await as(B, "select public.delete_push('https://web.push.apple.com/16')"); // pas à B : rien
  assert.ok((await subs()).some(s => s.endpoint.endsWith("/16")));
  await as(A, "select public.delete_push('https://web.push.apple.com/16')");
  assert.ok(!(await subs()).some(s => s.endpoint.endsWith("/16")));
});

test("droits : la table est fermée aux clients, les RPC réservées aux connectés", async () => {
  const r = (await db.query(`select has_table_privilege('authenticated', 'public.push_subscriptions', 'select') a,
    has_table_privilege('anon', 'public.push_subscriptions', 'select') b,
    has_function_privilege('anon', 'public.save_push(text,text,text,text,text)', 'execute') c,
    has_function_privilege('authenticated', 'public.save_push(text,text,text,text,text)', 'execute') d`)).rows[0];
  assert.deepEqual(r, { a: false, b: false, c: false, d: true });
});
