// ============================================================
//  Test de la migration 010 (farces et gentillesses) contre un vrai Postgres en mémoire (PGlite),
//  auth.uid() simulé. Pas dans `npm test` (PGlite n'est pas une dépendance du projet) :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_social_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 010 deux fois (relançable).
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const st = uid => as(uid, "select public.get_state()");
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
    insert into auth.users values ('${A}'), ('${B}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/010_social.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
  const code = (await as(A, "select public.create_pair()")).pair.code;
  await as(B, "select public.join_pair($1)", [code]);
  await as(A, "select public.choose_pet('capybara')");
  await as(B, "select public.choose_pet('chat')");
});

test("jetons : un par leçon toutes les 12 h, réserve de 3 ; bouclier", async () => {
  await as(A, "select public.complete_lesson('es-l1', 9, 10)");
  await as(A, "select public.complete_lesson('es-l1', 10, 10)"); // révision tout de suite : rien
  let s = (await st(A)).social;
  assert.equal(s.tokens, 1);
  assert.equal(s.shield, true);
  await as(A, "select public.complete_lesson('es-l2', 7, 10)"); // ratée : rien
  assert.equal((await st(A)).social.tokens, 1);
  for (const l of ["es-l2", "es-l3", "es-l4"]) await as(A, `select public.complete_lesson('${l}', 8, 10)`);
  assert.equal((await st(A)).social.tokens, 3); // plafond
  await db.exec(`update public.profiles set action_tokens = 1 where user_id = '${A}';
                 update public.lesson_progress set last_pass_at = now() - interval '13 hours' where user_id = '${A}' and lesson_id = 'es-l1'`);
  await as(A, "select public.complete_lesson('es-l1', 8, 10)"); // révision 13 h plus tard : +1
  assert.equal((await st(A)).social.tokens, 2);
});

test("le bouclier bloque une farce, l'auteur perd son jeton, la victime le voit", async () => {
  await as(B, "select public.complete_lesson('ln-b1', 10, 10)");
  const before = (await st(A)).social.tokens;
  const s = (await as(A, "select public.prank_mess()")).social;
  assert.equal(s.tokens, before - 1);
  assert.equal(s.partner_mess, null);
  const sb = (await st(B)).social;
  assert.equal(sb.shield, false);
  assert.equal(sb.mess, null);
  assert.deepEqual(sb.news.map(n => n.type), ["blocked"]);
  await as(B, "select public.mark_seen()");
  assert.equal((await st(B)).social.news.length, 0);
});

test("bazar : une déco renversée, un seul à la fois, caresses réduites, réparé par quiz", async () => {
  await db.exec(`insert into public.inventory (user_id, item_id, qty)
                 select '${B}', id, 1 from public.shop_items where kind = 'decor' and species = 'capybara' limit 1`);
  const s = (await as(A, "select public.prank_mess()")).social;
  assert.ok(s.partner_mess?.item, "une déco choisie");
  await db.exec(`update public.profiles set action_tokens = 2 where user_id = '${A}'`);
  await rejects(as(A, "select public.prank_mess()"), /déjà le bazar/);
  const sb = (await st(B)).social;
  assert.equal(sb.mess.item, s.partner_mess.item);
  assert.deepEqual(sb.news.map(n => n.type), ["mess"]);
  // il boude : +2 au lieu de +4 (ventre plein)
  await db.exec(`update public.pets set love = 50, love_at = now(), hunger = 100, hunger_at = now() where owner_id = '${B}'`);
  await as(B, "select public.pet()");
  const love = (await st(B)).my_pet.love;
  assert.ok(love > 51.9 && love < 52.1, `amour ${love}`);
  await as(B, "select public.repair_mess('quiz')");
  assert.equal((await st(B)).social.mess, null);
  const news = (await st(A)).social.news;
  assert.deepEqual(news.map(n => [n.type, n.how]), [["mess_end", "quiz"]]);
});

test("réparer avec des pièces : 15, refusé sans assez", async () => {
  await as(A, "select public.prank_mess()");
  await db.exec(`update public.profiles set coins = 10 where user_id = '${B}'`);
  await rejects(as(B, "select public.repair_mess('coins')"), /pas assez de pièces/);
  await rejects(as(B, "select public.repair_mess('magie')"), /inconnue/);
  await db.exec(`update public.profiles set coins = 20 where user_id = '${B}'`);
  const s = await as(B, "select public.repair_mess('coins')");
  assert.equal(s.me.coins, 5);
  await rejects(as(B, "select public.repair_mess('quiz')"), /rien à réparer/);
});

test("le bazar disparaît seul après 48 h", async () => {
  await db.exec(`update public.profiles set action_tokens = 1 where user_id = '${A}'`);
  await as(A, "select public.prank_mess()");
  await db.exec(`update public.pranks set created_at = now() - interval '49 hours' where resolved_at is null`);
  assert.equal((await st(B)).social.mess, null);
  assert.ok((await st(A)).social.news.some(n => n.type === "mess_end" && n.how === "expired"));
});

test("pas de farce sans jeton", async () => {
  await db.exec(`update public.profiles set action_tokens = 0 where user_id = '${A}'`);
  await rejects(as(A, "select public.prank_mess()"), /pas de jeton/);
});

