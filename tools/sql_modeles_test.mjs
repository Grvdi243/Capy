// Test de la migration 030 (modèles protégés) contre un vrai Postgres en mémoire (PGlite) :
//   npm i --no-save @electric-sql/pglite && node --test tools/sql_modeles_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const sous = async (role, uid, sql) => {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid]);
  await db.exec(`set role ${role}`);
  try { return (await db.query(sql)).rows; } finally { await db.exec("reset role"); }
};
const A = "11111111-1111-1111-1111-111111111111";
before(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean default false);
    create table storage.objects (bucket_id text, name text); alter table storage.objects enable row level security;
    grant usage on schema storage, auth, public to anon, authenticated; grant select, insert on storage.objects to anon, authenticated;
    insert into storage.objects (bucket_id, name) values ('modeles', 'cygne.bin'), ('autre', 'prive.txt');
    insert into storage.buckets values ('modeles', 'modeles', true);`); // ouvert par erreur : la migration le referme
  const m = readFileSync(new URL("../supabase/migrations/030_modeles_proteges.sql", import.meta.url), "utf8");
  await db.exec(m); await db.exec(m);
  await db.exec("insert into public.app_secrets values ('modeles', 'la-cle')");
});
test("l'espace est privé : seuls les modèles, et seulement connecté", async () => {
  assert.equal((await db.query("select public from storage.buckets")).rows[0].public, false);
  assert.deepEqual((await sous("authenticated", A, "select name from storage.objects")).map(r => r.name), ["cygne.bin"]);
  assert.deepEqual(await sous("anon", "", "select name from storage.objects"), []);
  await assert.rejects(sous("authenticated", A, "insert into storage.objects (bucket_id, name) values ('modeles', 'x')"), /row-level security/);
});
test("la clé : seulement connecté, jamais en lisant la table", async () => {
  assert.equal((await sous("authenticated", A, "select public.model_key() as k"))[0].k, "la-cle");
  await assert.rejects(sous("anon", "", "select public.model_key()"), /permission denied/);
  await assert.rejects(sous("authenticated", "", "select public.model_key()"), /non connecté/);
  await assert.rejects(sous("authenticated", A, "select * from public.app_secrets"), /permission denied/);
});
