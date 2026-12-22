// La garde-robe des compagnons : catalogue complet, fichiers présents, tenues cousues aux bons os
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { CATALOG, decorLayout, itemImage, ownedToys } from "../js/catalog.js";
import { COMPAGNONS } from "../js/compagnons.js";
import { GARDE_ROBE, LECONS, PRIX, SLOTS, bascule, tenueDe } from "../js/garde-robe.js";

const url = p => new URL(`../public/${p}`, import.meta.url);
const items = Object.entries(GARDE_ROBE);
const json = id => { const d = readFileSync(url(`models/garde-robe/${id}.glb`)); return JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString()); };

test("chaque compagnon a 5 jouets, 5 décos, 5 vêtements et 5 bijoux, nommés dans les deux langues", () => {
  assert.equal(items.length, 200);
  for (const look of Object.keys(COMPAGNONS)) for (const kind of ["toy", "decor", "wear", "jewel"])
    assert.equal(items.filter(([, c]) => c.look === look && c.kind === kind).length, 5, `${look} ${kind}`);
  for (const [id, c] of items) {
    assert.ok(id.startsWith(`${c.look}-`) && c.fr && c.es, id);
    assert.equal(c.species, COMPAGNONS[c.look].species, id);
    assert.equal(Boolean(c.slot), c.kind === "wear" || c.kind === "jewel", id);
    if (c.slot) assert.ok(SLOTS.includes(c.slot), id);
  }
});

test("prix progressifs : cinq raretés par rayon, toujours plus chères et plus longues à ouvrir", () => {
  for (const kind of Object.keys(PRIX)) for (let i = 1; i < 5; i++) {
    assert.ok(PRIX[kind][i] >= 1.5 * PRIX[kind][i - 1], `${kind} ${i}`);
    assert.ok(LECONS[kind][i] > LECONS[kind][i - 1], `${kind} ${i}`);
  }
  for (const look of Object.keys(COMPAGNONS)) for (const kind of Object.keys(PRIX))
    assert.deepEqual(items.filter(([, c]) => c.look === look && c.kind === kind).map(([, c]) => c.rarete).sort(), [0, 1, 2, 3, 4], `${look} ${kind}`);
});

test("chaque objet a son modèle, léger, et sa photo", () => {
  for (const [id] of items) {
    assert.ok(existsSync(url(`models/garde-robe/${id}.glb`)), id);
    assert.ok(statSync(url(`models/garde-robe/${id}.glb`)).size < 1.5e6, `${id} trop lourd`);
    assert.equal(itemImage(id), `shop/garde-robe/${id}.webp`);
    assert.ok(existsSync(url(itemImage(id))), `photo ${id}`);
  }
});

test("une tenue est cousue au squelette ; le chat et le lémur l'ont en deux corps, assis et debout", () => {
  for (const [id, c] of items.filter(([, c]) => c.slot)) {
    const g = json(id), os = new Set(g.skins?.flatMap(s => s.joints.map(j => g.nodes[j].name)));
    for (const b of ["racine", "poitrine", "tete"]) assert.ok(os.has(b), `${id} : os ${b}`);
    for (const m of g.meshes) for (const p of m.primitives) assert.ok("JOINTS_0" in p.attributes && "WEIGHTS_0" in p.attributes, id);
    const mats = g.materials.map(m => m.name).join(), double = /^(chat|lemur)/.test(c.look), surTete = ["tete", "yeux", "oreilles"].includes(c.slot);
    assert.equal(/Assis/.test(mats) && /Debout/.test(mats), double && !surTete, `${id} : ${mats}`);
  }
});

test("un seul objet par emplacement, et seulement ceux de son compagnon", () => {
  assert.deepEqual(tenueDe(["caneton-cire", "caneton-bonnet-marin", "caneton-mariniere", "cygne-couronne", "croquettes"], "caneton"), ["caneton-bonnet-marin", "caneton-mariniere"]);
  assert.deepEqual(tenueDe(["caneton-cire"], null), []);
});

test("cabine : on ajoute objet par objet, on retouche pour enlever, deux chapeaux se remplacent", () => {
  let t = [];
  for (const n of ["cire", "bonnet-marin", "pendentif-ancre"]) t = bascule(t, `caneton-${n}`);
  assert.deepEqual(t, ["caneton-cire", "caneton-bonnet-marin", "caneton-pendentif-ancre"]);
  t = bascule(t, "caneton-mariniere"); // même emplacement que le ciré
  assert.deepEqual(t, ["caneton-bonnet-marin", "caneton-pendentif-ancre", "caneton-mariniere"]);
  t = bascule(t, "caneton-bonnet-marin");
  assert.deepEqual(t, ["caneton-pendentif-ancre", "caneton-mariniere"]);
  assert.deepEqual(bascule(t, "caneton-mariniere", true), t, "le mettre deux fois ne change rien");
  assert.deepEqual(bascule(t, "caneton-cire", false), t, "enlever ce qu'il ne porte pas non plus");
});

test("jouets et décos du compagnon rejoignent ceux du lieu", () => {
  assert.deepEqual(ownedToys(["chat-poisson", "chat-gris-de"], "chat"), ["poisson", "chat-gris-de"]);
  assert.equal(decorLayout(["chat-gris-globe", "chat-lampe"], "chat").length, 2);
  assert.equal(CATALOG["chat-gris-fauteuil-club"].use, "bed");
});
