// tests/notify.test.mjs : textes des notifications (supabase/functions/notify/messages.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import { TEXTS, messageFor } from "../supabase/functions/notify/messages.js";

test("chaque sorte existe en français et en espagnol, sans emoji", () => {
  for (const [kind, byLang] of Object.entries(TEXTS)) {
    for (const lang of ["fr", "es"]) {
      const m = byLang[lang];
      assert.ok(m?.title && m?.body, `${kind}/${lang}`);
      assert.doesNotMatch(m.title + m.body, /\p{Extended_Pictographic}/u, `${kind}/${lang}`);
    }
  }
});

test("messageFor : la langue demandée, le français sinon, et le tag de la sorte", () => {
  assert.equal(messageFor("test", "es").body, TEXTS.test.es.body);
  assert.equal(messageFor("test", "de").body, TEXTS.test.fr.body);
  assert.equal(messageFor("test", "fr").tag, "test");
  assert.throws(() => messageFor("inconnue", "fr"));
});

test("le titre ne répète pas « Capy » (iOS ajoute déjà « from Capy » dessous)", () => {
  for (const byLang of Object.values(TEXTS)) for (const m of Object.values(byLang)) assert.doesNotMatch(m.title, /capy/i);
});
