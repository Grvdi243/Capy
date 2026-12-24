// ============================================================
//  Test des migrations 017 (jauges) et 018 (rappels : claim_pushes) contre un vrai Postgres
//  en mémoire (PGlite), auth.uid() simulé. Pas dans `npm test` (PGlite n'est pas une dépendance) :
//    npm i --no-save @electric-sql/pglite && node --test --test-concurrency=1 tools/sql_push_reminders_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 017 et 018 deux fois (relançables), puis 024 et 025
//  (santé et fièvre : « malade » = une maladie ouverte) pour revenir aux dernières versions.
//  L'heure est passée à claim_pushes (p_now) : midi UTC d'un jour fixe, fuseau UTC pour les deux.
// ============================================================
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
const DAY = "2030-06-10";
const at = h => `${DAY} ${String(h).padStart(2, "0")}:00:00+00`; // heure UTC du jour de test

async function as(uid, sql, params) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  const r = await db.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
}
const one = async (sql, params) => { const r = await db.query(sql, params); return r.rows[0] ? Object.values(r.rows[0])[0] : null; };
const claim = async h => (await one("select public.claim_pushes($1::timestamptz)", [typeof h === "number" ? at(h) : h])) ?? [];
const kinds = async h => (await claim(h)).map(x => `${x.user_id === A ? "A" : "B"}:${x.kind}`);
// Animal de uid : jauges fixées à l'heure h du jour de test
const setPet = (uid, hunger, love, h = 12) =>
  db.query("update public.pets set hunger = $2, love = $3, hunger_at = $4, love_at = $4 where owner_id = $1", [uid, hunger, love, at(h)]);
// Amour de A à 100 à l'heure h (pour qu'il ne se sente pas délaissé pendant un test de faim)
const loved = h => db.query(`update public.pets set love = 100, love_at = $1 where owner_id = '${A}'`, [at(h)]);
// A bien nourri et câliné à l'heure h
const fine = h => setPet(A, 100, 100, h);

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
  for (const f of ["017_decay_plus.sql", "018_push_reminders.sql"]) {
    const m = readFileSync(ROOT + "migrations/" + f, "utf8");
    await db.exec(m);
    await db.exec(m); // relançable
  }
  for (const f of ["024_sante.sql", "025_maladie_fievre.sql", "031_sante_et_compagnons.sql", "032_farce_notifiee.sql", "033_garde_robe.sql", "034_garde_robe_objets.sql", "036_heures_notifications.sql", "041_lettres.sql", "044_rappels.sql", "044_rappels.sql"]) {
    await db.exec(readFileSync(ROOT + "migrations/" + f, "utf8"));
  }
  // pas d'urgence tirée au hasard pendant les tests (on les insère à la main)
  await db.exec("create or replace function public._event_chance() returns real language sql immutable as $$ select 0::real $$");
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
  const code = (await as(A, "select public.create_pair()")).pair.code;
  await as(B, "select public.join_pair($1)", [code]);
  await as(A, "select public.choose_pet('capybara')");      // (choisi pour soi depuis 020) le capybara de Glady
  await as(B, "select public.choose_pet('chat')");  // le chat de Christina
  await db.query(`update public.pets set name = 'Biscuit' where owner_id = '${B}'`);
  await db.query("update public.profiles set tz = 'UTC'");
  await as(A, "select public.save_push('https://web.push.apple.com/a', 'p', 'a', 'fr', 'UTC')");
});

beforeEach(async () => {
  await db.exec(`delete from public.push_log; delete from public.pet_events; delete from public.notes;
                 delete from public.lesson_progress; update public.profiles set active_at = null;`);
  await setPet(A, 90, 90);
  await setPet(B, 90, 90);
});

test("017 : ventre −12/h, amour −20/h ; malade = une maladie ouverte (024), plus « 10 h sous 20 »", async () => {
  assert.equal(await one("select public._hunger_per_hour()"), 12);
  assert.equal(await one("select public._love_per_hour()"), 20);
  // amour à 20 il y a 11 h (malade avec la règle de 017) : la santé n'a pas bougé, pas malade
  await db.query(`update public.pets set love = 20, love_at = now() - interval '11 hours' where owner_id = '${A}'`);
  assert.equal((await as(A, `select public._pet_json('${A}')`)).sick, false);
  // une maladie ouverte : malade
  await db.query(`update public.pets set ill_since = now() where owner_id = '${A}'`);
  assert.equal((await as(A, `select public._pet_json('${A}')`)).sick, true);
  await db.query(`update public.pets set ill_since = null where owner_id = '${A}'`);
});

test("rien à dire : aucune notification ; seul celui qui a un abonnement en reçoit", async () => {
  assert.deepEqual(await kinds(12), []);
  await setPet(B, 10, 90); // B a faim mais n'a pas d'abonnement
  assert.deepEqual(await kinds(12), []);
});

