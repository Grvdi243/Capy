// ============================================================
//  Test de la migration 032 (une notification à chaque farce, tout de suite) contre un vrai Postgres
//  en mémoire (PGlite). pg_net et Vault n'existent que sur Supabase : remplacés ici par une table
//  qui note les appels HTTP demandés. Pas dans `npm test` :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_farce_push_test.mjs
// ============================================================
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { messageFor } from "../supabase/functions/notify/messages.js";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
const at = (h, m = 0) => `2030-06-10 ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+00`;

const one = async (sql, params) => { const r = await db.query(sql, params); return r.rows[0] ? Object.values(r.rows[0])[0] : null; };
async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  return one(sql, params);
}
const claimPrank = t => one("select public.claim_prank($1, $2::timestamptz)", [A, t]);
const tick = async t => (await one("select public.claim_pushes($1::timestamptz)", [t])).map(x => x.kind);
const calls = async () => (await db.query("select * from net.calls")).rows;
// Christina (B) fait une farce à Glady (A) ; `more` : colonnes en plus
const prank = (cols = "", vals = "") => db.exec(`insert into public.pranks (pair_id, from_id, to_id, kind ${cols})
  select pair_id, '${B}', '${A}', 'mess' ${vals} from public.profiles where user_id = '${B}'`);

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime;
    create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    create schema vault; create table vault.decrypted_secrets (name text, decrypted_secret text);
    insert into vault.decrypted_secrets values ('capy_project_url', 'https://projet.example'), ('capy_cron_secret', 'secret');
    create schema net; create table net.calls (url text, headers jsonb, body jsonb, ms int);
    create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}',
      timeout_milliseconds int default 5000) returns bigint language sql as
      $$ insert into net.calls values (url, headers, body, timeout_milliseconds); select 1::bigint $$;
    insert into auth.users values ('${A}'), ('${B}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/032_farce_notifiee.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  const heures = readFileSync(ROOT + "migrations/036_heures_notifications.sql", "utf8");
  await db.exec(heures);
  await db.exec(heures); // relançable
  const ouverte = readFileSync(ROOT + "migrations/052_farce_app_ouverte.sql", "utf8");
  await db.exec(ouverte);
  await db.exec(ouverte); // relançable
  await db.exec("create or replace function public._event_chance() returns real language sql immutable as $$ select 0::real $$");
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
  const code = (await as(A, "select public.create_pair()")).pair.code;
  await as(B, "select public.join_pair($1)", [code]);
  await as(A, "select public.choose_pet('chat')");
  await as(B, "select public.choose_pet('capybara')");
  await db.exec(`update public.pets set name = 'Momo' where owner_id = '${A}'; update public.profiles set tz = 'UTC', coins = 100;`);
});

beforeEach(async () => {
  await db.exec(`delete from public.push_log; delete from public.pranks; delete from public.push_subscriptions; delete from net.calls;
    delete from public.lesson_progress;
    update public.profiles set active_at = null, shield_at = null, coins = 100;
    update public.pets set hunger = 100, love = 100, health = 100, hunger_at = '${at(12)}', love_at = '${at(12)}', health_at = '${at(12)}';`);
  await as(A, "select public.save_push('https://web.push.apple.com/a', 'p', 'a', 'fr', 'UTC')");
  await db.exec("update public.profiles set active_at = null");
});

test("farce lancée : la fonction d'envoi est appelée aussitôt, pour la cible seulement", async () => {
  await as(B, "select public.prank_mess(1)");
  const [c, ...rest] = await calls();
  assert.equal(rest.length, 0);
  assert.equal(c.url, "https://projet.example/functions/v1/notify");
  assert.deepEqual(c.body, { kind: "prank", user_id: A });
  assert.equal(c.headers["x-cron-secret"], "secret");
  assert.equal(c.ms, 30000);
});

test("farce bloquée par le bouclier : aucun appel", async () => {
  await db.exec(`update public.profiles set shield_at = now() where user_id = '${A}'`);
  await as(B, "select public.prank_mess(1)");
  assert.equal(await one("select resolution from public.pranks"), "shield");
  assert.equal((await calls()).length, 0);
});

test("cible sans appareil abonné : aucun appel, aucune notification", async () => {
  await db.exec("delete from public.push_subscriptions");
  await prank();
  assert.equal((await calls()).length, 0);
  assert.equal(await claimPrank(at(12)), null);
});

