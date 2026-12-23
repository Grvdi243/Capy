// ============================================================
//  Une vraie base locale pour tools/duel_local.py : PGlite + supabase/schema.sql, deux joueurs reliés, avec animaux,
//  pièces et leçons réussies. Rien ne sort de l'ordinateur, la base en ligne n'est jamais touchée.
//    node tools/faux_supabase.mjs [port]
//  POST /rpc/<fonction> (en-tête x-uid) → la réponse de la fonction SQL ; GET /pret ; POST /sql (texte) → lignes
// ============================================================
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { COURSES } from "../js/lessons.js";
import { visibleLessons } from "../js/course.js";

const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
const db = new PGlite();
let file = Promise.resolve(); // une connexion : un appel après l'autre
const chacun = f => (file = file.then(f, f));
async function rpc(uid, fn, args = {}) {
  if (!/^[a-z_]+$/.test(fn) || Object.keys(args).some(k => !/^[a-z_]+$/.test(k))) throw new Error("nom refusé");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid]);
  const k = Object.keys(args), r = await db.query(`select public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`).join(", ")}) as r`, k.map(x => args[x]));
  return r.rows[0]?.r ?? null;
}
await db.exec(`create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema realtime; create table realtime.messages (topic text, extension text);
  create function realtime.topic() returns text language sql as $$ select '' $$;
  insert into auth.users values ('${A}'), ('${B}');`);
await db.exec(readFileSync("supabase/schema.sql", "utf8"));
await rpc(A, "register", { p_name: "Glady", p_learning: "espagnol" });
await rpc(B, "register", { p_name: "Christina", p_learning: "lingala" });
await rpc(B, "join_pair", { p_code: (await rpc(A, "create_pair")).pair.code });
await rpc(A, "choose_pet", { p_species: "chien", p_look: "renard-roux" });
await rpc(B, "choose_pet", { p_species: "chat", p_look: "chat-blanc" });
await rpc(A, "name_pet", { p_name: "Foxy" }); await rpc(B, "name_pet", { p_name: "Mimi" });
for (const [u, c] of [[A, "espagnol"], [B, "lingala"]]) for (const l of visibleLessons(COURSES[c]).slice(0, 5)) await rpc(u, "complete_lesson", { p_lesson: l.id, p_good: 10, p_total: 10 });
await db.exec("update public.profiles set coins = 100");

const port = Number(process.argv[2] ?? 5299);
createServer((req, res) => {
  let body = ""; req.on("data", d => { body += d; });
  req.on("end", () => chacun(async () => {
    const dit = (code, x) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(x)); };
    try {
      if (req.url === "/pret") return dit(200, true);
      if (req.url === "/sql") return dit(200, (await db.query(body)).rows);
      dit(200, await rpc(req.headers["x-uid"], req.url.replace("/rpc/", ""), body ? JSON.parse(body) : {}));
    } catch (e) { dit(400, { message: e.message, code: e.code ?? "P0001" }); }
  }));
}).listen(port, "127.0.0.1", () => console.log("prêt", port));
