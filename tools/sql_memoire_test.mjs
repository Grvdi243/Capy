// Test de la migration 042 (mémoire des phrases) contre un vrai Postgres en mémoire : node --test tools/sql_memoire_test.mjs
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { DAY, applyNotes, memKey, seedDay } from "../js/memoire.js";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", C = "33333333-3333-3333-3333-333333333333";
const NOW = Date.UTC(2026, 9, 10, 12), K = memKey("espagnol", "Estoy bien"), K2 = memKey("espagnol", "Estoy muy bien");
const note = (o = {}) => ({ k: K, ok: true, kind: "see", at: NOW, ...o });

// Comme PostgREST : le rôle de la requête, et l'utilisateur de son jeton
const appel = (role, uid, sql, args = []) => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
  await tx.exec(`set local role ${role}`);
  return (await tx.query(`select ${sql} as r`, args)).rows[0].r;
});
const iso = t => new Date(t).toISOString();
const envoyer = (uid, notes, now = NOW, role = "service_role") =>
  appel(role, uid, "public.note_phrases($1::json, $2::timestamptz)", [JSON.stringify(notes), iso(now)]);
const lire = uid => appel("authenticated", uid, "public.get_memory()");
// La réponse du serveur, sous la forme qu'utilise js/memoire.js
const enJs = rows => Object.fromEntries(rows.map(r => [r.k, { l: r.l, due: Date.parse(r.due), seen: Date.parse(r.seen), m: r.m, ...(r.h?.length && { h: r.h }) }]));
const poser = (uid, key, level, due, seen, misses = 0) => db.query(
  "insert into public.phrase_memory (user_id, key, level, due_at, seen_at, misses) values ($1, $2, $3, $4, $5, $6)", [uid, key, level, iso(due), iso(seen), misses]);

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');
    set timezone = 'Europe/Brussels';`); // un jour = 24 h, même au changement d'heure
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8")); // contient déjà 042
  const m = readFileSync(ROOT + "migrations/042_memoire.sql", "utf8") + readFileSync(ROOT + "migrations/047_coach.sql", "utf8");
  await db.exec(m); await db.exec(m); // relançables, dans cet ordre
  // Supabase donne EXECUTE à service_role d'office ; ici, il sert à choisir l'heure
  await db.exec("grant execute on function public.note_phrases(json, timestamptz) to service_role");
});

beforeEach(async () => {
  await db.exec("delete from public.profiles");
  await appel("authenticated", A, "public.register('Glady', 'espagnol')");
  await appel("authenticated", B, "public.register('Christina', 'lingala')");
});

test("personne ne touche la table ; les deux fonctions sont réservées aux connectés", async () => {
  for (const r of ["anon", "authenticated"]) for (const p of ["select", "insert", "update", "delete"])
    assert.equal((await db.query(`select has_table_privilege('${r}', 'public.phrase_memory', '${p}') ok`)).rows[0].ok, false);
  assert.equal((await db.query("select relrowsecurity ok from pg_class where relname = 'phrase_memory'")).rows[0].ok, true);
  for (const f of ["public.get_memory()", "public.note_phrases(json, timestamptz)"]) {
    const droit = async r => (await db.query(`select has_function_privilege('${r}', '${f}', 'execute') ok`)).rows[0].ok;
    assert.deepEqual([await droit("anon"), await droit("authenticated")], [false, true]);
  }
});

test("refusé : pas connecté, ou pas de profil", async () => {
  await assert.rejects(lire(""), /not authenticated/);
  await assert.rejects(envoyer("", [note()]), /not authenticated/);
  await assert.rejects(lire(C), /profil manquant/);
  await assert.rejects(envoyer(C, [note()]), /profil manquant/);
});

test("chacun sa mémoire ; elle part avec le profil", async () => {
  assert.deepEqual(await lire(A), []);
  assert.equal((await envoyer(A, [note()])).length, 1);
  await envoyer(B, [note({ ok: false })]);
  assert.deepEqual((await lire(A)).map(r => [r.k, r.l, r.m]), [[K, 1, 0]]);
  assert.deepEqual((await lire(B)).map(r => [r.k, r.l, r.m]), [[K, 1, 1]]);
  await db.query("delete from public.profiles where user_id = $1", [A]);
  assert.deepEqual((await db.query("select user_id from public.phrase_memory")).rows, [{ user_id: B }]);
});

test("même lot envoyé deux fois, même plus de 7 jours après : compté une seule fois", async () => {
  await poser(A, K, 4, NOW - DAY, NOW - 9 * DAY);
  const lot = [note({ ok: false, at: NOW - 1000 }), note({ k: K2, kind: "build" })];
  const une = await envoyer(A, lot);
  assert.deepEqual(une.map(r => [r.k, r.l, r.m]).sort(), [[K, 2, 1], [K2, 1, 0]].sort());
  assert.deepEqual(await envoyer(A, lot), une);
  assert.deepEqual(await envoyer(A, lot, NOW + 9 * DAY), une);
  assert.deepEqual(await lire(A), une);
});

test("heure bornée : jamais dans le futur, jamais plus de 7 jours en arrière", async () => {
  const m = enJs(await envoyer(A, [note({ at: NOW + 9 * DAY }), note({ k: K2, at: NOW - 30 * DAY })]));
  assert.equal(m[K].seen, NOW);
  assert.equal(m[K2].seen, NOW - 7 * DAY);
});

test("p_now ne compte que pour service_role", async () => {
  const avant = Date.now();
  const m = enJs(await envoyer(A, [note({ at: Date.now() + 99 * DAY })], NOW + 900 * DAY, "authenticated"));
  assert.ok(m[K].seen >= avant - 1000 && m[K].seen <= Date.now() + 1000);
});

test("lot illisible : pas un tableau, ou plus de 80 notes", async () => {
  const lot = n => Array.from({ length: n }, (_, i) => note({ k: "espagnol:p" + i.toString(16).padStart(8, "0") }));
  for (const faux of [null, {}, "x", lot(81)]) await assert.rejects(envoyer(A, faux), /lot illisible/);
  await assert.rejects(appel("authenticated", A, "public.note_phrases(null)"), /lot illisible/);
  assert.deepEqual(await lire(A), []);
  assert.deepEqual(await envoyer(A, []), []);
  assert.equal((await envoyer(A, lot(80))).length, 80);
});

test("note illisible : sautée, le reste du lot passe", async () => {
  const fausses = [{ k: "espagnol:pZZ" }, { k: "klingon:p00000000" }, { k: K2 + "\n" }, { k: null }, { from: "x" }, { kind: "write" }, { kind: null },
    { at: null }, { at: "hier" }, { ok: "oui" }].map(o => note({ k: K2, ...o }));
  const m = await envoyer(A, [...fausses, 3, null, [], "x", note()]);
  assert.deepEqual(m.map(r => r.k), [K]);
});

test("heure absurde : bornée, sans faire échouer le lot", async () => {
  const m = enJs(await envoyer(A, [note({ at: 1e300 }), note({ k: K2, at: -1e300 })]));
  assert.deepEqual([m[K].seen, m[K2].seen], [NOW, NOW - 7 * DAY]);
});

test("3 000 lignes : plus de création, les mises à jour passent", async () => {
  await db.query(`insert into public.phrase_memory (user_id, key, level, due_at, seen_at, misses) select $1, 'lingala:p' || lpad(to_hex(i), 8, '0'), 1, $2, $2, 0 from generate_series(1, 2998) i`, [A, iso(NOW - 2 * DAY)]);
  await poser(A, K, 1, NOW - DAY, NOW - 2 * DAY);
  const m = enJs(await envoyer(A, [note({ k: "anglais:p00000001" }), note({ k: "anglais:p00000002" }), note()]));
  assert.equal(Object.keys(m).length, 3000);
  assert.ok(m["anglais:p00000001"]); assert.equal(m["anglais:p00000002"], undefined);
  assert.equal(m[K].l, 2);
});

test("amorçage par deux appareils : une seule ligne, jamais de niveau remis à 1", async () => {
  const seed = note({ kind: "seed", at: NOW - 60_000 });
  const m = await envoyer(A, [seed]);
  assert.deepEqual(enJs(m), { [K]: { l: 1, due: NOW + seedDay(K) * DAY, seen: NOW - 60_000, m: 0 } });
  assert.deepEqual(await envoyer(A, [seed, { ...seed, at: NOW + 5000 }], NOW + 5000), m);
  await poser(A, K2, 4, NOW + DAY, NOW - DAY);
  assert.equal(enJs(await envoyer(A, [note({ k: K2, kind: "seed" })]))[K2].l, 4);
});

test("phrase corrigée : la ligne passe sous la nouvelle clé et garde son niveau", async () => {
  await poser(A, K, 3, NOW + DAY, NOW - DAY, 2);
  await poser(B, K, 5, NOW + DAY, NOW - DAY);
  const m = enJs(await envoyer(A, [note({ k: K2, from: K })]));
  assert.deepEqual(m, { [K2]: { l: 3, due: NOW + DAY, seen: NOW, m: 2 } });
  assert.equal(enJs(await lire(B))[K].l, 5); // celle de l'autre n'a pas bougé
  // Les deux clés existent déjà : on ne touche pas à l'ancienne
  await poser(A, K, 1, NOW, NOW);
  assert.equal((await envoyer(A, [note({ k: K2, from: K, at: NOW + 1 })], NOW + 1)).length, 2);
});

test("parité : 40 notes sur 6 phrases donnent la même mémoire en JS et en SQL", async () => {
  const k = t => memKey("espagnol", t);
  const [a, a2, b, b2, c, d, e, f] = ["Estoy bien", "Estoy muy bien", "Tengo hambre", "Tengo mucha hambre", "Hola", "Adiós", "Gracias", "¿Cómo estás?"].map(k);
  const n = (jour, key, kind, ok = true, from) => ({ k: key, ok, kind, at: Math.round(NOW + jour * DAY), ...(from && { from }),
    ...(kind !== "seed" && { x: kind === "build" ? "c" : "s", r: ok ? 2 : 0 }) });
  const MIN = 60_000 / DAY;
  const lots = [ // [jour de l'envoi, notes] ; l'heure change le 25 octobre, soit au jour 15
    [0, [n(-MIN, c, "seed"), n(-MIN, d, "seed"), n(-MIN, e, "seed"), n(0, d, "see", false)]], // raté hérité de l'appareil
    [0.1, [n(0.01, a, "build"), n(0.02, b, "see"), n(0.03, f, "see", false), n(0.04, f, "build")]],
    [1.2, [n(1.1, a, "build"), n(1.11, b, "see"), n(1.12, f, "build"), n(1.13, a, "build")]], // la dernière : trop tôt
    [1.3, [n(1.1, a, "build")]], // doublon
    [5, [n(4.2, a, "build"), n(4.21, b, "see"), n(4.22, c, "build"), n(4.23, f, "see")]], // envoyé le lendemain
    [8, [n(7.5, b, "see"), n(7.51, d, "see", false), n(7.52, e, "build"), n(7.53, b, "build", false)]],
    [12, [n(11.5, a2, "build", true, a), n(11.51, c, "build"), n(11.52, d, "build"), n(11.53, f, "build"), n(11.51, c, "build")]], // doublon
    [24, [n(13, d, "build"), n(13.1, e, "see"), n(13.2, b2, "build", true, b), n(16.5, d, "build")]], // plus de 7 jours : bornées
    [25, [n(24.5, c, "seed"), n(24.6, b2, "see", true, b), n(24.7, e, "build", false), n(24.8, f, "build")]],
    [28.6, [n(27.8, a2, "build"), n(27.9, c, "build"), n(28, d, "build"), n(28.1, e, "build"), n(28.2, b2, "build")]],
    [30, [n(28.2, b2, "build")]], // doublon
  ];
  assert.equal(lots.flatMap(l => l[1]).length, 40);
  let memoire = {}, vus = new Set();
  for (const [jour, notes] of lots) {
    const now = NOW + jour * DAY, sql = enJs(await envoyer(A, notes, now));
    memoire = applyNotes(memoire, notes, now);
    // Une ligne après l'autre : l'erreur dit quel envoi diverge
    assert.deepEqual(sql, Object.fromEntries(Object.entries(memoire).sort()), `envoi du jour ${jour}`);
    for (const r of Object.values(memoire)) vus.add(r.l);
  }
  assert.deepEqual([...vus].sort(), [1, 2, 3, 4, 5]); // la suite passe bien par tous les niveaux
  assert.deepEqual(Object.keys(memoire).sort(), [a2, b2, c, d, e, f].sort());
});

test("traces : fusionnées, douze au plus, réparées au deuxième essai, pareilles en JS", async () => {
  const x = (sec, r, o = {}) => note({ x: "c", r, ok: r > 0, kind: "build", at: NOW - 100_000 + sec * 1000, ...o });
  const lots = [[x(1, 0)], [x(1, 1, { kind: "fix" }), x(9, 2, { x: "d" })], [x(5, 0, { x: "s", kind: "see" }), x(1, 0)], // en retard, puis rejouée
    Array.from({ length: 14 }, (_, i) => x(20 + i, 2)), [x(99, 1, { k: K2, kind: "fix" })], [x(40, 7), x(41, 2, { x: "z" })]];
  let js = {}, sql;
  for (const lot of lots) { sql = enJs(await envoyer(A, lot)); if (lot[0].r !== 7) js = applyNotes(js, lot, NOW); }
  assert.deepEqual(sql[K].h, js[K].h);
  assert.equal(sql[K].h.length, 12); assert.equal(sql[K2], undefined);
  assert.equal((await db.query("select has_function_privilege('authenticated', 'public._hist_plus(text[], text)', 'execute') ok")).rows[0].ok, false);
});
