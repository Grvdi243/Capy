// L'inscription par l'animal : l'ordre des questions, ce que l'appareil garde et combien de temps, ce qui manque au compte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ETAPES, SUITES, aFaire, apres, avant, cle, ecrit, lis, nouvelle, propre, repond } from "../js/inscription.js";

const T = 1766700000000, H = 3600_000;
const TOUT = { look: "renard-roux", langue: "espagnol", nom: "Biscuit", prenom: "Camille", pourquoi: "famille", suite: "anciens", age: "jeune", niveau: "mots", email: "camille@exemple.com" };
// Une inscription menée jusqu'à cette étape, en répondant pour de vrai
function jusqua(etape, rep = TOUT, now = T) {
  let ins = nouvelle(now);
  for (let n = 0; ins.etape !== etape; n++) {
    assert.ok(n < 20, `${etape} jamais atteinte`);
    const champ = { choix: "look", secret: null, reveil: null, test: null, plan: null }[ins.etape];
    const c = champ === undefined ? ins.etape : champ;
    ins = repond(ins, c ? { [c]: rep[c] } : {}, now);
  }
  return ins;
}

test("l'ordre : son animal d'abord, le compte ensuite, puis le test et le plan", () => {
  const vues = [];
  for (let e = "choix"; e; e = apres(e, TOUT)) vues.push(e);
  assert.deepEqual(vues, ["choix", "reveil", "langue", "nom", "prenom", "pourquoi", "suite", "age", "niveau", "email", "secret", "test", "plan"]);
  assert.deepEqual(vues, ETAPES);
});

test("« pas un mot » : pas de test, le plan tout de suite", () => {
  assert.equal(apres("secret", { ...TOUT, niveau: "debut" }), "plan");
});

test("répondre garde la réponse, passe à la question d'après et ne touche pas à l'inscription d'avant", () => {
  const a = nouvelle(T), b = repond(a, { look: "cygne" }, T + 5);
  assert.deepEqual(b, { v: 1, at: T + 5, etape: "reveil", rep: { look: "cygne" }, test: [] });
  assert.deepEqual(a, { v: 1, at: T, etape: "choix", rep: {}, test: [] });
});

test("moins de 13 ans : on ne va nulle part, et plus aucune réponse n'est gardée", () => {
  assert.equal(apres("age", { ...TOUT, age: "enfant" }), null);
  const ins = repond(jusqua("age"), { age: "enfant" }, T);
  assert.deepEqual(ins.rep, {});
  assert.equal(ins.etape, "choix");
  assert.doesNotMatch(ecrit(ins), /Camille|Biscuit|enfant/);
});

test("changer de raison oublie le rebond, qui n'a plus de sens ; la même raison le garde", () => {
  const ins = { ...jusqua("age"), etape: "pourquoi" };
  assert.equal(repond(ins, { pourquoi: "voyage" }, T).rep.suite, undefined);
  assert.equal(repond(ins, { pourquoi: "famille" }, T).rep.suite, "anciens");
});

test("Retour : la question d'avant ; le réveil n'en est pas une ; rien avant le choix, ni une fois le compte créé", () => {
  assert.equal(avant("choix"), null);
  assert.equal(avant("reveil"), "choix");
  assert.equal(avant("langue"), "choix");
  assert.equal(avant("suite"), "pourquoi");
  assert.equal(avant("secret"), "email");
  assert.equal(avant("secret", true), null);
  assert.equal(avant("test"), null);
  assert.equal(avant("plan"), null);
});

test("page rechargée : on reprend à la même question, avec ses réponses", () => {
  assert.equal(ETAPES.length, 13);
  for (const e of ETAPES.slice(0, 11)) {
    const ins = jusqua(e);
    assert.deepEqual(lis(ecrit(ins), T + H, false), ins, e);
  }
});

