// Postgres en mémoire uniquement, avec auth.uid() simulé.
// npm i --no-save @electric-sql/pglite && node tools/sql_deco_lieux_test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const sql = file => readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const decor = {
  chat: ["chat-pot-fleuri", "chat-tapis-tisse", "chat-lampe", "chat-bibliotheque"],
  chien: ["chien-boite-lettres", "chien-arche-fleurie", "chien-pommier"],
  capybara: ["capybara-bouee", "capybara-nenuphars", "capybara-ponton"],
};

test("026 : catalogue neuf ou migré, déblocage, achat unique et placement", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select current_setting('request.jwt.claim.sub')::uuid $$;
    create schema realtime;
    create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
  `);
  await db.exec(sql("schema.sql"));
  const ids = Object.values(decor).flat();
  const catalog = async () => (await db.query("select * from public.shop_items where id = any($1) order by id", [ids])).rows;
  const fresh = await catalog();
  assert.equal(fresh.length, ids.length);
  const placeFn = async () => (await db.query("select prosrc from pg_proc where oid = 'public.place_item(text, real, real, real)'::regprocedure")).rows[0].prosrc;
  const freshPlacement = await placeFn();
  // Même résultat sur une installation qui ne possédait pas ces dix articles.
  await db.query("delete from public.shop_items where id = any($1)", [ids]);
  const migration = sql("migrations/026_deco_lieux.sql");
  await db.exec(migration);
  await db.exec(migration);
  assert.deepEqual(await catalog(), fresh);
  assert.equal(await placeFn(), freshPlacement);
  const rpc = async (query, params) => (await db.query("select public." + query + " as result", params)).rows[0].result;
  for (const [species, items] of Object.entries(decor)) {
    await db.exec(`
      select set_config('request.jwt.claim.sub', gen_random_uuid()::text, false);
      insert into auth.users values (auth.uid());
    `);
    await rpc("register($1, 'espagnol')", [species]);
    const initial = await rpc("choose_pet($1)", [species]);
    assert.deepEqual(initial.shop.filter(i => ids.includes(i.id)).map(i => i.id), items);
    assert.ok(!initial.inventory.some(i => ids.includes(i.id)));
    await assert.rejects(rpc("buy_item($1)", [ids.find(id => !items.includes(id))]), /objet introuvable/);
    await assert.rejects(rpc("buy_item($1)", [items.at(-1)]), /pas encore débloqué/);
    await assert.rejects(rpc("place_item($1, 0, 0, 0)", [items[0]]), /objet introuvable/);
    await db.exec(`
      insert into public.lesson_progress (user_id, lesson_id, best, passed_at)
        select auth.uid(), 'es-test-' || i, 10, now() from generate_series(1,10) i;
      update public.profiles set coins = 500 where user_id = auth.uid();
    `);
    let coins = 500;
    for (const id of items) {
      const bought = await rpc("buy_item($1)", [id]);
      coins -= initial.shop.find(i => i.id === id).price;
      assert.equal(bought.me.coins, coins);
      await assert.rejects(rpc("buy_item($1)", [id]), /déjà assez/);
      const placed = await rpc("place_item($1, 1, -2, 0.5)", [id]);
      assert.deepEqual(placed.inventory.find(i => i.id === id), { id, qty: 1, x: 1, z: -2, rot: .5, used: true });
    }
    // La pièce s’agrandit, les poses existantes restent intactes.
    const id = items[0];
    await db.exec(migration);
    assert.deepEqual((await rpc("get_state()")).inventory.find(i => i.id === id), { id, qty: 1, x: 1, z: -2, rot: .5, used: true });
    const place = (x, z) => rpc("place_item($1, $2, $3, 0)", [id, x, z]);
    for (const [x, z] of [[-8, -6], [8, 4.5]]) {
      const state = await place(x, z);
      assert.deepEqual(state.inventory.find(i => i.id === id), { id, qty: 1, x, z, rot: 0, used: true });
    }
    for (const [x, z] of [[-8.01, 0], [8.01, 0], [0, -6.01], [0, 4.51], [null, 0]]) {
      await assert.rejects(place(x, z), /place invalide/);
    }
  }
});
