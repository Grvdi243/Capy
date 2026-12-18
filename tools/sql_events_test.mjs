// ============================================================
//  Test de la migration 013 (urgences) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé.
//  Pas dans `npm test` (PGlite n'est pas une dépendance du projet) :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_events_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 013 deux fois (relançable).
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
const one = async (sql, params) => { const r = await db.query(sql, params); return r.rows[0] ? Object.values(r.rows[0])[0] : null; };
const rejects = (p, re) => assert.rejects(p, e => re.test(e.message), `attendu ${re}`);
const setLove = (uid, v) => db.query(`update public.pets set love = $2, love_at = now() where owner_id = $1`, [uid, v]);
// Une urgence passée, insérée à la main (jour = aujourd'hui - n, pour ne pas gêner celle du jour)
const pastEvent = (uid, n, { seen, deadline = "now() - interval '1 minute'", kind = "rain" }) =>
  one(`insert into public.pet_events (owner_id, kind, day, started_at, deadline, seen_at)
       values ($1, $2, current_date - $3::int, now() - interval '4 hours', ${deadline}, ${seen ? "now() - interval '2 hours'" : "null"})
       returning id`, [uid, kind, n]);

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
  const m = readFileSync(ROOT + "migrations/013_urgences.sql", "utf8"); // schema.sql la contient déjà : rejouée = relançable
  await db.exec(m);
  await db.exec(m); // relançable
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
  const code = (await as(A, "select public.create_pair()")).pair.code;
  await as(B, "select public.join_pair($1)", [code]);
  await as(A, "select public.choose_pet('capybara')");      // (choisi pour soi depuis 020) le capybara de Glady
  await as(B, "select public.choose_pet('chat')");  // le chat de Christina
});

test("heure du jour : stable et entre 8 h et 21 h à l'heure du propriétaire", async () => {
  const bad = await one(`
    select count(*) from generate_series(0, 299) n,
      lateral (select public._event_slot('${A}', date '2026-01-01' + n, 'America/Guayaquil') as s) x
    where (x.s at time zone 'America/Guayaquil')::time not between time '08:00' and time '21:00'
       or (x.s at time zone 'America/Guayaquil')::date <> date '2026-01-01' + n`);
  assert.equal(Number(bad), 0);
  const a = await one(`select public._event_slot('${A}', date '2026-03-03', 'Europe/Brussels')`);
  const b = await one(`select public._event_slot('${A}', date '2026-03-03', 'Europe/Brussels')`);
  assert.equal(a.getTime(), b.getTime());
  // environ 2 jours sur 3
  const days = Number(await one(`select count(*) from generate_series(0, 999) n
                                  where public._event_rand('${A}', date '2026-01-01' + n, 'day') < public._event_chance()`));
  assert.ok(days > 600 && days < 740, `jours avec urgence : ${days}`);
});

test("fuseau : un nom valide est gardé, un faux ignoré", async () => {
  await as(A, "select public.set_tz('America/Guayaquil')");
  assert.equal(await one(`select tz from public.profiles where user_id = '${A}'`), "America/Guayaquil");
  await as(A, "select public.set_tz('Pas/Un_Fuseau')");
  assert.equal(await one(`select tz from public.profiles where user_id = '${A}'`), "America/Guayaquil");
  await as(A, "select public.set_tz('Europe/Brussels')");
});

test("014 à 016 : averse (capybara), rideau (chat), guêpes (chien)", async () => {
  await db.exec(readFileSync(ROOT + "migrations/014_urgence_averse.sql", "utf8"));
  assert.deepEqual(await one(`select public._event_kinds('capybara', false, 0)`), ["rain"]);
  assert.deepEqual(await one(`select public._event_kinds('chat', true, 5)`), []);
  await db.exec(readFileSync(ROOT + "migrations/015_urgence_rideau.sql", "utf8"));
  assert.deepEqual(await one(`select public._event_kinds('chat', true, 5)`), ["curtain"]);
  assert.deepEqual(await one(`select public._event_kinds('chien', true, 5)`), []);
  await db.exec(readFileSync(ROOT + "migrations/016_urgence_guepes.sql", "utf8"));
  assert.deepEqual(await one(`select public._event_kinds('chien', true, 5)`), ["wasps"]);
  assert.deepEqual(await one(`select public._event_kinds('capybara', true, 5)`), ["rain"]);
  // la suite repart de 013 : aucune urgence mise en scène
  await db.exec(`create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int)
                   returns text[] language sql immutable as $$ select array[]::text[] $$;`);
});

