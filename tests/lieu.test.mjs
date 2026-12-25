// Ce que Capy garde d'un lieu (supabase/functions/lieu) : jamais l'adresse, et la ville seulement si on peut y croire
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adresse, lieuDe } from "../supabase/functions/lieu/lieu.js";

const GEO = { accuracy: 20, asn: 1, city: "Liège", country: "Belgium", country_code: "BE", ip: "203.0.113.7", latitude: "50.6", longitude: "5.5", organization_name: "X", region: "Wallonia" };

test("le pays et la ville, rien d'autre", () => assert.deepEqual(lieuDe(GEO), { pays: "BE", ville: "Liège", rayon: 20 }));
test("trop incertain, ou sans ville : le pays seul", () => {
  for (const plus of [{ accuracy: 51 }, { accuracy: 1000 }, { accuracy: undefined }, { city: undefined }, { city: " " }]) assert.deepEqual(lieuDe({ ...GEO, ...plus }), { pays: "BE" });
});
test("illisible : rien", () => { for (const r of [null, undefined, {}, [], { country_code: "Belgium" }, { city: "Liège" }]) assert.equal(lieuDe(r), null); });
test("l'adresse de la personne, la première ; jamais autre chose qu'une adresse", () => {
  assert.equal(adresse("203.0.113.7, 10.0.0.1"), "203.0.113.7");
  assert.equal(adresse("2001:db8::1"), "2001:db8::1");
  for (const x of [null, undefined, "", "unknown", "../ip", "a.b.c.d", "face"]) assert.equal(adresse(x), null, String(x));
});
test("la fonction ne journalise jamais l'adresse, et demande la permission d'abord", () => {
  const f = readFileSync(new URL("../supabase/functions/lieu/index.ts", import.meta.url), "utf8");
  for (const l of f.split("\n").filter(l => l.includes("console."))) assert.doesNotMatch(l, /console\.\w+\([^)]*\b(ip|message)\b/);
  assert.ok(f.indexOf('rpc("claim_lieu")') < f.indexOf("await fetch("));
});
