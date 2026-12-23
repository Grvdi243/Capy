// Postgres en mémoire uniquement, avec auth.uid() simulé.
// npm i --no-save @electric-sql/pglite && node tools/sql_bazar_test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const sql = file => readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";

test("027 : Bazar sur base neuve et après migration", async t => {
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
    insert into auth.users values ('${A}'), ('${B}');
  `);
  await db.exec(sql("schema.sql"));
  const rpc = async (uid, query, params) => {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid]);
    await db.exec("set role authenticated");
    try {
      return (await db.query("select public." + query + " as result", params)).rows[0].result;
    } finally {
      await db.exec("reset role");
    }
  };
  const state = uid => rpc(uid, "get_state()");
  const prank = level => rpc(A, "prank_mess(p_level => $1)", [level]);
  const repair = (how, id) => rpc(B, "repair_mess(p_how => $1, p_id => $2)", [how, id]);
  const funds = (uid, amount) => db.query("update public.profiles set coins = $1 where user_id = $2", [amount, uid]);
  await rpc(A, "register('Alice', 'espagnol')");
  await rpc(B, "register('Bruno', 'lingala')");
  await funds(A, 100);
  await assert.rejects(prank(1), /pas encore de paire/);
  const code = (await rpc(A, "create_pair()")).pair.code;
  await rpc(B, "join_pair($1)", [code]);
  await rpc(A, "choose_pet('capybara')");
  await assert.rejects(prank(1), /pas encore d'animal/);
  await rpc(B, "choose_pet('chat')");
  for (const level of [null, 0, -1, 4]) await assert.rejects(prank(level), /niveau invalide/);
  assert.equal((await state(A)).me.coins, 100);
  const first = await prank(1);
  assert.equal(first.me.coins, 85);
  assert.equal(first.social.partner_mess.item, null);

  const definitions = async () => (await db.query(`
    select pg_get_functiondef(oid) from pg_proc where pronamespace = 'public'::regnamespace
      and proname in ('_mess_price', '_social_json', 'prank_mess', 'repair_mess') order by proname
  `)).rows;
  const fresh = await definitions();
  // Reconstituer une farce antérieure à 027 et les deux signatures à retirer.
  await db.exec(`
    drop function public.prank_mess(integer), public.repair_mess(text, uuid),
                  public._mess_price(integer), public._social_json(uuid, uuid);
    alter table public.pranks drop column level;
    create function public.prank_mess() returns json language sql as $$ select null::json $$;
    create function public.repair_mess(text) returns json language sql as $$ select null::json $$;
  `);
  const migration = sql("migrations/027_bazar.sql");
  await db.exec(migration);
  await db.exec(migration);
  await db.exec(sql("migrations/031_sante_et_compagnons.sql")); // 027 recollée : 031 remet la santé dans prank_mess
  await db.exec(sql("migrations/041_lettres.sql")); // … et 041 les lettres dans _social_json
  assert.deepEqual(await definitions(), fresh);
  const legacy = (await state(B)).social.mess;
  assert.equal(legacy.id, first.social.partner_mess.id);
  assert.equal(legacy.level, 1);
  assert.equal(legacy.price, 15);
  assert.equal(legacy.item, null);
  await assert.rejects(rpc(A, "prank_mess()"), { code: "42883" });
  await assert.rejects(rpc(B, "repair_mess('coins')"), { code: "42883" });
  await assert.rejects(db.exec("update public.pranks set level = 4"), { code: "23514" });
  await assert.rejects(db.exec("update public.pranks set level = null"), { code: "23502" });
  await funds(B, 0);
  await repair("quiz", legacy.id);
  assert.equal((await state(B)).me.coins, 0);
  await db.exec(`insert into public.inventory (user_id, item_id, qty, pos_x, pos_z, rot)
                 values ('${B}', 'chat-pot-fleuri', 1, 1, -2, 0.5)`);
  const inventory = (await state(B)).inventory;
  for (const [level, price] of [[1, 15], [2, 25], [3, 35]]) {
    await funds(A, price - 1);
    await assert.rejects(prank(level), /pas assez de pièces/);
    assert.equal((await state(A)).me.coins, price - 1);
    await funds(A, price);
    const sent = await prank(level);
    assert.equal(sent.me.coins, 0);
    assert.equal(sent.social.tokens, 0);
    const mess = (await state(B)).social.mess;
    assert.equal(mess.level, level);
    assert.equal(mess.price, price);
    assert.equal(mess.item, "chat-pot-fleuri");
    const { expires_at, ...shared } = mess;
    assert.equal(Date.parse(expires_at) - Date.parse(mess.created_at), 48 * 3600000);
    assert.deepEqual(sent.social.partner_mess, shared);
    await funds(A, 100);
    await assert.rejects(prank(1), /déjà le bazar/);
    await assert.rejects(rpc(A, "repair_mess('coins', $1)", [mess.id]), /rien à réparer/);
    assert.equal((await state(A)).me.coins, 100);
    await funds(B, price - 1);
    await assert.rejects(repair("coins", mess.id), /pas assez de pièces/);
    assert.equal((await state(B)).me.coins, price - 1);
    await funds(B, price);
    for (const how of [null, "magie"]) await assert.rejects(repair(how, mess.id), /réparation inconnue/);
    for (const id of [null, legacy.id]) await assert.rejects(repair("coins", id), /rien à réparer/);
    assert.equal((await state(B)).me.coins, price);
    const repaired = await repair("coins", mess.id);
    assert.equal(repaired.me.coins, 0);
    assert.deepEqual(repaired.inventory, inventory);
    assert.equal(repaired.social.mess, null);
    assert.equal((await state(A)).social.partner_mess, null);
    await assert.rejects(repair("coins", mess.id), /rien à réparer/);
  }

  await rpc(A, "complete_lesson('es-l1', 10, 10)");
  await rpc(B, "complete_lesson('ln-l1', 10, 10)");
  await funds(A, 34);
  await assert.rejects(prank(3), /pas assez de pièces/);
  assert.equal((await state(B)).social.shield, true);
  await funds(A, 100);
  const blocked = await prank(3);
  assert.equal(blocked.me.coins, 65);
  assert.equal(blocked.social.tokens, 1);
  assert.equal(blocked.social.partner_mess, null);
  assert.deepEqual((await db.query("select level from public.pranks where resolution = 'shield'")).rows, [{ level: 3 }]);
  const protectedPlayer = (await state(B)).social;
  assert.equal(protectedPlayer.shield, false);
  assert.equal(protectedPlayer.mess, null);
  assert.ok(protectedPlayer.news.some(n => n.type === "blocked"));
  const active = (await prank(3)).social.partner_mess;
  await db.exec(`update public.pets set love = 50, love_at = now(), hunger = 100, hunger_at = now() where owner_id = '${B}'`);
  const love = (await rpc(B, "pet()")).my_pet.love;
  assert.ok(Math.abs(love - 60) < 0.1, `caresse réduite de moitié, amour ${love}`);
  await funds(B, 100);
  await db.exec("update public.pranks set created_at = now() - interval '49 hours' where resolved_at is null");
  await assert.rejects(repair("coins", active.id), /rien à réparer/);
  const expired = await state(B);
  assert.equal(expired.me.coins, 100);
  assert.equal(expired.social.mess, null);
  assert.ok((await state(A)).social.news.some(n => n.type === "mess_end" && n.how === "expired"));
  for (const fn of ["prank_mess(integer)", "repair_mess(text,uuid)", "_mess_price(integer)", "_social_json(uuid,uuid)"]) {
    const { rows } = await db.query(`select has_function_privilege('authenticated', $1, 'execute') as member,
                                          has_function_privilege('anon', $1, 'execute') as guest`, [fn]);
    assert.deepEqual(rows[0], { member: !fn.startsWith("_"), guest: false }, fn);
  }
});
