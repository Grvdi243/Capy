// Test de la migration 029 (couleurs du salon) contre un vrai Postgres en mémoire (PGlite), auth.uid() simulé :
//   npm i --no-save @electric-sql/pglite && node --test tools/sql_salon_test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = fileURLToPath(new URL("../supabase/", import.meta.url)), db = new PGlite();
const [A, B] = [1, 2].map(n => `${n}`.repeat(8) + "-1111-1111-1111-111111111111");
async function as(uid, sql) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
  return Object.values((await db.query(sql)).rows[0])[0];
}
const rejects = (p, re) => assert.rejects(p, e => re.test(e.message), `attendu ${re}`);

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;
    insert into auth.users values ('${A}'), ('${B}');`);
  // La base d'avant (sans la partie 029), avec un chat déjà là, puis la migration deux fois
  const schema = readFileSync(ROOT + "schema.sql", "utf8");
  await db.exec(schema.slice(0, schema.lastIndexOf("--  029 : les couleurs du salon")));
  await as(A, "select public.register('Chat', 'espagnol')");
  await as(A, "select public.choose_pet('chat', 'chat-gris')");
  await as(B, "select public.register('Renard', 'lingala')");
  await as(B, "select public.choose_pet('chien', 'renard-roux')");
  const m = readFileSync(ROOT + "migrations/029_salon.sql", "utf8");
  await db.exec(m); await db.exec(m);
});

test("un salon existant est « naturel », puis prend la couleur choisie, sans rien coûter", async () => {
  const avant = await as(A, "select public.get_state()");
  assert.equal(avant.my_pet.salon, "naturel");
  assert.equal(avant.my_pet.look, "chat-gris");
  const s = await as(A, "select public.set_salon('nuit')");
  assert.deepEqual([s.my_pet.salon, s.me.coins], ["nuit", avant.me.coins]);
});

test("l'autre voit mes couleurs", async () => {
  const code = (await as(A, "select public.create_pair()"));
  const c = code.pair?.code ?? code.code ?? code.invite?.code ?? (await db.query("select code from public.pairs where code is not null")).rows[0].code;
  const s = await as(B, `select public.join_pair('${c}')`);
  assert.equal(s.partner_pet.salon, "nuit");
});

test("refus : couleur inconnue, vide, ou animal sans salon ; droits fermés aux inconnus", async () => {
  await rejects(as(A, "select public.set_salon('fluo')"), /pets_salon_check/);
  await rejects(as(A, "select public.set_salon(null)"), /manquantes/);
  await rejects(as(B, "select public.set_salon('nuit')"), /pas de salon/);
  const peut = async r => Object.values((await db.query(`select has_function_privilege('${r}', 'public.set_salon(text)', 'execute')`)).rows[0])[0];
  assert.deepEqual([await peut("anon"), await peut("authenticated")], [false, true]);
});
