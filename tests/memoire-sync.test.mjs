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

function setup() {
  const server = deferred(), asked = deferred(), sent = [];
  const memoire = createMemoire({
    storage: fakeStorage(),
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