test("envoi impossible (pg_net en panne) : la farce est lancée quand même", async () => {
  await db.exec("alter table net.calls rename to calls_off");
  try {
    await as(B, "select public.prank_mess(1)");
    assert.equal(await one("select count(*)::int from public.pranks where resolved_at is null"), 1);
  } finally { await db.exec("alter table net.calls_off rename to calls"); }
});

test("une notification par farce, avec le nom de l'animal et de l'autre", async () => {
  await prank();
  const n = await claimPrank(at(12));
  assert.equal(n.user_id, A);
  assert.equal(n.kind, "prank");
  assert.equal(n.pet, "Momo");
  assert.equal(n.partner, "Christina");
  assert.equal(await claimPrank(at(12, 1)), null);
  assert.deepEqual(await tick(at(12, 15)), []);
  await db.exec("update public.pranks set resolved_at = now(), resolution = 'quiz', seen_to = true");
  await prank(); // une autre farce, le même jour
  assert.equal((await claimPrank(at(12, 30))).kind, "prank");
});

test("le prénom est celui du compte qui a lancé la farce (Tommy), quel qu'il soit", async () => {
  await db.exec(`update public.profiles set name = 'Tommy' where user_id = '${B}'`);
  try {
    await as(B, "select public.prank_mess(1)");
    await db.exec("update public.profiles set active_at = null");
    const n = await claimPrank(at(12));
    assert.equal(n.partner, "Tommy");
    for (let i = 0; i < 7; i++) assert.match(messageFor("prank", "fr", n, () => i / 7).body, /Tommy/);
  } finally { await db.exec(`update public.profiles set name = 'Christina' where user_id = '${B}'`); }
});

test("3 notifications déjà reçues, la dernière il y a 5 min : la farce part quand même", async () => {
  for (const [h, m] of [[9, 0], [11, 0], [11, 55]])
    await db.query(`insert into public.push_log values ('${A}', 'gift', $1, $2)`, [`${h}`+m, at(h, m)]);
  await prank();
  assert.deepEqual(await tick(at(12)), ["prank"]);
});

test("une farce n'use pas les 3 notifications du jour et ne retarde pas les autres", async () => {
  await prank();
  await claimPrank(at(12));
  await db.query(`update public.pets set hunger = 30, hunger_at = $1 where owner_id = '${A}'`, [at(12)]);
  assert.deepEqual(await tick(at(12, 15)), ["hungry"]);
});

test("la nuit (0 h – 7 h, 036) : elle attend 7 h", async () => {
  await prank();
  assert.equal(await claimPrank(at(0)), null);
  assert.equal(await claimPrank(at(6, 45)), null);
  assert.deepEqual(await tick(at(7)), ["prank"]);
});

test("le soir : elle part jusqu'à minuit", async () => {
  await prank();
  assert.equal((await claimPrank(at(23, 59))).kind, "prank");
});

test("036 : la fonction interne des heures n'est pas appelable par les utilisateurs", async () => {
  assert.equal(await one("select has_function_privilege('authenticated', 'public._push_night(timestamp)', 'execute')"), false);
});

test("app ouverte (en pleine révision, rien ne s'affiche) : elle part tout de suite, une seule fois", async () => {
  await prank();
  await db.query(`update public.profiles set active_at = $1 where user_id = '${A}'`, [at(12)]);
  assert.equal((await claimPrank(at(12, 1)))?.kind, "prank");
  assert.deepEqual(await tick(at(12, 15)), []); // pas de doublon au passage suivant
});

test("app ouverte : les autres rappels continuent d'attendre", async () => {
  await db.query(`update public.pets set hunger = 30, hunger_at = $1 where owner_id = '${A}'`, [at(12)]);
  await db.query(`update public.profiles set active_at = $1 where user_id = '${A}'`, [at(12)]);
  assert.deepEqual(await tick(at(12, 15)), []);
  assert.deepEqual(await tick(at(12, 45)), ["hungry"]);
});

test("farce déjà vue ou rangée : rien", async () => {
  await prank(", seen_to", ", true");
  assert.equal(await claimPrank(at(12)), null);
  await db.exec("delete from public.pranks");
  await prank(", resolved_at, resolution", ", now(), 'quiz'");
  assert.equal(await claimPrank(at(12)), null);
});

test("claim_prank : interdite aux utilisateurs, permise à la fonction d'envoi", async () => {
  const can = role => one("select has_function_privilege($1, 'public.claim_prank(uuid, timestamptz)', 'execute')", [role]);
  assert.equal(await can("authenticated"), false);
  assert.equal(await can("anon"), false);
  assert.equal(await can("service_role"), true);
});
