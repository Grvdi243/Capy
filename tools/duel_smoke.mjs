// Test de fumée du duel contre le VRAI Supabase : `node tools/duel_smoke.mjs` (~75 s)
// `node tools/duel_smoke.mjs --setup` : crée seulement deux comptes reliés avec 10 🪙 chacun
// (pour le test à deux dans le navigateur) et affiche leurs identifiants.
// ⚠️ Crée des comptes mbote.test.duel…@gmail.com : à supprimer dans Authentication → Users.
import assert from "node:assert/strict";
import { SUPABASE_URL as URL, SUPABASE_ANON_KEY as KEY } from "../config.js";

const PASSWORD = "test-duel-123456";
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function signUp(email) {
  const r = await fetch(`${URL}/auth/v1/signup`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`signup ${email} : ${JSON.stringify(j)}`);
  return j.access_token;
}

function rpcAs(token) {
  return async (fn, args = {}) => {
    const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`${fn} : ${j.message}`);
    return j;
  };
}

async function rejects(promise, re) {
  try { await promise; } catch (e) { assert.match(e.message, re); return; }
  assert.fail(`aurait dû échouer (${re})`);
}

// Deux comptes reliés, chacun avec un animal ; withCoins : 10 🪙 chacun (feed(5) = +10)
async function setupPair(withCoins) {
  const stamp = Date.now();
  const emails = [`mbote.test.duela${stamp}@gmail.com`, `mbote.test.duelb${stamp}@gmail.com`];
  const A = rpcAs(await signUp(emails[0]));
  const B = rpcAs(await signUp(emails[1]));
  await A("register", { p_name: "DuelA", p_learning: "espagnol" });
  await B("register", { p_name: "DuelB", p_learning: "lingala" });
  const code = (await A("create_pair")).pair.code;
  await B("join_pair", { p_code: code });
  await A("choose_pet", { p_species: "chat" });
  await B("choose_pet", { p_species: "chien" });
  if (withCoins) { await A("feed", { correct: 5 }); await B("feed", { correct: 5 }); }
  return { A, B, emails };
}

if (process.argv.includes("--setup")) {
  const { emails } = await setupPair(true);
  console.log(JSON.stringify({ a: emails[0], b: emails[1], password: PASSWORD }));
  process.exit(0);
}

const { A, B } = await setupPair(false);

// 1. Sans pièces : pas de duel ; mise hors catalogue refusée
await rejects(A("create_duel", { p_stake: 12 }), /mise invalide/);
await rejects(A("create_duel", { p_stake: 10 }), /pas assez/);
await A("feed", { correct: 5 });
await B("feed", { correct: 5 });
let s = await A("get_state");
assert.equal(s.me.coins, 10);
assert.equal(s.duel_max_stake, 10);
assert.match(s.duel_topic, /^duel:[0-9a-f-]{36}$/);
assert.equal(s.duel, null);
await rejects(A("create_duel", { p_stake: 15 }), /pas assez/);

// 2. Invitation refusée : rien n'est débité ; une seule invitation à la fois
let d = await A("create_duel", { p_stake: 10 });
assert.equal(d.status, "pending");
assert.equal(d.challenger, true);
await rejects(A("create_duel", { p_stake: 10 }), /déjà en cours/);
await rejects(A("accept_duel", { p_id: d.id }), /introuvable/); // le lanceur ne s'accepte pas
assert.equal((await B("get_state")).duel.status, "pending");
d = await B("decline_duel", { p_id: d.id });
assert.equal(d.status, "declined");
assert.equal((await A("get_state")).me.coins, 10);

// 3. Duel joué : A marque 2, B marque 1
d = await A("create_duel", { p_stake: 10 });
d = await B("accept_duel", { p_id: d.id });
const offset = Date.parse(d.server_now) - Date.now();
assert.equal(d.status, "live");
assert.equal((await A("get_state")).me.coins, 0);
assert.equal((await B("get_state")).me.coins, 0);
let p = await A("duel_point", { p_id: d.id });
assert.equal(p.my_score, 0, "pas de point pendant le 3-2-1");
await sleep(3200);
p = await A("duel_point", { p_id: d.id });
assert.equal(p.my_score, 1);
p = await A("duel_point", { p_id: d.id });
assert.equal(p.my_score, 1, "au plus un point par seconde");
await sleep(1100);
p = await A("duel_point", { p_id: d.id });
assert.equal(p.my_score, 2);
p = await B("duel_point", { p_id: d.id });
assert.equal(p.my_score, 1);
assert.equal(p.their_score, 2);
let f = await A("finish_duel", { p_id: d.id });
assert.equal(f.status, "live", "pas de règlement avant la fin");

// Attendre la fin (heure du serveur) + 1 s
await sleep(Date.parse(d.ends_at) - offset - Date.now() + 1000);
p = await B("duel_point", { p_id: d.id });
assert.equal(p.my_score, 1, "pas de point après la fin");
f = await B("finish_duel", { p_id: d.id });
assert.equal(f.status, "done");
assert.equal(f.result, "lose");
f = await A("finish_duel", { p_id: d.id }); // idempotent : pas de double paiement
assert.equal(f.result, "win");
assert.equal((await A("get_state")).me.coins, 20);
assert.equal((await B("get_state")).me.coins, 0);
assert.equal((await A("get_state")).duel.result, "win");

console.log("✅ duel : tous les contrôles passent");
