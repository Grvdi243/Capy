// Boutique : correspondance catalogue SQL ↔ JS, statut d'un objet, jouets possédés
import * as catalog from "../js/catalog.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { LECONS, PRIX } from "../js/garde-robe.js";
import { CATALOG, FOOD, decorLayout, decorPosition, itemImage, ownedDecor, ownedToys, shopStatus } from "../js/catalog.js";
const SPECIES = ["capybara", "chat", "chien"];

// 004 et 005 : catalogue initial ; 019 : balle du capybara ; 024 : trousse de soins ; 026 : objets des lieux de vie ; 034 : garde-robe ; 035 : plats.
const sql = ["004_shop.sql", "005_deco.sql", "019_prix_balle.sql", "024_sante.sql", "026_deco_lieux.sql", "034_garde_robe_objets.sql", "035_plats.sql"]
  .map(f => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), "utf8")).join("\n");
const removed = new Set([...sql.matchAll(/delete from public\.shop_items where id = '([a-z0-9-]+)'/g)].map(m => m[1]));
const rows = [...sql.matchAll(/\('([a-z0-9-]+)',\s+(null|'[a-z]+'),\s+'([a-z]+)',\s+(\d+),\s+(\d+),\s+(\d+),\s+(\d+)(?:, '([a-z-]+)', (null|'[a-z]+'))?\)/g)]
  .map(([, id, species, kind, price, need, max, , look = null, slot = "null"]) => ({
    id, species: species === "null" ? null : species.slice(1, -1), kind, price: +price, need: +need, max: +max, look, slot: slot === "null" ? null : slot.slice(1, -1),
  }))
  .filter(r => !removed.has(r.id));

test("le catalogue SQL et le catalogue JS ont les mêmes objets", () => {
  assert.ok(rows.length > 0);
  assert.deepEqual(rows.map(r => r.id).sort(), Object.keys(CATALOG).sort());
  for (const r of rows) {
    assert.equal(CATALOG[r.id].kind, r.kind, r.id);
    assert.equal(CATALOG[r.id].species, r.species, r.id);
    assert.equal(CATALOG[r.id].look ?? null, r.look, r.id);
    assert.equal(CATALOG[r.id].slot ?? null, r.slot, r.id);
    if (r.look) assert.deepEqual([r.price, r.need], [PRIX[r.kind][CATALOG[r.id].rarete], LECONS[r.kind][CATALOG[r.id].rarete]], `${r.id} : relancer tools/garde_robe_sql.mjs`);
  }
});

test("chaque jouet a son modèle 3D et son image", () => {
  for (const [id, c] of Object.entries(CATALOG)) {
    if (c.kind !== "toy" || c.look) continue; // ceux des compagnons : tests/garde-robe.test.mjs
    assert.equal(id, `${c.species}-${c.toy}`);
    assert.ok(existsSync(new URL(`../public/models/jouets/${id}.glb`, import.meta.url)), id);
    assert.ok(existsSync(new URL(`../public/${itemImage(id)}`, import.meta.url)), `image ${id}`);
    assert.ok(c.fr && c.es, id);
  }
});

test("chaque espèce a ses 4 jouets en vente, dont un rare", () => {
  for (const sp of SPECIES) {
    const toys = rows.filter(r => r.species === sp && r.kind === "toy" && !r.look);
    assert.equal(toys.length, 4, sp);
    assert.ok(toys.some(r => r.price >= 300), `${sp} : un objet rare`);
  }
});

test("économie : une leçon parfaite (20 pièces) paie la nourriture d'une journée", () => {
  const food = rows.find(r => r.id === FOOD);
  const perDay = 48 / 25; // ventre −2/h ; une portion = +25 (eat dans 004_shop.sql)
  assert.ok(sql.includes("least(100, h + 25)"));
  assert.ok(perDay * food.price <= 20);
  assert.equal(food.max, 10);
});

test("statut d'un objet", () => {
  const item = { price: 50, need_lessons: 2, max_qty: 1 };
  assert.equal(shopStatus(item, { coins: 100, lessonsPassed: 1, qty: 0 }), "locked");
  assert.equal(shopStatus(item, { coins: 100, lessonsPassed: 2, qty: 1 }), "full");
  assert.equal(shopStatus(item, { coins: 49, lessonsPassed: 2, qty: 0 }), "poor");
  assert.equal(shopStatus(item, { coins: 50, lessonsPassed: 3, qty: 0 }), "buyable");
  // Gagné au tir à la corde avant d'être débloqué : il est à moi, pas « verrouillé »
  assert.equal(shopStatus(item, { coins: 0, lessonsPassed: 0, qty: 1 }), "full");
});

test("jouets possédés : ceux de mon espèce, dans l'ordre d'achat", () => {
  assert.deepEqual(ownedToys(["croquettes", "chat-tunnel", "chien-baton", "chat-poisson", "?"], "chat"), ["tunnel", "poisson"]);
  assert.deepEqual(ownedToys([], "chien"), []);
});

