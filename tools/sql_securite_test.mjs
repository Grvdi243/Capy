// La migration 048 (sécurité) contre un vrai Postgres en mémoire (PGlite) :
//   node --test tools/sql_securite_test.mjs
// Les appels simultanés à feed ne se testent pas ici (PGlite n'a qu'une connexion) : tools/securite_check.mjs, en ligne.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite(), A = "11111111-1111-1111-1111-111111111111";
const lire = f => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8");
const as = async (sql, params) => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [A]);
  await tx.exec("set local role authenticated");
  return Object.values((await tx.query(sql, params)).rows[0])[0];
});
const one = async sql => Object.values((await db.query(sql)).rows[0])[0];
const push = adresse => as("select public.save_push($1, 'p', 'a', 'fr', 'UTC')", [adresse]);

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}');`);
  const schema = lire("schema.sql"), m = lire("migrations/048_securite.sql");
  assert.ok(schema.includes(m.trim()), "schema.sql contient la migration telle quelle");
  await db.exec(schema);
  for (let i = 0; i < 2; i++) await db.exec(m); // relançable
  await as("select public.register('Test', 'espagnol')");
  await as("select public.choose_pet('chat', 'chat-gris')");
});

test("notifications : seulement les vrais services de push", async () => {
  for (const ok of ["https://web.push.apple.com/QA", "https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-am3p.notify.windows.com/w/?token=x"]) await push(ok);
  for (const non of ["https://pirate.example/x", "https://fcm.googleapis.com@pirate.example/x", "https://fcm.googleapis.com.pirate.example/x", "https://pirate.example/fcm.googleapis.com/", "https://fauxpush.apple.com/x", "https://169.254.169.254/", "http://web.push.apple.com/x"])
    await assert.rejects(push(non), /check constraint/, non);
});

test("feed : une récompense toutes les 20 s, 100 par 24 h au plus", async () => {
  const pieces = () => one(`select coins from public.profiles where user_id = '${A}'`);
  const avant = await pieces();
  await as("select public.feed(10)"); await as("select public.feed(10)"); await as("select public.feed_errors(3)");
  assert.equal(await pieces(), avant + 20);
  await db.exec(`update public.events set created_at = now() - interval '1 hour' where kind = 'feed';
    insert into public.events (actor_id, kind, amount, created_at) select '${A}', 'feed', 1, now() - interval '2 hours' from generate_series(1, 98)`);
  await as("select public.feed_errors(3)"); // la centième
  assert.equal(await pieces(), avant + 25);
  await db.exec("update public.events set created_at = created_at - interval '1 minute' where kind = 'feed'");
  await as("select public.feed(10)");       // la cent unième : rien, sans erreur
  assert.equal(await pieces(), avant + 25);
});

test("leçons : 300 au plus, celles déjà faites se refont", async () => {
  for (let i = 0; i < 300; i++) await as("select public.complete_lesson($1, 10, 10)", [`es-test-${i}`]);
  await assert.rejects(as("select public.complete_lesson('es-test-300', 10, 10)"), /trop de leçons/);
  await as("select public.complete_lesson('es-test-1', 9, 10)");
});

test("code d'invitation : 6 caractères de l'alphabet, différents à chaque fois", async () => {
  const codes = new Set();
  for (let i = 0; i < 40; i++) { const c = (await as("select public.create_pair()")).pair.code; assert.match(c, /^[A-HJ-NP-Z2-9]{6}$/); codes.add(c); }
  assert.equal(codes.size, 40);
});

test("fermé : tables, nouvelles tables et fonctions internes", async () => {
  await db.exec("create table public.plus_tard (id int)");
  assert.equal(await one(`select count(*)::int from pg_class c, unnest(array['anon','authenticated']) r, unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) p
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and has_table_privilege(r, c.oid, p)`), 0);
  await assert.rejects(as(`select public._reward_due('${A}')`), /permission denied/);
});
