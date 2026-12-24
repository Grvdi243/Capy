import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoire } from "../js/memoire-sync.js";
import { memKey } from "../js/memoire.js";

const fakeStorage = () => {
  const data = new Map();
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};
// Une promesse qu'on règle à la main : pour répondre pendant que le serveur fait attendre
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const K = memKey("espagnol", "Estoy bien");
const note = () => ({ k: K, ok: true, kind: "see", at: Date.now() });

function setup(storage = fakeStorage()) {
  const server = deferred(), asked = deferred(), sent = [];
  const memoire = createMemoire({
    storage,
    sessionUserId: async () => "a",
    loadPractice: () => ({}),
    api: {
      getMemory: () => { asked.resolve(); return server.promise; },
      notePhrases: async batch => { sent.push(...batch); return {}; },
    },
  });
  return { memoire, server, asked: asked.promise, sent };
}

test("serveur en échec : une réponse donnée pendant l'attente reste dans le cache", async () => {
  const { memoire, server, asked } = setup();
  const done = memoire.sync("a", "espagnol", []);
  await asked;
  memoire.queue("a", "espagnol", [note()]);
  server.reject(new Error("get_memory inconnue"));
  const memory = await done;
  assert.equal(memoire.load("a", "espagnol")[K]?.l, 1);
  assert.equal(memory[K]?.l, 1);
});

test("serveur qui répond : la réponse donnée pendant l'attente est gardée et envoyée", async () => {
  const { memoire, server, asked, sent } = setup();
  const done = memoire.sync("a", "espagnol", []);
  await asked;
  memoire.queue("a", "espagnol", [note()]);
  server.resolve({});
  await done;
  assert.equal(sent.length, 1);
});

test("stockage refusé : la mémoire du serveur et les réponses vivent jusqu'à la fermeture de l'app", async () => {
  const { memoire, server, sent } = setup({ getItem: () => { throw new Error("refusé"); }, setItem: () => { throw new Error("plein"); } });
  const other = memKey("espagnol", "Adiós");
  server.resolve({ [other]: { l: 3, due: 1, seen: 1, m: 0 } });
  await memoire.sync("a", "espagnol", []);
  assert.equal(memoire.load("a", "espagnol")[other]?.l, 3);
  const memory = memoire.queue("a", "espagnol", [note()]);
  assert.equal(memory[other]?.l, 3); // la réponse s'ajoute, elle ne remplace pas tout
  await memoire.sync("a", "espagnol", []);
  assert.equal(sent.length, 1);
});

test("révision du jour : notée par compte et par langue", () => {
  const { memoire } = setup();
  assert.equal(memoire.doneAt("a", "espagnol"), null);
  memoire.markDone("a", "espagnol", 1234);
  assert.equal(memoire.doneAt("a", "espagnol"), 1234);
  assert.equal(memoire.doneAt("b", "espagnol"), null);
  assert.equal(memoire.doneAt("a", "lingala"), null);
});