test("chaque objet de déco a son modèle, son image, une place libre et une taille", () => {
  for (const sp of SPECIES) {
    const items = Object.entries(CATALOG).filter(([, c]) => c.kind === "decor" && c.species === sp && !c.look);
    assert.equal(items.length, sp === "chat" ? 12 : 11, sp);
    const spots = items.map(([, c]) => c.spot.join());
    assert.equal(new Set(spots).size, spots.length, `${sp} : deux objets à la même place`);
    for (const [id, c] of items) {
      assert.ok(c.spot.length === 3 && c.spot.every(Number.isFinite), id);
      assert.ok(c.fr && c.es, id);
      assert.ok((c.size.height || c.size.width) > 0, id);
      assert.ok(existsSync(new URL(`../public/models/deco/${id}.glb`, import.meta.url)), `modèle ${id}`);
      assert.ok(existsSync(new URL(`../public/${itemImage(id)}`, import.meta.url)), `image ${id}`);
    }
    assert.ok(items.some(([, c]) => c.use === "bed"), `${sp} : un endroit où dormir`);
    assert.ok(items.some(([, c]) => c.use === "bowl"), `${sp} : un endroit où manger`);
    assert.ok(rows.some(r => r.species === sp && r.kind === "decor" && r.price >= 400), `${sp} : une déco rare`);
  }
});

test("les décos des lieux ne se posent qu'une fois possédées, dans la bonne pièce", () => {
  const rug = { id: "chat-tapis-tisse", x: 1.5, z: 0.6, rot: 0.8 };
  const items = [rug, "chien-pommier", "capybara-nenuphars", "capybara-ponton"];
  assert.deepEqual(decorLayout([], "chat"), []);
  assert.deepEqual(decorLayout(items, "chat"), [rug]);
  assert.deepEqual(ownedDecor(items.slice(1), "chien"), ["chien-pommier"]);
  assert.equal(CATALOG[rug.id].use, "floor");
  assert.equal(CATALOG["capybara-nenuphars"].use, "floor");
  assert.equal(CATALOG["capybara-ponton"].use, "bed");
});

test("le bord du tapis ou du bassin reste devant le mur ou la rive, même après rotation", () => {
  for (const [back, half] of [[-6.35, { x: 2.13, z: 1.6825 }], [-5.9, { x: 0.675, z: 0.54 }]]) {
    for (let i = 0; i < 8; i++) {
      const rot = i * Math.PI / 4;
      const species = back === -6.35 ? "chat" : "capybara";
      const { x, z } = decorPosition(8, -6, species, back, half, rot);
      const corners = [-half.x, half.x].flatMap(x => [-half.z, half.z].map(dz => z + dz * Math.cos(rot) - x * Math.sin(rot)));
      assert.ok(Math.abs(Math.min(...corners) - back) < 1e-8);
      assert.equal(decorPosition(0, 1.7, species, back, half, rot).z, 1.7);
      if (species === "chat") {
        assert.ok(x + half.x*Math.abs(Math.cos(rot)) + half.z*Math.abs(Math.sin(rot)) <= 9.051);
        const front = decorPosition(-8, 4.5, species, back, half, rot);
        assert.ok(front.z - Math.min(...corners) + z <= 6.601);
      }
    }
  }
});

test("déco possédée : celle de mon espèce", () => {
  assert.deepEqual(ownedDecor(["croquettes", "chat-panier-pagne", "chien-niche-bois", "chat-tunnel"], "chat"), ["chat-panier-pagne"]);
});

test("la nourriture et les soins se rachètent : jamais « Ranger » à la place d'« Acheter »", () => {
  assert.deepEqual(["food", "care"].map(catalog.seRange), [false, false]);
  assert.deepEqual(["toy", "decor", "wear", "jewel"].map(catalog.seRange), [true, true, true, true]);
});

test("Mes affaires : tout ce qu'on possède et qui se range, sorti ou rangé, par sorte", () => {
  const inv = [
    { id: "chat-poisson", qty: 1, used: false }, { id: "chat-lampe", qty: 1, used: true }, { id: "trousse", qty: 2, used: true },
    { id: "croquettes", qty: 3, used: true }, { id: "chat-gris-pull-raye", qty: 1, used: true }, { id: "chat-tapis", qty: 0, used: true },
  ];
  assert.deepEqual(catalog.mesAffaires(inv, "chat", "chat-gris"), [
    { kind: "decor", items: [{ id: "chat-lampe", used: true }] },
    { kind: "toy", items: [{ id: "chat-poisson", used: false }] },
    { kind: "wear", items: [{ id: "chat-gris-pull-raye", used: true }] },
  ]);
  assert.deepEqual(catalog.mesAffaires(inv, "chat", "chat-blanc").map(g => g.kind), ["decor", "toy"], "pas les habits d'un autre compagnon");
  assert.deepEqual(catalog.mesAffaires([{ id: "chat-lampe", qty: 1 }], "chat", null), [], "base d'avant la 033 : rien à ranger");
});
