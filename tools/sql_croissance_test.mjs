// Test de la migration 043 (les animaux grandissent) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//   npm i --no-save @electric-sql/pglite && node --test tools/sql_croissance_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { ageDe, tailleA } from "../js/croissance.js";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const [A, B] = [1, 2].map(n => `${n}`.repeat(8) + "-1111-1111-1111-111111111111");
async function as(uid, sql) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  return Object.values((await db.query(sql)).rows[0])[0];
}
let avant, apres;
before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}');`);
  const schema = readFileSync(ROOT + "schema.sql", "utf8"), m = readFileSync(ROOT + "migrations/043_croissance.sql", "utf8");
  const ici = schema.lastIndexOf(m.trim()); assert.ok(ici > 0, "schema.sql contient la migration telle quelle");
  await db.exec(schema.slice(0, ici));
  await as(A, "select public.register('Ancien', 'espagnol')");
  await as(A, "select public.choose_pet('chien', 'renard-roux')");
  await db.exec("update public.pets set xp = 177");
  avant = (await as(A, "select public.get_state()")).my_pet;
  await db.exec(m);
  await db.exec("update public.pets set xp = xp + 10");
  await db.exec(m); // relancée : rien ne change
  apres = (await as(A, "select public.get_state()")).my_pet;
});
test("un animal d'avant : son xp du jour est notée une seule fois, le reste ne bouge pas", () => {
  assert.equal(avant.xp_avant, undefined);
  assert.equal(apres.xp_avant, 177); assert.equal(apres.xp, 187);
  assert.deepEqual(Object.keys(apres).filter(k => k !== "xp_avant"), Object.keys(avant));
  assert.ok(tailleA(ageDe(apres.xp, apres.xp_avant)) > tailleA(ageDe(avant.xp, avant.xp_avant)));
});
test("un nouvel animal naît bébé, et grandit avec une leçon", async () => {
  await as(B, "select public.register('Nouveau', 'lingala')");
  let p = (await as(B, "select public.choose_pet('capybara', 'caneton')")).my_pet;
  assert.equal(p.xp_avant, null); assert.equal(ageDe(p.xp, p.xp_avant), 0);
  p = (await as(B, "select public.feed(10)")).my_pet;
  assert.equal(p.xp, 10); assert.ok(ageDe(p.xp, p.xp_avant) > 0);
});
test("_pet_json reste interdit aux joueurs", async () => {
  const [{ ok }] = (await db.query("select has_function_privilege('authenticated', 'public._pet_json(uuid)', 'execute') as ok")).rows;
  assert.equal(ok, false);
});
