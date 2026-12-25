// La migration 053 (leçon en deux moitiés) contre un vrai Postgres en mémoire (PGlite) :
//   node --test tools/sql_moities_test.mjs
// note_lessons accepte écouter / compléter / écrire ; note_phrases garde la trace « w » ; une moitié payée à la pause compte comme
// la leçon du jour pour le rappel du soir (claim_pushes). Rejoue schema.sql (tout) puis 053 deux fois (relançable).
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { duServeur } from "../js/notes.js";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111";
const DAY = "2030-06-10", at = h => `${DAY} ${String(h).padStart(2, "0")}:00:00+00`;
const appel = (uid, sql, args = [], role = "authenticated") => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
  await tx.exec(`set local role ${role}`);
  return (await tx.query(`select ${sql} as r`, args)).rows[0].r;
});
const T = Date.now() - 60_000;
const noter = notes => appel(A, "public.note_lessons($1::json)", [JSON.stringify(notes)]);
const note = (o = {}) => ({ lesson: "es-l1", n: 13, e: ["ecrire:p12ab34cd"], t: { ecouter: 3, completer: 2, ecrire: 2, sens: 1, dire: 2, construire: 3, traduire: 1, paires: 2, grammaire: 1 }, at: T, ...o });
const une = (rows, id = "es-l1") => rows.find(r => r.lesson_id === id);
const claim = async h => (await appel(A, "public.claim_pushes($1::timestamptz)", [at(h)], "service_role")) ?? [];

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}');`);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/053_moities.sql", "utf8");
  await db.exec(m); await db.exec(m); // relançable
  await db.exec("create or replace function public._event_chance() returns real language sql immutable as $$ select 0::real $$");
  await db.exec("grant execute on function public.claim_pushes(timestamptz) to service_role");
});
beforeEach(async () => {
  await db.exec("delete from public.profiles; delete from public.push_log");
  await appel(A, "public.register('Glady', 'espagnol')");
  await appel(A, "public.choose_pet('chat', 'chat-gris')");
  await db.query("update public.profiles set tz = 'UTC'");
  await appel(A, "public.save_push('https://web.push.apple.com/a', 'p', 'a', 'fr', 'UTC')");
  await db.query("update public.pets set hunger = 100, love = 100, hunger_at = $1, love_at = $1, health_at = $1 where owner_id = $2", [at(18), A]); // repu à 18 h le jour du test
});

test("note_lessons : écouter, compléter et écrire acceptés dans les erreurs et les comptes ; une sorte inconnue reste sautée", async () => {
  const r = une(await noter([note()]));
  assert.deepEqual([r.note, r.misses, r.exos.ecrire, r.exos.completer], [13, ["ecrire:p12ab34cd"], 2, 2]);
  assert.equal(duServeur([r])["es-l1"].n, 13);
  assert.deepEqual((await noter([note({ lesson: "es-faux", t: { autre: 1 } }), note({ lesson: "es-faux2", e: ["chanter:p12ab34cd"] })])).map(x => x.lesson_id), ["es-l1"]);
});

test("note_phrases : la trace d'une dictée à demi-point (w1) est gardée", async () => {
  const k = "espagnol:p12ab34cd";
  await appel(A, "public.note_phrases($1::json)", [JSON.stringify([{ k, ok: true, kind: "build", at: T, x: "w", r: 1 }])]);
  const [row] = await appel(A, "public.get_memory()");
  assert.deepEqual([row.k, row.l, row.h], [k, 1, [`w1:${Math.floor(T / 1000)}`]]);
});

test("rappel du soir : rien si une moitié a été payée aujourd'hui (un repas), sinon comme avant", async () => {
  assert.deepEqual((await claim(19)).map(x => x.kind), ["lesson"]);
  await db.exec("delete from public.push_log");
  await db.query("insert into public.events (actor_id, kind, amount, created_at) values ($1, 'feed', 5, $2)", [A, at(15)]);
  assert.deepEqual(await claim(19), []);
});
