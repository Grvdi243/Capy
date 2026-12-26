// ============================================================
//  Où commencer : le petit test de l'inscription et la leçon de départ, sans rien d'affiché. Pur, testé.
//  (spec 2026-12-26-conversation-design ; les leçons d'avant le départ sont « connues », pas réussies : connues, js/course.js)
// ============================================================
import { isCorrectTiles, makeTiles, normalize, shuffle, visibleLessons } from "./course.js";

/** Le départ le plus haut : il reste toujours au moins 10 leçons à faire, sinon l'app serait vide. */
export const departMax = total => Math.max(1, total - 9);

/** L'exercice suivant (son rang dans l'échelle), ou null : fini. On monte tant que ça marche ; deux erreurs de suite
 * arrêtent. Parti trop haut (tout raté) : on redescend jusqu'à la première phrase connue.
 * @param {{ i: number, ok: boolean }[]} rep  @param {number} depart  @param {number} n  @returns {number | null} */
export function suivant(rep, depart, n) {
  if (!rep.length) return Math.min(depart, n - 1);
  const vus = rep.map(r => r.i), bas = Math.min(...vus), haut = Math.max(...vus), dernier = rep[rep.length - 1], reussi = rep.some(r => r.ok);
  if (dernier.i < depart) return dernier.ok || bas === 0 ? null : bas - 1; // en descente
  if (rep.length > 1 && !dernier.ok && !rep[rep.length - 2].ok) return reussi || depart === 0 ? null : depart - 1;
  if (haut < n - 1) return haut + 1;
  return reussi || depart === 0 ? null : depart - 1;
}

/** La leçon juste après la plus haute réussite (rang, à partir de 1) ; rien de réussi : la première.
 * @param {{ i: number, ok: boolean }[]} rep  @param {number[]} lecons  @param {number} total */
export function commence(rep, lecons, total) {
  const ok = rep.filter(r => r.ok).map(r => lecons[r.i]);
  return ok.length ? Math.min(departMax(total), Math.max(...ok) + 1) : 1;
}

// c : comprendre, d : comment dit-on, b : construire. Du plus facile au plus dur, une leçon de plus en plus loin
const ECHELLE = {
  espagnol: [["¿Qué tal?", "c"], ["Estoy en casa", "c"], ["¿Cómo te llamas?", "c"], ["Quiero comer", "d"], ["¿Te gusta la comida?", "b"], ["Cuesta veinte dólares", "c"], ["Mi hermana trabaja aquí", "b"], ["¿Puedes ayudarme?", "d"], ["No voy porque llueve", "b"]],
  anglais: [["How are you?", "c"], ["I'm at home", "c"], ["What's your name?", "c"], ["I want to eat", "d"], ["Do you like dogs?", "b"], ["It's twenty dollars", "c"], ["I saw your brother", "b"], ["Can you help me?", "d"], ["It's late, so I'm leaving", "b"]],
  lingala: [["Ndenge nini ?", "c"], ["Ozali wapi ?", "c"], ["Kombo na yo nani ?", "c"], ["Nalingi kolia", "d"], ["Ozali kosala nini ?", "b"], ["Tokomonana lobi", "c"], ["Nalingi kolia mbisi", "d"], ["Nazalaki na ndako", "b"], ["Okoki kosalisa ngai ?", "d"]],
};
const propre = t => t.replace(/ \(.*?\)/g, "");

/** Les exercices du test, prêts à montrer ; `lecon` : le rang de leur leçon. Rien au-delà du départ le plus haut : on
 * n'y gagnerait rien.
 * @returns {{ sorte: "c" | "d" | "b", item: any, lecon: number, choix: string[], bon: string, tuiles: string[] }[]} */
export function echelle(course, learning, rnd = Math.random) {
  const v = visibleLessons(course), max = departMax(v.length), sortie = [];
  for (const [t, sorte] of ECHELLE[learning]) {
    const i = v.findIndex(l => l.items.some(x => x.t === t));
    if (i < 0) continue; // sa leçon n'est plus montrée : une marche de moins
    const item = v[i].items.find(x => x.t === t), champ = sorte === "c" ? "tr" : "t", bon = propre(item[champ]);
    // Deux mauvais choix de la même leçon, de longueur voisine, jamais une autre façon de répondre juste
    const autres = v[i].items
      .filter(x => x !== item && !x.t.includes("/") && normalize(propre(x.tr)) !== normalize(propre(item.tr)) && !isCorrectTiles(x.t, item))
      .sort((a, b) => Math.abs(a[champ].length - item[champ].length) - Math.abs(b[champ].length - item[champ].length))
      .slice(0, 2).map(x => propre(x[champ]));
    sortie.push({ sorte, item, lecon: i + 1, bon, choix: sorte === "b" ? [] : shuffle([bon, ...autres], rnd), tuiles: sorte === "b" ? makeTiles(item, v[i].items, rnd) : [] });
    if (i + 2 >= max) break;
  }
  return sortie;
}

// Ce que chaque raison donne envie de savoir dire, du premier choix au dernier
const THEMES = {
  espagnol: { famille: ["es-familia", "es-mi-tu"], voyage: ["es-precios", "es-mercado", "es-puedo"], travail: ["es-dias", "es-presente"], plaisir: ["es-comida", "es-mesa", "es-porque"] },
  anglais: { famille: ["en-family", "en-my-your"], voyage: ["en-prices", "en-shopping", "en-can"], travail: ["en-days", "en-can"], plaisir: ["en-food", "en-table", "en-because"] },
  lingala: { famille: ["lin-na-ngai", "lin-mesa"], voyage: ["lin-prix", "lin-koki"], travail: ["lin-nombres", "lin-koki"], plaisir: ["lin-bilei", "lin-mesa"] },
};
export const RAISONS = ["famille", "voyage", "travail", "plaisir"];
/** La leçon « choisie pour toi, un peu plus loin » (id), ou null s'il n'en reste pas après le départ.
 * @param {number} depart  son rang */
export function leconPour(course, learning, raison, depart) {
  const v = visibleLessons(course);
  return THEMES[learning][raison]?.find(id => v.findIndex(l => l.id === id) + 1 > depart) ?? null;
}

/** La première phrase du test : qui se débrouille commence plus haut.
 * @param {string} niveau  @param {number} n */
export const hauteur = (niveau, n) => (niveau === "debrouille" ? Math.min(3, Math.max(0, n - 1)) : 0);

/** Ce que dit le plan : le rang et la leçon de départ, et la leçon choisie pour cette raison, plus loin (ou null).
 * @param {{ i: number, ok: boolean }[]} rep
 * @returns {{ rang: number, lecon: { id: string, title: string }, plusLoin: { id: string, title: string } | null }} */
export function planDe(course, learning, raison, rep) {
  const v = visibleLessons(course), lecons = echelle(course, learning).map(x => x.lecon), vus = rep.filter(r => r.i < lecons.length);
  const rang = commence(vus, lecons, v.length), id = leconPour(course, learning, raison, rang);
  return { rang, lecon: v[rang - 1], plusLoin: v.find(l => l.id === id) ?? null };
}
