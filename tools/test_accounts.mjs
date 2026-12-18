// Comptes de test de Claude, pour se connecter à l'app et vérifier ses changements à l'écran.
// `node tools/test_accounts.mjs` : crée une fois deux comptes reliés (A apprend l'espagnol, B le lingala,
// chacun avec un animal), puis un compte C seul (CAPY_TEST_C_EMAIL) et écrit leurs identifiants dans .env (ignoré par git) :
//   CAPY_TEST_A_EMAIL, CAPY_TEST_B_EMAIL, CAPY_TEST_PASSWORD
// Déjà présents dans .env : vérifie seulement qu'on peut encore se connecter.
// Ce sont de vrais comptes du projet Supabase (Authentication → Users) : à garder, pas à supprimer.
import { appendFileSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { SUPABASE_URL as SB, SUPABASE_ANON_KEY as KEY } from "../config.js";

const ENV = new URL("../.env", import.meta.url);
const env = Object.fromEntries(
  readFileSync(ENV, "utf8").split(/\r?\n/).filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);

async function auth(path, email, password) {
  const r = await fetch(`${SB}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`${path} ${email} : ${JSON.stringify(j)}`);
  return j.access_token;
}

function rpcAs(token) {
  return async (fn, args = {}) => {
    const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`${fn} : ${j.message}`);
    return j;
  };
}

// Compte C, seul (mode solo) : inscrit, sans animal ni lien, pour voir le parcours d'un nouveau venu
if (env.CAPY_TEST_PASSWORD && !env.CAPY_TEST_C_EMAIL) {
  const email = "claude.capy.test.c@example.com";
  const C = rpcAs(await auth("signup", email, env.CAPY_TEST_PASSWORD));
  await C("register", { p_name: "Solo", p_learning: "espagnol" });
  appendFileSync(ENV, `CAPY_TEST_C_EMAIL=${email}\n`);
  env.CAPY_TEST_C_EMAIL = email;
  console.log(`Créé : ${email} (seul, sans animal)`);
}

if (env.CAPY_TEST_A_EMAIL && env.CAPY_TEST_PASSWORD) {
  for (const email of [env.CAPY_TEST_A_EMAIL, env.CAPY_TEST_B_EMAIL, env.CAPY_TEST_C_EMAIL].filter(Boolean)) {
    const rpc = rpcAs(await auth("token?grant_type=password", email, env.CAPY_TEST_PASSWORD));
    const s = await rpc("get_state");
    if (s.my_pet && !s.my_pet.name) await rpc("name_pet", { p_name: email.includes(".a@") ? "Biscuit" : "Mango" }).catch(() => {});
    console.log(`${email} : connexion ok (${s.me?.name}, ${s.me?.coins} pièces)`);
  }
  process.exit(0);
}

const password = randomBytes(18).toString("base64url");
const emails = ["claude.capy.test.a@example.com", "claude.capy.test.b@example.com"];
const A = rpcAs(await auth("signup", emails[0], password));
const B = rpcAs(await auth("signup", emails[1], password));
await A("register", { p_name: "Claude", p_learning: "espagnol" });
await B("register", { p_name: "Testeur", p_learning: "lingala" });
const code = (await A("create_pair")).pair.code;
await B("join_pair", { p_code: code });
await A("choose_pet", { p_species: "chat" });
await B("choose_pet", { p_species: "chien" });
await A("feed", { correct: 5 });
await B("feed", { correct: 5 });
await A("name_pet", { p_name: "Biscuit" }); // sinon la fiche « donne-lui un nom » s'ouvre à chaque fois
await B("name_pet", { p_name: "Mango" });
appendFileSync(ENV, `\n# Comptes de test de Claude (tools/test_accounts.mjs)\nCAPY_TEST_A_EMAIL=${emails[0]}\nCAPY_TEST_B_EMAIL=${emails[1]}\nCAPY_TEST_PASSWORD=${password}\n`);
console.log(`Créés et enregistrés dans .env : ${emails.join(", ")}`);
