// tests/voice.test.mjs : lancer avec `node --test tests/*.mjs`
import { test } from "node:test";
import assert from "node:assert/strict";
import { fnv1a, wordKey, phraseKey, spoken, wordUrl, phraseUrl, collectTexts, VOICES } from "../js/voice.js";
import { COURSES } from "../js/lessons.js";

test("fnv1a : valeurs de référence FNV-1a 32 bits", () => {
  assert.equal(fnv1a(""), "811c9dc5");
  assert.equal(fnv1a("a"), "e40c292c");
});

test("wordKey ignore casse et ponctuation ; distinct d'une phrase", () => {
  assert.equal(wordKey("Mbote"), wordKey("mbote,"));
  assert.equal(wordKey("¿Qué"), wordKey("qué"));
  assert.notEqual(wordKey("mbote"), phraseKey("mbote"));
});

test("phraseKey : espaces et forme Unicode sans effet, ponctuation gardée", () => {
  assert.equal(phraseKey("Hola,  ¿qué tal? "), phraseKey("Hola, ¿qué tal?"));
  assert.equal(phraseKey("café"), phraseKey("café"));
  assert.notEqual(phraseKey("Ozali malamu ?"), phraseKey("Ozali malamu"));
});

test("spoken : le « / » devient une pause", () => {
  assert.equal(spoken("Malamu / bien"), "Malamu, bien");
  assert.equal(spoken("Sango nini ?"), "Sango nini ?");
});

test("urls dans audio/<langue>/", () => {
  assert.equal(wordUrl("lingala", "Mbote"), `audio/lingala/${wordKey("Mbote")}.mp3`);
  assert.equal(phraseUrl("espagnol", "Hola"), `audio/espagnol/${phraseKey("Hola")}.mp3`);
});

test("collectTexts : phrases à étiquettes, mots de toute la leçon, leçons visibles seulement", () => {
  const course = { lessons: [
    { id: "a", verified: true, items: [
        { t: "Mbote na yo", tr: "Hola a ti", alt: ["Mbote yo"] },
        { t: "Malamu / bien", tr: "Bien" },      // pas d'étiquettes (« / ») mais ses mots servent de leurres
        { t: "Mbote", tr: "Hola" },              // un seul mot : pas d'étiquettes
      ],
      drills: [{ q: "Responde: Sango nini ?", a: "Sango te", wrong: ["Kende malamu", "Mbote"] }] },
    { id: "b", verified: false, items: [{ t: "Caché ici", tr: "x" }], drills: [] },
  ] };
  const { phrases, words } = collectTexts(course);
  assert.deepEqual(phrases, ["Mbote na yo"]);
  assert.deepEqual(words.sort(), ["bien", "malamu", "mbote", "na", "yo"]);
});

test("aucune collision de clés dans le vrai contenu", () => {
  for (const key of Object.keys(COURSES)) {
    const { phrases, words } = collectTexts(COURSES[key]);
    const keys = [...phrases.map(phraseKey), ...words.map(wordKey)];
    assert.equal(new Set(keys).size, keys.length, key);
    assert.ok(VOICES[key], `voix manquante pour ${key}`);
  }
});
