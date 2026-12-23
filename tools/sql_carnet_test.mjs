// Test de la migration 039 (carnet de bord) contre un vrai Postgres en mémoire : node --test tools/sql_carnet_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
const qui = uid => db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
const note = async (uid, info) => { await qui(uid); return db.query("select public.note_stop($1::jsonb)", [JSON.stringify(info)]); };
const compte = async uid => (await db.query("select count(*)::int n from public.app_stops where user_id = $1", [uid])).rows[0].n;

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}');`);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8")); // contient déjà 039
  const m = readFileSync(ROOT + "migrations/039_carnet.sql", "utf8");
  await db.exec(m); await db.exec(m); // relançable
});

test("un arrêt est gardé, avec son auteur", async () => {
  await note(A, { vue: "home", folie: "ovni" });
  const { rows } = await db.query("select user_id, info from public.app_stops");
  assert.deepEqual(rows, [{ user_id: A, info: { vue: "home", folie: "ovni" } }]);
});

test("20 par jour et par personne, sans gêner les autres ; plus de 30 jours : effacé", async () => {
  for (let i = 0; i < 25; i++) await note(A, { i });
  assert.equal(await compte(A), 20);
  await db.exec("update public.app_stops set at = now() - interval '31 days'");
  await note(B, {});
  assert.equal(await compte(B), 1);
  assert.equal(await compte(A), 0);
});

test("refusé : pas connecté, trop gros, pas un objet", async () => {
  await assert.rejects(note("", {}), /not authenticated/);
  await assert.rejects(note(A, { x: "a".repeat(2100) }), /illisible/);
  await assert.rejects(note(A, [1]), /illisible/);
});

test("personne ne lit ni n'écrit la table ; la fonction est réservée aux connectés", async () => {
  for (const r of ["anon", "authenticated"]) assert.equal((await db.query(`select has_table_privilege('${r}', 'public.app_stops', 'select, insert, update, delete') ok`)).rows[0].ok, false);
  const droit = async r => (await db.query(`select has_function_privilege('${r}', 'public.note_stop(jsonb)', 'execute') ok`)).rows[0].ok;
  assert.deepEqual([await droit("anon"), await droit("authenticated")], [false, true]);
  assert.equal((await db.query("select relrowsecurity ok from pg_class where relname = 'app_stops'")).rows[0].ok, true);
});