test("offrir à manger : 10 pièces, +1 portion, 3 par jour, réserve plafonnée", async () => {
  await as(B, "select public.mark_seen()");
  await db.exec(`update public.profiles set coins = 100 where user_id = '${A}';
                 update public.inventory set qty = 3 where user_id = '${B}' and item_id = 'croquettes'`);
  const s = await as(A, "select public.gift_food()");
  assert.equal(s.me.coins, 90);
  const qty = (await st(B)).inventory.find(i => i.id === "croquettes").qty;
  assert.equal(qty, 4);
  assert.deepEqual((await st(B)).social.news.map(n => [n.type, n.qty]), [["gift", 1]]);
  await as(A, "select public.gift_food()");
  await as(A, "select public.gift_food()");
  await rejects(as(A, "select public.gift_food()"), /trois cadeaux/);
  await db.exec(`delete from public.gifts; update public.inventory set qty = 10 where user_id = '${B}' and item_id = 'croquettes'`);
  await rejects(as(A, "select public.gift_food()"), /pleine/);
  await db.exec(`update public.inventory set qty = 3 where user_id = '${B}' and item_id = 'croquettes';
                 update public.profiles set coins = 5 where user_id = '${A}'`);
  await rejects(as(A, "select public.gift_food()"), /pas assez/);
});

test("mot doux : sens caché jusqu'à la traduction, 5 pièces une fois par jour", async () => {
  await as(B, "select public.send_note($1, $2)", ["Te quiero  mucho,\r\n\n\n\nmi amor ", "Je t'aime beaucoup, mon amour"]);
  let n = (await st(A)).social.notes_in[0];
  assert.equal(n.body, "Te quiero mucho,\n\nmi amor");
  assert.equal(n.meaning, null);
  assert.equal(n.opened, false);
  await as(A, "select public.open_note($1)", [n.id]);
  assert.equal((await st(A)).social.notes_in[0].opened, true);
  const coins = (await st(A)).me.coins;
  const s = await as(A, "select public.answer_note($1, $2)", [n.id, "Je t'aime beaucoup mon amour"]);
  assert.equal(s.me.coins, coins + 5);
  assert.equal(s.social.notes_in[0].meaning, "Je t'aime beaucoup, mon amour");
  await rejects(as(A, "select public.answer_note($1, $2)", [n.id, "encore"]), /introuvable/);
  assert.equal((await st(B)).social.notes_out[0].answer, "Je t'aime beaucoup mon amour");
  // 2e lettre le même jour : pas de pièces
  await db.exec(`update public.notes set created_at = now() - interval '1 minute'`);
  await as(B, "select public.send_note('Hola', 'Salut')");
  n = (await st(A)).social.notes_in[0];
  const s2 = await as(A, "select public.answer_note($1, 'Salut')", [n.id]);
  assert.equal(s2.me.coins, coins + 5);
});

test("mot doux : textes refusés, rythme, et on ne répond qu'à ses propres lettres", async () => {
  await rejects(as(B, "select public.send_note($1, 'x')", ["a\u0007b"]), /invalide/);
  await rejects(as(B, "select public.send_note('   ', 'x')"), /invalide/);
  await rejects(as(B, "select public.send_note($1, 'x')", ["a".repeat(201)]), /invalide/);
  await db.exec(`update public.notes set created_at = now() - interval '1 minute'`);
  await as(B, "select public.send_note('Uno', 'Un')");
  await rejects(as(B, "select public.send_note('Dos', 'Deux')"), /une lettre à la fois/);
  const id = (await st(A)).social.notes_in[0].id;
  await rejects(as(B, "select public.answer_note($1, 'x')", [id]), /introuvable/); // c'est la sienne
  for (let k = 0; k < 2; k++) {
    await db.exec(`update public.notes set created_at = now() - interval '1 minute'`);
    await as(B, `select public.send_note('n${k}', 'n${k}')`);
  }
  await db.exec(`update public.notes set created_at = now() - interval '1 minute'`);
  await rejects(as(B, "select public.send_note('trop', 'trop')"), /attends/);
});

test("droits : RPC pour authenticated, fonctions internes et tables fermées", async () => {
  const can = async (role, fn) => (await db.query(`select has_function_privilege('${role}', '${fn}', 'execute') as ok`)).rows[0].ok;
  for (const fn of ["public.prank_mess()", "public.repair_mess(text)", "public.gift_food()", "public.send_note(text, text)",
                    "public.open_note(uuid)", "public.answer_note(uuid, text)", "public.mark_seen()"]) {
    assert.equal(await can("authenticated", fn), true, fn);
    assert.equal(await can("anon", fn), false, fn);
  }
  for (const fn of ["public._note_text(text)", "public._expire_pranks(uuid)", "public._partner_of(public.profiles)", "public._social_json(uuid, uuid)"]) {
    assert.equal(await can("authenticated", fn), false, fn);
  }
  for (const t of ["pranks", "gifts", "notes"]) {
    const r = (await db.query(`select has_table_privilege('authenticated', 'public.${t}', 'select') as ok`)).rows[0].ok;
    assert.equal(r, false, t);
  }
});
