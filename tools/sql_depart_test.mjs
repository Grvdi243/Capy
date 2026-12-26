// Test de la migration 054 (la leçon de départ) contre un vrai Postgres en mémoire : node --test tools/sql_depart_test.mjs
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", C = "33333333-3333-3333-3333-333333333333";
const appel = (uid, sql, args = [], role = "authenticated") => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
  await tx.exec(`set local role ${role}`);
  return (await tx.query(`select ${sql} as r`, args)).rows[0].r;
});
const pose = (uid, id) => appel(uid, "public.pose_depart($1)", [id]), mien = uid => appel(uid, "public.mon_depart()");

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');`);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8")); // contient déjà 054
  const m = readFileSync(ROOT + "migrations/054_depart.sql", "utf8");
  await db.exec(m); await db.exec(m); // relançable
});
beforeEach(async () => {
  await db.exec("delete from public.profiles");
  await appel(A, "public.register('Glady', 'espagnol')");
  await appel(B, "public.register('Christina', 'lingala')");
});

test("réservée aux connectés qui ont un profil", async () => {
  await assert.rejects(appel(A, "public.pose_depart('es-gustar')", [], "anon"), /permission denied/);
  await assert.rejects(appel(A, "public.mon_depart()", [], "anon"), /permission denied/);
  await assert.rejects(pose("", "es-gustar"), /not authenticated/);
  await assert.rejects(pose(C, "es-gustar"), /profil manquant/);
});
test("posée, relue, changée, chacun la sienne", async () => {
  assert.equal(await mien(A), null);
  assert.equal(await pose(A, "es-gustar"), "es-gustar");
  assert.equal(await pose(A, "es-gustar"), "es-gustar"); // renvoyée après une coupure
  assert.equal(await pose(A, "es-colores"), "es-colores");
  assert.equal(await mien(A), "es-colores");
  assert.equal(await mien(B), null);
});
test("un identifiant illisible est refusé", async () => {
  for (const id of ["", "es-gustar'; drop", "ES-Gustar", "x".repeat(80), null]) await assert.rejects(pose(A, id), /leçon illisible/);
});
test("dès qu'une leçon est réussie, le départ ne bouge plus ; ratée, si", async () => {
  await pose(A, "es-gustar");
  await appel(A, "public.complete_lesson('es-gustar', 3, 10)");
  assert.equal(await pose(A, "es-colores"), "es-colores");
  await appel(A, "public.complete_lesson('es-colores', 10, 10)");
  await assert.rejects(pose(A, "es-gustar"), /déjà commencé/);
  assert.equal(await pose(A, "es-colores"), "es-colores", "le même, renvoyé après une coupure, passe");
  assert.equal(await mien(A), "es-colores");
});
test("le départ ne donne rien : ni leçon réussie, ni pièces", async () => {
  const avant = await appel(A, "public.get_state()");
  await pose(A, "es-colores");
  const apres = await appel(A, "public.get_state()");
  assert.equal(apres.lessons_passed, 0); assert.equal(apres.me.coins, avant.me.coins);
  assert.deepEqual(await appel(A, "public.get_progress()"), []);
});
