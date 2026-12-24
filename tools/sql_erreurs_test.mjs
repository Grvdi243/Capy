// La migration 045 (revoir ses erreurs : 5 pièces en tout) contre un vrai Postgres en mémoire (PGlite) :
//   node --test tools/sql_erreurs_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite(), A = "11111111-1111-1111-1111-111111111111";
const lire = f => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8");
const as = async (sql, role = "authenticated") => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [A]);
  await tx.exec(`set local role ${role}`);
  return Object.values((await tx.query(sql)).rows[0])[0];
});
const age = () => db.exec("update public.events set created_at = created_at - interval '1 minute'");

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}');`);
  await db.exec(lire("schema.sql"));
  for (let i = 0; i < 2; i++) await db.exec(lire("migrations/045_erreurs.sql")); // relançable
  await as("select public.register('Glady', 'espagnol')");
  await as("select public.choose_pet('chat', 'chat-gris')");
});

test("5 pièces en tout, quel que soit le nombre de bonnes réponses ; l'xp compte les bonnes réponses", async () => {
  let s = await as("select public.feed_errors(1)");
  assert.equal(s.me.coins, 5); assert.equal(s.my_pet.xp, 1);
  await age();
  s = await as("select public.feed_errors(4)");
  assert.equal(s.me.coins, 10); assert.equal(s.my_pet.xp, 5);
});

test("aucune bonne réponse : rien ; moins de 20 s après une récompense : rien, dans les deux sens", async () => {
  await age();
  assert.equal((await as("select public.feed_errors(0)")).me.coins, 10);
  assert.equal((await as("select public.feed(3)")).me.coins, 16);
  assert.equal((await as("select public.feed_errors(3)")).me.coins, 16);
  await age();
  assert.equal((await as("select public.feed_errors(3)")).me.coins, 21);
  assert.equal((await as("select public.feed(10)")).me.coins, 21);
});

test("réservée aux personnes connectées", async () => {
  await assert.rejects(as("select public.feed_errors(1)", "anon"), /permission denied/);
});

test("schema.sql contient la même fonction que la migration", () => {
  const corps = s => s.replace(/\r\n/g, "\n").match(/create or replace function public\.feed_errors[\s\S]*?end \$\$;/)[0];
  assert.equal(corps(lire("schema.sql")), corps(lire("migrations/045_erreurs.sql")));
});
