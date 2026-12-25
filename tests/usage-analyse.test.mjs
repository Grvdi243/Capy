// Les réponses du tableau de bord d'usage (tools/usage/analyse.mjs), sur des visites écrites à la main
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTIVITES, chezElle, duree, ECRANS, FAMILLES, GOUTS, lisVisite, resume, SORTES } from "../tools/usage/analyse.mjs";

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

test("7 jours = aujourd'hui et les six d'avant", () => {
  const l = [v("ana", H, [["home", 10]]), v("ana", 6 * J, [["home", 20]]), v("ana", 7 * J, [["home", 40]]), v("ana", 13 * J, [["home", 80]]), v("ana", 14 * J, [["home", 160]])];
  const r = fais(l);
  assert.deepEqual([r.chiffres.actif, r.chiffres.visites], [30, 2]);
  const [ana] = r.presence.lignes;
  assert.deepEqual([ana.cases.length, ana.cases[0].de, ana.cases.at(-1).a, ana.cases.map(x => x.secondes)], [7, "2026-12-19", "2026-12-25", [20, 0, 0, 0, 0, 0, 10]]);
});

test("qui vient, et quand : une perle par jour, par semaine sur 90 jours, rien de perdu", () => {
  const l = [v("ana", H, [["home", 10]]), v("ana", 2 * H, [["home", 5]]), v("ana", 40 * J, [["home", 20]]), v("bo", 3 * J, [["home", 40]])];
  const { presence: p } = fais(l, { jours: 90 });
  assert.deepEqual([p.large, p.max, p.lignes.map(x => x.cases.length)], [7, 40, [13, 13]]);
  assert.deepEqual(p.lignes.map(x => x.cases.reduce((n, y) => n + y.secondes, 0)), [35, 40]);
  assert.equal(p.lignes[0].cases.at(-1).visites.length, 2);
  assert.deepEqual(fais(l, { qui: "bo" }).presence.lignes.map(x => x.qui), ["bo"]);
});

test("sans accord : la personne est là, sans collier ni conclusion", () => {
  const r = resume({ personnes: [ANA, { ...BO, accord: false }], visites: [v("ana", H, [["home", 10]])] }, { jours: 7, maintenant: MIDI });
  assert.deepEqual([r.personnes.map(p => p.nom), r.presence.lignes.map(x => x.qui), r.personnes[1].ignore, r.bloque], [["Ana", "Bo"], ["ana"], null, []]);
});

