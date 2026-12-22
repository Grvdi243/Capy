// tests/notify.test.mjs : textes des notifications (supabase/functions/notify/messages.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEXTS, messageFor } from "../supabase/functions/notify/messages.js";

test("chaque sorte existe en français et en espagnol, sans emoji, avec au moins une phrase", () => {
  for (const [kind, byLang] of Object.entries(TEXTS)) {
    for (const lang of ["fr", "es"]) {
      const m = byLang[lang];
      assert.ok(m?.title && m.body?.length, `${kind}/${lang}`);
      assert.equal(m.body.length, byLang.fr.body.length, `${kind} : autant de phrases en fr et en es`);
      for (const b of m.body) assert.doesNotMatch(m.title + b, /\p{Extended_Pictographic}/u, `${kind}/${lang}`);
    }
  }
});

test("messageFor : la langue demandée, le français sinon, et la famille (tag)", () => {
  assert.equal(messageFor("test", "es").body, TEXTS.test.es.body[0]);
  assert.equal(messageFor("test", "de").body, TEXTS.test.fr.body[0]);
  assert.equal(messageFor("test", "fr").tag, "test");
  assert.equal(messageFor("hungry", "fr").tag, "pet");
  assert.equal(messageFor("lonely", "fr").tag, "pet"); // faim et amour se remplacent l'une l'autre
  assert.throws(() => messageFor("inconnue", "fr"));
});

test("messageFor : nom de l'animal, prénom de l'autre, et à défaut « Ton chat »", () => {
  const first = () => 0;
  assert.equal(messageFor("hungry", "fr", { pet: "Biscuit", species: "chat" }, first).title, "Biscuit");
  assert.equal(messageFor("hungry", "fr", { species: "chien" }, first).title, "Ton renard");
  assert.equal(messageFor("hungry", "es", { species: "capybara" }, first).title, "Tu pato");
  const p = messageFor("prank", "fr", { pet: "Mango", partner: "Christina" }, first);
  assert.equal(p.title, "Mango");
  assert.doesNotMatch(p.title + p.body, /[{}]/);
  assert.equal(messageFor("hungry", "fr", {}, () => 0.9999).body, TEXTS.hungry.fr.body.at(-1));
});

test("urgence : une phrase par urgence mise en scène, une phrase générale sinon", () => {
  assert.match(messageFor("urgent", "fr", { event: "rain" }).body, /pleut/);
  assert.match(messageFor("urgent", "es", { event: "wasps" }).body, /avispas/);
  assert.equal(messageFor("urgent", "fr", { event: "croc" }).body, TEXTS.urgent.fr.body[0]);
  // chaque urgence tirable (016) a sa phrase
  const sql = readFileSync(new URL("../supabase/migrations/016_urgence_guepes.sql", import.meta.url), "utf8");
  for (const [, k] of sql.matchAll(/array\['(\w+)'\]/g)) assert.ok(TEXTS[`urgent_${k}`], k);
});

test("sick + illness fever → texte sick_fever", () => {
  for (const lang of ["fr", "es"]) {
    assert.ok(TEXTS.sick_fever[lang].body.length >= 2, `plusieurs phrases (${lang})`);
    TEXTS.sick_fever[lang].body.forEach((b, i) => {
      const n = TEXTS.sick_fever[lang].body.length;
      const m = messageFor("sick", lang, { pet: "Biscuit", illness: "fever" }, () => i / n);
      assert.equal(m.body, b);
      assert.equal(m.title, "Biscuit");
      assert.equal(m.tag, "pet"); // même famille que la faim et l'amour
    });
  }
  assert.match(messageFor("sick", "fr", { illness: "fever" }).body, /fièvre|chaud/);
  assert.match(messageFor("sick", "es", { illness: "fever" }).body, /fiebre|calor/);
});

test("sick + illness inconnue → texte sick", () => {
  assert.equal(messageFor("sick", "fr", { illness: "hairball" }, () => 0).body, TEXTS.sick.fr.body[0]);
  assert.equal(messageFor("sick", "es", { illness: null }, () => 0).body, TEXTS.sick.es.body[0]);
  assert.equal(messageFor("sick", "fr", {}, () => 0).body, TEXTS.sick.fr.body[0]);
});

test("chaque maladie tirable (025) a ses phrases", () => {
  const sql = readFileSync(new URL("../supabase/migrations/025_maladie_fievre.sql", import.meta.url), "utf8");
  const kinds = [...sql.matchAll(/array\['(\w+)'\]/g)].map(m => m[1]);
  assert.ok(kinds.length >= 1);
  for (const k of kinds) assert.ok(TEXTS[`sick_${k}`], k);
});

test("toutes les sortes du serveur (push_log, 018) ont leurs textes", () => {
  const sql = readFileSync(new URL("../supabase/migrations/018_push_reminders.sql", import.meta.url), "utf8");
  const list = sql.match(/kind in \(([^)]*)\)/)[1].match(/'(\w+)'/g).map(s => s.slice(1, -1));
  assert.ok(list.length >= 9);
  for (const k of list) assert.ok(TEXTS[k], k);
});

test("le titre ne répète pas « Capy » (iOS ajoute déjà « from Capy » dessous)", () => {
  for (const byLang of Object.values(TEXTS)) for (const m of Object.values(byLang)) assert.doesNotMatch(m.title, /capy/i);
});

test("farce : 7 phrases courtes (cadre de la notification), jamais « bazar », et sa propre famille", () => {
  for (const lang of ["fr", "es"]) {
    const n = TEXTS.prank[lang].body.length;
    assert.equal(n, 7);
    for (let i = 0; i < n; i++) {
      const m = messageFor("prank", lang, { pet: "Mango", partner: "Christina" }, () => i / n);
      assert.match(m.body, /Christina/, `le farceur est nommé : ${m.body}`);
      assert.ok(m.body.length <= 60, `${m.body.length} caractères : ${m.body}`);
      assert.doesNotMatch(m.title + m.body, /bazar|[{}]/i);
      assert.equal(m.tag, "prank"); // un cadeau reçu ensuite ne l'efface pas
    }
  }
});
