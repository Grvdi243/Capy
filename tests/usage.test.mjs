// Le chronomètre du suivi d'usage (js/usage.js), et ses promesses
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AVEC_LUI, creerUsage, DEHORS, POSE } from "../js/usage.js";

const lis = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");

// Une montre qu'on avance à la main ; comme dans l'app, un battement toutes les 5 s
function monte(plus = {}) {
  let t = 0, n = 0; const gardes = [];
  const u = creerUsage({ maintenant: () => t, heure: () => 1e12 + t, nouvelId: () => `v${++n}`, infos: { version: "x" }, garde: v => gardes.push(structuredClone(v)), ...plus });
  const passe = s => { for (let r = s * 1000; r > 0; r -= 5000) { t += Math.min(5000, r); u.bat(); } };
  return { u, passe, saute: s => { t += s * 1000; }, gardes, heure: () => 1e12 + t };
}
const pas = u => u.rend().info.etapes;

test("le temps va à l'écran ouvert, dans l'ordre", () => {
  const { u, passe } = monte();
  u.ecran("home"); passe(12); u.ecran("shop"); u.touche(); passe(30); u.ecran("home"); u.touche(); passe(3);
  assert.deepEqual(pas(u).map(e => [e.e, e.t, e.a, e.p]), [["home", 0, 12, 0], ["shop", 12, 30, 0], ["home", 42, 3, 0]]);
});

test("même écran redit : pas de nouvelle étape", () => {
  const { u, passe } = monte();
  u.ecran("home"); passe(5); u.ecran("home"); passe(5);
  assert.equal(pas(u).length, 1);
});

test(`${POSE / 1000} s sans toucher : le reste est « posé », jusqu'au toucher suivant`, () => {
  const { u, passe } = monte();
  u.ecran("savoir"); u.touche(); passe(100); u.touche(); passe(10);
  assert.deepEqual([pas(u)[0].a, pas(u)[0].p], [70, 40]);
});

test("app cachée : rien ne compte ; appareil endormi : le trou non plus", () => {
  const { u, passe, saute } = monte();
  u.ecran("home"); passe(10); u.cache(true); saute(300); u.cache(false); passe(10);
  assert.equal(pas(u)[0].a, 20);
  saute(200); u.bat(); passe(5);
  assert.ok(pas(u)[0].a + pas(u)[0].p <= 40);
});

test(`${AVEC_LUI / 1000} s avec lui après chaque toucher de la scène, sans compter deux fois`, () => {
  const { u, passe } = monte();
  u.ecran("home"); passe(10); u.touche(true); passe(5); u.touche(true); passe(30);
  assert.deepEqual([pas(u)[0].a, pas(u)[0].m], [45, 25]);
  u.geste("nourrir"); u.geste("caresse"); u.geste("caresse"); passe(4);
  assert.deepEqual([pas(u)[0].m, pas(u)[0].g], [29, { nourrir: 1, caresse: 2 }]);
  u.ecran("shop"); passe(5);
  assert.equal(pas(u)[1].m, undefined, "ailleurs que sur l'accueil, pas de temps « avec lui »");
});

test("une leçon : chaque exercice, ses secondes, ses ratés ; finie ou quittée", () => {
  const { u, passe } = monte();
  u.ecran("quiz"); u.seance({ l: "es1", n: 24 });
  u.exercice(0, "new"); u.touche(); passe(4); u.exercice(1, "qcm"); u.touche(); passe(8); u.rate(); passe(2); u.exercice(2, "tiles"); passe(6);
  u.ecran("home");
  const [q] = pas(u);
  assert.deepEqual([q.l, q.n, q.fini], ["es1", 24, false]);
  assert.deepEqual(q.x, [{ i: 0, k: "new", s: 4 }, { i: 1, k: "qcm", s: 10, r: 1 }, { i: 2, k: "tiles", s: 6 }]);
  u.ecran("review"); u.seance({ l: null, n: 11 }); u.exercice(0, "qcm"); u.fini();
  assert.equal(pas(u)[2].fini, true);
});

test("hors d'une séance, un exercice ne plante pas et n'écrit rien", () => {
  const { u } = monte();
  u.exercice(0, "qcm"); u.rate(); u.fini(); u.touche(true); u.geste("caresse");
  u.ecran("home"); u.exercice(0, "qcm"); u.rate(); u.fini();
  assert.equal(pas(u)[0].x, undefined);
});

