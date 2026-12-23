// ============================================================
//  Test de la migration 038 (La Bombe) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//    node --test --test-concurrency=1 tools/sql_bombe_test.mjs
//  Une seule connexion : les verrous (deux appels au même instant) ne sont pas prouvés ici.
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
const autre = u => (u === A ? B : A);

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const one = async (sql, params) => Object.values((await db.query(sql, params)).rows[0])[0];
const rejects = (p, re) => assert.rejects(p, e => re.test(e.message), `attendu ${re}`);
const coins = async () => [await one(`select coins from public.profiles where user_id = '${A}'`), await one(`select coins from public.profiles where user_id = '${B}'`)];
const porteur = id => one("select holder_id from public.duel_bombs where duel_id = $1", [id]);
const etat = (u, id) => as(u, "select public.bomb_state($1)", [id]);
const repond = (u, id, turn, ok) => as(u, "select public.bomb_answer($1, $2, $3)", [id, turn, ok]);
/** Décale le tour : sa mèche a fini il y a `s` secondes (négatif : il reste du temps). */
const finie = (id, s) => db.query("update public.duel_bombs set turn_starts = now() - make_interval(secs => $2::float8 + 10), turn_ends = now() - make_interval(secs => $2::float8) where duel_id = $1", [id, s]);
const secondes = (a, b) => (Date.parse(b) - Date.parse(a)) / 1000;

async function partie(mise = 10) {
  await db.query("update public.profiles set coins = 100");
  const d = await as(A, "select public.create_duel($1, 'bomb')", [mise]);
  return as(B, "select public.accept_duel($1, 'bomb')", [d.id]);
}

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
  const m = readFileSync(ROOT + "migrations/038_bombe.sql", "utf8");
  await db.exec(m); await db.exec(m); // relançable
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
  const code = (await as(A, "select public.create_pair()")).pair.code;
  await as(B, "select public.join_pair($1)", [code]);
  await as(A, "select public.choose_pet('chien', 'renard-roux')");
  await as(B, "select public.choose_pet('chat', 'chat-blanc')");
});

test("mèches : 10, 7, 3 secondes, puis de plus en plus courtes, jamais sous 2", async () => {
  const f = (v, t) => one("select public._bomb_fuse($1, $2)", [v, t]);
  assert.deepEqual([await f(3, 1), await f(2, 1), await f(1, 1)], [10, 7, 3]);
  assert.deepEqual([await f(3, 6), await f(3, 7), await f(3, 8), await f(3, 9)], [10, 9, 9, 8]);
  assert.equal(await f(1, 40), 2);
});

test("accepter : mises débitées, trois vies chacun, départ dans 8 s, un porteur", async () => {
  const d = await partie(15);
  assert.equal(d.game, "bomb"); assert.equal(d.status, "live");
  assert.deepEqual([d.my_score, d.their_score], [3, 3]);
  assert.deepEqual(await coins(), [85, 85]);
  assert.equal(d.bomb.turn, 1); assert.equal(d.bomb.last, null);
  assert.equal(secondes(d.server_now, d.bomb.starts), 8); assert.equal(secondes(d.bomb.starts, d.bomb.ends), 10);
  const a = await etat(A, d.id), b = await etat(B, d.id);
  assert.notEqual(a.bomb.mine, b.bomb.mine);
  await as(A, "select public.bomb_quit($1)", [d.id]);
});

