// ============================================================
//  Test de la migration 040 (l'anglais parmi les langues à apprendre) contre un vrai Postgres en mémoire
//  (PGlite), auth.uid() simulé :  node --test tools/sql_anglais_test.mjs
//  Une base d'avant (contrainte à deux langues) avec un compte existant, puis 040 deux fois (relançable).
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const id = n => `${String(n).repeat(8)}-1111-1111-1111-111111111111`;

async function register(n, langue) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id(n)]);
  return (await db.query("select public.register($1, $2) as r", ["Test", langue])).rows[0].r;
}

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime;
    create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${id(1)}'), ('${id(2)}'), ('${id(3)}'), ('${id(4)}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
});

test("schema.sql : l'anglais est accepté, une langue inconnue non", async () => {
  assert.equal((await register(1, "anglais")).me.learning, "anglais");
  await assert.rejects(register(2, "klingon"), /profiles_learning_check/);
});

test("040 sur une base d'avant : refusé, puis accepté ; relançable ; le compte existant ne bouge pas", async () => {
  await db.exec(`delete from public.profiles;
    alter table public.profiles drop constraint profiles_learning_check;
    alter table public.profiles add constraint profiles_learning_check check (learning in ('lingala', 'espagnol'))`);
  await register(1, "lingala");
  await assert.rejects(register(2, "anglais"), /profiles_learning_check/);
  const m = readFileSync(ROOT + "migrations/040_anglais.sql", "utf8");
  await db.exec(m);
  await db.exec(m);
  assert.equal((await register(2, "anglais")).me.learning, "anglais");
  assert.equal((await register(3, "espagnol")).me.learning, "espagnol");
  await assert.rejects(register(4, "klingon"), /profiles_learning_check/);
  const { rows } = await db.query("select learning from public.profiles where user_id = $1", [id(1)]);
  assert.equal(rows[0].learning, "lingala");
});