test(`${DEHORS / 60000} min dehors : une autre visite, sur le même écran`, () => {
  const { u, passe, saute, gardes } = monte();
  u.ecran("home"); passe(10); u.cache(true); saute(9 * 60); u.cache(false); passe(5);
  assert.equal(u.rend().id, "v1");
  u.cache(true); saute(11 * 60); u.cache(false); passe(5);
  assert.equal(u.rend().id, "v2");
  assert.deepEqual(pas(u).map(e => [e.e, e.a]), [["home", 5]]);
  assert.ok(gardes.some(v => v.id === "v1" && v.info.etapes[0].a === 15), "la visite finie est gardée entière");
});

test("page rechargée : la même visite continue, l'étape le dit ; trop tard, c'est une autre", () => {
  const { u, passe } = monte();
  u.ecran("home"); passe(10);
  const garde = u.rend();
  const suite = (apres) => { const m = monte({ heure: () => garde.vu + apres, reprise: structuredClone(garde) }); m.u.ecran("home"); m.passe(5); return m.u.rend(); };
  const vite = suite(60_000), tard = suite(DEHORS + 1);
  assert.equal(vite.id, garde.id);
  assert.deepEqual(vite.info.etapes.map(e => [e.e, e.rc]), [["home", undefined], ["home", 1]]);
  assert.ok(vite.rev > garde.rev);
  assert.notDeepEqual(tard.info.etapes.length, 2);
});

test("chaque nouvelle visite s'annonce, même l'app restée ouverte ; un lieu arrivé trop tard ne va pas dans la suivante", () => {
  let n = 0; const { u, passe, saute } = monte({ nouvelle: () => n++ });
  u.ecran("home"); passe(5); const matin = u.rend().id; assert.equal(n, 1);
  u.cache(true); saute(60); u.cache(false); assert.equal(n, 1, "une minute dehors : la même");
  u.cache(true); saute(DEHORS / 1000 + 1); u.cache(false); assert.equal(n, 2);
  u.detail({ lieu: { pays: "BE" } }, matin); assert.equal(u.rend().info.lieu, undefined);
  u.detail({ lieu: { pays: "FR" } }, u.rend().id); assert.equal(u.rend().info.lieu.pays, "FR");
});

test("une page folle ne grossit pas sans fin", () => {
  const { u, passe } = monte();
  for (let i = 0; i < 2000; i++) { u.ecran(i % 2 ? "home" : "shop"); passe(1); }
  assert.ok(JSON.stringify(u.rend().info).length < 40_000);
  const v = monte(); v.u.ecran("review"); v.u.seance({ l: null, n: 1 });
  for (let i = 0; i < 2000; i++) v.u.exercice(i, "qcm");
  assert.ok(JSON.stringify(v.u.rend().info).length < 40_000);
});

test("schema.sql contient la 050 et la 051 à l'identique", () => {
  for (const m of ["050_usage", "051_usage_lieu"]) assert.ok(lis("supabase/schema.sql").includes(lis(`supabase/migrations/${m}.sql`).trim()), m);
});

test("ce que dit la fiche est vrai : 90 jours, prénom, et la page de confidentialité dit la même chose", () => {
  const sql = lis("supabase/migrations/050_usage.sql"), page = lis("confidentialite.html"), textes = lis("src/lib/i18n.ts");
  assert.match(sql, /interval '90 days'/);
  assert.match(textes, /usagePoints: \[[^\]]*90 jours/); assert.match(textes, /usagePoints: \[[^\]]*prénom/); assert.match(textes, /usagePoints: \[[^\]]*90 días/);
  assert.match(page, /si tu dis oui/); assert.match(page, /90 jours/); assert.match(page, /Aider Capy/);
  assert.doesNotMatch(page, /pas de suivi/);
  // Le lieu et l'appareil (051) : dits dans les deux fiches et sur la page, avec le service qui reçoit l'adresse
  for (const t of [/usageWhy: "[^"]*ville/, /usageWhy: '[^']*ciudad/, /usageLieuWhy: "[^"]*ville[^"]*appareil/, /usageLieuWhy: '[^']*ciudad/]) assert.match(textes, t);
  assert.match(page, /ville/); assert.match(page, /modèle/); assert.match(page, /GeoJS/); assert.doesNotMatch(page, /personne d'autre ne le reçoit/);
});
