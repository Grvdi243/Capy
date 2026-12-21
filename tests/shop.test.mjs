// Boutique : correspondance catalogue SQL ↔ JS, statut d'un objet, jouets possédés
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { CATALOG, DECOR_SPOTS, FOOD, itemImage, ownedDecor, ownedToys, shopStatus } from "../js/catalog.js";
const SPECIES = ["capybara", "chat", "chien"];

// 004 et 005 : le catalogue ; 019 : la balle du capybara ajoutée, ses pierres retirées ; 024 : la trousse de soins
const sql = ["004_shop.sql", "005_deco.sql", "019_prix_balle.sql", "024_sante.sql"]
  .map(f => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), "utf8")).join("\n");
const removed = new Set([...sql.matchAll(/delete from public\.shop_items where id = '([a-z0-9-]+)'/g)].map(m => m[1]));
const rows = [...sql.matchAll(/\('([a-z0-9-]+)',\s+(null|'[a-z]+'),\s+'([a-z]+)',\s+(\d+),\s+(\d+),\s+(\d+),\s+(\d+)\)/g)]
  .map(([, id, species, kind, price, need, max]) => ({
    id, species: species === "null" ? null : species.slice(1, -1), kind, price: +price, need: +need, max: +max,
  }))
  .filter(r => !removed.has(r.id));

test("le catalogue SQL et le catalogue JS ont les mêmes objets", () => {
  assert.ok(rows.length > 0);
  assert.deepEqual(rows.map(r => r.id).sort(), Object.keys(CATALOG).sort());
  for (const r of rows) {
    assert.equal(CATALOG[r.id].kind, r.kind, r.id);
    assert.equal(CATALOG[r.id].species, r.species, r.id);
  }
});

test("chaque jouet a son modèle 3D et son image", () => {
  for (const [id, c] of Object.entries(CATALOG)) {
    if (c.kind !== "toy") continue;
    assert.equal(id, `${c.species}-${c.toy}`);
    assert.ok(existsSync(new URL(`../public/models/jouets/${id}.glb`, import.meta.url)), id);
    assert.ok(existsSync(new URL(`../public/${itemImage(id)}`, import.meta.url)), `image ${id}`);
    assert.ok(c.fr && c.es, id);
  }
});

test("chaque espèce a ses 4 jouets en vente, dont un rare", () => {
  for (const sp of SPECIES) {
    const toys = rows.filter(r => r.species === sp && r.kind === "toy");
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
    const items = Object.entries(CATALOG).filter(([, c]) => c.kind === "decor" && c.species === sp);
    assert.equal(items.length, 8, sp);
    const spots = items.map(([, c]) => c.spot);
    assert.equal(new Set(spots).size, spots.length, `${sp} : deux objets à la même place`);
    for (const [id, c] of items) {
      assert.ok(c.spot >= 0 && c.spot < DECOR_SPOTS.length, id);
      assert.ok((c.size.height || c.size.width) > 0, id);
      assert.ok(existsSync(new URL(`../public/models/deco/${id}.glb`, import.meta.url)), `modèle ${id}`);
      assert.ok(existsSync(new URL(`../public/${itemImage(id)}`, import.meta.url)), `image ${id}`);
    }
    assert.ok(items.some(([, c]) => c.use === "bed"), `${sp} : un endroit où dormir`);
    assert.ok(items.some(([, c]) => c.use === "bowl"), `${sp} : un endroit où manger`);
    assert.ok(rows.some(r => r.species === sp && r.kind === "decor" && r.price >= 400), `${sp} : une déco rare`);
  }
});

test("déco possédée : celle de mon espèce", () => {
  assert.deepEqual(ownedDecor(["croquettes", "chat-panier-pagne", "chien-niche-bois", "chat-tunnel"], "chat"), ["chat-panier-pagne"]);
});
