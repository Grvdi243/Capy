// ============================================================
//  L'animal parle, à la maison, et seulement la langue qu'on apprend (conception :
//  docs/superpowers/specs/2026-12-26-animal-parle-maison-design.md). Ici, les règles seules, testées par
//  tests/parole.test.mjs : ce qu'il dit, quand, où se pose sa bulle, sa phrase secrète, ce que l'appareil retient.
//  Une phrase de plus : elle vient d'une leçon relue ; puis node tools/gen_paroles.mjs et python tools/paroles.py.
// ============================================================
import { phraseKey } from "./voice.js";
import { visibleLessons } from "./course.js";

// ---------- Ce qu'il dit ----------
// f : la même, dite par une femelle. « … » : la place d'un nom, qu'aucune voix ne connaît
export const DIT = {
  espagnol: {
    salut: { t: "Hola", tr: "Salut" }, matin: { t: "Buenos días", tr: "Bonjour" }, apresmidi: { t: "Buenas tardes", tr: "Bonjour" }, soir: { t: "Buenas noches", tr: "Bonsoir" },
    faim: { t: "Tengo hambre", tr: "J'ai faim" }, faim2: { t: "Quiero comer", tr: "Je veux manger" }, merci: { t: "Gracias", tr: "Merci" },
    ennui: { t: "Ven aquí", tr: "Viens ici" }, bien: { t: "Estoy bien", tr: "Je vais bien" },
    malade: { t: "Estoy un poco enfermo", tr: "Je suis un peu malade" }, malade_f: { t: "Estoy un poco enferma", tr: "Je suis un peu malade" },
    contente: { t: "Estoy contento", tr: "Je suis content" }, contente_f: { t: "Estoy contenta", tr: "Je suis contente" },
    quelnom: { t: "Dame un nombre", tr: "Donne-moi un nom" }, monnom: { t: "¡Me llamo…!", tr: "Je m'appelle…" }, tonnom: { t: "¿Cómo te llamas?", tr: "Comment t'appelles-tu ?" },
    secret: { t: "Te quiero", tr: "Je t'aime" },
  },
  lingala: {
    salut: { t: "Mbote", tr: "Bonjour" }, matin: { t: "Mbote na yo", tr: "Bonjour à toi" },
    faim: { t: "Nazali na nzala", tr: "J'ai faim" }, faim2: { t: "Nalingi kolia", tr: "Je veux manger" }, merci: { t: "Matondo mingi", tr: "Merci beaucoup" },
    ennui: { t: "Yaka awa", tr: "Viens ici" }, bien: { t: "Nazali malamu", tr: "Je vais bien" }, malade: { t: "Nazali malamu te", tr: "Je ne vais pas bien" },
    quelnom: { t: "Pesa ngai kombo", tr: "Donne-moi un nom" }, monnom: { t: "Kombo na ngai… !", tr: "Je m'appelle…" }, tonnom: { t: "Kombo na yo nani ?", tr: "Comment tu t'appelles ?" },
    secret: { t: "Nalingi yo", tr: "Je t'aime" },
  },
  anglais: {
    salut: { t: "Hi", tr: "Salut" }, matin: { t: "Good morning", tr: "Bonjour" }, apresmidi: { t: "Good afternoon", tr: "Bonjour" }, soir: { t: "Good evening", tr: "Bonsoir" },
    faim: { t: "I want to eat", tr: "Je veux manger" }, merci: { t: "Thank you", tr: "Merci" }, ennui: { t: "Come here", tr: "Viens ici" }, bien: { t: "I like it", tr: "Ça me plaît" },
    malade: { t: "I'm tired", tr: "Je suis fatigué" }, contente: { t: "I'm full", tr: "Je n'ai plus faim" },
    quelnom: { t: "Give me a name", tr: "Donne-moi un nom" }, monnom: { t: "My name is…!", tr: "Je m'appelle…" }, tonnom: { t: "What's your name?", tr: "Comment t'appelles-tu ?" },
    secret: { t: "I like your smile", tr: "J'aime ton sourire" },
  },
};
// Les seules qui ne sont dans aucune leçon (aucune autre sans l'accord de Glady)
export const NEUVES = {
  espagnol: ["Dame un nombre", "¡Me llamo…!", "Estoy contenta", "Estoy un poco enferma"],
  lingala: ["Pesa ngai kombo", "Kombo na ngai… !"],
  anglais: ["Give me a name", "My name is…!", "Come here"],
};
// Une voix d'enfant par langue, la même pour les cinq animaux (Glady, 26/12/2026)
export const VOIX_ANIMAL = { espagnol: "teddy", lingala: "leo", anglais: "leo" };
export const paroleUrl = (langue, texte) => `audio/animal/${VOIX_ANIMAL[langue]}/${langue}/${phraseKey(texte)}.mp3`;
export const textesDits = langue => [...new Set(Object.values(DIT[langue]).map(x => x.t))];

