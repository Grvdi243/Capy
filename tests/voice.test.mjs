// tests/voice.test.mjs : lancer avec `node --test tests/*.mjs`
import { test } from "node:test";
import assert from "node:assert/strict";
import { fnv1a, wordKey, phraseKey, spoken, spokenWord, wordUrl, phraseUrl, collectTexts, VOICES, pickVoice, sayWord, sayPhrase, playSequence, setMuted, stopVoice } from "../js/voice.js";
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
  assert.equal(spoken("Olingi soso ?", "lingala"), "Olingi sosso ?"); // mots mal lus : écrits comme ils se disent
  assert.equal(spoken("Naye", "lingala"), "nayé");
  assert.equal(spoken("Es soso", "espagnol"), "Es soso");
  assert.equal(spokenWord("lives", "anglais"), "livz"); // le verbe, seul
  assert.equal(spoken("He lives alone", "anglais"), "He lives alone"); // dans la phrase, la voix le dit bien
  assert.equal(spokenWord("soso", "lingala"), "sosso");
});

test("urls dans audio/<langue>/<voix>/, première voix par défaut", () => {
  assert.equal(wordUrl("lingala", "Mbote", "abi"), `audio/lingala/abi/${wordKey("Mbote")}.mp3`);
  assert.equal(wordUrl("lingala", "Mbote"), `audio/lingala/${VOICES.lingala[0].id}/${wordKey("Mbote")}.mp3`);
  assert.equal(phraseUrl("espagnol", "Hola", "matilda"), `audio/espagnol/matilda/${phraseKey("Hola")}.mp3`);
});

test("chaque langue a au moins une voix, aux id distincts", () => {
  for (const [key, list] of Object.entries(VOICES)) {
    assert.ok(Array.isArray(list) && list.length > 0, key);
    assert.equal(new Set(list.map(v => v.id)).size, list.length, key);
    for (const v of list) assert.match(v.id, /^[a-z]+$/, `${key} : id de voix en minuscules (nom de dossier)`);
  }
});

test("pickVoice : tirage parmi les voix de la langue, chacune avec la même chance", () => {
  for (const [course, list] of Object.entries(VOICES)) {
    const ids = list.map(v => v.id);
    assert.equal(pickVoice(course, () => 0), ids[0], course);
    assert.equal(pickVoice(course, () => 0.999), ids.at(-1), course);
    // Chaque voix a sa part égale de [0, 1)
    ids.forEach((id, i) => assert.equal(pickVoice(course, () => (i + 0.5) / ids.length), id, `${course} : ${id}`));
  }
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
    assert.ok(VOICES[key]?.length, `voix manquante pour ${key}`);
  }
});

test("collectTexts : les répliques des scènes relues sont des phrases à générer (pas celles non relues)", () => {
  const course = { lessons: [
    { id: "a", verified: true, items: [{ t: "Mbote na yo", tr: "x" }], drills: [],
      scene: { verified: true, where: "w", lines: [{ who: "abi", t: "Mbote, tata !", tr: "y" }, { who: "mbayo", t: "Mbote na yo", tr: "x" }] } },
    { id: "b", verified: true, items: [{ t: "Sango nini ?", tr: "x" }], drills: [],
      scene: { verified: false, where: "w", lines: [{ who: "abi", t: "Pas relue ici", tr: "y" }] } },
  ] };
  const { phrases } = collectTexts(course);
  assert.ok(phrases.includes("Mbote, tata !"));
  assert.equal(phrases.filter(p => p === "Mbote na yo").length, 1);
  assert.ok(!phrases.includes("Pas relue ici"));
  assert.ok(collectTexts(course, { drafts: true }).phrases.includes("Pas relue ici"));
});

test("collectTexts : les leçons pas encore relues ont leurs voix seulement avec drafts", () => {
  const course = { lessons: [{ id: "b", verified: false, items: [{ t: "Bana mibale", tr: "x" }, { t: "Zomi", tr: "y" }], drills: [] }] };
  assert.deepEqual(collectTexts(course), { phrases: [], words: [] });
  assert.deepEqual(collectTexts(course, { drafts: true }), { phrases: ["Bana mibale"], words: ["bana", "mibale", "zomi"] });
});

test("voix coupée : le quiz se tait, un bouton d'écoute hors quiz (force) parle quand même", () => {
  const data = new Map(), played = [];
  globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  globalThis.Audio = class { addEventListener() {} pause() {} play() { played.push(this.src); return Promise.resolve(); } };
  setMuted(true);
  sayPhrase("espagnol", "Hola"); sayWord("espagnol", "hola"); playSequence(["scene.mp3"]);
  assert.deepEqual(played, []);
  sayPhrase("espagnol", "Hola", { force: true }); sayWord("espagnol", "hola", { force: true }); playSequence(["scene.mp3"], undefined, { force: true });
  assert.equal(played.length, 3);
  assert.equal(played[2], "scene.mp3");
  assert.equal(data.get("voice_muted"), "1"); // la coupure du quiz n'est pas touchée
  stopVoice();
});
