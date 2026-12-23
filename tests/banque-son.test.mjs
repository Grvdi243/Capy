// Les sons des duels sont rendus en quittant les duels (js/banque-son.js) : décodés, ils pèsent ~58 Mo
import { test } from "node:test";
import assert from "node:assert/strict";
import { createBank } from "../js/banque-son.js";

function telephone(attendre = async () => {}) {
  let decodes = 0;
  globalThis.fetch = async () => { await attendre(); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
  const out = { ctx: { decodeAudioData: async () => { decodes++; return { getChannelData: () => new Float32Array(10).fill(.5), sampleRate: 44100 }; } } };
  return { sortie: () => out, get decodes() { return decodes; } };
}

test("chargés, puis rendus, puis rechargés", async () => {
  const tel = telephone(), b = createBank("bombe", ["tic", "boum"], tel.sortie);
  await b.preload();
  assert.ok(b.get("tic") && b.get("boum"));
  b.free();
  assert.ok(!b.get("tic") && !b.get("boum"));
  await b.preload();
  assert.ok(b.get("tic"));
  assert.equal(tel.decodes, 4);
});

test("quitter pendant le chargement : ce qui arrive ensuite n'est pas gardé", async () => {
  let lache; const porte = new Promise(r => { lache = r; });
  const b = createBank("bombe", ["tic"], telephone(() => porte).sortie), p = b.preload();
  b.free(); lache(); await p;
  assert.ok(!b.get("tic"));
});