test("faim : une fois par épisode et par jour, avec le nom et l'espèce ; de nouveau après un repas", async () => {
  await setPet(A, 30, 90, 11);
  const [n] = await claim(12);
  assert.equal(n.kind, "hungry");
  assert.equal(n.species, "capybara");
  assert.equal(n.partner, "Christina");
  await loved(15);
  assert.deepEqual(await kinds(15), []); // même épisode (même heure de repas) : pas de renvoi
  await setPet(A, 30, 100, 15);          // nourri puis de nouveau faim : nouvel épisode
  await loved(18);
  assert.deepEqual(await kinds(18), ["A:hungry"]);
});

test("personne ne vient : faim et ennui se répètent chaque jour (044), 7 jours au plus après la dernière ouverture", async () => {
  await db.query(`update public.profiles set active_at = $1 where user_id = '${A}'`, [at(8)]);
  await setPet(A, 0, 0, 8);
  const jour = (d, h) => new Date(Date.parse(at(h).replace(" ", "T").replace("+00", "Z")) + d * 86400_000).toISOString();
  const parJour = [];
  for (let d = 0; d <= 10; d++) {
    // santé haute : on teste la répétition, pas la fièvre
    await db.exec("delete from public.pet_illnesses; update public.pets set ill_since = null, health = 100, health_at = now()");
    const du = [];
    for (const h of [10, 12, 14, 16]) du.push(...await kinds(jour(d, h)));
    parJour.push(du.join(" "));
  }
  assert.deepEqual(parJour, [...Array(8).fill("A:hungry A:lonely"), "", "", ""]);
});

test("la nuit (0 h – 7 h locales, 036) et juste après avoir ouvert l'app : rien", async () => {
  await setPet(A, 30, 90, 0);
  assert.deepEqual(await kinds(0), []);
  assert.deepEqual(await kinds(`${DAY} 06:45:00+00`), []);
  await db.query(`update public.profiles set active_at = $1::timestamptz - interval '10 minutes' where user_id = '${A}'`, [at(9)]);
  assert.deepEqual(await kinds(9), []);
  // le fuseau compte : 4 h UTC = 6 h à Bruxelles en été, 5 h UTC = 7 h
  await db.query(`update public.profiles set tz = 'Europe/Brussels', active_at = null where user_id = '${A}'`);
  assert.deepEqual(await kinds(4), []);
  assert.deepEqual(await kinds(5), ["A:hungry"]);
  await db.query(`update public.profiles set tz = 'UTC' where user_id = '${A}'`);
});

test("le soir : les notifications partent jusqu'à minuit", async () => {
  await setPet(A, 30, 90, 22);
  assert.deepEqual(await kinds(`${DAY} 23:45:00+00`), ["A:hungry"]);
});

test("priorités : malade > faim > délaissé ; jamais pour une lettre (041) ; 2 h entre deux, 5 par jour", async () => {
  await setPet(A, 30, 30, 9);
  await db.query(`insert into public.notes (pair_id, from_id, to_id, body, meaning)
                  select pair_id, '${B}', '${A}', 'Mbote', 'Bonjour' from public.profiles where user_id = '${B}'`);
  assert.deepEqual(await kinds(10), ["A:hungry"]); // une lettre attend : elle ne prévient pas
  assert.deepEqual(await kinds(11), []);          // moins de 2 h
  assert.deepEqual(await kinds(12), ["A:lonely"]);
  await setPet(A, 30, 90, 13);                     // nouvel épisode
  assert.deepEqual(await kinds(14), ["A:hungry"]);
  await setPet(A, 30, 30, 15);
  assert.deepEqual(await kinds(16), ["A:hungry"]);
  assert.deepEqual(await kinds(18), ["A:lonely"]);
  await setPet(A, 30, 30, 19);                     // encore un, mais déjà 5 aujourd'hui
  assert.deepEqual(await kinds(21), []);
  // malade (santé sous 30 : la fièvre, créée par claim_pushes) passe devant tout, une fois par maladie
  await db.exec("delete from public.push_log");
  await db.query(`update public.pets set health = 10 where owner_id = '${A}'`);
  const [n] = await claim(12);
  assert.equal(`${n.user_id === A ? "A" : "B"}:${n.kind}`, "A:sick");
  assert.equal(n.illness, "fever");
  assert.equal(await one(`select ref from public.push_log where kind = 'sick'`),
               await one(`select id::text from public.pet_illnesses where owner_id = '${A}' and cured_at is null`));
  assert.ok(!(await kinds(15)).includes("A:sick"));
  await db.exec(`delete from public.pet_illnesses`);
  await db.query(`update public.pets set ill_since = null, health = 100 where owner_id = '${A}'`);
});

