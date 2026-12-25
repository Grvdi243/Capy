// Clair ou sombre : comme le téléphone, sauf si on a choisi (js/apparence.js, et le petit script d'index.html)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { choixDe, estSombre } from "../js/apparence.js";

const script = readFileSync(new URL("../index.html", import.meta.url), "utf8").match(/<script>(try \{ var t = [\s\S]*?)<\/script>/)[1];
const avantAffichage = (garde, telephoneSombre) => {
  const dataset = {};
  vm.runInNewContext(script, {
    localStorage: { getItem: k => garde[k] ?? null },
    document: { documentElement: { dataset } },
    matchMedia: q => { assert.equal(q, "(prefers-color-scheme: dark)"); return { matches: telephoneSombre }; },
  });
  return dataset;
};

test("rien de choisi : comme le téléphone", () => {
  assert.equal(choixDe(null), "auto");
  assert.equal(estSombre("auto", true), true);
  assert.equal(estSombre("auto", false), false);
});

test("un choix passe avant le téléphone", () => {
  assert.equal(estSombre("clair", true), false);
  assert.equal(estSombre("sombre", false), true);
});

test("une valeur inconnue sur l'appareil : comme le téléphone", () => assert.equal(choixDe("dark"), "auto"));

test("dès le premier affichage, la page suit la même règle", () => {
  for (const garde of [null, "auto", "clair", "sombre", "n'importe quoi"]) for (const tel of [true, false])
    assert.equal(avantAffichage({ apparence: garde }, tel).mode === "sombre", estSombre(choixDe(garde), tel), `${garde}, téléphone ${tel ? "sombre" : "clair"}`);
  assert.deepEqual({ ...avantAffichage({ theme: "rose" }, true) }, { theme: "rose", mode: "sombre" });
});
