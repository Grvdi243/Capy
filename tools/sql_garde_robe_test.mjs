// Test des migrations 032 et 033 (garde-robe) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//   npm i --no-save @electric-sql/pglite && node --test tools/sql_garde_robe_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const lire = f => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8"), db = new PGlite();
const [A, B, C] = [1, 2, 3].map(n => `${n}`.repeat(8) + "-1111-1111-1111-111111111111");
async function as(uid, sql) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  return Object.values((await db.query(sql)).rows[0])[0];
}
const rejects = (p, re) => assert.rejects(p, e => re.test(e.message), `attendu ${re}`);
const ligne = (s, id) => s.inventory.find(i => i.id === id);
const mis = s => s.inventory.filter(i => i.used && !["croquettes", "trousse"].includes(i.id)).map(i => i.id).sort();

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');`);
  // La base en ligne : schema.sql sans la garde-robe, avec des objets déjà achetés
  const schema = lire("schema.sql");
  await db.exec(schema.slice(0, schema.lastIndexOf("--  032 : la garde-robe")));
  await as(A, "select public.register('A', 'espagnol')"); await as(A, "select public.choose_pet('chat', 'chat-gris')");
  await as(B, "select public.register('B', 'lingala')"); await as(B, "select public.choose_pet('chien', 'renard-roux')");
  await as(C, "select public.register('C', 'lingala')"); await as(C, "select public.choose_pet('chat', 'chat-blanc')");
  const p = (await db.query("insert into public.pairs default values returning id")).rows[0].id;
  await db.exec(`update public.profiles set pair_id = '${p}', slot = 1 where user_id = '${A}'; update public.profiles set pair_id = '${p}', slot = 2 where user_id = '${B}';`);
  await db.exec(`update public.profiles set coins = 500; insert into public.inventory (user_id, item_id, qty) values ('${A}', 'chat-lampe', 1), ('${A}', 'chat-poisson', 1)`);
});

test("032 seule : relançable, et l'app d'avant voit la même boutique", async () => {
  const avant = await as(A, "select public.get_state()");
  await db.exec(lire("migrations/032_garde_robe.sql")); await db.exec(lire("migrations/032_garde_robe.sql"));
  const apres = await as(A, "select public.get_state()");
  assert.deepEqual(apres.shop, avant.shop);
  assert.equal(apres.inventory.length, avant.inventory.length);
  assert.equal(ligne(apres, "chat-lampe").used, true, "ce qui est déjà acheté reste sorti");
});

test("la santé reste entière : soins en boutique, trousse jamais « rangée » ni montrée à l'autre, maladie visible", async () => {
  const s = await as(A, "select public.get_state()");
  assert.ok(s.shop.some(i => i.id === "trousse" && i.kind === "care"));
  await rejects(as(A, "select public.use_item('trousse', false)"), /introuvable/);
  await db.exec(`update public.pets set health = 10, hunger = 10, hunger_at = now() - interval '30 minutes' where owner_id = '${A}'`);
  const malade = await as(A, "select public.get_state()"), vu = await as(B, "select public.get_state()");
  assert.equal(malade.my_pet.illness?.kind, "fever"); assert.equal(vu.partner_pet.illness?.kind, "fever");
  assert.ok(!vu.partner_items.some(i => i.id === "trousse"));
  const gueri = await as(A, `select public.cure('${malade.my_pet.illness.id}')`);
  assert.equal(gueri.my_pet.sick, false);
  await db.exec(`update public.profiles set coins = 500 where user_id = '${A}'`); // la guérison offre parfois des pièces
});

test("033 : relançable ; chacun ne voit que les objets de son compagnon", async () => {
  await db.exec(lire("migrations/033_garde_robe_objets.sql")); await db.exec(lire("migrations/033_garde_robe_objets.sql"));
  const s = await as(A, "select public.get_state()"), mine = s.shop.filter(i => i.id.startsWith("chat-gris-"));
  assert.equal(mine.length, 20);
  assert.ok(!s.shop.some(i => i.id.startsWith("chat-blanc-") || i.id.startsWith("renard-")));
  await rejects(as(A, "select public.buy_item('chat-blanc-beret')"), /introuvable/);
  await rejects(as(C, "select public.buy_item('chat-gris-feutre')"), /introuvable/);
});

