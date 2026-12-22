// Test de la migration 037 (choix libre) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//   npm i --no-save @electric-sql/pglite && node --test tools/sql_choix_libre_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { COMPAGNONS } from "../js/compagnons.js";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const looks = Object.keys(COMPAGNONS), uid = n => `${n}`.padStart(8, "0") + "-1111-1111-1111-111111111111";
const as = async (u, sql) => {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]);
  return Object.values((await db.query(sql)).rows[0])[0];
};
const un = async sql => (await db.query(sql)).rows[0];
const ancien = async (u, lieu, objets = {}) => { // un animal d'avant les compagnons
  await db.exec(`insert into auth.users values ('${u}')`);
  await as(u, "select public.register('Test', 'lingala')");
  await as(u, `select public.choose_pet('${lieu}')`);
  await as(u, "select public.name_pet('Mimi')");
  await db.exec(`update public.pets set xp = 289 where owner_id = '${u}'; update public.profiles set coins = 7 where user_id = '${u}'`);
  for (const [id, qty] of Object.entries(objets)) await db.exec(`insert into public.inventory (user_id, item_id, qty) values ('${u}', '${id}', ${qty}) on conflict (user_id, item_id) do update set qty = excluded.qty`);
};
const sac = async u => (await db.query(`select item_id from public.inventory where user_id = '${u}' order by 1`)).rows.map(r => r.item_id);

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;`);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  await db.exec(readFileSync(ROOT + "migrations/037_choix_libre.sql", "utf8")); // relançable
});

test("chaque apparence de l'app s'ouvre à un ancien animal, dans son bon lieu", async () => {
  for (const [i, look] of looks.entries()) {
    const u = uid(100 + i); await ancien(u, "capybara");
    const s = await as(u, `select public.choose_look('${look}')`);
    assert.equal(s.my_pet.look, look); assert.equal(s.my_pet.species, COMPAGNONS[look].species);
  }
});

test("changer de lieu : objets de l'ancien remboursés au prix, le reste ne bouge pas", async () => {
  const u = uid(1); await ancien(u, "capybara", { "capybara-hamac": 1, "capybara-bain-yuzu": 1, "capybara-balle": 1, trousse: 2 });
  const { prix } = await un("select sum(price)::int as prix from public.shop_items where id in ('capybara-hamac', 'capybara-bain-yuzu', 'capybara-balle')");
  await db.exec(`insert into public.pet_events (owner_id, kind, day, started_at, deadline) values ('${u}', 'rain', current_date, now(), now() + interval '2 hours')`);
  const s = await as(u, "select public.choose_look('lemur-cendre')");
  assert.ok(prix > 0); assert.equal(s.me.coins, 7 + prix);
  assert.equal(s.my_pet.name, "Mimi"); assert.equal(s.my_pet.xp, 289);
  assert.deepEqual(await sac(u), ["croquettes", "trousse"]);
  assert.equal((await un(`select count(*)::int as n from public.pet_events where owner_id = '${u}' and kind = 'rain' and resolved_at is null`)).n, 0);
  await assert.rejects(as(u, "select public.choose_look('caneton')"), /déjà choisi/);
  assert.equal((await un(`select coins from public.profiles where user_id = '${u}'`)).coins, 7 + prix);
});

test("rester dans son lieu : on garde ses objets, rien n'est remboursé", async () => {
  const u = uid(2); await ancien(u, "chat", { "chat-balle-grelot": 1 });
  const s = await as(u, "select public.choose_look('chat-gris')");
  assert.equal(s.me.coins, 7); assert.ok((await sac(u)).includes("chat-balle-grelot"));
});

test("refus : apparence vide ou inconnue ; réservé aux connectés", async () => {
  const u = uid(3); await ancien(u, "chien");
  await assert.rejects(as(u, "select public.choose_look(null)"), /manquante/);
  await assert.rejects(as(u, "select public.choose_look('dragon')"), /inconnue/);
  const peut = async r => (await un(`select has_function_privilege('${r}', 'public.choose_look(text)', 'execute') as p`)).p;
  assert.equal(await peut("anon"), false); assert.equal(await peut("authenticated"), true);
});
