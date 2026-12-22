// Test de la migration 035 (les plats) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//   npm i --no-save @electric-sql/pglite && node --test tools/sql_plats_test.mjs
// Rejoue schema.sql, puis 035 une seconde fois (relançable).
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { platsDe } from "../js/plats.js";

const SQL = new URL("../supabase/", import.meta.url), lire = f => readFileSync(new URL(f, SQL), "utf8");
const db = new PGlite(), A = "11111111-1111-1111-1111-111111111111";
const one = (sql, params) => db.query(sql, params).then(r => (r.rows[0] ? Object.values(r.rows[0])[0] : null));
const poser = (hunger, coins = 100) => db.exec(`
  set session_replication_role = replica;
  update public.pets set hunger = ${hunger}, hunger_at = now(), love = 90, love_at = now(), ill_since = null where owner_id = '${A}';
  set session_replication_role = origin;
  update public.profiles set coins = ${coins} where user_id = '${A}'; delete from public.inventory where user_id = '${A}'`);
const qty = id => one(`select coalesce((select qty from public.inventory where user_id = '${A}' and item_id = $1), 0)`, [id]);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1, `${a} ≉ ${b}`);

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}');`);
  await db.exec(lire("schema.sql"));
  await db.exec(lire("migrations/035_plats.sql"));
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [A]);
  await one("select public.register('Glady', 'espagnol')");
  await one("select public.choose_pet('chien', 'renard-roux')");
});
beforeEach(() => poser(20));

test("la boutique propose les plats du lieu, sans leçon à réussir", async () => {
  const st = await one("select public.get_state()"), food = st.shop.filter(i => i.kind === "food");
  for (const id of platsDe("renard")) assert.equal(food.find(i => i.id === id)?.need_lessons, 0, id);
  assert.ok(!food.some(i => i.id.startsWith("chat-")));
});

test("plat simple : 10 pièces, +25 ; plat de fête : 20 pièces, +50, plafonné à 100", async () => {
  let st = await one("select public.buy_item('renard-baies')");
  assert.equal(st.me.coins, 90);
  st = await one("select public.eat('renard-baies')"); near(st.my_pet.hunger, 45); assert.equal(await qty("renard-baies"), 0);
  st = await one("select public.buy_item('renard-truite')"); assert.equal(st.me.coins, 70);
  st = await one("select public.eat('renard-truite')"); near(st.my_pet.hunger, 95);
  await poser(80); await one("select public.buy_item('renard-poulet')");
  st = await one("select public.eat('renard-poulet')"); near(st.my_pet.hunger, 100);
});

test("sans plat, la portion ordinaire, comme avant", async () => {
  await db.exec(`insert into public.inventory (user_id, item_id, qty) values ('${A}', 'croquettes', 2)`);
  near((await one("select public.eat()")).my_pet.hunger, 45);
  assert.equal(await qty("croquettes"), 1);
});

test("refus : rien en réserve, pas de la nourriture, plus faim, réserve pleine, plat d'un autre lieu", async () => {
  await assert.rejects(one("select public.eat('renard-baies')"), /plus de portion/);
  await db.exec(`insert into public.inventory (user_id, item_id, qty) values ('${A}', 'chien-baton', 1), ('${A}', 'renard-baies', 1), ('${A}', 'renard-truite', 5)`);
  await assert.rejects(one("select public.eat('chien-baton')"), /plat introuvable/);
  assert.equal(await qty("chien-baton"), 1);
  await assert.rejects(one("select public.buy_item('renard-truite')"), /déjà assez/);
  await assert.rejects(one("select public.buy_item('chat-saumon')"), /introuvable/);
  await db.exec(`set session_replication_role = replica; update public.pets set hunger = 95, hunger_at = now(); set session_replication_role = origin;`);
  await assert.rejects(one("select public.eat('renard-baies')"), /plus faim/);
  assert.equal(await qty("renard-baies"), 1);
});

test("eat est réservé aux personnes connectées", async () => {
  assert.equal(await one("select has_function_privilege('anon', 'public.eat(text)', 'execute')"), false);
  assert.equal(await one("select has_function_privilege('authenticated', 'public.eat(text)', 'execute')"), true);
  assert.equal(await one("select count(*)::int from pg_proc where proname = 'eat'"), 1);
});