test("un vêtement acheté est mis, et remplace celui du même emplacement", async () => {
  await db.exec(`insert into public.lesson_progress (user_id, lesson_id, best, passed_at) select '${A}', 'es-l' || n, 10, now() from generate_series(1, 12) n`);
  await as(A, "select public.buy_item('chat-gris-impermeable')");
  let s = await as(A, "select public.buy_item('chat-gris-pull-raye')");
  assert.equal(s.me.coins, 500 - 240 - 45);
  assert.deepEqual(mis(s), ["chat-gris-pull-raye", "chat-lampe", "chat-poisson"]);
  s = await as(A, "select public.use_item('chat-gris-impermeable', true)");
  assert.deepEqual(mis(s), ["chat-gris-impermeable", "chat-lampe", "chat-poisson"]);
  s = await as(A, "select public.use_item('chat-gris-pull-raye', false)");
  assert.deepEqual(mis(s), ["chat-gris-impermeable", "chat-lampe", "chat-poisson"], "enlever l'un n'enlève pas l'autre");
  s = await as(A, "select public.use_item('chat-gris-impermeable', false)");
  assert.deepEqual(mis(s), ["chat-lampe", "chat-poisson"]);
});

test("ranger une déco ne range qu'elle ; l'autre ne voit plus ce qui est rangé", async () => {
  await as(A, "select public.use_item('chat-gris-impermeable', true)");
  const s = await as(A, "select public.use_item('chat-lampe', false)");
  assert.deepEqual(mis(s), ["chat-gris-impermeable", "chat-poisson"]);
  const vu = await as(B, "select public.get_state()");
  assert.ok(vu.partner, "les deux comptes sont liés");
  assert.deepEqual(vu.partner_items.map(i => i.id).sort(), ["chat-gris-impermeable", "chat-poisson"]);
  await rejects(as(B, "select public.use_item('chat-lampe', true)"), /introuvable/);
  await rejects(as(A, "select public.use_item('croquettes', false)"), /introuvable/);
  await rejects(as(A, "select public.use_item('chat-poisson', null)"), /manquant/);
});

test("le cadeau du duel vient de son compagnon, et n'habille que si l'emplacement est libre", async () => {
  const vus = new Set();
  for (let i = 0; i < 120; i++) { const { rows: [r] } = await db.query(`select * from public._duel_reward('${C}')`); vus.add(r.item); await db.exec(`delete from public.inventory where user_id = '${C}' and item_id = 'croquettes'`); }
  assert.ok([...vus].some(i => i.startsWith("chat-blanc-")), "la garde-robe est tirée");
  assert.ok(![...vus].some(i => i.startsWith("chat-gris-")));
  const { rows } = await db.query(`select s.slot, count(*)::int n from public.inventory i join public.shop_items s on s.id = i.item_id where i.user_id = '${C}' and i.used and s.slot is not null group by 1`);
  assert.ok(rows.length && rows.every(r => r.n === 1), "un seul objet porté par emplacement");
});

test("droits : les fonctions internes restent fermées", async () => {
  const { rows } = await db.query(`select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as ok from pg_proc p where proname in ('_use_item', '_duel_reward', 'use_item', 'buy_item')`);
  assert.deepEqual(Object.fromEntries(rows.map(r => [r.proname, r.ok])), { _use_item: false, _duel_reward: false, use_item: true, buy_item: true });
});

test("schema.sql complet donne la même base", async () => {
  const neuve = new PGlite();
  await neuve.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$; create schema realtime; create table realtime.messages (topic text, extension text); create function realtime.topic() returns text language sql as $$ select '' $$;`);
  await neuve.exec(lire("schema.sql"));
  assert.equal((await neuve.query("select count(*)::int n from public.shop_items where look is not null")).rows[0].n, 200);
});