test("ancienne app : ses appels marchent au tir à la corde, mais ne peuvent pas accepter une bombe", async () => {
  await db.query("update public.profiles set coins = 100");
  const d = await as(A, "select public.create_duel(10, 'bomb')");
  await rejects(as(B, "select public.accept_duel($1)", [d.id]), /jeu différent/);
  assert.deepEqual(await coins(), [100, 100]);
  await as(B, "select public.decline_duel($1)", [d.id]);
  const t = await as(A, "select public.create_duel(p_stake => 10)");
  assert.equal(t.game, "tug"); assert.equal(t.bomb, null);
  const l = await as(B, "select public.accept_duel(p_id => $1)", [t.id]);
  assert.equal(secondes(l.starts_at, l.ends_at), 60); assert.deepEqual([l.my_score, l.their_score], [0, 0]);
  await db.query("update public.duels set starts_at = now() - interval '5 seconds' where id = $1", [t.id]);
  assert.equal((await as(A, "select public.duel_point($1)", [t.id])).my_score, 1);
  await rejects(as(A, "select public.bomb_answer($1, 1, true)", [t.id]), /introuvable/);
  await db.query("update public.duels set ends_at = now() - interval '1 second' where id = $1", [t.id]);
  assert.equal((await as(A, "select public.finish_duel($1)", [t.id])).result, "win");
  await rejects(as(A, "select public.create_duel(10, 'echecs')"), /jeu inconnu/);
});

test("bonne réponse : la bombe change de mains ; seul le porteur, seulement ce tour, une seule fois", async () => {
  const d = await partie(), h = await porteur(d.id);
  await finie(d.id, -5);
  await repond(autre(h), d.id, 1, true);                          // pas son tour : sans effet
  assert.equal(await porteur(d.id), h);
  const r = await repond(h, d.id, 1, true);
  assert.equal(r.bomb.mine, false); assert.equal(r.bomb.turn, 2); assert.equal(r.bomb.last, "ok"); assert.equal(r.bomb.passes, 1);
  assert.ok(Math.abs(secondes(r.server_now, r.bomb.starts) - .7) < .01);
  const encore = await repond(h, d.id, 1, false);                 // rejouée : sans effet
  assert.equal(encore.bomb.turn, 2); assert.deepEqual([encore.my_score, encore.their_score], [3, 3]);
  await rejects(as(h, "select public.duel_point($1)", [d.id]), /introuvable/);
  await as(A, "select public.bomb_quit($1)", [d.id]);
});

test("mauvaise réponse ou réponse trop tardive : une vie en moins, mèche plus courte, la bombe part chez l'autre", async () => {
  const d = await partie(), h = await porteur(d.id);
  await finie(d.id, -5);
  let r = await repond(h, d.id, 1, false);
  assert.deepEqual([r.my_score, r.their_score, r.bomb.last, r.bomb.mine], [2, 3, "wrong", false]);
  assert.ok(Math.abs(secondes(r.server_now, r.bomb.starts) - 4.2) < .01);
  await finie(d.id, 1.2);                                          // en retard, mais dans la tolérance du réseau
  r = await repond(autre(h), d.id, 2, true);
  assert.equal(r.bomb.last, "ok"); assert.equal(secondes(r.bomb.starts, r.bomb.ends), 7);
  await finie(d.id, 1.8);
  r = await repond(h, d.id, 3, true);
  assert.deepEqual([r.my_score, r.bomb.last], [1, "time"]);
  await as(A, "select public.bomb_quit($1)", [d.id]);
});

test("le porteur ne répond plus : celui qui attend fait exploser, une seule fois", async () => {
  const d = await partie(), h = await porteur(d.id);
  await finie(d.id, 1.5);
  assert.equal((await etat(autre(h), d.id)).bomb.turn, 1);         // pas encore
  await finie(d.id, 2.5);
  let r = await etat(autre(h), d.id);
  assert.deepEqual([r.their_score, r.bomb.turn, r.bomb.last, r.bomb.mine], [2, 2, "time", true]);
  r = await etat(autre(h), d.id);
  assert.deepEqual([r.their_score, r.bomb.turn], [2, 2]);
  r = await repond(h, d.id, 1, false);                             // sa réponse arrive après l'explosion d'office
  assert.equal(r.my_score, 2);
  await as(A, "select public.bomb_quit($1)", [d.id]);
});

