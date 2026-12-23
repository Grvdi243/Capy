// L'app se remet à jour toute seule (js/version.js) : après un plantage, l'iPhone ressort l'ancienne page de sa mémoire
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mettreAJour } from "../js/version.js";

const banc = ({ enLigne, ici = "a", memoire = {}, libre = true, page = true }) => {
  const appels = [];
  const chercher = async (url, o) => {
    appels.push(`${url} ${o.cache}`);
    if (url.includes("version.json")) { if (enLigne instanceof Error) throw enLigne; return { ok: enLigne !== null, json: async () => ({ version: enLigne }) }; }
    return { ok: page };
  };
  return { appels, memoire, essai: () => mettreAJour({ ici, base: "/Capy/", chercher, memoire, libre: () => libre, recharger: () => appels.push("recharge") }) };
};

test("une version plus récente est en ligne : la page est reprise du réseau, puis rechargée", async () => {
  const b = banc({ enLigne: "b" });
  assert.equal(await b.essai(), true);
  assert.deepEqual(b.appels, ["/Capy/version.json no-store", "/Capy/ reload", "recharge"]); // dans cet ordre : sinon l'ancienne revient
});

test("déjà à jour, hors ligne ou réponse illisible : rien ne bouge", async () => {
  for (const enLigne of ["a", null, undefined, new Error("hors ligne")]) {
    const b = banc({ enLigne });
    assert.equal(await b.essai(), false);
    assert.ok(!b.appels.includes("recharge"));
  }
});

test("jamais deux rechargements pour la même version : pas de boucle si l'ancienne revient quand même", async () => {
  const memoire = {}, b = banc({ enLigne: "b", memoire });
  await b.essai();
  assert.equal(await banc({ enLigne: "b", memoire }).essai(), false);
  assert.equal(await banc({ enLigne: "c", memoire }).essai(), true); // la suivante, si
});

test("leçon, duel ou saisie en cours : on attend, sans rien retenir", async () => {
  const memoire = {}, b = banc({ enLigne: "b", memoire, libre: false });
  assert.equal(await b.essai(), false);
  assert.ok(!b.appels.includes("recharge"));
  assert.equal(await banc({ enLigne: "b", memoire }).essai(), true);
});

test("la nouvelle page n'arrive pas : on garde celle qui marche", async () => {
  const b = banc({ enLigne: "b", page: false });
  assert.equal(await b.essai(), false);
  assert.ok(!b.appels.includes("recharge"));
});

test("l'ancienne page réclame un fichier qui n'existe plus : index.html la reprend du réseau, une fois", () => {
  const html = readFileSync("index.html", "utf8");
  assert.match(html, /cache: ?'reload'/);
  assert.ok(html.indexOf("cache: 'reload'") < html.indexOf("/src/main.tsx"), "posé avant le script de l'app");
});