test("aucune urgence tirée tant qu'aucune n'est mise en scène", async () => {
  await db.exec(`create or replace function public._event_chance() returns real language sql immutable as $$ select 1::real $$;
                 create or replace function public._event_slot(p_owner uuid, p_day date, p_tz text) returns timestamptz
                   language sql stable as $$ select now() - interval '1 minute' $$;`);
  await db.query(`update public.pets set born_at = now() - interval '1 day'`);
  assert.equal((await st(A)).event, null);
  assert.equal(Number(await one(`select count(*) from public.pet_events`)), 0);
  // pour la suite : une urgence par espèce, comme une fois l'app prête
  await db.exec(`create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int)
                   returns text[] language sql immutable as $$
                   select case p_species when 'capybara' then array['rain'] when 'chat' then array['curtain']
                                         else array['wasps'] end $$;`);
});

test("pas d'urgence pour un animal arrivé après l'heure du jour", async () => {
  await db.exec(`create or replace function public._event_chance() returns real language sql immutable as $$ select 1::real $$;
                 create or replace function public._event_slot(p_owner uuid, p_day date, p_tz text) returns timestamptz
                   language sql stable as $$ select now() - interval '1 minute' $$;`);
  await db.query(`update public.pets set born_at = now()`);
  await st(A);
  assert.equal(Number(await one(`select count(*) from public.pet_events`)), 0);
});

test("apparition : une par jour, celle de l'espèce ; l'espion ne la marque pas vue, le propriétaire si", async () => {
  await db.query(`update public.pets set born_at = now() - interval '1 day'`);
  const sb = await st(B); // Christina ouvre : son urgence (chat) et celle de Glady (capybara) apparaissent
  assert.equal(sb.event.kind, "curtain");
  assert.equal(sb.partner_event.kind, "rain");
  assert.equal(await one(`select seen_at from public.pet_events where owner_id = '${A}'`), null);
  const s1 = await st(A);
  assert.equal(s1.event.kind, "rain");
  assert.ok(new Date(s1.event.deadline) - Date.now() > 29 * 60_000, "au moins 30 min une fois vue");
  assert.notEqual(await one(`select seen_at from public.pet_events where owner_id = '${A}'`), null);
  const s2 = await st(A);
  assert.equal(s2.event.id, s1.event.id);
  assert.equal(Number(await one(`select count(*) from public.pet_events where owner_id = '${A}'`)), 1);
});

test("sauvée : +10 amour, une seule fois ; réservée au propriétaire", async () => {
  await setLove(A, 50);
  const id = (await st(A)).event.id;
  await rejects(as(B, "select public.resolve_event($1)", [id]), /urgence terminée/);
  const s = await as(A, "select public.resolve_event($1)", [id]);
  assert.ok(Math.abs(s.my_pet.love - 60) < 0.5, `amour ${s.my_pet.love}`);
  assert.equal(s.event, null);
  const again = await as(A, "select public.resolve_event($1)", [id]); // idempotente : rien de plus
  assert.ok(Math.abs(again.my_pet.love - 60) < 0.5);
  assert.equal(again.event_news.length, 0);
});

test("ratée sans avoir été vue : -5 ; vue : -25 ; dans « Pendant ton absence » jusqu'à mark_seen", async () => {
  await setLove(A, 60);
  await pastEvent(A, 1, { seen: false });
  let s = await st(A);
  assert.ok(Math.abs(s.my_pet.love - 55) < 0.5, `amour ${s.my_pet.love}`);
  await setLove(A, 60);
  await pastEvent(A, 2, { seen: true, kind: "rain" });
  s = await st(A);
  assert.ok(Math.abs(s.my_pet.love - 35) < 0.5, `amour ${s.my_pet.love}`);
  assert.deepEqual(s.event_news.map(n => n.penalty), [5, 25]);
  await st(A); // relire ne punit pas deux fois
  assert.ok(Math.abs((await st(A)).my_pet.love - 35) < 0.5);
  s = await as(A, "select public.mark_seen()");
  assert.equal(s.event_news.length, 0);
});

test("trop tard : resolve refusé ; la pénalité ne rend pas malade d'un coup", async () => {
  await setLove(A, 22);
  const id = await pastEvent(A, 3, { seen: true });
  await rejects(as(A, "select public.resolve_event($1)", [id]), /urgence terminée/);
  const s = await st(A);
  assert.equal(s.my_pet.love, 0);
  assert.equal(s.my_pet.sick, false);
});

test("fonctions internes et table inaccessibles à l'app", async () => {
  await db.exec("set role authenticated");
  try {
    await rejects(db.query(`select public._spawn_event('${A}')`), /permission denied/);
    await rejects(db.query(`select public._settle_events('${A}')`), /permission denied/);
    await rejects(db.query(`select * from public.pet_events`), /permission denied/);
  } finally {
    await db.exec("reset role");
  }
});
