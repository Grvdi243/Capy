// ============================================================
//  Test de la migration 023 (caresses plus fortes : 0 → 100 en ~10 s de caresses)
//  contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_caresses_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 023 deux fois (relançable).
// ============================================================
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111";

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const loveNow = () => db.query(`select love from public.pets where owner_id = '${A}'`).then(r => r.rows[0].love);
// L'anti-spam des caresses : on vieillit le journal de `secs` secondes
const age = secs => db.exec(`update public.events set created_at = created_at - interval '${secs} seconds'`);
const caress = () => as(A, "select public.pet()");

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime;
    create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/023_caresses.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(A, "select public.choose_pet('chat')");
});

beforeEach(async () => {
  await age(60);
  await db.exec(`update public.pets set hunger = 100, hunger_at = now(), love = 0, love_at = now()`);
  await db.exec(`update public.pranks set resolved_at = now() where resolved_at is null`);
});

test("une caresse donne +20 d'amour", async () => {
  await caress();
  assert.ok(Math.abs(await loveNow() - 20) < 0.5);
});

test("une caresse comptée toutes les 2 s : de 0 à 100 en 5 caresses (~10 s)", async () => {
  await caress();
  await caress(); // tout de suite après : ignorée
  assert.ok(Math.abs(await loveNow() - 20) < 0.5);
  for (let i = 0; i < 4; i++) { await age(2); await caress(); }
  assert.ok(await loveNow() > 99.5);
});

test("affamé (ventre < 30) : moitié moins, +10", async () => {
  await db.exec(`update public.pets set hunger = 20, hunger_at = now()`);
  await caress();
  assert.ok(Math.abs(await loveNow() - 10) < 0.5);
});
