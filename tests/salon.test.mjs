import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AMBIANCES_SALON, teintesSalon } from "../js/matieres.js";

test("la base (029) accepte exactement les ambiances proposées, « naturel » par défaut", () => {
  for (const file of ["migrations/029_salon.sql", "schema.sql"]) {
    const sql = readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8");
    const check = sql.slice(sql.lastIndexOf("add constraint pets_salon_check")).split(";")[0];
    assert.deepEqual([...check.matchAll(/'(\w+)'/g)].map(m => m[1]), Object.keys(AMBIANCES_SALON), file);
  }
});

test("chaque pièce a ses couleurs ; un choix inconnu ou absent rend « naturel »", () => {
  const mienne = teintesSalon(), autre = teintesSalon();
  mienne.choisir("nuit");
  assert.ok(mienne.uniforms.rideaux.value.b > 1.5);
  assert.deepEqual(autre.uniforms.rideaux.value.toArray(), [1, 1, 1]);
  for (const id of [null, undefined, "inconnu"]) { mienne.choisir(id); assert.deepEqual(mienne.uniforms.murs.value.toArray(), [1, 1, 1]); }
});
