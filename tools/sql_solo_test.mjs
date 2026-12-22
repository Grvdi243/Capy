// ============================================================
//  Test de la migration 020 (mode solo, se délier) contre un vrai Postgres en mémoire (PGlite),
//  auth.uid() simulé. Pas dans `npm test` (PGlite n'est pas une dépendance du projet) :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_solo_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 020 deux fois (relançable).
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222";
const C = "33333333-3333-3333-3333-333333333333";

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const st = uid => as(uid, "select public.get_state()");
const one = async (sql, params) => Object.values((await db.query(sql, params)).rows[0])[0];
const rejects = (p, re) => assert.rejects(p, e => re.test(e.message), `attendu ${re}`);

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime;
    create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/020_solo.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  await db.exec("drop function if exists public.choose_pet(text)"); // 020 rejouée après 028 : l'ancienne signature revient
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
  await as(C, "select public.register('Solo', 'espagnol')");
});

test("seul : on choisit son propre animal, une seule fois, et tout marche sans lien", async () => {
  let s = await as(C, "select public.choose_pet('chien')");
  assert.equal(s.my_pet.species, "chien");
  assert.equal(s.partner, null);
  await rejects(as(C, "select public.choose_pet('chat')"), /déjà choisi/);
  assert.equal(await one(`select qty from public.inventory where user_id = '${C}' and item_id = 'croquettes'`), 3);
  s = await as(C, "select public.feed(5)");
  assert.equal(s.me.coins, 10);
  await as(C, "select public.pet()");
  await as(C, "select public.eat()");
  assert.equal(await one(`select count(*)::int from public.events where actor_id = '${C}' and pair_id is null`), 4); // choose, feed, pet, eat
});

test("deux seuls avec leur animal se lient ; le plafond de pièces survit à la paire quittée", async () => {
  await as(A, "select public.choose_pet('chat')");
  await as(B, "select public.choose_pet('capybara')");
  await as(B, "select public.create_pair()");              // B crée sa paire, puis rejoint celle de A
  await as(B, "select public.feed(5)");                     // journal noté avec la paire de B
  const code = (await as(A, "select public.create_pair()")).pair.code;
  const s = await as(B, "select public.join_pair($1)", [code]);
  assert.equal(s.partner.name, "Glady");
  assert.equal(s.partner_pet.species, "chat");
  assert.equal(s.my_pet.species, "capybara");
  assert.equal(await one(`select count(*)::int from public.events where actor_id = '${B}' and kind = 'feed'`), 1); // pas effacé
  assert.equal((await st(A)).partner_pet.species, "capybara");
});

test("se délier : duel en cours remboursé, bazar disparu, chacun garde son animal", async () => {
  await as(A, "select public.feed(5)");
  await as(A, "select public.create_duel(10)");
  const duel = await one("select id from public.duels where status = 'pending'");
  await as(B, "select public.accept_duel($1)", [duel]);
  const coinsA = (await st(A)).me.coins, coinsB = (await st(B)).me.coins;
  const pair = await one(`select pair_id from public.profiles where user_id = '${A}'`);
  await db.exec(`insert into public.pranks (pair_id, from_id, to_id, kind) values ('${pair}', '${A}', '${B}', 'mess')`);

  const s = await as(A, "select public.leave_pair()");
  assert.equal(s.partner, null);
  assert.equal(s.me.coins, coinsA + 10);
  const sb = await st(B);
  assert.equal(sb.partner, null);
  assert.equal(sb.me.coins, coinsB + 10);
  assert.equal(sb.my_pet.species, "capybara");
  assert.equal(s.my_pet.species, "chat");
  assert.equal(await one(`select count(*)::int from public.pairs where id = '${pair}'`), 0);
  assert.equal(await one(`select count(*)::int from public.pranks where to_id = '${B}'`), 0);
  assert.ok(await one(`select count(*)::int from public.events where actor_id = '${A}'`) > 0); // journal gardé
});

test("se délier sans lien est refusé ; après, on peut se relier à quelqu'un d'autre", async () => {
  await rejects(as(A, "select public.leave_pair()"), /pas encore relié/);
  const code = (await as(C, "select public.create_pair()")).pair.code;
  const s = await as(A, "select public.join_pair($1)", [code]);
  assert.equal(s.partner.name, "Solo");
  assert.equal(s.partner_pet.species, "chien");
});
