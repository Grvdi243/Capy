// ============================================================
//  Test de la migration 024 (santé : jauge, maladies, soins)
//  contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_sante_test.mjs
//  Rejoue schema.sql (qui contient tout jusqu'à 023) puis 024 deux fois (relançable).
// ============================================================
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111";
const DAY = "2026-12-21"; // un jour quelconque, fuseau UTC : 08:00 = 08:00Z

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const one = (sql, params) => db.query(sql, params).then(r => (r.rows[0] ? Object.values(r.rows[0])[0] : null));
const near = (a, b, eps = 0.1) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

// Écrit l'animal sans passer par les déclencheurs (mode réplication) : pour poser un état précis
async function raw(set) {
  await db.exec(`
    set session_replication_role = replica;
    update public.pets set ${set} where owner_id = '${A}';
    set session_replication_role = origin;`);
}
// Simule le temps : recule hunger_at, love_at et health_at de N heures
const setPet = hours => raw(`hunger_at = hunger_at - interval '${hours} hours',
  love_at = love_at - interval '${hours} hours', health_at = health_at - interval '${hours} hours'`);
// Santé calculée à un instant donné, fuseau UTC
const healthAt = at => one(`select public._health(p, $1::timestamptz, 'UTC') from public.pets p where owner_id = '${A}'`, [at]);
const stored = () => db.query(`select health, health_at, now() as now from public.pets where owner_id = '${A}'`).then(r => r.rows[0]);

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime;
    create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/024_sante.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(A, "select public.choose_pet('chat')");
  // Test seulement : le fuseau POSIX qui met « maintenant » (le vrai now()) à h heures, UTC virtuel.
  // '<V>-02:00' = UTC+2 (signe inversé en POSIX).
  await db.exec(`
    create function public.test_tz_at(h real) returns text language sql stable as $$
      select '<V>' || case when o >= 0 then '-' else '+' end || to_char(make_interval(secs => abs(o)), 'HH24:MI:SS')
        from (select (((h * 3600 - extract(epoch from (now() at time zone 'UTC')::time))::numeric + 129600) % 86400 - 43200) as o) x
    $$;`);
});

beforeEach(async () => {
  await db.exec(`update public.profiles set tz = 'UTC'`);
  await db.exec(`update public.pets set gauges_locked = false`);
  await raw(`hunger = 100, hunger_at = now(), love = 100, love_at = now(), health = 100, health_at = now(), ill_since = null`);
});

test("négligé 8 h de jour : santé sous 30", async () => {
  // Plein à 08:00 : l'amour (−20/h) passe sous 20 à 12:00 ; le ventre (−12/h) à 14:40
  await raw(`hunger = 100, hunger_at = '${DAY} 08:00Z', love = 100, love_at = '${DAY} 08:00Z',
             health = 100, health_at = '${DAY} 08:00Z'`);
  const at20 = await healthAt(`${DAY} 20:00Z`); // 8 h de négligence : 100 − 72
  assert.ok(at20 < 30, `santé ${at20}`);
  near(at20, 28);
  const at1940 = await healthAt(`${DAY} 19:40Z`); // 7 h 40 : 100 − 69
  assert.ok(at1940 >= 30, `santé ${at1940}`);
});

test("la nuit ne compte pas", async () => {
  // Plein à 18:00 : amour sous 20 à 22:00, ventre sous 20 à 00:40 ; santé figée à 70 à 22:00
  await raw(`hunger = 100, hunger_at = '${DAY} 18:00Z', love = 100, love_at = '${DAY} 18:00Z',
             health = 70, health_at = '${DAY} 22:00Z'`);
  near(await healthAt(`2026-12-22 08:00Z`), 70);
  near(await healthAt(`2026-12-22 09:00Z`), 61); // le matin, ça reprend
});

test("remonte de 6/h quand il va bien", async () => {
  await raw(`health = 40, health_at = '${DAY} 08:00Z', hunger_at = '${DAY} 08:00Z', love_at = '${DAY} 08:00Z'`);
  near(await healthAt(`${DAY} 09:00Z`), 46);
  // Jusqu'à ce que l'amour passe sous 50 (10:30) : +15, puis plus rien
  near(await healthAt(`${DAY} 11:00Z`), 55);
  await raw(`health = 98`);
  near(await healthAt(`${DAY} 09:00Z`), 100); // plafonnée
});

