// Essai jetable : les questions, tirées des leçons visibles, de plus en plus dures.
import { COURSES } from "../../js/lessons.js";
import { normalize, shuffle, tileWords, visibleLessons } from "../../js/course.js";

export function pioche(langue) {
  const lecons = visibleLessons(COURSES[langue]);
  let vues = [];
  /** tour : numéro du tour ; plus il monte, plus les leçons sont loin, les phrases longues, et on doit traduire vers la langue. */
  return tour => {
    const ouvertes = lecons.slice(0, Math.min(lecons.length, 3 + tour)).flatMap(l => l.items);
    const max = 2 + Math.floor(tour / 3), min = Math.min(4, Math.floor(tour / 5));
    const dispo = f => ouvertes.filter(i => !vues.includes(i) && f(tileWords(i.t).length));
    let choix = dispo(n => n <= max && n >= min);
    if (!choix.length) { vues = []; choix = dispo(() => true); }
    const it = shuffle(choix)[0];
    vues.push(it);
    const inverse = tour > 2 && Math.random() < .5, q = inverse ? "tr" : "t", r = inverse ? "t" : "tr";
    // Leurres de longueur voisine : la bonne réponse ne se devine pas à sa taille. Jamais deux réponses possibles.
    const pris = new Set([normalize(it[r])]), taille = tileWords(it[r]).length, leurres = [];
    const autres = shuffle(ouvertes.filter(o => normalize(o[q]) !== normalize(it[q])))
      .sort((a, b) => Math.abs(tileWords(a[r]).length - taille) - Math.abs(tileWords(b[r]).length - taille));
    for (const o of autres) { const k = normalize(o[r]); if (pris.has(k)) continue; pris.add(k); leurres.push(o[r]); if (leurres.length === 3) break; }
    return { question: it[q], reponse: it[r], choix: shuffle([it[r], ...leurres]) };
  };
}
