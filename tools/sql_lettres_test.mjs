// ============================================================
//  Test de la migration 041 (lettres en avion) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé.
//    node --test --test-concurrency=1 tools/sql_lettres_test.mjs
//  Rejoue schema.sql (qui contient tout) puis 041 deux fois (relançable).
// ============================================================
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url));
const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", C = "33333333-3333-3333-3333-333333333333";

// Comme l'app : connecté, avec les seuls droits « authenticated »
const as = (uid, sql, params) => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
  await tx.exec("set local role authenticated");
  const r = await tx.query(sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : null;
});
const st = uid => as(uid, "select public.get_state()");
const ecris = (uid, texte, id = crypto.randomUUID()) => as(uid, "select public.send_letter($1, $2)", [id, texte]);
const plusTot = () => db.exec("update public.notes set created_at = created_at - interval '1 minute'");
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
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');
  `);
  await db.exec(readFileSync(ROOT + "schema.sql", "utf8"));
  const m = readFileSync(ROOT + "migrations/041_lettres.sql", "utf8");
  await db.exec(m);
  await db.exec(m); // relançable
  await as(A, "select public.register('Glady', 'espagnol')");
  await as(B, "select public.register('Christina', 'lingala')");
  await as(C, "select public.register('Seule', 'espagnol')");
  const code = (await as(A, "select public.create_pair()")).pair.code;
  await as(B, "select public.join_pair($1)", [code]);
  for (const u of [A, B, C]) await as(u, "select public.choose_pet('chat', 'chat-gris')");
});

test("une lettre attend par terre, puis va dans la boîte une fois ouverte", async () => {
  const envoi = await ecris(A, "  Coucou   toi,\r\nà ce soir ! ");
  assert.equal(envoi.social.letters_out.length, 1);
  let b = (await st(B)).social;
  assert.equal(b.letters.length, 1);
  assert.equal(b.letters[0].body, "Coucou toi,\nà ce soir !");
  assert.equal(b.letters_read, 0);
  assert.deepEqual(await as(B, "select public.my_letters()"), []);
  await as(A, "select public.open_note($1)", [b.letters[0].id]); // pas la sienne : rien
  assert.equal((await st(B)).social.letters.length, 1);
  b = (await as(B, "select public.open_note($1)", [b.letters[0].id])).social;
  assert.equal(b.letters.length, 0);
  assert.equal(b.letters_read, 1);
  const boite = await as(B, "select public.my_letters()");
  assert.deepEqual(boite.map(l => [l.body, l.meaning]), [["Coucou toi,\nà ce soir !", null]]);
  assert.equal((await st(A)).social.letters_out.length, 0);
  assert.deepEqual(await as(A, "select public.my_letters()"), []); // celles que j'écris ne sont pas dans ma boîte
});

test("dix lettres par terre au plus, dix secondes entre deux, toutes visibles", async () => {
  await rejects(ecris(A, "trop vite"), /une lettre à la fois/);
  for (let i = 1; i <= 10; i++) { await plusTot(); await ecris(A, `lettre ${i}`); }
  await plusTot();
  await rejects(ecris(A, "onze"), /attends/);
  const b = (await st(B)).social;
  assert.deepEqual(b.letters.map(l => l.body), Array.from({ length: 10 }, (_, i) => `lettre ${i + 1}`)); // de la plus ancienne à la plus récente
  // Les plus récentes ouvertes, d'autres arrivent : les anciennes restent visibles (notes_in s'arrête à dix)
  for (const l of b.letters.slice(5)) await as(B, "select public.open_note($1)", [l.id]);
  for (let i = 11; i <= 15; i++) { await ecris(A, `lettre ${i}`); await plusTot(); }
  assert.equal((await st(B)).social.letters.length, 10);
});

test("renvoyée après une réponse perdue, la lettre n'est pas doublée ; l'id d'un autre est refusé", async () => {
  await db.exec("delete from public.notes");
  const id = crypto.randomUUID();
  await ecris(A, "une seule fois", id);
  await ecris(A, "une seule fois", id); // même dans les dix secondes
  assert.equal((await st(B)).social.letters.length, 1);
  await rejects(ecris(B, "volé", id), /duplicate key/);
});

test("texte refusé : vide, trop long ; personne à qui écrire", async () => {
  await db.exec("delete from public.notes");
  await rejects(ecris(A, "   \n "), /texte invalide/);
  await rejects(ecris(A, "a".repeat(201)), /texte invalide/);
  await ecris(A, "é".repeat(200));
  await rejects(ecris(C, "allô ?"), /pas encore de paire/);
});

test("un ancien mot doux garde son sens dans la boîte ; l'ancienne app marche encore", async () => {
  await db.exec("delete from public.notes");
  await as(A, "select public.send_note($1, $2)", ["Nalingi yo", "Je t'aime"]);
  const l = (await st(B)).social.letters[0];
  assert.equal(l.body, "Nalingi yo");
  await as(B, "select public.open_note($1)", [l.id]);
  assert.equal((await as(B, "select public.my_letters()"))[0].meaning, "Je t'aime");
  await as(B, "select public.answer_note($1, $2)", [l.id, "Je t'aime"]);
  await plusTot();
  for (let i = 0; i < 4; i++) { // la nouvelle app ouvre sans traduire : l'ancienne ne reste pas bloquée à trois
    await as(A, "select public.send_note($1, $2)", [`mot ${i}`, "sens"]); await plusTot();
    await as(B, "select public.open_note($1)", [(await st(B)).social.letters[0].id]);
  }
  const s = (await ecris(A, "sans sens")).social; // une lettre nouvelle, lue par une ancienne app
  assert.equal(s.notes_out[0].meaning, null);
  assert.equal((await st(B)).social.notes_in[0].body, "sans sens");
});

test("droits : tables fermées, fonction interne refusée, rien sans connexion", async () => {
  await rejects(as(A, "select * from public.notes"), /permission denied/);
  await rejects(as(A, "select public._social_json($1, $2)", [A, B]), /permission denied/);
  await rejects(db.transaction(async tx => { await tx.exec("set local role anon"); await tx.query("select public.my_letters()"); }), /permission denied/);
});