test("troisième explosion : pot versé une fois, partie finie pour les deux, nouveau duel possible", async () => {
  const d = await partie(20), perdant = await porteur(d.id), gagnant = autre(perdant);
  await db.query("update public.duels set challenger_score = case when challenger_id = $2 then 1 else 3 end, opponent_score = case when opponent_id = $2 then 1 else 3 end where id = $1", [d.id, perdant]);
  await db.query("update public.duels set reward_item = 'coins', reward_qty = 0, winner_id = $2, ends_at = now(), status = 'done' where id <> $1 and winner_id is not null", [d.id, gagnant]); // cadeau déjà reçu aujourd'hui
  await finie(d.id, -5);
  const r = await repond(perdant, d.id, 1, false);
  assert.deepEqual([r.status, r.result, r.my_score, r.their_score, r.bomb.last], ["done", "lose", 0, 3, "wrong"]);
  const g = await etat(gagnant, d.id);
  assert.deepEqual([g.status, g.result], ["done", "win"]);
  const c = await coins(); assert.deepEqual(c, gagnant === A ? [120, 80] : [80, 120]);
  await etat(gagnant, d.id); await as(perdant, "select public.finish_duel($1)", [d.id]); await as(A, "select public.get_state()");
  assert.deepEqual(await coins(), c);
  const e = await as(A, "select public.create_duel(10, 'bomb')"); assert.equal(e.status, "pending");
  await as(A, "select public.decline_duel($1)", [e.id]);
});

test("abandonner : l'autre gagne, même avec moins de vies", async () => {
  const d = await partie(10);
  await db.query("update public.duels set challenger_score = 3, opponent_score = 1 where id = $1", [d.id]);
  const r = await as(A, "select public.bomb_quit($1)", [d.id]);
  assert.deepEqual([r.status, r.result, r.bomb.last], ["done", "lose", "quit"]);
  assert.equal((await coins())[0], 90);
  assert.equal((await as(A, "select public.bomb_quit($1)", [d.id])).status, "done"); // rejoué : sans effet
});

test("les deux disparus : mises rendues même à vies inégales, sauf si le porteur était à sa dernière vie", async () => {
  let d = await partie(20), h = await porteur(d.id);
  await db.query("update public.duels set challenger_score = 3, opponent_score = 2 where id = $1", [d.id]);
  await finie(d.id, 25); await as(A, "select public.get_state()");
  assert.equal((await as(A, "select public.get_state()")).duel.status, "live"); // 25 s : pas encore
  await finie(d.id, 31);
  const s = await as(A, "select public.get_state()");
  assert.deepEqual([s.duel.status, s.duel.result], ["done", "draw"]); assert.deepEqual(await coins(), [100, 100]);

  d = await partie(20); h = await porteur(d.id);
  await db.query("update public.duels set challenger_score = 1, opponent_score = 1 where id = $1", [d.id]);
  await finie(d.id, 31);
  assert.equal((await as(h, "select public.get_state()")).duel.result, "lose");
});

test("se délier pendant ou après une bombe marche, et rien d'interne n'est appelable", async () => {
  const d = await partie(10);
  const s = await as(A, "select public.leave_pair()");
  assert.equal(s.partner, null); assert.deepEqual(await coins(), [100, 100]);
  assert.equal(await one("select count(*)::int from public.duel_bombs where duel_id = $1", [d.id]), 0);
  const peut = (role, f) => one("select has_function_privilege($1, $2, 'execute')", [role, f]);
  for (const f of ["public._bomb_fuse(int, int)", "public._bomb_next(uuid, boolean, text)", "public._settle_duels(uuid)", "public._duel_json(uuid)"]) assert.equal(await peut("authenticated", f), false, f);
  for (const f of ["public.create_duel(int, text)", "public.accept_duel(uuid, text)", "public.bomb_answer(uuid, int, boolean)", "public.bomb_state(uuid)", "public.bomb_quit(uuid)"]) {
    assert.equal(await peut("authenticated", f), true, f); assert.equal(await peut("anon", f), false, f);
  }
  assert.equal(await one("select has_table_privilege('authenticated', 'public.duel_bombs', 'select')"), false);
});
