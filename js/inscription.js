// ============================================================
//  L'inscription par l'animal (« la conversation ») : l'ordre des questions, ce que l'appareil garde et combien de temps,
//  ce qui manque au compte. Pur, testé. (spec 2026-12-26-conversation-design ; l'écran : src/screens/Conversation.tsx)
//  Le mot de passe n'entre jamais ici : seuls les champs de REPONSES sont écrits.
// ============================================================
import { COMPAGNONS } from "./compagnons.js";
import { RAISONS } from "./niveau.js";

export const ETAPES = ["choix", "reveil", "langue", "nom", "prenom", "pourquoi", "suite", "age", "niveau", "email", "secret", "test", "plan"];
export const LANGUES = ["lingala", "espagnol", "anglais"];
// Le rebond sur chaque raison ; les textes sont dans i18n.ts, sous les mêmes noms
export const SUITES = {
  famille: ["amour", "parents", "anciens", "amis"],
  voyage: ["bientot", "annee", "jour"],
  travail: ["collegues", "examen", "emploi"],
  plaisir: ["musique", "cuisine", "films", "gens"],
};
export const AGES = ["enfant", "ado", "jeune", "adulte", "grand"];
export const NIVEAUX = ["debut", "mots", "debrouille"];

/** @typedef {{ look?: string, langue?: "lingala" | "espagnol" | "anglais", nom?: string, prenom?: string, pourquoi?: string, suite?: string, age?: string, niveau?: string, email?: string }} Reponses */
/** @typedef {{ v: 1, at: number, etape: string, rep: Reponses, test: { i: number, ok: boolean }[] }} Inscription */

/** Un nom tel que le serveur l'accepte : espaces nettoyés, 20 caractères, aucun caractère de contrôle. */
export const propre = nom => [...nom.replace(/\s+/g, " ").replace(/\p{Cc}/gu, "").trim()].slice(0, 20).join("").trim();

const nomme = x => typeof x === "string" && x !== "" && propre(x) === x;
const parmi = liste => x => liste.includes(x);
// Chaque réponse, là où elle est donnée, et ce qui la rend lisible
const REPONSES = {
  look: ["choix", x => Object.hasOwn(COMPAGNONS, x)],
  langue: ["langue", parmi(LANGUES)],
  nom: ["nom", nomme],
  prenom: ["prenom", nomme],
  pourquoi: ["pourquoi", parmi(RAISONS)],
  suite: ["suite", (x, rep) => SUITES[rep.pourquoi]?.includes(x) ?? false],
  age: ["age", parmi(AGES.slice(1))],
  niveau: ["niveau", parmi(NIVEAUX)],
  email: ["email", x => typeof x === "string" && x.includes("@")],
};

/** @returns {Inscription} */
export const nouvelle = now => ({ v: 1, at: now, etape: "choix", rep: {}, test: [] });

/** L'étape d'après, ou null : le plan est la dernière, et moins de 13 ans on s'arrête là.
 * @param {string} etape  @param {Reponses} rep  @returns {string | null} */
export function apres(etape, rep) {
  if (etape === "age" && rep.age === "enfant") return null;
  if (etape === "secret" && rep.niveau === "debut") return "plan";
  return ETAPES[ETAPES.indexOf(etape) + 1] ?? null;
}

/** Où mène Retour, ou null. Le réveil n'est pas une question ; une fois le compte créé, on ne revient plus.
 * @param {string} etape  @returns {string | null} */
export function avant(etape, compte = false) {
  if (compte || ["choix", "test", "plan"].includes(etape)) return null;
  return etape === "langue" ? "choix" : ETAPES[ETAPES.indexOf(etape) - 1];
}

/** Une réponse donnée (rien : on passe simplement à la suite). Moins de 13 ans : tout ce qui a été dit est oublié.
 * @param {Inscription} ins  @param {Reponses} plus  @param {number} now  @returns {Inscription} */
export function repond(ins, plus, now) {
  const rep = { ...ins.rep, ...plus };
  if (plus.pourquoi && plus.pourquoi !== ins.rep.pourquoi) delete rep.suite;
  const etape = apres(ins.etape, rep);
  if (rep.age === "enfant") return nouvelle(now);
  return { ...ins, at: now, etape: etape ?? ins.etape, rep };
}

// ---------- Sur l'appareil ----------
const HEURE = 3600_000;
/** Avant le compte, une seule clé ; ensuite, une par compte : un autre compte sur ce téléphone n'hérite de rien. */
export const cle = compte => (compte ? `inscription_${compte}` : "inscription");

/** @param {Inscription} ins */
export const ecrit = ({ v, at, etape, rep, test }) =>
  JSON.stringify({ v, at, etape, rep: Object.fromEntries(Object.keys(REPONSES).filter(k => rep[k] !== undefined).map(k => [k, rep[k]])), test });

/** Ce qui était gardé, ou null : périmé (24 h sans compte, 7 jours avec), abîmé, ou une réponse qui n'existe plus.
 * Quitté pendant le test : le plan, avec ce que le test savait.
 * @param {string | null} texte  @param {number} now  @param {boolean} compte  @returns {Inscription | null} */
export function lis(texte, now, compte) {
  let ins;
  try { ins = JSON.parse(texte ?? "null"); } catch { return null; }
  if (ins?.v !== 1 || typeof ins.at !== "number" || !ins.rep || typeof ins.rep !== "object") return null;
  const age = now - ins.at, rang = ETAPES.indexOf(ins.etape);
  if (age >= (compte ? 7 * 24 : 24) * HEURE || age < -HEURE || rang < 0) return null;
  if (!compte && rang > ETAPES.indexOf("secret")) return null;
  if (!Array.isArray(ins.test) || !ins.test.every(r => Number.isInteger(r?.i) && typeof r.ok === "boolean")) return null;
  for (const [k, [ou, bonne]] of Object.entries(REPONSES)) {
    const x = ins.rep[k];
    if (x === undefined ? ETAPES.indexOf(ou) < rang : !bonne(x, ins.rep)) return null;
  }
  return ins.etape === "test" ? { ...ins, etape: "plan" } : ins;
}

// ---------- Le compte ----------
/** Ce qui manque encore au compte, relu avant chaque temps : le serveur écraserait un nom déjà donné. Plein : null.
 * @param {{ me: object | null, my_pet: { name?: string | null } | null }} etat  @returns {"register" | "choose_pet" | "name_pet" | null} */
export function aFaire({ me, my_pet }) {
  if (!me) return "register";
  if (!my_pet) return "choose_pet";
  return my_pet.name ? null : "name_pet";
}