const SOIR = { espagnol: 19, anglais: 18 }; // « buenas tardes » dure jusqu'à la tombée du jour
/**
 * Sa phrase pour ce moment.
 * @param {string} langue @param {string} moment @param {{ femelle?: boolean, heure?: number, rand?: () => number }} [o]
 * @returns {{ cle: string, t: string, tr: string }}
 */
export function phraseDe(langue, moment, { femelle = false, heure = 12, rand = Math.random } = {}) {
  const dit = DIT[langue];
  let cle = moment;
  if (moment === "bonjour") cle = heure >= 4 && heure < 12 ? "matin" : heure >= 12 && heure < SOIR[langue] ? "apresmidi" : "soir";
  if (moment === "encore") cle = "secret"; // comprise, elle revient pendant les longues caresses
  if (moment === "bonjour" && !dit[cle]) cle = "matin"; // lingala : le même toute la journée
  if (moment === "faim" && dit.faim2 && rand() >= .5) cle = "faim2";
  if (moment === "contente" && !dit.contente) cle = "bien"; // lingala
  if (femelle && dit[`${cle}_f`]) cle = `${cle}_f`;
  const { t, tr } = dit[cle];
  return { cle, t, tr: femelle && tr === "Je suis fatigué" ? "Je suis fatiguée" : tr };
}

/** La phrase qu'on ne comprend pas encore le premier jour, et la leçon qui la donne. */
export function secretDe(langue, course) {
  const { t, tr } = DIT[langue].secret, i = visibleLessons(course).findIndex(l => l.items.some(x => x.t === t));
  return { id: visibleLessons(course)[i].id, lecon: i + 1, t, tr, sens: `${tr}. Tu me comprends, maintenant.` };
}

// ---------- Quand ----------
const BONJOUR = 4 * 3600_000, SILENCE = 20_000, REPONSE = 120_000, ROUVERTE = 30 * 60_000;
export const nouvelleOuverture = (cacheeDepuis, maintenant) => maintenant - cacheeDepuis >= ROUVERTE;

/** Une ouverture de l'app. garde : ce que l'appareil a retenu (lisGarde). */
export function ouvre(garde, maintenant) {
  const ecart = maintenant - garde.bonjour;
  return { bonjour: ecart >= BONJOUR || ecart < 0, depuis: maintenant, besoin: false, reponse: -Infinity };
}
/**
 * Ce qu'il a envie de dire de lui-même, ou rien.
 * vu.secret : la leçon de la phrase secrète est réussie, et il ne l'a pas encore redite.
 * @param {ReturnType<typeof ouvre>} s @param {{ maintenant: number, faim?: boolean, ennui?: boolean, malade?: boolean, secret?: boolean, rencontre?: boolean }} vu
 * @returns {"bonjour" | "secret" | "faim" | "ennui" | null}
 */