test("24 heures sans compte, 7 jours avec ; une horloge reculée ne garde pas tout pour toujours", () => {
  const texte = ecrit(jusqua("secret"));
  assert.ok(lis(texte, T + 24 * H - 1, false));
  assert.equal(lis(texte, T + 24 * H, false), null);
  assert.ok(lis(texte, T + 7 * 24 * H - 1, true));
  assert.equal(lis(texte, T + 7 * 24 * H, true), null);
  assert.equal(lis(texte, T - 2 * H, false), null);
});

test("quittée pendant le test : rendue au plan, avec ce que le test savait déjà", () => {
  const ins = { ...jusqua("test"), test: [{ i: 0, ok: true }, { i: 1, ok: false }] };
  assert.deepEqual(lis(ecrit(ins), T, true), { ...ins, etape: "plan" });
});

test("sans compte, ni test ni plan : une telle inscription n'est pas à cette personne", () => {
  assert.equal(lis(ecrit(jusqua("test")), T, false), null);
  assert.equal(lis(ecrit(jusqua("plan")), T, false), null);
});

test("abîmée, d'une autre version, ou une réponse qui n'existe plus : on repart de zéro", () => {
  const ins = jusqua("email"), avec = plus => JSON.stringify({ ...ins, ...plus });
  for (const t of [null, "", "{", "null", "[]", "3", avec({ v: 2 }), avec({ etape: "autre" }), avec({ at: "hier" }), avec({ rep: null }), avec({ test: null }), avec({ test: [{ i: "0", ok: true }] }),
    avec({ rep: { ...ins.rep, look: "agneau" } }), avec({ rep: { ...ins.rep, langue: "latin" } }), avec({ rep: { ...ins.rep, prenom: undefined } }), avec({ rep: { ...ins.rep, suite: "bientot" } }), avec({ rep: { ...ins.rep, look: "toString" } })])
    assert.equal(lis(t, T, false), null, String(t));
});

test("le mot de passe n'est jamais gardé, même donné par erreur", () => {
  const ins = repond(jusqua("secret"), { secret: "soleil2026", motdepasse: "soleil2026", password: "soleil2026" }, T);
  assert.doesNotMatch(ecrit(ins), /soleil2026|motdepasse|password/);
  assert.equal(JSON.parse(ecrit(ins)).rep.secret, undefined);
});

test("les noms : espaces nettoyés, 20 caractères, rien d'invisible (le serveur refuserait)", () => {
  assert.equal(propre("  Petit   Prince \n"), "Petit Prince");
  assert.equal(propre("a".repeat(30)), "a".repeat(20));
  assert.equal(propre("Bis\u0007cuit"), "Biscuit");
  assert.equal(propre(" \t "), "");
  assert.equal(propre("a".repeat(19) + " b"), "a".repeat(19)); // pas d'espace au bout après la coupe
  assert.equal([...propre("🦊".repeat(30))].length, 20); // jamais un caractère coupé en deux
});

test("chaque raison a ses rebonds", () => {
  assert.deepEqual(Object.keys(SUITES), ["famille", "voyage", "travail", "plaisir"]);
  for (const l of Object.values(SUITES)) assert.ok(l.length >= 3);
});

test("le compte : seulement ce qui est vide, dans l'ordre ; un compte plein n'est jamais touché", () => {
  const me = { name: "Ana" };
  assert.equal(aFaire({ me: null, my_pet: null }), "register");
  assert.equal(aFaire({ me, my_pet: null }), "choose_pet");
  assert.equal(aFaire({ me, my_pet: { name: null } }), "name_pet");
  assert.equal(aFaire({ me, my_pet: { name: "Momo", look: null } }), null);
  assert.equal(aFaire({ me, my_pet: { name: "Momo", look: "chat-gris" } }), null);
});

test("la clé : une avant le compte, une par compte ensuite", () => {
  assert.equal(cle(null), "inscription");
  assert.equal(cle("abc-1"), "inscription_abc-1");
});
