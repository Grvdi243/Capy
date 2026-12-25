// Les réponses du tableau de bord d'usage (tools/usage/analyse.mjs), sur des visites écrites à la main
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTIVITES, chezElle, duree, ECRANS, FAMILLES, lisVisite, resume, SORTES } from "../tools/usage/analyse.mjs";

const MIDI = Date.parse("2026-12-25T12:00:00Z"), H = 3_600_000, J = 24 * H;
const ANA = { id: "ana", nom: "Ana", tz: "Europe/Brussels" }, BO = { id: "bo", nom: "Bo", tz: "America/Guayaquil" };
let n = 0;
const v = (qui, ilya, etapes, plus = {}) => { let t = 0; return { user_id: qui, id: `v${++n}`, at: MIDI - ilya, info: { ...plus, etapes: etapes.map(([e, a, x = {}]) => { const r = { e, t, a, p: 0, ...x }; t += a + (x.p ?? 0); return r; }) } }; };
const fais = (visites, o = {}) => resume({ personnes: [ANA, BO], visites }, { jours: 7, maintenant: MIDI, ...o });
const quiz = (l, place, fini, plus = {}) => ["quiz", 60, { l, n: 20, fini, x: [{ i: place - 1, k: "qcm", s: 6 }], ...plus }];

test("l'accueil se partage : avec lui, et sans le toucher ; le total reste juste", () => {
  const r = fais([v("ana", H, [["home", 100, { m: 60 }], ["shop", 30], ["home", 10, { m: 99 }], ["lesson", 20], quiz("a", 3, true), ["end", 15], ["review", 40]])]);
  assert.deepEqual([r.chiffres.act.animal, r.chiffres.act.home, r.chiffres.act.shop, r.chiffres.act.lecon, r.chiffres.act.review], [70, 40, 30, 95, 40]);
  assert.equal(r.chiffres.actif, 275);
  assert.equal(Object.values(r.chiffres.act).reduce((a, b) => a + b), 275);
  assert.deepEqual(r.chiffres.familles, { lui: 100, apprendre: 135, ensemble: 0, accueil: 40 });
});

test("une personne ou tout le monde ; un compte masqué ou inconnu ne compte nulle part", () => {
  const l = [v("ana", H, [["home", 50]]), v("bo", H, [["shop", 20]]), v("inconnu", H, [["shop", 999]])];
  assert.equal(fais(l).chiffres.actif, 70);
  assert.equal(fais(l, { qui: "ana" }).chiffres.actif, 50);
  const m = fais(l, { masques: new Set(["bo"]) });
  assert.deepEqual([m.chiffres.actif, m.personnes.map(p => p.nom)], [50, ["Ana"]]);
  assert.deepEqual(fais(l, { qui: "bo" }).personnes.map(p => [p.nom, p.actif]), [["Ana", 50], ["Bo", 20]], "les cartes restent les mêmes, qui que l'on regarde");
});

test("7 jours = aujourd'hui et les six d'avant, et la période d'avant à part ; 90 jours : rien à comparer", () => {
  const l = [v("ana", H, [["home", 10]]), v("ana", 6 * J, [["home", 20]]), v("ana", 7 * J, [["home", 40]]), v("ana", 13 * J, [["home", 80]]), v("ana", 14 * J, [["home", 160]])];
  const r = fais(l);
  assert.deepEqual([r.chiffres.actif, r.avant.actif, r.chiffres.joursActifs], [30, 120, 2]);
  assert.deepEqual([r.calendrier.length, r.calendrier[0].jour, r.calendrier.at(-1).jour, r.calendrier.at(-1).actif], [7, "2026-12-19", "2026-12-25", 10]);
  assert.equal(r.calendrier.reduce((t, d) => t + d.actif, 0), r.chiffres.actif);
  assert.equal(fais(l, { jours: 90 }).avant, null);
  assert.equal(fais([l[0]]).avant, null, "rien avant : pas de « + 100 % »");
});

test("le jour et l'heure sont ceux de la personne", () => {
  assert.deepEqual(chezElle(Date.parse("2026-12-25T02:00:00Z"), "America/Guayaquil"), { jour: "2026-12-24", heure: 21 });
  assert.deepEqual(chezElle(Date.parse("2026-12-24T23:30:00Z"), "Europe/Brussels"), { jour: "2026-12-25", heure: 0 });
  assert.equal(chezElle(MIDI, "Pas/UnFuseau").heure, 13);
});

test("quitter une leçon : l'explication au milieu et la page rechargée ne sont pas des sorties", () => {
  const r = fais([v("ana", 3 * H, [["home", 5], quiz("a", 4, false), ["lesson", 10], quiz("a", 6, false), ["home", 5, { rc: 1 }]]), v("ana", 2 * H, [quiz("a", 9, false), quiz("a", 9, true, { rc: 1 }), ["end", 5]])]);
  const [a] = r.lecons;
  assert.deepEqual([a.id, a.passages, a.finies, a.sorties.map(s => s.place), a.enPlan], ["a", 4, 1, [6], []], "sortie une fois, à l'exercice 6, puis finie");
});

