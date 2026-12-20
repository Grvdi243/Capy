// ============================================================
//  Test de la migration 022 (décompte des essais de prononciation) contre un vrai Postgres
//  en mémoire (PGlite), auth.uid() simulé :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_speech_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 022 deux fois (relançable).
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222";

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const claim = uid => as(uid, "select public.claim_speech()");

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
  const m = readFileSync(ROOT + "migrations/022_speech.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
});

test("non connecté : refusé", async () => {
  await assert.rejects(claim(""), /non connecté/);
});

test("40 essais par personne et par jour, puis refus ; l'autre garde les siens", async () => {
  let r;
  for (let i = 0; i < 40; i++) r = await claim(A);
  assert.deepEqual(r, { ok: true, left: 0 });
  assert.deepEqual(await claim(A), { ok: false, left: 0, reason: "mine" });
  assert.deepEqual(await claim(B), { ok: true, left: 39 });
});

test("le lendemain (UTC), le compteur repart", async () => {
  await db.exec(`update public.speech_tries set day = day - 1`);
  assert.deepEqual(await claim(A), { ok: true, left: 39 });
});

test("disjoncteur global : tous utilisateurs confondus", async () => {
  await db.exec(`create or replace function public._speech_global_per_day() returns int language sql immutable as $$ select 3 $$`);
  // A : 1 aujourd'hui ; B : 0 aujourd'hui (son essai est passé à hier)
  assert.equal((await claim(B)).ok, true); // 2
  assert.equal((await claim(B)).ok, true); // 3
  assert.deepEqual(await claim(B), { ok: false, left: 0, reason: "all" });
  assert.deepEqual(await claim(A), { ok: false, left: 0, reason: "all" });
});

test("aucun accès direct ni aux plafonds pour authenticated", async () => {
  const priv = await db.query(`select has_table_privilege('authenticated', 'public.speech_tries', 'select') as t,
    has_function_privilege('authenticated', 'public._speech_per_day()', 'execute') as f,
    has_function_privilege('authenticated', 'public.claim_speech()', 'execute') as c,
    has_function_privilege('anon', 'public.claim_speech()', 'execute') as a`);
  assert.deepEqual(priv.rows[0], { t: false, f: false, c: true, a: false });
});
