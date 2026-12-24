// js/resultats.js : le résultat d'une séance n'est jamais perdu
import { test } from "node:test";
import assert from "node:assert/strict";
import { createEnvoi } from "../js/resultats.js";

const coupe = () => { throw new Error("Failed to fetch"); };
function monde({ memoire = {}, user = "moi" } = {}) {
  const appels = [], dodos = [];
  const m = { memoire, appels, dodos, user, heure: 1000, leçon: async () => ["progres"], paie: async () => ({ me: { coins: 20 } }) };
  m.neuf = () => createEnvoi({
    memoire: { getItem: k => memoire[k] ?? null, setItem: (k, v) => { memoire[k] = v; } },
    completeLesson: async (...a) => { appels.push(["lecon", ...a]); return m.leçon(); },
    feed: async (n, r) => { appels.push(r.erreurs ? ["erreurs", n] : ["feed", n]); return m.paie(); },
    qui: async () => m.user, attendre: async ms => { dodos.push(ms); }, maintenant: () => m.heure,
  });
  return m;
}
const lecon = { id: "r1", lesson: "a", good: 14, total: 15, paie: 9 };
const revue = { id: "r2", lesson: "", good: 3, total: 3, paie: 3 };

test("une leçon : la progression, puis les pièces, puis plus rien à envoyer", async () => {
  const m = monde(), e = m.neuf(), vus = [];
  await e.garder(lecon);
  await e.envoyer({ progres: (r, l) => vus.push([r.id, l]), paye: (r, s) => vus.push([r.id, s.me.coins]) });
  assert.deepEqual(m.appels, [["lecon", "a", 14, 15], ["feed", 9]]);
  assert.deepEqual(vus, [["r1", ["progres"]], ["r1", 20]]);
  await e.envoyer();
  assert.equal(m.appels.length, 2);
});

test("réseau coupé : le résultat survit à la fermeture de l'app", async () => {
  const m = monde(); m.leçon = coupe;
  const e = m.neuf();
  await e.garder(lecon);
  await assert.rejects(e.envoyer());
  m.leçon = async () => []; m.appels.length = 0;
  await m.neuf().envoyer(); // l'app rouverte
  assert.deepEqual(m.appels, [["lecon", "a", 14, 15], ["feed", 9]]);
});

test("coupure entre la progression et les pièces : la leçon n'est pas renvoyée", async () => {
  const m = monde(); m.paie = coupe;
  const e = m.neuf();
  await e.garder(lecon);
  await assert.rejects(e.envoyer());
  m.paie = async () => ({ me: { coins: 1 } }); m.appels.length = 0;
  await e.envoyer();
  assert.deepEqual(m.appels, [["feed", 9]]);
});

test("deux envois en même temps : une seule fois au serveur", async () => {
  const m = monde(), e = m.neuf();
  await e.garder(lecon);
  await Promise.all([e.envoyer(), e.envoyer()]);
  assert.equal(m.appels.length, 2);
});

test("plusieurs résultats en retard : les paiements sont espacés (une récompense toutes les 20 s)", async () => {
  const m = monde(), e = m.neuf();
  await e.garder(lecon); await e.garder(revue);
  await e.envoyer();
  assert.deepEqual(m.appels, [["lecon", "a", 14, 15], ["feed", 9], ["feed", 3]]);
  assert.equal(m.dodos.length, 1); assert.ok(m.dodos[0] > 20_000);
});

test("une séance courte finie juste après une autre : on attend le temps qu'il faut, elle est payée", async () => {
  const m = monde(), e = m.neuf();
  await e.garder(lecon); await e.envoyer();
  m.heure += 12_000;
  await e.garder(revue); await e.envoyer();
  assert.deepEqual(m.dodos, [9_000]);
  assert.deepEqual(m.appels.at(-1), ["feed", 3]);
  m.heure += 60_000;
  await e.garder({ ...revue, id: "r3" }); await e.envoyer();
  assert.equal(m.dodos.length, 1, "assez tard : pas d'attente");
});

test("app rouverte juste après un paiement : on attend aussi ; horloge reculée : jamais plus de 21 s", async () => {
  const m = monde(), e = m.neuf();
  await e.garder(lecon); await e.envoyer();
  m.heure += 5_000;
  const e2 = m.neuf(); await e2.garder(revue); await e2.envoyer();
  assert.deepEqual(m.dodos, [16_000]);
  m.heure -= 3_600_000;
  const e3 = m.neuf(); await e3.garder({ ...revue, id: "r3" }); await e3.envoyer();
  assert.equal(m.dodos[1], 21_000);
});

test("revoir ses erreurs : le paiement sait de quelle séance il s'agit, même après une coupure", async () => {
  const m = monde(); m.paie = coupe;
  const e = m.neuf();
  await e.garder({ ...revue, erreurs: true });
  await assert.rejects(e.envoyer());
  m.paie = async () => ({ me: { coins: 5 } }); m.appels.length = 0;
  await m.neuf().envoyer();
  assert.deepEqual(m.appels, [["erreurs", 3]]);
});

test("zéro bonne réponse : rien à payer", async () => {
  const m = monde(), e = m.neuf();
  await e.garder({ ...revue, good: 0, paie: 0 });
  await e.envoyer();
  assert.deepEqual(m.appels, []);
});

test("un autre compte sur le même téléphone n'envoie pas mes résultats", async () => {
  const m = monde(); m.leçon = coupe;
  const e = m.neuf();
  await e.garder(lecon);
  await assert.rejects(e.envoyer());
  m.user = "autre"; m.appels.length = 0;
  await m.neuf().envoyer();
  assert.deepEqual(m.appels, []);
  m.user = "moi"; m.leçon = async () => [];
  await m.neuf().envoyer();
  assert.equal(m.appels.length, 2);
});

test("refusé par le serveur (pas une coupure) : abandonné, les suivants partent", async () => {
  const m = monde(), e = m.neuf();
  m.leçon = () => { throw Object.assign(new Error("pas de profil"), { code: "P0001" }); };
  await e.garder(lecon); await e.garder(revue);
  const refus = [];
  await e.envoyer({ refuse: r => refus.push(r.id) });
  assert.deepEqual(refus, ["r1"]);
  assert.deepEqual(m.appels.at(-1), ["feed", 3]);
});

test("mémoire de l'appareil illisible ou pleine : l'envoi marche quand même", async () => {
  const m = monde({ memoire: { resultats: "{cassé" } }), appels = m.appels;
  await m.neuf().envoyer();
  const e = createEnvoi({ memoire: { getItem: coupe, setItem: coupe }, completeLesson: async () => { appels.push("l"); return []; },
    feed: async () => { appels.push("f"); return {}; }, qui: async () => "moi", attendre: async () => {}, maintenant: () => 0 });
  await e.garder(lecon); await e.envoyer();
  assert.deepEqual(appels, ["l", "f"]);
});