test("malade : ne remonte pas", async () => {
  await raw(`health = 40, health_at = '${DAY} 08:00Z', hunger_at = '${DAY} 08:00Z', love_at = '${DAY} 08:00Z',
             ill_since = '${DAY} 07:00Z'`);
  near(await healthAt(`${DAY} 09:00Z`), 40);
});

test("simulation 14 jours, joueur assidu (repas + caresses à 8 h, 13 h et 19 h)", async () => {
  // Le temps avance en reculant les dates ; le fuseau place « maintenant » à l'heure voulue.
  // Le repas et les caresses passent par de vrais update : le déclencheur fige la santé.
  const visits = [8, 13, 19];
  let last = 8, min = 100;
  for (let day = 0; day < 14; day++) {
    for (const h of visits) {
      await setPet((h - last + 24) % 24); // 0 la première fois
      last = h;
      await db.exec(`update public.profiles set tz = public.test_tz_at(${h})`);
      const health = await one(`select public._health(p, now(), (select tz from public.profiles where user_id = p.owner_id))
                                  from public.pets p where owner_id = '${A}'`);
      assert.ok(health > 60, `jour ${day}, ${h} h : santé ${health}`);
      min = Math.min(min, health);
      await db.exec(`update public.pets set hunger = 100, hunger_at = now() where owner_id = '${A}'`); // repas
      await db.exec(`update public.pets set love = 100, love_at = now() where owner_id = '${A}'`); // 5 caresses
    }
  }
  assert.ok(min > 60, `minimum ${min}`);
});

test("le déclencheur fige la santé quand ventre ou amour changent", async () => {
  // 1 h de bien-être (+6) puis une caresse : la santé est recalculée et datée de maintenant
  await setPet(1);
  await raw(`health = 40`);
  await db.exec(`update public.pets set love = 100, love_at = now() where owner_id = '${A}'`);
  const s = await stored();
  near(s.health, 46);
  assert.ok(Math.abs(s.health_at - s.now) < 2000, "health_at = maintenant");
});

test("le déclencheur ajoute l'écart", async () => {
  await raw(`health = 30`);
  await db.exec(`update public.pets set health = health + 40, love_at = now() where owner_id = '${A}'`);
  near((await stored()).health, 70);
  // recalcul à partir des anciennes valeurs, puis l'écart : 50 + 6 (1 h de bien-être) − 30
  await raw(`health = 50`);
  await setPet(1);
  await db.exec(`update public.pets set health = health - 30 where owner_id = '${A}'`);
  near((await stored()).health, 26);
});

test("verrouillé : 100", async () => {
  // 3 jours sans soin, verrouillé : 100 calculé
  await raw(`hunger = 0, love = 0, health = 100`);
  await setPet(72);
  await raw(`gauges_locked = true`);
  assert.equal(await healthAt(new Date().toISOString()), 100);
});

test("verrouillé : le déclencheur de la santé passe avant pets_lock", async () => {
  // Ventre et amour à 0 depuis 24 h (14 h de jour) : santé calculée 0. Si pets_lock passait d'abord
  // (santé 100), le déclencheur de la santé ajouterait l'écart à 0 : 0 + (100 − 80) = 20.
  await raw(`health = 80, hunger = 0, love = 0`);
  await setPet(24);
  await db.exec(`update public.pets set gauges_locked = true where owner_id = '${A}'`);
  assert.equal((await stored()).health, 100);
  // Puis un update qui écrit hunger_at / love_at : reste à 100, sans maladie
  await db.exec(`update public.pets set hunger_at = now() - interval '3 days', love_at = now() - interval '3 days',
                 hunger = 0, love = 0 where owner_id = '${A}'`);
  const p = (await db.query(`select health, ill_since, hunger_at from public.pets where owner_id = '${A}'`)).rows[0];
  assert.equal(p.health, 100);
  assert.equal(p.ill_since, null);
  assert.equal(p.hunger_at.getUTCFullYear(), 2999);
});

test("déverrouillé : repart de 100 maintenant", async () => {
  await raw(`gauges_locked = true, health = 100`);
  await db.exec(`update public.pets set gauges_locked = false where owner_id = '${A}'`);
  const s = await stored();
  assert.equal(s.health, 100);
  assert.ok(Math.abs(s.health_at - s.now) < 2000, "health_at = maintenant");
});