export function prochain(s, { maintenant, faim = false, ennui = false, malade = false, secret = false, rencontre = false }) {
  if (rencontre) return null;
  if (s.bonjour) return "bonjour";
  if (maintenant - s.depuis < SILENCE) return null;
  if (secret) return "secret";
  if (s.besoin || malade) return null; // un seul besoin par ouverture ; malade, on le soigne d'abord
  return faim ? "faim" : ennui ? "ennui" : null;
}
/** A-t-il le droit de répondre à un geste (repas, soin, longue caresse, malade qu'on touche) ? */
export const repond = (s, maintenant) => maintenant - s.reponse >= REPONSE;
export function aDit(s, moment, maintenant) {
  if (moment === "bonjour") { s.bonjour = false; s.depuis = maintenant; }
  else if (moment === "secret") s.depuis = maintenant;
  else if (moment === "faim" || moment === "ennui") s.besoin = true;
  else s.reponse = maintenant;
}

// ---------- Ce que l'appareil retient, par compte (parole_<userId>, src/lib/parole.ts) ----------
// bonjour : le dernier (ms) ; annonce : on lui a dit qu'il parle ; secret : redite et comprise ;
// rencontre : l'étape en cours (1 à 8), "finie", ou null (compte d'avant : pas de rencontre)
export function lisGarde(texte) {
  let g = null;
  try { g = JSON.parse(texte ?? "null"); } catch { /* illisible : on repart de zéro */ }
  const { bonjour, annonce, secret, rencontre } = g ?? {};
  return {
    bonjour: Number.isFinite(bonjour) ? bonjour : 0, annonce: annonce === true, secret: secret === true,
    rencontre: rencontre === "finie" || (Number.isInteger(rencontre) && rencontre >= 1 && rencontre <= 8) ? rencontre : null,
  };
}

// ---------- La rencontre, le premier jour (src/lib/useRencontre.ts) ----------
// 1 il dort ; 2 il nous salue ; 3 il a faim ; 4 on le caresse ; 5 il est content ; 6 il demande un nom ; 7 le dit, et demande
// le nôtre ; 8 sa phrase secrète. nom : celui qu'il a déjà (choisi à l'inscription) : il ne le redemande pas.
export const etapeApres = (etape, { nom = "" } = {}) => (etape >= 8 ? "finie" : etape === 5 && nom ? 8 : etape + 1);
/** Quittée en route : où elle reprend, ou null (finie, ou un compte d'avant). */
export function etapeReprise(garde, { nom = "" } = {}) {
  if (typeof garde !== "number") return null;
  if (garde === 6 && nom) return 7; // le nom est parti juste avant que l'app se ferme
  return garde === 7 && !nom ? 6 : garde;
}
/** Un nom écrit par la personne, à la place des points : aucune voix ne le connaît, il s'allume sur son petit cri. */
export function avecNom(texte, nom) {
  const [avant, apres] = texte.split("…");
  return apres === undefined ? { avant: `${texte},`, nom, apres: "" } : { avant, nom, apres };
}
/** Son premier mot tel qu'on le lit, seul puis avec notre prénom ; sa voix dit DIT[langue].salut */
export const SALUT = { espagnol: { seul: "¡Hola!", avec: "¡Hola,…!" }, lingala: { seul: "Mbote !", avec: "Mbote,… !" }, anglais: { seul: "Hi!", avec: "Hi,…!" } };
/** Notre réponse quand il demande notre nom : la phrase qu'il vient de dire, avec le nôtre. */
export const maReponse = (langue, prenom) => `${DIT[langue].monnom.t.split("…")[0].replace("¡", "")} ${prenom}`;
/** « Il te dit quoi ? » : trois sens, le bon jamais à la même place d'une langue à l'autre. */
export const SENS_SALUT = {
  espagnol: ["J'ai froid", DIT.espagnol.salut.tr, "Au revoir"], lingala: [DIT.lingala.salut.tr, "J'ai froid", "Au revoir"], anglais: ["Au revoir", "J'ai froid", DIT.anglais.salut.tr],
};

