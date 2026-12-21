// Test de la migration 028 (compagnons) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//   npm i --no-save @electric-sql/pglite && node --test tools/sql_compagnons_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const [A, B, C] = [1, 2, 3].map(n => `${n}`.repeat(8) + "-1111-1111-1111-111111111111");
async function as(uid, sql) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  return Object.values((await db.query(sql)).rows[0])[0];
}
const rejects = (p, re) => assert.rejects(p, e => re.test(e.message), `attendu ${re}`);

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');`);
  // La base d'avant : schema.sql sans la partie 028, avec un animal déjà choisi, puis la migration deux fois
  const schema = readFileSync(ROOT + "schema.sql", "utf8");
  await db.exec(schema.slice(0, schema.lastIndexOf("--  028 : les compagnons")));
  await as(A, "select public.register('Ancien', 'espagnol')");
  await as(A, "select public.choose_pet('chien')");
  await as(A, "select public.name_pet('Biscuit')");
  await db.exec(`update public.profiles set coins = 77 where user_id = '${A}'; insert into public.inventory (user_id, item_id, qty) values ('${A}', 'chien-baton', 1)`);
  const m = readFileSync(ROOT + "migrations/028_compagnons.sql", "utf8");
  await db.exec(m); await db.exec(m);
  await as(B, "select public.register('Nouveau', 'lingala')");
  await as(C, "select public.register('AncienneApp', 'lingala')");
});

test("un ancien animal garde tout et choisit sa nouvelle apparence une seule fois, dans son lieu", async () => {
  const avant = await as(A, "select public.get_state()");
  assert.equal(avant.my_pet.look, null);
  assert.equal(avant.my_pet.species, "chien");
  await rejects(as(A, "select public.choose_look('chat-blanc')"), /pets_look_check/);
  await rejects(as(A, "select public.choose_look(null)"), /manquante/);
  const s = await as(A, "select public.choose_look('renard-roux')");
  assert.equal(s.my_pet.look, "renard-roux");
  assert.equal(s.my_pet.name, "Biscuit");
  assert.equal(s.me.coins, 77);
  assert.equal(s.my_pet.xp, avant.my_pet.xp);
  assert.ok(s.inventory.some(i => i.id === "chien-baton" || i.item_id === "chien-baton"));
  await rejects(as(A, "select public.choose_look('alpaga-noir')"), /déjà choisi/);
});

test("un nouveau compte choisit l'animal et sa version", async () => {
  await rejects(as(B, "select public.choose_pet('chien', 'licorne')"), /pets_look_check/);
  await rejects(as(B, "select public.choose_pet('capybara', 'chat-gris')"), /pets_look_check/);
  const s = await as(B, "select public.choose_pet('capybara', 'cygne')");
  assert.deepEqual([s.my_pet.species, s.my_pet.look], ["capybara", "cygne"]);
  await rejects(as(B, "select public.choose_pet('chat', 'chat-gris')"), /déjà choisi/);
});

test("l'app d'avant la mise à jour marche encore (sans apparence)", async () => {
  const s = await as(C, "select public.choose_pet(p_species => 'chat')");
  assert.deepEqual([s.my_pet.species, s.my_pet.look], ["chat", null]);
});

test("droits : réservé aux personnes connectées, fonctions internes fermées", async () => {
  const peut = async (r, f) => Object.values((await db.query(`select has_function_privilege('${r}', '${f}', 'execute')`)).rows[0])[0];
  for (const f of ["public.choose_look(text)", "public.choose_pet(text, text)"]) { assert.equal(await peut("anon", f), false); assert.equal(await peut("authenticated", f), true); }
  assert.equal(await peut("authenticated", "public._pet_json(uuid)"), false);
  assert.equal(await peut("authenticated", "public.claim_pushes(timestamptz)"), false);
  assert.equal(await peut("service_role", "public.claim_pushes(timestamptz)"), true);
});