test("à quel moment : quatre moments, et l'heure seulement si elle se détache", () => {
  const { moments: m } = fais([v("ana", 0, [["home", 5]]), v("ana", J, [["home", 5]]), v("ana", 6 * H, [["home", 5]])]);
  assert.deepEqual([m.l.map(x => [x.id, x.visites]), m.heure], [[["nuit", 0], ["matin", 1], ["aprem", 2], ["soir", 0]], 13]);
  assert.deepEqual(m.tranches.map(x => [x.de, x.visites]), [[0, 0], [3, 0], [6, 1], [9, 0], [12, 2], [15, 0], [18, 0], [21, 0]]);
  assert.equal(fais([v("ana", 0, [["home", 5]])]).moments.heure, null);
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

test("ce qui plaît le plus : le temps passé, mais aussi les visites où l'on y revient", () => {
  // Une seule longue leçon ne bat pas l'animal retrouvé à chaque visite
  const l = [v("ana", 5 * H, [["home", 60, { m: 60 }], quiz("a", 9, true, {}), ["home", 60, { m: 60 }]]), ...[4, 3, 2, 1].map(i => v("ana", i * H, [["home", 40, { m: 40 }], ["shop", 10], ["savoir", 2], ["home", 5]]))];
  const { gouts } = fais(l);
  assert.deepEqual(gouts.map(g => [g.id, g.visites, g.sur, g.secondes]), [["animal", 5, 5, 280], ["boutique", 4, 5, 40], ["lecon", 1, 5, 60]], "le carnet ouvert 2 secondes ne compte pas");
  assert.ok(gouts.every(g => g.part > 0 && g.part <= 1));
});

test("ce qui ne prend pas : jamais ouvert, refermé aussitôt, abandonné, ou personne avec qui jouer", () => {
  const plein = (i, plus = []) => v("ana", i * H, [["home", 30, { m: 20 }], quiz("a", 9, true), ...plus, ["home", 5]]);
  const l = [plein(1, [["shop", 2]]), plein(2, [["shop", 3]]), plein(3), v("ana", 20 * J, [["home", 5], ["spy", 50], ["home", 5]])];
  const de = p => Object.fromEntries(resume({ personnes: [{ ...ANA, ...p }], visites: l }, { jours: 7, maintenant: MIDI }).personnes[0].ignore.map(x => [x.id, x.pourquoi]));
  assert.deepEqual(de({}), { boutique: "vite", spy: "avant", revision: "jamais", duel: "jamais" });
  assert.deepEqual(de({ seul: true }), { boutique: "vite", spy: "seul", revision: "jamais", duel: "seul" });
  assert.equal(fais([plein(1), plein(2)]).personnes[0].ignore, null, "deux visites : trop tôt pour le dire");
});

test("où ça bloque : dans l'application, jamais dans une leçon ; deux fois au moins", () => {
  const sort = i => v("ana", i * H, [["home", 5], quiz("a", 9, false), ["home", 5]]);
  assert.deepEqual(fais([sort(1), sort(2), sort(3)]).bloque, [], "une leçon difficile n'est pas un défaut de l'application");
  const vite = (qui, i) => v(qui, i * H, [["home", 5], ["savoir", 2], ["home", 5]], { ouverture: 9000 });
  assert.deepEqual(fais([vite("ana", 1)]).bloque, []);
  const { bloque } = fais([vite("ana", 1), vite("bo", 2)]);
  assert.deepEqual(bloque.map(x => [x.quoi, x.id, x.fois, x.sur, [...x.gens].sort(), x.visites.length]), [["ouverture", undefined, 2, 2, ["ana", "bo"], 2], ["vite", "savoir", 2, 2, ["ana", "bo"], 2]]);
  assert.equal(bloque[0].secondes, 9);
});

test("« quitté trop vite » : seulement un retour sur ses pas, jamais un écran qu'on traverse", () => {
  const l = i => v("ana", i * H, [["home", 5], ["lesson", 2], quiz("a", 1, true), ["end", 2], ["home", 5], ["shop", 3, { p: 60 }], ["home", 1]]);
  assert.deepEqual(fais([l(1), l(2), l(3)]).bloque, []);
});

test("où ça bloque : fermer Capy depuis un écran, la rouvrir en pleine visite, ne plus venir", () => {
  const boutique = i => v("ana", i * H, [["home", 5], ["shop", 30]]);
  assert.deepEqual(fais([boutique(1), boutique(2)]).bloque.map(x => [x.quoi, x.id, x.fois, x.sur]), [["sortie", "shop", 2, 2]]);
  const rouvre = i => v("ana", i * H, [["home", 5], ["home", 5, { rc: 1 }]]);
  assert.deepEqual(fais([rouvre(1), rouvre(2)]).bloque.map(x => [x.quoi, x.fois]), [["relance", 2]]);
  const parti = [v("bo", 9 * J, [["home", 5]]), v("bo", 8 * J, [["home", 5], ["games", 9]])];
  const [x] = fais(parti).bloque; // même hors de la période : c'est justement ce qu'il faut voir
  assert.deepEqual([x.quoi, x.gens, x.jours, x.id], ["absent", ["bo"], 8, "games"]);
  assert.deepEqual(x.visites, [fais(parti).toutes[0].id]);
  assert.deepEqual(fais([v("bo", 2 * J, [["home", 5]])]).bloque, []);
});

test("les exercices : le temps du milieu, la part de ratés ; rien de tout ça ne va dans « où ça bloque »", () => {
  const x = (k, s, r) => ({ i: 0, k, s, ...(r && { r }) });
  const l = [v("ana", H, [["review", 60, { l: null, n: 11, fini: true, x: [...Array(6).fill(x("tiles", 10, 2)), ...Array(4).fill(x("tiles", 20)), x("new", 500)] }]])];
  const r = fais(l), t = r.exercices.find(e => e.sorte === "tiles");
  assert.deepEqual([t.faits, t.rates, t.part, t.secondes], [10, 6, .6, 10]);
});

test("les chemins : où l'on va ; recharger n'est pas partir", () => {
  const r = fais([v("ana", H, [["home", 5], ["home", 5, { rc: 1 }], ["shop", 9], ["home", 4]]), v("bo", H, [["home", 5]])]);
  assert.deepEqual(r.chemins.home, { apres: { shop: 1, fin: 2 }, fois: 3, secondes: 14 });
  assert.deepEqual(r.chemins.shop.apres, { home: 1 });
});

test("rien du tout, ou des lignes abîmées : des zéros, pas de panne", () => {
  const r = fais([{ user_id: "ana", id: "x", at: MIDI, info: null }, { user_id: "ana", id: "y", at: MIDI, info: { etapes: [null, { e: "nouveau", a: "3" }] } }]);
  assert.equal(r.chiffres.actif, 3); assert.equal(r.visites.length, 1);
  const rien = fais([]);
  assert.deepEqual([rien.chiffres.visites, rien.gouts, rien.bloque, rien.personnes.length], [0, [], [], 2]);
});

test("tout écran suivi a un nom, une famille ; toute sorte d'exercice aussi", async () => {
  const { readFileSync } = await import("node:fs");
  const lib = readFileSync(new URL("../src/lib/usage.ts", import.meta.url), "utf8"), suivis = lib.match(/SUIVIS = new Set\(\[([^\]]+)/)[1].match(/\w+/g);
  for (const e of suivis) { assert.ok(ECRANS[e], e); assert.ok(FAMILLES[ACTIVITES[Object.keys(lisVisite({ user_id: "a", id: "b", at: 0, info: { etapes: [{ e, a: 1 }] } }).act).find(k => lisVisite({ user_id: "a", id: "b", at: 0, info: { etapes: [{ e, a: 1 }] } }).act[k])].famille], e); }
  for (const k of ["new", "qcm", "tiles", "pairs", "drill", "scene", "say"]) assert.ok(SORTES[k]);
});

test("une visite se raconte en quelques mots, sans les passages par l'accueil", () => {
  const de = (...e) => lisVisite(v("ana", H, e)).recit;
  assert.deepEqual(de(["home", 9, { m: 5 }], ["home", 5], ["lesson", 5], quiz("a", 3, true), ["end", 4], ["home", 3], ["savoir", 9], ["review", 30]), ["animal", "lecon", "revision"]);
  assert.deepEqual(de(["home", 9]), []);
  for (const g of ["animal", "lecon", "revision", "boutique", "duel", "spy"]) assert.ok(GOUTS[g].nom);
});

test("les durées se lisent d'un coup d'œil", () => {
  assert.deepEqual([0, 45, 60, 2040, 3600, 4320, 3570].map(duree), ["0 s", "45 s", "1 min", "34 min", "1 h", "1 h 12", "1 h"]);
});

test("où et sur quoi : les visites comptées par pays, ville et appareil, sans deviner ce qui manque", () => {
  const LIEGE = { lieu: { pays: "BE", ville: "Liège", rayon: 20 } }, PIXEL = { telephone: "Android", modele: "Pixel 8" }, IPHONE = { telephone: "iPhone", ecran: "393x852@3" };
  const h = [["home", 10]], { ou } = fais([v("ana", H, h, { ...LIEGE, ...IPHONE }), v("ana", 2 * H, h, { ...LIEGE, ...IPHONE }), v("ana", 3 * H, h, { lieu: { pays: "BE" }, telephone: "iPhone" }), v("bo", H, h, { lieu: { pays: "EC", ville: "Quito" }, ...PIXEL }), v("bo", 2 * H, h)]);
  assert.deepEqual([ou.lieuxConnus, ou.supportsConnus, ou.sur], [4, 4, 5]);
  assert.deepEqual(ou.pays.map(p => [p.id, p.visites, p.gens, p.villes]), [["BE", 3, 1, [{ nom: "Liège", visites: 2 }]], ["EC", 1, 1, [{ nom: "Quito", visites: 1 }]]]);
  assert.deepEqual(ou.supports.map(p => [p.id, p.visites, p.modeles.map(m => [m.nom, m.visites])]), [["iPhone", 3, [["iPhone 14 Pro, 15, 15 Pro ou 16", 2]]], ["Android", 1, [["Pixel 8", 1]]]]);
});

test("un lieu mal formé ne compte pas", () => {
  for (const lieu of [null, "BE", {}, { pays: "be" }, { pays: 3, ville: "Liège" }]) assert.equal(fais([v("ana", H, [["home", 10]], { lieu })]).ou.lieuxConnus, 0);
  assert.deepEqual(fais([v("ana", H, [["home", 10]], { lieu: { pays: "BE", ville: 4 } })]).ou.pays[0].villes, []);
});

test("en voyage : chaque visite garde l'heure d'où elle a été faite", () => {
  const h = [["home", 10]], r = fais([v("ana", 0, h, { tz: "America/Guayaquil" }), v("ana", J, h), v("ana", 2 * J, h, { tz: "n'importe quoi" })]);
  assert.deepEqual(r.visites.map(x => x.heure), [7, 13, 13]); assert.equal(r.personnes[0].dernierTz, "America/Guayaquil");
});

test("la dernière visite de chacun : où et sur quoi, celle-là et pas une autre", () => {
  const h = [["home", 10]], [ana] = fais([v("ana", 2 * H, h, { lieu: { pays: "BE", ville: "Liège" }, telephone: "iPhone" }), v("ana", H, h, { telephone: "ordinateur" })]).personnes;
  assert.deepEqual([ana.derniere, ana.dernierLieu, ana.dernierSupport.nom], [MIDI - H, null, "Ordinateur"]);
});
