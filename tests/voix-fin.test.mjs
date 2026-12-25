// La leçon attend la fin de la voix avant la question suivante (js/voice.js voiceEnd), sans jamais rester bloquée
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { debloqueVoix, playSequence, sayPhrase, setMuted, stopVoice, voiceEnd, voicePartie } from "../js/voice.js";

const data = new Map();
globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
let lecteur, refuse = false, lente = false; // lente : le fichier n'arrive pas
globalThis.Audio = class extends EventTarget {
  joues = []; ended = false;
  constructor() { super(); lecteur = this; }
  get src() { return this.url; }
  set src(u) { this.url = u; this.ended = false; }
  play() { this.joues.push(this.url); queueMicrotask(() => { this.dispatchEvent(new Event("play")); if (!lente) this.dispatchEvent(new Event("playing")); }); return refuse ? Promise.reject(new Error("refusé")) : Promise.resolve(); }
  pause() { queueMicrotask(() => this.dispatchEvent(new Event("pause"))); } // comme un navigateur : l'événement arrive après coup
  finit() { this.ended = true; this.dispatchEvent(new Event("ended")); }
};
const souffle = () => new Promise(r => setTimeout(r, 5));
const suit = p => { const s = { tenue: false }; p.then(() => { s.tenue = true; }); return s; };
beforeEach(() => { stopVoice(); refuse = lente = false; data.set("voice_muted", "0"); }); // pas setMuted : lui aussi débloque le lecteur

test("iPhone : un silence joué dans le toucher débloque le lecteur, une seule fois, sans gêner une voix", async () => {
  sayPhrase("espagnol", "Hola"); debloqueVoix();
  assert.equal(lecteur.joues.filter(u => u.startsWith("blob:")).length, 0, "une voix parle déjà : rien à débloquer");
  stopVoice(); debloqueVoix(); debloqueVoix();
  assert.equal(lecteur.joues.filter(u => u.startsWith("blob:")).length, 1);
  const s = suit(voiceEnd()); await souffle();
  assert.ok(s.tenue, "le silence n'est pas une voix à attendre");
});

test("aucune voix : on n'attend pas", async () => { const s = suit(voiceEnd()); await souffle(); assert.ok(s.tenue); });

test("on attend la fin de la phrase", async () => {
  sayPhrase("espagnol", "Hola"); const s = suit(voiceEnd());
  await souffle(); assert.ok(!s.tenue);
  lecteur.finit(); await souffle(); assert.ok(s.tenue);
});

test("une voix qui en remplace une autre est attendue jusqu'au bout", async () => {
  sayPhrase("espagnol", "Hola"); const s = suit(voiceEnd());
  await souffle(); sayPhrase("espagnol", "Buenas"); await souffle();
  assert.ok(!s.tenue, "la fin de la première ne libère pas l'attente");
  lecteur.dispatchEvent(new Event("ended")); await souffle(); // l'événement en retard de la première : le lecteur, lui, joue la seconde
  assert.ok(!s.tenue);
  lecteur.finit(); await souffle(); assert.ok(s.tenue);
});

test("voix arrêtée, refusée ou coupée : la leçon continue", async () => {
  sayPhrase("espagnol", "Hola"); let s = suit(voiceEnd()); stopVoice(); await souffle(); assert.ok(s.tenue, "arrêtée");
  refuse = true; sayPhrase("espagnol", "Hola"); s = suit(voiceEnd()); await souffle(); assert.ok(s.tenue, "refusée");
  refuse = false; sayPhrase("espagnol", "Hola"); s = suit(voiceEnd()); setMuted(true); await souffle(); assert.ok(s.tenue, "coupée en route");
  sayPhrase("espagnol", "Hola"); s = suit(voiceEnd()); await souffle(); assert.ok(s.tenue, "déjà coupée");
});

test("un dialogue est attendu en entier", async () => {
  playSequence(["a.mp3", "b.mp3"]); const s = suit(voiceEnd());
  await souffle(); lecteur.finit(); await souffle(); assert.ok(!s.tenue);
  lecteur.finit(); await souffle(); assert.ok(s.tenue);
});

test("le téléphone n'a jamais rendu la main : on n'attend pas plus que prévu", async () => {
  sayPhrase("espagnol", "Hola"); const t = Date.now(); await voiceEnd({ max: 60 });
  assert.ok(Date.now() - t >= 50 && Date.now() - t < 1000);
});

test("réseau faible : une voix qui ne part pas ne retient pas la leçon, et ne parlera pas sur la question suivante", async () => {
  lente = true; sayPhrase("espagnol", "Hola"); let arretee = 0; lecteur.addEventListener("pause", () => { arretee++; }); await souffle(); arretee = 0;
  const t = Date.now(); await voiceEnd({ depart: 40 }); await souffle();
  assert.ok(Date.now() - t < 1000); assert.equal(arretee, 1, "elle est arrêtée");
});

test("une voix partie est attendue, même au-delà du délai de départ", async () => {
  sayPhrase("espagnol", "Hola"); await souffle(); const s = suit(voiceEnd({ depart: 20 }));
  await new Promise(r => setTimeout(r, 60)); assert.ok(!s.tenue); lecteur.finit(); await souffle(); assert.ok(s.tenue);
});

test("une voix restée en suspens (appel, Siri) ne fait attendre qu'une fois", async () => {
  sayPhrase("espagnol", "Hola"); await voiceEnd({ max: 40 });
  const s = suit(voiceEnd()); await souffle(); assert.ok(s.tenue);
});

test("voix qui part seule sur une dictée : on sait qu'elle est partie, sans jamais couper « Lentement » ensuite", async () => {
  sayPhrase("espagnol", "Hola"); const partie = voicePartie(40);
  await Promise.resolve(); sayPhrase("espagnol", "Hola", { lent: true }); assert.equal(await partie, true); let arretee = 0; lecteur.addEventListener("pause", () => { arretee++; });
  await souffle(); arretee = 0; await new Promise(r => setTimeout(r, 80)); assert.equal(arretee, 0);
});

test("elle ne part pas (réseau faible, refusée) : l'exercice à l'oreille cédera sa place", async () => {
  lente = true; sayPhrase("espagnol", "Hola"); assert.equal(await voicePartie(20), false);
  lente = false; sayPhrase("espagnol", "Hola"); assert.equal(await voicePartie(20), true, "une voix qui joue efface la panne");
  refuse = true; lente = true; sayPhrase("espagnol", "Hola"); assert.equal(await voicePartie(20), false);
});

test("un dialogue écouté après « Lentement » reprend sa vitesse normale", async () => {
  sayPhrase("espagnol", "Hola", { lent: true }); assert.ok(lecteur.defaultPlaybackRate < 1);
  playSequence(["a.mp3"]); assert.equal(lecteur.defaultPlaybackRate, 1); assert.equal(lecteur.playbackRate, 1);
});