test("malade : ni faim ni câlin (refusés) ; le reste part toujours ; soigné, il réclame de nouveau", async () => {
  await db.exec("delete from public.pet_illnesses; delete from public.gifts; delete from public.pranks;");
  await db.query(`update public.pets set ill_since = null, health = 100 where owner_id = '${A}'`);
  try {
    await setPet(A, 30, 0, 9);
    await db.query(`update public.pets set health = 10 where owner_id = '${A}'`);
    assert.deepEqual(await kinds(9), ["A:sick"]);
    assert.deepEqual(await kinds(12), []);
    assert.deepEqual(await kinds(15), []);
    // les autres sortes partent toujours (la maladie reste déjà notifiée, limites du jour remises à zéro)
    const only = async (h, kind) => {
      await db.exec("delete from public.push_log where kind <> 'sick'");
      assert.deepEqual(await kinds(h), [`A:${kind}`]);
    };
    const fromB = (table, cols, vals) => db.exec(`insert into public.${table} (pair_id, from_id, to_id, ${cols})
      select pair_id, '${B}', '${A}', ${vals} from public.profiles where user_id = '${B}'`);
    await fromB("notes", "body, meaning", "'Mbote', 'Bonjour'");
    await db.exec("delete from public.push_log where kind <> 'sick'");
    assert.deepEqual(await kinds(12), []);         // une lettre : pas de notification
    await db.exec("delete from public.notes");
    await fromB("pranks", "kind", "'mess'");
    await only(12, "prank");
    await db.exec("delete from public.pranks");
    await db.query(`insert into public.gifts (pair_id, from_id, to_id, item, qty, created_at)
      select pair_id, '${B}', '${A}', 'kibble', 1, $1 from public.profiles where user_id = '${B}'`, [at(11)]);
    await only(12, "gift");
    await db.exec("delete from public.gifts");
    await db.query(`insert into public.lesson_progress (user_id, lesson_id, best, passed_at, updated_at)
                    values ('${B}', 'li-salut', 9, $1, $1)`, [at(12)]);
    await only(13, "partner_lesson");
    await only(19, "lesson");
    await db.query(`insert into public.pet_events (owner_id, kind, day, started_at, deadline)
                    values ('${A}', 'rain', $1, $2::timestamptz - interval '10 minutes', $2::timestamptz + interval '2 hours')`, [DAY, at(14)]);
    await only(14, "urgent");
    await db.exec("delete from public.pet_events; delete from public.lesson_progress; delete from public.push_log;");
    // soigné : il réclame de nouveau à manger, puis un câlin
    const id = await one(`select id::text from public.pet_illnesses where owner_id = '${A}' and cured_at is null`);
    await as(A, "select public.cure($1)", [id]);
    await setPet(A, 30, 0, 9);
    assert.deepEqual(await kinds(10), ["A:hungry"]);
    assert.deepEqual(await kinds(12), ["A:lonely"]);
  } finally {
    await db.exec(`delete from public.pet_illnesses; delete from public.gifts; delete from public.pranks;
                   delete from public.notes; delete from public.pet_events;`);
    await db.query(`update public.pets set ill_since = null, health = 100 where owner_id = '${A}'`);
  }
});

test("urgence : envoyée même au-delà de la limite, une seule fois, avec sa sorte", async () => {
  for (const h of [7, 8, 9, 11, 13]) await db.query(`insert into public.push_log values ('${A}', 'gift', $1, $2)`, [String(h), at(h)]);
  await db.query(`insert into public.pet_events (owner_id, kind, day, started_at, deadline)
                  values ('${A}', 'rain', $1, $2::timestamptz - interval '10 minutes', $2::timestamptz + interval '2 hours')`, [DAY, at(14)]);
  const [n] = await claim(14);
  assert.equal(n.kind, "urgent");
  assert.equal(n.event, "rain");
  assert.deepEqual(await kinds(15), []);
});

test("leçons : l'autre vient d'en réussir une ; rappel du soir s'il n'y en a pas eu aujourd'hui", async () => {
  await db.query(`insert into public.lesson_progress (user_id, lesson_id, best, passed_at, updated_at)
                  values ('${B}', 'li-salut', 9, $1, $1)`, [at(12)]);
  await fine(13);
  assert.deepEqual(await kinds(13), ["A:partner_lesson"]);
  await fine(16);
  assert.deepEqual(await kinds(16), []);                  // déjà dit
  await fine(19);
  assert.deepEqual(await kinds(19), ["A:lesson"]);
  await db.exec("delete from public.push_log");
  await db.query(`insert into public.lesson_progress (user_id, lesson_id, best, updated_at)
                  values ('${A}', 'es-hola', 5, $1)`, [at(17)]);
  assert.deepEqual(await kinds(19), []);                  // a déjà fait une leçon aujourd'hui (même ratée)
});

test("claim_pushes : interdit aux utilisateurs ; set_tz note l'activité", async () => {
  await assert.rejects(db.query("set role authenticated; select public.claim_pushes()"));
  await db.exec("reset role");
  await as(A, "select public.set_tz('Pas/Un_Fuseau')");
  assert.ok(await one(`select active_at > now() - interval '1 minute' from public.profiles where user_id = '${A}'`));
  assert.equal(await one(`select tz from public.profiles where user_id = '${A}'`), "UTC");
});
