// Le nombre que dit un mot français (le sens d'une phrase de la leçon : « Dix » → 10), pour accepter les chiffres
// dans une dictée (« 2 » pour « Dos », demande de Glady). Pur, testé par tests/dictee.test.mjs. Rien au-delà de cent.
const MOTS = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12,
  treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100 };
const nu = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[\s-]+/g, " ").trim();

/** « vingt et un » → 21, « Quatre-vingt-dix » → 90, « soixante-dix-sept » → 77, « Bonjour » → null. */
export function nombreFr(texte) {
  const mots = nu(texte ?? "").split(" ").filter(m => m && m !== "et");
  if (!mots.length || mots.some(m => !(m in MOTS))) return null;
  let total = 0, i = 0;
  while (i < mots.length) {
    // « quatre vingt(s) » se multiplie, tout le reste s'ajoute
    if (mots[i] === "quatre" && /^vingts?$/.test(mots[i + 1] ?? "")) { total += 80; i += 2; continue; }
    total += MOTS[mots[i++]];
  }
  return total;
}
