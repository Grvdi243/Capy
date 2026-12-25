import assert from "node:assert/strict";
import { test } from "node:test";
import { resultat } from "../tools/usage/lecture.mjs";

test("Capy tracking lit la réponse que la CLI Supabase donne à une personne (un tableau)", () => {
  const d = { personnes: [{ nom: "Ana" }], visites: [{ info: { pas: [{ s: 547 }] } }] };
  assert.deepEqual(resultat(JSON.stringify([{ d }], null, 2) + "\n"), d);
});
