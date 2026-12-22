// ============================================================
//  Test de la migration 024 (santé : jauge, maladies, soins)
//  contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_sante_test.mjs
//  Rejoue schema.sql (qui contient tout, 024 et 025 compris) puis 024 deux fois (relançable) : la fièvre
//  est donc éteinte au départ, comme avec 024 seule ; chaque test qui la veut l'allume (openFever).
// ============================================================
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222"; // l'autre, relié à A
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
    insert into auth.users values ('${A}'), ('${B}');
  `);
  const schema = readFileSync(ROOT + "schema.sql", "utf8");
  await db.exec(schema.slice(0, schema.lastIndexOf("--  033 : la garde-robe"))); // la garde-robe se colle en dernier
  const m = readFileSync(ROOT + "migrations/024_sante.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  for (let i = 0; i < 2; i++) await db.exec(readFileSync(ROOT + "migrations/031_sante_et_compagnons.sql", "utf8")); // la base en ligne : 024 puis les compagnons et les farces, réunis par 031
  await db.exec(readFileSync(ROOT + "migrations/035_plats.sql", "utf8")); // 024 vient de recréer l'ancien eat() : 035 le remplace, comme en ligne
  for (const f of ["033_garde_robe.sql", "034_garde_robe_objets.sql"]) await db.exec(readFileSync(ROOT + "migrations/" + f, "utf8"));
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(A, "select public.choose_pet('chat')");
  await as(B, "select public.register('Christina', 'lingala')");
  await as(B, "select public.choose_pet('chien')");
  const code = (await as(A, "select public.create_pair()")).pair.code;
  await as(B, "select public.join_pair($1)", [code]);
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
  await db.exec(`
    set session_replication_role = replica;
    update public.pets set hunger = 100, hunger_at = now(), love = 100, love_at = now(),
           health = 100, health_at = now(), ill_since = null where owner_id = '${B}';
    set session_replication_role = origin;
    delete from public.pet_illnesses;
    delete from public.events where kind = 'pet';
    -- l'ordre des tests ne compte pas : _illness_kinds revient à la version vide de 024
    create or replace function public._illness_kinds(p_species text, p_cause text) returns text[]
    language sql immutable as $$ select array[]::text[] $$;
    insert into public.inventory (user_id, item_id, qty) values ('${A}', 'croquettes', 3)
      on conflict (user_id, item_id) do update set qty = 3;`);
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

// ---------- Les maladies (Task 2) ----------
// La fièvre par négligence, comme 025 l'ouvrira (dans 024, _illness_kinds est vide)
const openFever = () => db.exec(`
  create or replace function public._illness_kinds(p_species text, p_cause text) returns text[]
  language sql immutable as $$ select case when p_cause = 'neglect' then array['fever'] else array[]::text[] end $$;`);
// Ventre et amour à 0, santé à 10 : il devrait avoir la fièvre
const neglected = () => raw(`hunger = 0, love = 0, health = 10`);
const state = () => as(A, "select public.get_state()");
const illnesses = (who = A) => one(`select count(*)::int from public.pet_illnesses where owner_id = '${who}'`);
const croquettes = () => one(`select qty from public.inventory where user_id = '${A}' and item_id = 'croquettes'`);
const healthTz = (at, tz) => one(`select public._health(p, $1::timestamptz, $2) from public.pets p where owner_id = '${A}'`, [at, tz]);

test("024 seule : aucune maladie, eat marche", async () => {
  await raw(`hunger = 50, love = 0, health = 10`);
  const s = await state();
  assert.equal(s.my_pet.sick, false);
  assert.equal(s.my_pet.illness, null);
  assert.equal(s.my_pet.health, 10);
  assert.equal(await illnesses(), 0);
  const e = await as(A, "select public.eat()");
  near(e.my_pet.hunger, 75, 0.5);
  assert.equal(await croquettes(), 2);
  assert.equal(await illnesses(), 0);
});

test("santé < 30 → fièvre, my_pet.sick, illness.kind = 'fever'", async () => {
  await openFever();
  await neglected();
  const s = await state();
  assert.equal(s.my_pet.sick, true);
  assert.equal(s.my_pet.illness.kind, "fever");
  assert.equal(s.my_pet.illness.cause, "neglect");
  assert.ok(s.my_pet.illness.id);
  assert.equal(s.my_pet.health, 10);
  assert.equal(s.my_pet.healed, null);
  assert.notEqual(await one(`select ill_since from public.pets where owner_id = '${A}'`), null);
});

test("santé ≥ 30 : pas de fièvre", async () => {
  await openFever();
  await raw(`hunger = 0, love = 0, health = 31`);
  const s = await state();
  assert.equal(s.my_pet.sick, false);
  assert.equal(s.my_pet.illness, null);
  assert.equal(await illnesses(), 0);
});

test("fièvre : started_at = l'heure où la santé est passée sous 30", async () => {
  await openFever();
  // Plein à 08:00 (« maintenant » = 20:00 locales) : l'amour passe sous 20 à 12:00,
  // la santé sous 30 après 7 h 46 min 40 s de négligence (100 − 9 × 70/9), à 19:46:40
  await db.exec(`update public.profiles set tz = public.test_tz_at(20) where user_id = '${A}'`);
  await setPet(12);
  const s = await state();
  assert.equal(s.my_pet.illness.kind, "fever");
  const lag = (Date.now() - new Date(s.my_pet.illness.started_at)) / 1000;
  assert.ok(Math.abs(lag - 800) < 60, `passée sous 30 il y a ${lag} s (attendu 800)`);
});

test("malade : eat refuse, la portion reste", async () => {
  await openFever();
  await neglected();
  await state();
  await assert.rejects(as(A, "select public.eat()"), /il est malade/);
  assert.equal(await croquettes(), 3);
  // Sans get_state avant : eat voit aussi qu'il devrait déjà être malade
  await db.exec(`delete from public.pet_illnesses`);
  await neglected();
  await raw(`ill_since = null`);
  await assert.rejects(as(A, "select public.eat()"), /il est malade/);
  assert.equal(await croquettes(), 3);
});

test("malade : une caresse ne donne pas d'amour", async () => {
  await openFever();
  await raw(`hunger = 0, love = 10, health = 10`); // pas de get_state : pet() crée la maladie lui-même
  const s = await as(A, "select public.pet()");
  assert.equal(s.my_pet.sick, true);
  assert.ok(s.my_pet.love <= 10, `amour ${s.my_pet.love}`);
  // la caresse est quand même comptée (anti-spam)
  assert.equal(await one(`select count(*)::int from public.events where actor_id = '${A}' and kind = 'pet'`), 1);
});

test("deux _spawn_illness de suite : une seule maladie", async () => {
  await openFever();
  await neglected();
  await db.exec(`select public._spawn_illness('${A}'); select public._spawn_illness('${A}');`);
  assert.equal(await illnesses(), 1);
  // Même si ill_since était perdu, l'index unique partiel empêche une 2e maladie ouverte
  await raw(`ill_since = null`);
  await db.exec(`select public._spawn_illness('${A}')`);
  assert.equal(await illnesses(), 1);
  await assert.rejects(db.exec(`insert into public.pet_illnesses (owner_id, kind, cause) values ('${A}', 'fever', 'neglect')`));
});

test("verrouillé : jamais malade", async () => {
  await openFever();
  await raw(`hunger = 0, love = 0, health = 10`);
  await setPet(72);
  await raw(`gauges_locked = true`);
  const s = await state();
  assert.equal(s.my_pet.sick, false);
  assert.equal(s.my_pet.health, 100);
  assert.equal(await illnesses(), 0);
});

test("répit : guérie il y a 2 jours, santé < 30 → pas de maladie", async () => {
  await openFever();
  await db.exec(`insert into public.pet_illnesses (owner_id, kind, cause, started_at, cured_at, cured_by)
                 values ('${A}', 'fever', 'neglect', now() - interval '3 days', now() - interval '2 days', 'owner')`);
  await neglected();
  const s = await state();
  assert.equal(s.my_pet.sick, false);
  assert.equal(await illnesses(), 1);
  // Après 3 jours, le répit est fini
  await db.exec(`update public.pet_illnesses set cured_at = now() - interval '3 days 1 minute' where owner_id = '${A}'`);
  assert.equal((await state()).my_pet.sick, true);
  assert.equal(await illnesses(), 2);
});

test("healed : guérie depuis moins de 20 min", async () => {
  await db.exec(`insert into public.pet_illnesses (owner_id, kind, cause, cured_at, cured_by, reward)
                 values ('${A}', 'fever', 'neglect', now() - interval '10 minutes', 'owner', 10)`);
  const h = (await state()).my_pet.healed;
  assert.equal(h.kind, "fever");
  assert.equal(h.reward, 10);
  assert.ok(h.cured_at);
  await db.exec(`update public.pet_illnesses set cured_at = now() - interval '21 minutes'`);
  assert.equal((await state()).my_pet.healed, null);
});

test("get_state crée aussi la maladie de l'autre", async () => {
  await openFever();
  await db.exec(`
    set session_replication_role = replica;
    update public.pets set hunger = 0, love = 0, health = 10 where owner_id = '${B}';
    set session_replication_role = origin;`);
  const s = await state();
  assert.equal(s.partner_pet.sick, true);
  assert.equal(s.partner_pet.illness.kind, "fever");
  assert.equal(s.my_pet.sick, false);
  assert.equal(await illnesses(B), 1);
});

test("négligence pendant le passage à l'heure d'été (Europe/Brussels, 29/03/2026)", async () => {
  // Ventre et amour à 0 dès 06:00Z (08:00 heure d'été) : 9/h de 08:00 à 22:00 locales = 06:00Z à 20:00Z
  await raw(`hunger = 0, hunger_at = '2026-03-29 06:00Z', love = 0, love_at = '2026-03-29 06:00Z',
             health = 100, health_at = '2026-03-29 06:00Z'`);
  near(await healthTz(`2026-03-29 12:00Z`, "Europe/Brussels"), 100 - 9 * 6); // en UTC ce serait 4 h
  near(await healthTz(`2026-03-29 22:00Z`, "Europe/Brussels"), 0);           // 14 h de jour : 126, plancher
  // À cheval sur le changement d'heure : 21:00 → 22:00 CET le 28 (1 h), puis 08:00 → 10:00 CEST le 29 (2 h)
  await raw(`hunger_at = '2026-03-28 20:00Z', love_at = '2026-03-28 20:00Z', health = 100, health_at = '2026-03-28 20:00Z'`);
  near(await healthTz(`2026-03-29 08:00Z`, "Europe/Brussels"), 100 - 9 * 3);
});

test("3 jours sans soin : santé 0 (plancher), puis la fièvre", async () => {
  await openFever();
  await raw(`hunger = 0, love = 0, health = 100`);
  await setPet(72);
  assert.equal(await healthAt(new Date().toISOString()), 0);
  const s = await state();
  assert.equal(s.my_pet.health, 0);
  assert.equal(s.my_pet.illness.kind, "fever");
});

test("fièvre : started_at part du pic de santé (déjà < 30 au départ de la recherche)", async () => {
  await openFever();
  // Santé stockée 20 il y a 12 h (maintenant = 20:00 locales, donc 08:00 au départ) : elle monte de 6/h
  // jusqu'à ce que l'amour passe sous 50 (+2 h 30 : 35), puis l'amour passe sous 20 (+4 h) et elle
  // redescend de 9/h : sous 30 à +4 h 33 min 20 s, soit 7 h 26 min 40 s (26 800 s) avant maintenant.
  await db.exec(`update public.profiles set tz = public.test_tz_at(20) where user_id = '${A}'`);
  await raw(`hunger = 100, love = 100, health = 20`);
  await setPet(12);
  const s = await state();
  assert.equal(s.my_pet.illness.kind, "fever");
  const lag = (Date.now() - new Date(s.my_pet.illness.started_at)) / 1000;
  assert.ok(Math.abs(lag - 26800) < 60, `passée sous 30 il y a ${lag} s (attendu 26800)`);
});

// ---------- Soigner (Task 3) ----------
const trousses = (who = A) => one(`select coalesce((select qty from public.inventory where user_id = '${who}' and item_id = 'trousse'), 0)::int`);
const coins = (who = A) => one(`select coins from public.profiles where user_id = '${who}'`);
// Un animal malade (fièvre ouverte), santé / ventre / amour posés, n trousses
async function sickPet({ health = 30, hunger = 10, love = 50, kits = 1 } = {}) {
  await raw(`hunger = ${hunger}, love = ${love}, health = ${health}, ill_since = now()`);
  await db.exec(`insert into public.inventory (user_id, item_id, qty) values ('${A}', 'trousse', ${kits})
                 on conflict (user_id, item_id) do update set qty = ${kits}`);
  return one(`insert into public.pet_illnesses (owner_id, kind, cause) values ('${A}', 'fever', 'neglect') returning id`);
}

test("cure : trousse −1, guérie, santé 30 → 70, amour +10, ventre 10 → 50", async () => {
  const id = await sickPet();
  const s = await as(A, "select public.cure($1)", [id]);
  assert.equal(await trousses(), 0);
  assert.equal(s.my_pet.sick, false);
  assert.equal(s.my_pet.illness, null);
  near(s.my_pet.health, 70, 1);
  near(s.my_pet.love, 60, 0.5);
  near(s.my_pet.hunger, 50, 0.5);
  const i = (await db.query(`select cured_at, cured_by from public.pet_illnesses where id = $1`, [id])).rows[0];
  assert.ok(i.cured_at);
  assert.equal(i.cured_by, "owner");
  assert.equal(await one(`select ill_since from public.pets where owner_id = '${A}'`), null);
});

test("cure : santé 5 → 60", async () => {
  const id = await sickPet({ health: 5 });
  const s = await as(A, "select public.cure($1)", [id]);
  near(s.my_pet.health, 60, 1);
});

test("cure : ventre déjà au-dessus de 50, amour plafonné à 100", async () => {
  const id = await sickPet({ hunger: 80, love: 95 });
  const s = await as(A, "select public.cure($1)", [id]);
  near(s.my_pet.hunger, 80, 0.5);
  near(s.my_pet.love, 100, 0.5);
});

test("cure deux fois : rien de plus", async () => {
  const id = await sickPet({ kits: 2 });
  await as(A, "select public.cure($1)", [id]);
  const c = await coins();
  const h = (await stored()).health;
  const s = await as(A, "select public.cure($1)", [id]);
  assert.equal(await trousses(), 1);
  assert.equal(await coins(), c);
  near((await stored()).health, h, 0.01);
  assert.equal(s.my_pet.sick, false);
});

test("cure sans trousse : erreur pas de trousse", async () => {
  const id = await sickPet({ kits: 0 });
  await assert.rejects(as(A, "select public.cure($1)", [id]), /pas de trousse/);
  assert.equal(await one(`select cured_at from public.pet_illnesses where id = $1`, [id]), null);
  assert.notEqual(await one(`select ill_since from public.pets where owner_id = '${A}'`), null);
});

test("cure d'une maladie d'un autre : erreur", async () => {
  const id = await sickPet();
  await assert.rejects(as(B, "select public.cure($1)", [id]), /maladie introuvable/);
  assert.equal(await trousses(), 1);
  assert.equal(await one(`select cured_at from public.pet_illnesses where id = $1`, [id]), null);
  await assert.rejects(as(A, "select public.cure('99999999-9999-9999-9999-999999999999')"), /maladie introuvable/);
});

test("healed visible 20 min avec reward ∈ {0,5,10,15} ; reward versé sur les pièces", async () => {
  const seen = new Set();
  for (let k = 0; k < 40; k++) {
    await db.exec(`delete from public.pet_illnesses`);
    const id = await sickPet();
    const c = await coins();
    const s = await as(A, "select public.cure($1)", [id]);
    const r = s.my_pet.healed.reward;
    assert.ok([0, 5, 10, 15].includes(r), `reward ${r}`);
    assert.equal(s.my_pet.healed.kind, "fever");
    assert.equal(await coins(), c + r);
    assert.equal(await one(`select reward from public.pet_illnesses where id = $1`, [id]), r);
    seen.add(r);
  }
  assert.ok(seen.size > 1, "la surprise varie");
  // Au bout de 20 min, la convalescence s'efface
  await db.exec(`update public.pet_illnesses set cured_at = now() - interval '21 minutes'`);
  assert.equal((await state()).my_pet.healed, null);
});

test("nouvel animal : 1 trousse ; la trousse est en boutique (soin, 15 pièces)", async () => {
  const C = "33333333-3333-3333-3333-333333333333";
  await db.exec(`insert into auth.users values ('${C}')`);
  await as(C, "select public.register('Solo', 'espagnol')");
  await as(C, "select public.choose_pet('chien')");
  assert.equal(await trousses(C), 1);
  const it = (await db.query(`select kind, price, need_lessons, max_qty, species from public.shop_items where id = 'trousse'`)).rows[0];
  assert.deepEqual(it, { kind: "care", price: 15, need_lessons: 0, max_qty: 3, species: null });
  // Achat : accepté jusqu'à 3, refusé au-delà
  await db.exec(`update public.profiles set coins = 100 where user_id = '${C}'`);
  await as(C, "select public.buy_item('trousse')");
  await as(C, "select public.buy_item('trousse')");
  assert.equal(await trousses(C), 3);
  await assert.rejects(as(C, "select public.buy_item('trousse')"), /assez/);
});

test("cure : droits (authenticated seulement)", async () => {
  const r = await db.query(`select has_function_privilege('anon', 'public.cure(uuid)', 'execute') as a,
    has_function_privilege('authenticated', 'public.cure(uuid)', 'execute') as u`);
  assert.deepEqual(r.rows[0], { a: false, u: true });
});

// ---------- Gardes et notifications (Task 4) ----------
// Une maladie ouverte chez uid (sans passer par la santé) : ill_since + une ligne pet_illnesses
async function openIllness(uid, startedAgo = "1 day") {
  await db.exec(`
    set session_replication_role = replica;
    update public.pets set ill_since = now() - interval '${startedAgo}' where owner_id = '${uid}';
    set session_replication_role = origin;`);
  return one(`insert into public.pet_illnesses (owner_id, kind, cause, started_at)
              values ('${uid}', 'fever', 'neglect', now() - interval '${startedAgo}') returning id`);
}

test("malade : pas d'urgence ce jour", async () => {
  // Une urgence due aujourd'hui à coup sûr : 21 h 30 locales (l'heure du jour, entre 8 h et 21 h, est passée),
  // animal arrivé avant-hier, chance 1
  await db.exec(`update public.profiles set tz = public.test_tz_at(21.5) where user_id = '${A}';
                 update public.pets set born_at = now() - interval '2 days' where owner_id = '${A}';
                 create or replace function public._event_chance() returns real language sql immutable as $$ select 1::real $$;
                 delete from public.pet_events;`);
  const events = () => one(`select count(*)::int from public.pet_events where owner_id = '${A}'`);
  try {
    const id = await openIllness(A);
    await db.exec(`select public._spawn_event('${A}')`);
    assert.equal(await events(), 0, "malade : pas d'urgence");
    // Guéri depuis : il était malade à l'heure de l'urgence, le jour reste sauté (pas d'urgence déjà ratée)
    await db.exec(`update public.pet_illnesses set cured_at = now(), cured_by = 'owner' where id = '${id}';
                   set session_replication_role = replica;
                   update public.pets set ill_since = null where owner_id = '${A}';
                   set session_replication_role = origin;`);
    await db.exec(`select public._spawn_event('${A}')`);
    assert.equal(await events(), 0, "malade à l'heure de l'urgence : jour sauté");
    // Témoin : sans maladie, l'urgence du jour est bien créée
    await db.exec(`delete from public.pet_illnesses; select public._spawn_event('${A}')`);
    assert.equal(await events(), 1);
  } finally {
    await db.exec(`create or replace function public._event_chance() returns real language sql immutable as $$ select 0.67::real $$;
                   update public.pets set born_at = now() where owner_id = '${A}';
                   delete from public.pet_events;`);
  }
});

test("bazar sur un animal malade : refusé avant de payer", async () => {
  await db.exec(`update public.profiles set coins = 15 where user_id = '${A}'; delete from public.pranks;`);
  const pieces = () => one(`select coins from public.profiles where user_id = '${A}'`);
  const pranks = () => one(`select count(*)::int from public.pranks`);
  try {
    await openIllness(B);
    await assert.rejects(as(A, "select public.prank_mess(1)"), /il est malade/);
    assert.equal(await pieces(), 15);
    assert.equal(await pranks(), 0);
    // Pas encore créée mais due (fièvre allumée, santé 10) : refusé aussi
    await db.exec(`delete from public.pet_illnesses;
                   set session_replication_role = replica;
                   update public.pets set ill_since = null, hunger = 0, love = 0, health = 10 where owner_id = '${B}';
                   set session_replication_role = origin;`);
    await openFever();
    await assert.rejects(as(A, "select public.prank_mess(1)"), /il est malade/);
    assert.equal(await pieces(), 15);
    // Témoin : en bonne santé, le bazar passe et coûte ses 15 pièces
    await db.exec(`delete from public.pet_illnesses;
                   set session_replication_role = replica;
                   update public.pets set ill_since = null, hunger = 100, love = 100, health = 100,
                          hunger_at = now(), love_at = now(), health_at = now() where owner_id = '${B}';
                   set session_replication_role = origin;`);
    await as(A, "select public.prank_mess(1)");
    assert.equal(await pieces(), 0);
    assert.equal(await pranks(), 1);
  } finally {
    await db.exec(`delete from public.pranks; update public.profiles set action_tokens = 0, shield_at = null;`);
  }
});

test("claim_pushes : malade → sick, ref = id de la maladie, une seule fois", async () => {
  await openFever();
  await as(A, "select public.save_push('https://push.example/sante', 'p', 'a', 'fr', 'UTC')");
  await db.exec(`delete from public.push_log; update public.profiles set active_at = null;`);
  const noon = await one(`select date_trunc('day', now()) + interval '12 hours'`);
  const claim = h => one("select public.claim_pushes($1::timestamptz + make_interval(hours => $2))", [noon, h]);
  try {
    // Négligé, maladie pas encore créée : claim_pushes la crée (app fermée) et la notifie
    await neglected();
    const n = (await claim(0)).find(x => x.user_id === A);
    assert.equal(n.kind, "sick");
    assert.equal(n.illness, "fever");
    const id = await one(`select id from public.pet_illnesses where owner_id = '${A}' and cured_at is null`);
    assert.ok(id);
    assert.equal(await one(`select ref from public.push_log where user_id = '${A}' and kind = 'sick'`), id);
    // Une seule fois par maladie
    const later = await claim(3);
    assert.ok(!later.some(x => x.user_id === A && x.kind === "sick"), JSON.stringify(later));
    // Sous 20 depuis longtemps mais santé correcte : plus de « malade » (l'ancienne règle de 017 ne compte plus)
    await db.exec(`delete from public.pet_illnesses; delete from public.push_log;`);
    await raw(`ill_since = null, hunger = 100, hunger_at = now(), love = 10, love_at = now() - interval '12 hours',
               health = 80, health_at = now()`);
    const k = await claim(0);
    assert.ok(!k.some(x => x.kind === "sick"), JSON.stringify(k));
    assert.ok(k.every(x => x.illness === null));
  } finally {
    await db.exec(`delete from public.push_subscriptions; delete from public.push_log;`);
  }
});

test("malade puis verrouillé : maladie close ; déverrouillé puis négligé : nouvelle maladie", async () => {
  await openFever();
  await as(A, "select public.save_push('https://push.example/verrou', 'p', 'a', 'fr', 'UTC')");
  await db.exec(`delete from public.push_log; update public.profiles set active_at = null;`);
  const noon = await one(`select date_trunc('day', now()) + interval '12 hours'`);
  try {
    await neglected();
    assert.equal((await state()).my_pet.sick, true);
    // Verrouillé : plus malade, plus de maladie ouverte, pas de notification « malade »
    await db.exec(`update public.pets set gauges_locked = true where owner_id = '${A}'`);
    let s = await state();
    assert.equal(s.my_pet.sick, false);
    assert.equal(s.my_pet.illness, null);
    assert.equal(await one(`select count(*)::int from public.pet_illnesses where owner_id = '${A}' and cured_at is null`), 0);
    const pushes = await one("select public.claim_pushes($1::timestamptz)", [noon]);
    assert.ok(!pushes.some(x => x.user_id === A && x.kind === "sick"), JSON.stringify(pushes));
    // Déverrouillé puis négligé, une fois le répit de 3 jours passé : une nouvelle maladie
    await db.exec(`update public.pets set gauges_locked = false where owner_id = '${A}';
                   update public.pet_illnesses set cured_at = cured_at - interval '3 days 1 minute' where owner_id = '${A}';`);
    await neglected();
    s = await state();
    assert.equal(s.my_pet.sick, true);
    assert.equal(s.my_pet.illness.kind, "fever");
    assert.equal(await illnesses(), 2);
  } finally {
    await db.exec(`update public.pets set gauges_locked = false; delete from public.push_subscriptions; delete from public.push_log;`);
  }
});

test("031 : la fiche porte l'apparence, le salon ET la santé ; le nouveau venu a sa trousse ; la notification connaît les deux", async () => {
  const p = (await as(A, "select public.get_state()")).my_pet;
  for (const k of ["look", "salon", "health", "sick", "illness", "healed"]) assert.ok(k in p, k);
  const f = (await db.query("select prosrc, proname from pg_proc where proname in ('claim_pushes', 'choose_pet', 'prank_mess')")).rows;
  assert.equal(f.length, 3, "une seule version de chaque fonction");
  const de = n => f.find(x => x.proname === n).prosrc;
  assert.match(de("claim_pushes"), /'look', pet\.look/); assert.match(de("claim_pushes"), /_spawn_illness/);
  assert.match(de("choose_pet"), /p_look/); assert.match(de("choose_pet"), /trousse/);
  assert.match(de("prank_mess"), /p_level/); assert.match(de("prank_mess"), /il est malade/);
});
