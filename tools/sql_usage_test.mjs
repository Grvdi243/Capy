// Test des migrations 050 et 051 (suivi d'usage, lieu et appareil) contre un vrai Postgres en mémoire : node --test tools/sql_usage_test.mjs
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const lis = f => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8"), db = new PGlite();
const [A, B] = ["a", "b"].map(x => `${x.repeat(8)}-1111-4111-8111-111111111111`);
const V1 = "11111111-0000-4000-8000-000000000001", V2 = "11111111-0000-4000-8000-000000000002";
const un = async (sql, p) => Object.values((await db.query(sql, p)).rows[0])[0];
const as = async (uid, sql, p) => { await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]); return un(sql, p); };
const accord = (uid, ok) => as(uid, "select public.set_usage($1)", [ok]);
const mien = uid => as(uid, "select public.my_usage()");
const envoie = (uid, id, rev, age, info = { etapes: [] }) => as(uid, "select public.save_visit($1, $2, $3, $4::jsonb)", [id, rev, age, JSON.stringify(info)]);
const compte = uid => un("select count(*)::int from public.app_visits where user_id = $1", [uid]);
const vieillis = () => db.exec("update public.profiles set usage_since = now() - interval '200 days'");

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;`);
  await db.exec(lis("schema.sql")); // contient déjà 050 et 051
  await db.exec(lis("migrations/050_usage.sql"));
  for (let i = 0; i < 2; i++) await db.exec(lis("migrations/051_usage_lieu.sql")); // relançable
});
beforeEach(async () => {
  await db.exec("delete from auth.users");
  await db.query("insert into auth.users values ($1), ($2)", [A, B]);
  for (const [u, n] of [[A, "Ana"], [B, "Bo"]]) await as(u, "select public.register($1, 'espagnol')", [n]);
});

test("pas demandé, puis non : rien n'est gardé", async () => {
  assert.equal(await mien(A), null);
  assert.equal(await envoie(A, V1, 1, 0), false);
  await accord(A, false);
  assert.equal(await mien(A), false);
  assert.equal(await envoie(A, V1, 1, 0), false);
  assert.equal(await compte(A), 0);
});

test("oui : gardée, remplacée par une copie plus récente, jamais par une plus ancienne", async () => {
  await accord(A, true);
  assert.equal(await envoie(A, V1, 2, 0, { n: 2 }), true);
  assert.equal(await envoie(A, V1, 3, 0, { n: 3 }), true);
  assert.equal(await envoie(A, V1, 1, 0, { n: 1 }), true);
  assert.equal(await compte(A), 1);
  assert.equal((await un("select info from public.app_visits")).n, 3);
});

test("le début est daté par le serveur, et ne bouge plus aux envois suivants", async () => {
  await accord(A, true); await vieillis();
  await envoie(A, V1, 1, 3600);
  const debut = await un("select extract(epoch from now() - at)::int from public.app_visits");
  assert.ok(Math.abs(debut - 3600) < 5, String(debut));
  await envoie(A, V1, 2, 60);
  assert.ok(Math.abs(await un("select extract(epoch from now() - at)::int from public.app_visits") - 3600) < 5);
});

test("couper efface tout, et une visite d'avant ne revient pas, même après un nouveau oui", async () => {
  await accord(A, true); await vieillis();
  await envoie(A, V1, 1, 600);
  await accord(A, false);
  assert.equal(await compte(A), 0);
  await accord(A, true);
  assert.equal(await envoie(A, V1, 2, 600), false);
  assert.equal(await envoie(A, V2, 1, 0), true);
  assert.equal(await compte(A), 1);
});

test("redire oui ne change rien ; chacun ses visites, même avec le même identifiant", async () => {
  await accord(A, true); await vieillis(); await accord(A, true);
  assert.equal(await envoie(A, V1, 1, 600), true);
  await accord(B, true);
  assert.equal(await envoie(B, V1, 9, 0, { b: 1 }), true);
  assert.equal((await un("select info from public.app_visits where user_id = $1", [A])).b, undefined);
});

test("plus de 90 jours : effacé ; plus de 100 visites en un jour : ignorées", async () => {
  await accord(A, true); await accord(B, true);
  await envoie(A, V1, 1, 0);
  await db.exec("update public.app_visits set at = now() - interval '91 days'");
  await envoie(B, V1, 1, 0);
  assert.equal(await compte(A), 0);
  for (let i = 0; i < 105; i++) await envoie(A, `22222222-0000-4000-8000-${String(i).padStart(12, "0")}`, 1, 0);
  assert.equal(await compte(A), 100);
});

test("refusé : pas connecté, illisible, trop gros", async () => {
  await accord(A, true);
  await assert.rejects(envoie(null, V1, 1, 0), /not authenticated/);
  await assert.rejects(accord(null, true), /not authenticated/);
  await assert.rejects(envoie(A, V1, 1, 0, [1]), /illisible/);
  await assert.rejects(envoie(A, V1, 1, 0, { x: "a".repeat(61000) }), /illisible/);
  await assert.rejects(accord(A, null), /illisible/);
});

const PLUS = { telephone: "iPhone", ecran: "393x852@3", modele: "x", tz: "Europe/Brussels", lieu: { pays: "BE", ville: "Liège" }, etapes: [] };
const info = uid => un("select info from public.app_visits where user_id = $1", [uid]);
const lieu = (uid, ok) => as(uid, "select public.reponds_lieu($1)", [ok]);
const claim = uid => as(uid, "select public.claim_lieu()");

test("le premier oui ne couvre pas le lieu : la visite est gardée, sans lui, et rien n'est cherché", async () => {
  await accord(A, true); await envoie(A, V1, 1, 0, PLUS);
  assert.deepEqual(await info(A), { telephone: "iPhone", etapes: [] });
  assert.equal(await claim(A), false);
  assert.deepEqual(await as(A, "select public.usage_accords()"), { ok: true, lieu: null });
});

test("oui au lieu : tout est gardé, les visites d'avant aussi ; une recherche toutes les 2 minutes", async () => {
  await accord(A, true); await vieillis(); await envoie(A, V2, 1, 600);
  assert.deepEqual(await lieu(A, true), { ok: true, lieu: true });
  await envoie(A, V1, 1, 600, PLUS);
  assert.equal(await compte(A), 2);
  assert.deepEqual(await un("select info from public.app_visits where id = $1", [V1]), PLUS);
  assert.deepEqual([await claim(A), await claim(A)], [true, false]);
  await db.exec("update public.profiles set lieu_at = now() - interval '3 minutes'"); assert.equal(await claim(A), true);
});

test("non au lieu : le reste continue ; mais non à la première question : rien du tout", async () => {
  await accord(A, true); await vieillis(); await envoie(A, V1, 1, 600);
  assert.deepEqual(await lieu(A, false), { ok: true, lieu: false });
  assert.equal(await compte(A), 1); await envoie(A, V1, 2, 600, PLUS);
  assert.equal((await info(A)).lieu, undefined); assert.equal(await claim(A), false);
  assert.deepEqual(await lieu(B, false), { ok: false, lieu: false });
  assert.equal(await envoie(B, V1, 1, 0), false);
});

test("jamais demandé, puis oui à la fiche d'aujourd'hui : tout d'un coup", async () => {
  assert.deepEqual(await lieu(A, true), { ok: true, lieu: true });
  assert.equal(await envoie(A, V1, 1, 0, PLUS), true); assert.equal((await info(A)).lieu.pays, "BE");
});

test("tout couper, puis redire oui depuis une app pas à jour : le lieu est à redemander", async () => {
  await lieu(A, true); await envoie(A, V1, 1, 0, PLUS); await accord(A, false);
  assert.deepEqual([await compte(A), await claim(A)], [0, false]);
  await accord(A, true);
  assert.deepEqual(await as(A, "select public.usage_accords()"), { ok: true, lieu: null });
  await assert.rejects(claim(null), /not authenticated/); await assert.rejects(lieu(null, true), /not authenticated/); await assert.rejects(lieu(A, null), /illisible/);
});

test("personne ne lit ni n'écrit la table ; les fonctions sont réservées aux connectés", async () => {
  for (const r of ["anon", "authenticated"]) assert.equal(await un(`select has_table_privilege('${r}', 'public.app_visits', 'select, insert, update, delete')`), false);
  for (const f of ["my_usage()", "set_usage(boolean)", "save_visit(uuid, int, int, jsonb)", "usage_accords()", "reponds_lieu(boolean)", "claim_lieu()"]) {
    assert.equal(await un(`select has_function_privilege('anon', 'public.${f}', 'execute')`), false, f);
    assert.equal(await un(`select has_function_privilege('authenticated', 'public.${f}', 'execute')`), true, f);
  }
  assert.equal(await un("select relrowsecurity from pg_class where relname = 'app_visits'"), true);
});

test("ce que lit le tableau de bord : tous les comptes sauf ceux d'essai ; sans un oui, rien de leur usage", async () => {
  await db.exec("update public.profiles set active_at = now()");
  await accord(A, true); await envoie(A, V1, 1, 0, { etapes: [{ e: "home", t: 0, a: 5, p: 0 }] });
  const d = await un(lis("../tools/usage/question.sql"));
  assert.deepEqual([d.personnes.map(p => [p.nom, p.langue, p.tz, p.accord]), d.visites.length], [[["Ana", "espagnol", "Europe/Brussels", true], ["Bo", "espagnol", "Europe/Brussels", false]], 1]);
  const bo = async () => JSON.stringify((await un(lis("../tools/usage/question.sql"))).personnes[1]), avant = await bo();
  await accord(B, false); assert.equal(await bo(), avant, "non et pas encore répondu ne se distinguent pas");
  assert.equal(d.personnes[0].seul, !(await un("select exists (select 1 from public.profiles a join public.profiles b on a.pair_id = b.pair_id and a.user_id <> b.user_id where a.name = 'Ana')")));
  await db.exec("update public.profiles set pair_id = null");
  assert.equal((await un(lis("../tools/usage/question.sql"))).personnes[0].seul, true, "seul : ni duels ni Espionner, ce n'est pas un manque d'intérêt");
  await db.query("update auth.users set email = 'essai@example.com' where id = $1", [A]);
  assert.deepEqual((await un(lis("../tools/usage/question.sql"))).personnes.map(p => p.nom), ["Bo"]);
});
