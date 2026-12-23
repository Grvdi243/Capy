// La note de prononciation (js/speech.js) : ce que Scribe a entendu face à la phrase attendue
import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreSpeech, phonetic, SPEECH_COURSES } from "../js/speech.js";

const oks = r => r.words.map(w => w.ok);

test("les trois langues ont la carte", () => {
  assert.deepEqual(SPEECH_COURSES, ["espagnol", "lingala", "anglais"]);
});

test("espagnol : exact = 10, ponctuation et majuscules ignorées", () => {
  const r = scoreSpeech("espagnol", "¿Qué tal?", "Qué tal");
  assert.equal(r.score, 10);
  assert.deepEqual(r.words, [{ w: "Qué", ok: true }, { w: "tal", ok: true }]);
});

test("espagnol : accents ignorés, mais pas le ñ", () => {
  assert.equal(scoreSpeech("espagnol", "No es dificil.", "No es difícil").score, 10);
  assert.deepEqual(oks(scoreSpeech("espagnol", "Tengo un ano", "Tengo un año")), [true, true, false]);
});

test("espagnol : une lettre de travers est une vraie faute", () => {
  assert.deepEqual(oks(scoreSpeech("espagnol", "Tengo un pero", "Tengo un perro")), [true, true, false]);
  assert.equal(scoreSpeech("espagnol", "Tengo un pero", "Tengo un perro").score, 7);
});

test("espagnol : un mot coupé en deux par Scribe reste juste", () => {
  assert.equal(scoreSpeech("espagnol", "¿A dónde vas?", "¿Adónde vas?").score, 10);
});

test("espagnol : mots en trop sans pénalité, ordre respecté", () => {
  assert.equal(scoreSpeech("espagnol", "Eh, bueno, deme dos.", "Bueno, deme dos.").score, 10);
  // « dos deme » : un seul des deux peut rester dans l'ordre
  assert.equal(scoreSpeech("espagnol", "Bueno, dos deme.", "Bueno, deme dos.").score, 7);
});

test("une variante acceptée (alt) : la meilleure note gagne", () => {
  assert.equal(scoreSpeech("espagnol", "Estoy bien", "Estoy muy bien", ["Estoy bien"]).score, 10);
  // les mots montrés restent ceux de la phrase attendue la mieux notée
  assert.deepEqual(scoreSpeech("espagnol", "Estoy bien", "Estoy muy bien", ["Estoy bien"]).words.map(w => w.w), ["Estoy", "bien"]);
});

test("rien entendu : 0, tout en rouge", () => {
  const r = scoreSpeech("espagnol", "", "Qué tal");
  assert.equal(r.score, 0);
  assert.deepEqual(oks(r), [false, false]);
});

test("lingala : normalisation phonétique", () => {
  assert.equal(phonetic("Uzali"), phonetic("Ozali"));
  assert.equal(phonetic("Hallo"), "alo");
  assert.equal(phonetic("Mbɔ́tɛ"), phonetic("Mbote"));
  assert.equal(phonetic("Ndenge"), phonetic("Ndege"));
  assert.equal(phonetic("mayi"), phonetic("may"));
});

test("lingala : les confusions de Scribe sur une phrase bien dite passent", () => {
  assert.equal(scoreSpeech("lingala", "Uzali wapi?", "Ozali wapi ?").score, 10);
  assert.equal(scoreSpeech("lingala", "Matondo, nazali na libonza mpona yo.", "Matondo, nazali na libonza mpo na yo").score, 10);
  assert.equal(scoreSpeech("lingala", "Bazaliwa.", "Bazali awa").score, 10); // élision
  assert.equal(scoreSpeech("lingala", "Pesangaymay.", "Pesa ngai mayi").score, 10); // mots collés
  // Erreur de Scribe sur un mot court : le début du mot ne pardonne pas (prix à payer, voir ci-dessous)
  assert.deepEqual(oks(scoreSpeech("lingala", "Hallo, Boni.", "Talo boni ?")), [false, true]);
});

test("lingala : une autre phrase ne passe pas", () => {
  assert.ok(scoreSpeech("lingala", "Nalingi kolia", "Ozali wapi ?").score <= 3);
  assert.equal(scoreSpeech("lingala", "", "Ozali wapi ?").score, 0);
});

test("lingala : le préfixe compte (c'est la grammaire de la leçon)", () => {
  assert.deepEqual(oks(scoreSpeech("lingala", "Azali malamu", "Nazali malamu")), [false, true]);
  assert.deepEqual(oks(scoreSpeech("lingala", "Nazali malamu", "Azali malamu")), [false, true]);
  assert.deepEqual(oks(scoreSpeech("lingala", "Ozali malamu ?", "Tozali malamu")), [false, true]);
  assert.deepEqual(oks(scoreSpeech("lingala", "Nazali awa", "Bazali awa")), [false, true]);
});

