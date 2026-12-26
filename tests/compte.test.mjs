// Supprimer son compte (migration 049), contre un vrai Postgres en mémoire : rien ne reste de la personne,
// l'autre ne perd rien, et une table ajoutée plus tard sans suppression en cascade fait échouer ces tests.
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const lis = f => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8");
const db = new PGlite();
const [A, B, C] = ["a", "b", "c"].map(x => `${x.repeat(8)}-1111-4111-8111-111111111111`);

const un = async (sql, params) => Object.values((await db.query(sql, params)).rows[0])[0];
async function as(uid, sql, params) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  return un(sql, params);
}
const etat = uid => as(uid, "select public.get_state()");
const supprime = uid => as(uid, "select public.delete_account()");

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime; create table realtime.messages (topic text, extension text);
    create function realtime.topic() returns text language sql as $$ select '' $$;`);
  await db.exec(lis("schema.sql"));
  for (let i = 0; i < 2; i++) await db.exec(lis("migrations/049_supprimer_compte.sql")); // relançable
});

beforeEach(async () => {
  await db.exec("delete from auth.users; delete from public.pairs;");
  await db.query("insert into auth.users values ($1), ($2), ($3)", [A, B, C]);
  for (const [qui, nom, langue, espece, look] of [[A, "Ana", "espagnol", "chat", "chat-gris"], [B, "Bo", "lingala", "chien", "renard-roux"]]) {
    await as(qui, "select public.register($1, $2)", [nom, langue]);
    await as(qui, "select public.choose_pet($1, $2)", [espece, look]);
  }
  await db.exec("update public.profiles set coins = 100");
});
async function relie() {
  const { pair } = await as(A, "select public.create_pair()");
  await as(B, "select public.join_pair($1)", [pair.code]);
}

// Où l'identifiant de cette personne apparaît encore, dans toutes les tables de l'app
async function traces(uid) {
  const { rows } = await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'");
  const ou = [];
  for (const { relname } of rows) if (await un(`select count(*)::int from public."${relname}" t where t::text like '%' || $1 || '%'`, [uid])) ou.push(relname);
  return ou;
}

test("il faut être connecté, et la fonction est fermée aux visiteurs", async () => {
  await assert.rejects(supprime(null), /not authenticated/);
  assert.equal(await un("select has_function_privilege('anon', 'public.delete_account()', 'execute')"), false);
  assert.equal(await un("select has_function_privilege('authenticated', 'public.delete_account()', 'execute')"), true);
});

test("seul : plus aucune trace, et les autres comptes ne bougent pas", async () => {
  await as(A, "select public.complete_lesson('es-essai', 10, 10)");
  await as(A, "select public.feed(10)");
  await as(A, "select public.set_tz('Europe/Brussels')");
  await as(A, "select public.note_stop('{\"ecran\":\"accueil\"}'::jsonb)");
  await as(A, "select public.claim_speech()");
  await as(A, "select public.set_usage(true)");
  await as(A, "select public.save_visit(gen_random_uuid(), 1, 0, '{}'::jsonb)");
  const avant = await traces(A);
  for (const t of ["profiles", "pets", "events", "inventory", "lesson_progress", "app_stops", "speech_tries", "app_visits"]) assert.ok(avant.includes(t), `rien à effacer dans ${t} ?`);
  await supprime(A);
  assert.deepEqual(await traces(A), []);
  assert.equal(await un("select count(*)::int from auth.users where id = $1", [A]), 0);
  const b = await etat(B);
  assert.equal(b.me.name, "Bo"); assert.ok(b.my_pet);
});

test("lié, un duel en cours : l'autre reprend sa mise et garde tout, les lettres disparaissent", async () => {
  await relie();
  await as(A, "select public.send_letter(gen_random_uuid(), 'Coucou')");
  await as(B, "select public.gift_food()");
  await as(A, "select public.prank_mess(1)");
  await db.exec("update public.profiles set coins = 100");
  const duel = await as(A, "select public.create_duel(20)");
  await as(B, "select public.accept_duel($1)", [duel.duel?.id ?? duel.id]);
  assert.equal(await un("select coins from public.profiles where user_id = $1", [B]), 80);
  await supprime(A);
  const b = await etat(B);
  assert.equal(b.me.coins, 100); assert.ok(b.my_pet); assert.equal(b.partner, null); assert.equal(b.partner_pet, null);
  for (const t of ["pairs", "duels", "notes", "gifts", "pranks"]) assert.equal(await un(`select count(*)::int from public.${t}`), 0, t);
  assert.deepEqual(await traces(A), []);
});

test("un code d'invitation jamais utilisé part avec le compte", async () => {
  await as(A, "select public.create_pair()");
  await supprime(A);
  assert.equal(await un("select count(*)::int from public.pairs"), 0);
});

test("compte créé sans profil : supprimable aussi ; ensuite, plus rien ne peut être recréé avec l'ancienne connexion", async () => {
  await supprime(C);
  assert.equal(await un("select count(*)::int from auth.users where id = $1", [C]), 0);
  await assert.rejects(as(C, "select public.register('Revenant', 'espagnol')"), /foreign key/);
  assert.equal((await etat(C)).me, null);
});

test("toute table rattachée à une personne s'efface avec elle", async () => {
  const { rows } = await db.query(`select conrelid::regclass::text as t, confdeltype as suite from pg_constraint
    where contype = 'f' and confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)`);
  assert.ok(rows.length > 15);
  assert.deepEqual(rows.filter(r => r.suite !== "c"), []);
});

test("schema.sql contient la 049 à l'identique", () => {
  const corps = lis("migrations/049_supprimer_compte.sql").replaceAll("\r\n", "\n").split("\n").filter(l => !l.startsWith("--")).join("\n").trim();
  assert.ok(lis("schema.sql").replaceAll("\r\n", "\n").includes(corps));
});

// ---------- Sur l'appareil (js/oubli.js) ----------
test("l'appareil oublie ce compte, et rien d'autre : ni ses réglages, ni un autre compte, ni une autre app de la même adresse", async () => {
  const { oublie } = await import("../js/oubli.js");
  const perso = ["pending_profile", "age_vu", "dernier_animal", "lettres_posees", "lettre_brouillon", "name_later", "notify", "notify_later", "speech_ok", "speech_off_until",
    "spy_look", "carnet", "carnet_arrets", "resultats_paye", "quiz_espagnol_lesson", "practice_lingala", "duel_seen_123", "folie_chez",
    `memoire_${A}_espagnol`, `memoire_file_${A}_espagnol`, `notes_${A}`, `lecon_du_jour_${A}`, "inscription", `inscription_${A}`];
  const reste = ["theme", "ui_lang", "music", "music_volume", "sfx", "sfx_volume", "voice_muted", "finesse_petit", "installee", `memoire_file_${B}_lingala`, `notes_${B}`, `inscription_${B}`, "d-rouille-notes"];
  const m = new Map([...perso, ...reste].map(k => [k, "x"]));
  m.set("resultats", JSON.stringify([{ id: "1", user: A }, { id: "2", user: B }]));
  const memoire = { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
  oublie(memoire, A);
  assert.deepEqual([...m.keys()].sort(), [...reste, "resultats"].sort());
  assert.deepEqual(JSON.parse(m.get("resultats")), [{ id: "2", user: B }]);
});