// ---------- Où : la bulle, toujours entière, jamais sur sa tête ni sur un bouton ----------
const BORD = 10, ECART = 14, COIN = 24; // marge autour ; de la bulle à sa tête (la pointe) ; la pointe, loin des coins arrondis
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
const croise = (a, b, m = 0) => a.x < b.x + b.l + m && b.x < a.x + a.l + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
const craneDe = tete => ({ x: tete.x - tete.r, y: tete.haut, l: 2 * tete.r, h: tete.y + tete.r - tete.haut });
/** Ici, la bulle cacherait-elle sa tête ou un bouton ? (elle glisse vers sa nouvelle place : elle se dépêche) */
export const gene = (ou, { boutons, tete, bulle }) => croise({ ...ou, ...bulle }, craneDe(tete)) || boutons.some(b => croise({ ...ou, ...bulle }, b));
/**
 * Tout en pixels, dans le cadre de la scène. haut, bas : ce que l'écran couvre ; tete : son milieu, son sommet (haut), sa demi-largeur.
 * @param {{ l: number, h: number, haut: number, bas: number, boutons: { x: number, y: number, l: number, h: number }[],
 *   tete: { x: number, y: number, haut: number, r: number }, bulle: { l: number, h: number }, sous?: boolean }} o  sous : le dernier recours, sous sa tête (sur son ventre)
 * @returns {{ x: number, y: number, cote: "dessus" | "dessous" | "gauche" | "droite", pointe: number } | null}  pointe : où elle part, le long du bord ; null : pas de place
 */
export function placeBulle({ l, h, haut, bas, boutons, tete, bulle, sous = false }) {
  if (tete.x < 0 || tete.x > l || tete.y < haut || tete.haut > h - bas) return null; // hors de vue
  const y0 = haut + 4, y1 = h - bas - 4 - bulle.h, x0 = BORD, x1 = l - BORD - bulle.l;
  if (y1 < y0 || x1 < x0) return null;
  const crane = craneDe(tete);
  const va = p => !croise({ ...p, ...bulle }, crane) && !boutons.some(b => croise({ ...p, ...bulle }, b, 6));
  const y = sous ? crane.y + crane.h + ECART : Math.min(tete.haut - ECART - bulle.h, y1);
  if (y >= y0 && y <= y1) { // au milieu de sa tête si possible ; un bouton gêne : décalée juste assez, la pointe reste sur lui
    const places = [tete.x - bulle.l / 2, ...boutons.flatMap(b => [b.x - 7 - bulle.l, b.x + b.l + 7])].map(x => clamp(x, x0, x1))
      .sort((a, b) => Math.abs(a + bulle.l / 2 - tete.x) - Math.abs(b + bulle.l / 2 - tete.x));
    const x = places.find(x => tete.x >= x - 6 && tete.x <= x + bulle.l + 6 && va({ x, y }));
    if (x !== undefined) return { x, y, cote: sous ? "dessous" : "dessus", pointe: clamp(tete.x - x, COIN, bulle.l - COIN) };
  }
  if (sous) return null;
  const aDroite = boutons.filter(b => b.x + b.l / 2 > l / 2).length * 2 >= boutons.length;
  for (const cote of aDroite ? ["gauche", "droite"] : ["droite", "gauche"]) {
    const x = cote === "gauche" ? tete.x - tete.r - ECART - bulle.l : tete.x + tete.r + ECART;
    if (x < x0 || x > x1) continue;
    const y = clamp(tete.y - bulle.h * .6, y0, y1);
    if (va({ x, y }) && tete.y > y && tete.y < y + bulle.h) return { x, y, cote, pointe: clamp(tete.y - y, Math.min(COIN, bulle.h / 2), Math.max(bulle.h - COIN, bulle.h / 2)) };
  }
  return null;
}
