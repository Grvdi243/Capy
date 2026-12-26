// L'inscription par l'animal : l'ordre des questions, ce que l'appareil garde et combien de temps, ce qui manque au compte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ETAPES, SUITES, aFaire, apres, avant, cle, creeCompte, ecrit, lis, nouvelle, propre, repond, cleDepart, envoieDepart, essaie, leDepart } from "../js/inscription.js";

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

test("quittée avant la première phrase du test : il est proposé de nouveau", () => {
  const ins = jusqua("test");
  assert.deepEqual(lis(ecrit(ins), T, true), ins);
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

// ---------- Créer le compte, réseau coupé n'importe où ----------
// Un faux serveur qui se conduit comme le vrai : register et name_pet écrasent sans prévenir, choose_pet refuse.
// coupe : au n-ième appel, le réseau tombe « avant » (rien n'est arrivé au serveur) ou « après » (fait, réponse perdue).
const erreur = code => Object.assign(new Error(code), { code });
function serveur({ comptes = {}, coupe = null, refus = null } = {}) {
  const s = { comptes, session: null, ranges: [], ecritures: 0, n: 0, coupe };
  const appel = async (nom, fait) => {
    const ici = s.coupe && ++s.n === s.coupe.n;
    if (ici && s.coupe.quand === "avant") throw new TypeError("Failed to fetch");
    const r = fait();
    if (ici) throw new TypeError("Failed to fetch");
    return r;
  };
  const moi = () => s.comptes[s.session], etat = () => structuredClone({ me: moi().me, my_pet: moi().my_pet });
  const ecris = fait => () => { s.ecritures++; fait(moi()); return etat(); };
  s.client = {
    session: async () => s.session,
    inscrit: (email, mdp) => appel("inscrit", () => {
      if (refus) throw erreur(refus);
      if (s.comptes[email]) throw erreur("user_already_exists");
      s.comptes[email] = { mdp, me: null, my_pet: null };
      if (s.coupe?.n === s.n && s.coupe.quand === "apres") return null; // la réponse, donc la session, n'arrive jamais
      return (s.session = email);
    }),
    connecte: (email, mdp) => appel("connecte", () => { if (s.comptes[email]?.mdp !== mdp) throw erreur("invalid_credentials"); return (s.session = email); }),
    range: id => { s.ranges.push(id); },
    etat: () => appel("etat", etat),
    register: (name, learning) => appel("register", ecris(c => { c.me = { name, learning }; })),
    choose_pet: look => appel("choose_pet", ecris(c => { if (c.my_pet) throw erreur("P0001"); c.my_pet = { look, name: null }; })),
    name_pet: name => appel("name_pet", ecris(c => { c.my_pet.name = name; })),
  };
  return s;
}
const PLEIN = { me: { name: "Camille", learning: "espagnol" }, my_pet: { look: "renard-roux", name: "Biscuit" } };

test("créer le compte : les quatre temps, une seule écriture chacun, et les réponses rangées sous son identifiant", async () => {
  const s = serveur(), r = await creeCompte(TOUT, "soleil2026", s.client);
  assert.deepEqual(r, { fin: "ok", etat: PLEIN });
  assert.equal(s.ecritures, 3);
  assert.deepEqual(s.ranges, [TOUT.email]);
});

test("réseau coupé avant ou après chaque temps : on réessaie, et le compte finit exactement pareil", async () => {
  for (const quand of ["avant", "apres"]) for (let n = 1; n <= 5; n++) {
    const s = serveur({ coupe: { n, quand } }), ou = `${quand} l'appel ${n}`;
    await assert.rejects(creeCompte(TOUT, "soleil2026", s.client), TypeError, ou);
    s.coupe = null;
    assert.deepEqual(await creeCompte(TOUT, "soleil2026", s.client), { fin: "ok", etat: PLEIN }, ou);
    assert.equal(s.ecritures, 3, `${ou} : rien n'est écrit deux fois`);
    assert.equal(Object.keys(s.comptes).length, 1, ou);
  }
});

test("page rechargée une fois connecté : le mot de passe n'est plus demandé", async () => {
  const s = serveur({ coupe: { n: 3, quand: "avant" } });
  await assert.rejects(creeCompte(TOUT, "soleil2026", s.client));
  s.coupe = null;
  assert.equal((await creeCompte(TOUT, "", s.client)).fin, "ok");
});

const ANCIEN = { mdp: "ancien2026", me: { name: "Ana", learning: "lingala" }, my_pet: { look: "chat-gris", name: "Momo" } };
test("email déjà pris, mauvais mot de passe : « on se connaît déjà », et rien n'est écrit", async () => {
  const s = serveur({ comptes: { [TOUT.email]: structuredClone(ANCIEN) } });
  assert.deepEqual(await creeCompte(TOUT, "soleil2026", s.client), { fin: "connu" });
  assert.equal(s.ecritures, 0);
  assert.deepEqual(s.ranges, []);
  assert.deepEqual(s.comptes[TOUT.email], ANCIEN);
});

test("son ancien compte, avec le bon mot de passe : il rentre chez lui, son animal et son nom ne bougent pas", async () => {
  const s = serveur({ comptes: { [TOUT.email]: structuredClone(ANCIEN) } });
  assert.equal((await creeCompte(TOUT, "ancien2026", s.client)).fin, "deja");
  assert.equal(s.ecritures, 0);
  assert.deepEqual(s.comptes[TOUT.email], ANCIEN);
});

test("un ancien compte resté sans animal : on garde son prénom et sa langue, on ne remplit que le vide", async () => {
  const s = serveur({ comptes: { [TOUT.email]: { ...structuredClone(ANCIEN), my_pet: null } } });
  const r = await creeCompte(TOUT, "ancien2026", s.client);
  assert.deepEqual(r, { fin: "ok", etat: { me: ANCIEN.me, my_pet: PLEIN.my_pet } });
});

test("adresse ou mot de passe refusés par le serveur : on le dit, sans message technique ; le reste remonte", async () => {
  for (const [code, fin] of [["email_address_invalid", "adresse"], ["validation_failed", "adresse"], ["weak_password", "faible"]])
    assert.deepEqual(await creeCompte(TOUT, "x", serveur({ refus: code }).client), { fin }, code);
  await assert.rejects(creeCompte(TOUT, "x", serveur({ refus: "over_request_rate_limit" }).client), /over_request/);
});

test("confirmation de l'email demandée un jour : pas de session, on renvoie vers sa boîte aux lettres", async () => {
  const s = serveur();
  s.client.inscrit = async () => null;
  assert.deepEqual(await creeCompte(TOUT, "soleil2026", s.client), { fin: "mail" });
  assert.equal(s.ecritures, 0);
});

// ---------- Ce qu'il dit (src/lib/i18n-inscription.ts) ----------
test("chaque réponse a son texte et sa réaction, en français et en espagnol", async () => {
  const { INSCRIPTION } = await import("../src/lib/i18n-inscription.ts");
  const { AGES, NIVEAUX } = await import("../js/inscription.js");
  for (const t of Object.values(INSCRIPTION)) {
    assert.deepEqual(Object.keys(t.pourquoi), Object.keys(SUITES));
    assert.deepEqual(Object.keys(t.suiteQ), Object.keys(SUITES));
    for (const [r, l] of Object.entries(SUITES)) assert.deepEqual(Object.keys(t.suite[r]), l, r);
    assert.deepEqual(Object.keys(t.age), AGES);
    assert.deepEqual(Object.keys(t.ageR), AGES.slice(1));
    assert.deepEqual(Object.keys(t.niveau), NIVEAUX);
    for (const n of NIVEAUX) assert.ok(t.niveauR(n, true));
    assert.doesNotMatch(JSON.stringify(t), /cliqu|\p{Extended_Pictographic}/iu);
  }
});

// ---------- Le test, le plan, la leçon de départ ----------
test("le test : chaque réponse est gardée aussitôt, sans toucher à ce qui précède", () => {
  const ins = jusqua("test"), un = essaie(ins, 0, true, T + 1), deux = essaie(un, 1, false, T + 2);
  assert.deepEqual(ins.test, []);
  assert.deepEqual(deux.test, [{ i: 0, ok: true }, { i: 1, ok: false }]);
  assert.equal(deux.etape, "test");
  assert.equal(repond(deux, {}, T + 3).etape, "plan");
  assert.deepEqual(repond(deux, {}, T + 3).test, deux.test);
});

function boite(d = {}) { return { d, getItem: k => d[k] ?? null, removeItem: k => { delete d[k]; } }; }
test("la leçon de départ attend sur l'appareil que le serveur l'ait reçue", async () => {
  const k = cleDepart("abc"), envoyes = [];
  assert.match(k, /abc/); // elle s'efface avec le compte (js/oubli.js)
  const b = boite({ [k]: "es-mi-tu" });
  // réseau coupé, ou base pas à jour : gardée, et elle sert déjà
  for (const e of [new TypeError("Failed to fetch"), { code: "" }, { code: "PGRST202" }]) {
    assert.equal(await envoieDepart(b, "abc", () => Promise.reject(e)), "es-mi-tu");
    assert.equal(b.d[k], "es-mi-tu");
  }
  assert.equal(await envoieDepart(b, "abc", async id => { envoyes.push(id); }), "es-mi-tu");
  assert.deepEqual([envoyes, b.d], [["es-mi-tu"], {}]);
  assert.equal(await envoieDepart(b, "abc", () => assert.fail("rien à envoyer")), null);
  // refusée par la règle (une leçon est déjà réussie) : oubliée, le serveur a raison
  const c = boite({ [k]: "es-mi-tu" });
  assert.equal(await envoieDepart(c, "abc", () => Promise.reject({ code: "P0001" })), null);
  assert.deepEqual(c.d, {});
});

test("le départ relu à chaque ouverture ; une coupure rend le dernier connu, pas la leçon 1", async () => {
  const garde = new Map(), memoire = { getItem: k => garde.get(k) ?? null, setItem: (k, v) => garde.set(k, v), removeItem: k => garde.delete(k) };
  const pose = async () => {}, coupe = async () => { throw new Error("réseau"); };
  assert.equal(await leDepart(memoire, "a", pose, coupe), null);
  assert.equal(await leDepart(memoire, "a", pose, async () => "es-ser"), "es-ser");
  assert.equal(await leDepart(memoire, "a", pose, coupe), "es-ser");
  assert.equal(await leDepart(memoire, "b", pose, coupe), null, "un autre compte sur ce téléphone n'hérite de rien");
  assert.equal(await leDepart(memoire, "a", pose, async () => null), null);
  assert.equal(await leDepart(memoire, "a", pose, coupe), null, "le serveur a dit non : oublié");
  garde.set("depart_a", "es-querer");
  assert.equal(await leDepart(memoire, "a", pose, coupe), "es-querer", "encore à envoyer : c'est elle");
  assert.equal(await leDepart(memoire, "a", pose, coupe), "es-querer");
});