test("lingala : une lettre finale avalée passe sur un mot long", () => {
  assert.equal(scoreSpeech("lingala", "Kende malam.", "Kende malamu").score, 10);
});

test("lingala : un mot oublié est rouge", () => {
  const r = scoreSpeech("lingala", "Nazali na libonza", "Nazali na libonza mpo na yo");
  assert.deepEqual(oks(r).slice(0, 3), [true, true, true]);
  assert.equal(r.words[3].ok, false); // mpo
  assert.ok(r.score <= 6);
});

// Confiance de Scribe par mot (logprob, ≤ 0) : Scribe corrige d'office un mot mal dit vers le bon mot,
// mais avec moins d'assurance. Calibré le 21/12/2026 : voix natives entre 0 et −0,09.
test("espagnol : un mot entendu sans assurance est rouge", () => {
  const conf = [{ w: "Mi", p: -0.6 }, { w: "amor.", p: 0 }];
  const r = scoreSpeech("espagnol", "Mi amor.", "Mi amor", [], conf);
  assert.deepEqual(oks(r), [false, true]);
  assert.equal(r.score, 5);
});

test("espagnol : un mot entendu avec assurance reste vert", () => {
  const conf = [{ w: "¿Cómo", p: -0.09 }, { w: "estás?", p: 0 }];
  assert.equal(scoreSpeech("espagnol", "¿Cómo estás?", "¿Cómo estás?", [], conf).score, 10);
});

test("espagnol : un mot coupé en deux dont un morceau est douteux est rouge", () => {
  const conf = [{ w: "¿A", p: 0 }, { w: "dónde", p: -1 }, { w: "vas?", p: 0 }];
  assert.deepEqual(oks(scoreSpeech("espagnol", "¿A dónde vas?", "¿Adónde vas?", [], conf)), [false, true]);
});

test("lingala : la confiance de Scribe est ignorée (il ne connaît pas la langue)", () => {
  const conf = [{ w: "Uzali", p: -2 }, { w: "wapi?", p: -2 }];
  assert.equal(scoreSpeech("lingala", "Uzali wapi?", "Ozali wapi ?", [], conf).score, 10);
});

test("anglais : exact = 10, la contraction reste un seul mot", () => {
  const r = scoreSpeech("anglais", "I’m a little tired.", "I'm a little tired");
  assert.equal(r.score, 10);
  assert.deepEqual(r.words.map(w => w.w), ["I'm", "a", "little", "tired"]);
  assert.equal(scoreSpeech("anglais", "It's five o'clock.", "It's five o'clock").score, 10);
});

test("anglais : la forme longue est acceptée (alt de la phrase)", () => {
  assert.equal(scoreSpeech("anglais", "I am tired.", "I'm tired", ["I am tired"]).score, 10);
});

test("anglais : un nombre écrit en chiffres par Scribe vaut le mot", () => {
  assert.equal(scoreSpeech("anglais", "It's $20.", "It's twenty dollars").score, 10);
  assert.equal(scoreSpeech("anglais", "I'm 20 years old.", "I'm twenty years old").score, 10);
  assert.equal(scoreSpeech("anglais", "It's 3:30.", "It's three thirty").score, 10);
  assert.equal(scoreSpeech("anglais", "At 8 o'clock.", "At eight o'clock").score, 10);
  assert.equal(scoreSpeech("anglais", "At 8:00.", "At eight o'clock").score, 10);
  assert.equal(scoreSpeech("anglais", "35", "Thirty-five").score, 10);
  assert.equal(scoreSpeech("anglais", "1,000", "One thousand").score, 10);
  assert.ok(scoreSpeech("anglais", "It's $30.", "It's twenty dollars").score < 10);
});

test("anglais : le -s oublié et le mauvais mot sont rouges", () => {
  assert.deepEqual(oks(scoreSpeech("anglais", "She work here", "She works here")), [true, false, true]);
  assert.deepEqual(oks(scoreSpeech("anglais", "I sink so", "I think so")), [true, false, true]);
});

test("anglais : un mot entendu sans assurance est rouge", () => {
  const conf = [{ w: "I", p: 0 }, { w: "think", p: -0.8 }, { w: "so.", p: 0 }];
  assert.deepEqual(oks(scoreSpeech("anglais", "I think so.", "I think so", [], conf)), [true, false, true]);
});