test("laissée en plan : personne n'y est revenu ; perdue après 7 jours", () => {
  const r = fais([v("ana", 8 * J, [quiz("a", 9, false), ["home", 5]]), v("bo", H, [quiz("a", 2, false)])], { jours: 30 });
  assert.deepEqual(r.lecons[0].enPlan.map(p => [p.qui, p.place, p.perdue]), [["ana", 9, true], ["bo", 2, false]]);
});

test("à regarder : deux fois au moins, le plus gênant d'abord", () => {
  const sort = i => v("ana", i * H, [["home", 5], quiz("a", 9, false), ["home", 5]]);
  assert.deepEqual(fais([sort(1)]).aRegarder, []);
  const vite = i => v("ana", i * H, [["home", 5], ["savoir", 2], ["home", 5]], { ouverture: 9000 });
  const r = fais([sort(1), sort(2), vite(3), vite(4)]);
  assert.deepEqual(r.aRegarder.map(x => [x.quoi, x.id, x.fois]), [["lecon", "a", 2], ["ouverture", undefined, 2], ["vite", "savoir", 2]]);
  assert.deepEqual([r.aRegarder[0].places, r.aRegarder[1].secondes], [[9, 9], 9]);
});

test("« quitté trop vite » : seulement un retour sur ses pas, jamais un écran qu'on traverse", () => {
  const l = i => v("ana", i * H, [["home", 5], ["lesson", 2], quiz("a", 1, true), ["end", 2], ["home", 5], ["shop", 3, { p: 60 }], ["home", 1]]);
  const r = fais([l(1), l(2), l(3)]);
  assert.deepEqual(r.aRegarder.filter(x => x.quoi === "vite"), []);
});

test("les exercices : le temps du milieu, la part de ratés ; raté une fois sur deux à partir de dix", () => {
  const x = (k, s, r) => ({ i: 0, k, s, ...(r && { r }) });
  const l = [v("ana", H, [["review", 60, { l: null, n: 11, fini: true, x: [...Array(6).fill(x("tiles", 10, 2)), ...Array(4).fill(x("tiles", 20)), x("new", 500)] }]])];
  const r = fais(l), t = r.exercices.find(e => e.sorte === "tiles");
  assert.deepEqual([t.faits, t.rates, t.part, t.secondes], [10, 6, .6, 10]);
  assert.deepEqual(r.aRegarder.map(a => [a.quoi, a.id]), [["exercice", "tiles"]]);
});

test("les chemins : d'où l'on vient, où l'on va ; recharger n'est pas partir", () => {
  const r = fais([v("ana", H, [["home", 5], ["home", 5, { rc: 1 }], ["shop", 9], ["home", 4]]), v("bo", H, [["home", 5]])]);
  assert.deepEqual(r.chemins.home, { avant: { debut: 2, shop: 1 }, apres: { shop: 1, fin: 2 }, fois: 3, secondes: 14, vite: 0 });
  assert.deepEqual(r.chemins.shop.avant, { home: 1 });
});

test("rien du tout, ou des lignes abîmées : des zéros, pas de panne", () => {
  const r = fais([{ user_id: "ana", id: "x", at: MIDI, info: null }, { user_id: "ana", id: "y", at: MIDI, info: { etapes: [null, { e: "nouveau", a: "3" }] } }]);
  assert.equal(r.chiffres.actif, 3); assert.equal(r.visites.length, 1);
  const rien = fais([]);
  assert.deepEqual([rien.chiffres.visites, rien.chiffres.parVisite, rien.aRegarder, rien.personnes.length], [0, null, [], 2]);
});

test("tout écran suivi a un nom, une famille ; toute sorte d'exercice aussi", async () => {
  const { readFileSync } = await import("node:fs");
  const lib = readFileSync(new URL("../src/lib/usage.ts", import.meta.url), "utf8"), suivis = lib.match(/SUIVIS = new Set\(\[([^\]]+)/)[1].match(/\w+/g);
  for (const e of suivis) { assert.ok(ECRANS[e], e); assert.ok(FAMILLES[ACTIVITES[Object.keys(lisVisite({ user_id: "a", id: "b", at: 0, info: { etapes: [{ e, a: 1 }] } }).act).find(k => lisVisite({ user_id: "a", id: "b", at: 0, info: { etapes: [{ e, a: 1 }] } }).act[k])].famille], e); }
  for (const k of ["new", "qcm", "tiles", "pairs", "drill", "scene", "say"]) assert.ok(SORTES[k]);
});

test("les durées se lisent d'un coup d'œil", () => {
  assert.deepEqual([0, 45, 60, 2040, 3600, 4320, 3570].map(duree), ["0 s", "45 s", "1 min", "34 min", "1 h", "1 h 12", "1 h"]);
});
