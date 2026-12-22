// ============================================================
//  Test de la migration 021 (pièces sans plafond, 20 au plus par session, jauges verrouillées)
//  contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_revisions_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 021 deux fois (relançable), puis 024 et 025 : recoller 021
//  retire la santé du verrou (_pets_lock), 024 la remet.
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111";

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const one = async (sql, params) => Object.values((await db.query(sql, params)).rows[0])[0];
// L'anti-spam (20 s) : on vieillit le journal pour enchaîner les sessions
const age = () => db.exec(`update public.events set created_at = created_at - interval '1 minute'`);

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
  const schema = readFileSync(ROOT + "schema.sql", "utf8");
  await db.exec(schema.slice(0, schema.lastIndexOf("--  033 : la garde-robe"))); // la garde-robe se colle en dernier
  const m = readFileSync(ROOT + "migrations/021_revisions_payees.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  for (const f of ["024_sante.sql", "025_maladie_fievre.sql", "031_sante_et_compagnons.sql", "033_garde_robe.sql", "034_garde_robe_objets.sql"]) await db.exec(readFileSync(ROOT + "migrations/" + f, "utf8"));
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(A, "select public.choose_pet('chat')");
});

test("20 pièces au plus par session, plus de plafond par jour", async () => {
  let s = await as(A, "select public.feed(20)"); // un client trop gourmand : ramené à 10
  assert.equal(s.me.coins, 20);
  for (let i = 0; i < 6; i++) { await age(); s = await as(A, "select public.feed(10)"); }
  assert.equal(s.me.coins, 140); // au-delà des 100 d'avant
  s = await as(A, "select public.feed(10)"); // moins de 20 s après : rien
  assert.equal(s.me.coins, 140);
});

test("jauges verrouillées : 100 quoi qu'il arrive, puis déverrouillées à 100", async () => {
  // santé 10 (sous 30) : la fièvre (025)
  await db.exec(`update public.pets set hunger = 30, love = 10, hunger_at = now() - interval '20 hours', love_at = now() - interval '20 hours',
                 health = 10`);
  let s = await as(A, "select public.get_state()");
  assert.equal(s.my_pet.sick, true);
  await db.exec(`update public.pets set gauges_locked = true where owner_id = '${A}'`);
  s = await as(A, "select public.get_state()");
  assert.equal(s.my_pet.hunger, 100);
  assert.equal(s.my_pet.love, 100);
  assert.equal(s.my_pet.sick, false);
  assert.equal(s.my_pet.health, 100);
  await new Promise(r => setTimeout(r, 1100)); // l'anti-spam des caresses
  await as(A, "select public.pet()"); // la caresse réécrit love_at : le verrou tient
  s = await as(A, "select public.get_state()");
  assert.equal(s.my_pet.love, 100);
  await db.exec(`update public.pets set gauges_locked = false where owner_id = '${A}'`);
  assert.equal(await one(`select hunger_at > now() - interval '1 minute' from public.pets where owner_id = '${A}'`), true);
  s = await as(A, "select public.get_state()");
  assert.ok(s.my_pet.hunger > 99 && s.my_pet.love > 99);
});
