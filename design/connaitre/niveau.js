// Le test de niveau, sans rien d'affiché : quel exercice ensuite, et où commencer. Du plus facile (0) au plus dur (n - 1).
// rep : [{ i, ok }] dans l'ordre. On monte tant que ça marche ; deux erreurs de suite arrêtent.
// Parti trop haut (tout raté) : on redescend jusqu'à la première phrase connue.
export function suivant(rep, depart, n) {
  if (!rep.length) return Math.min(depart, n - 1)
  const vus = rep.map(r => r.i), bas = Math.min(...vus), haut = Math.max(...vus), dernier = rep.at(-1), reussi = rep.some(r => r.ok)
  if (dernier.i < depart) return dernier.ok || bas === 0 ? null : bas - 1 // en descente
  if (rep.length > 1 && !dernier.ok && !rep.at(-2).ok) return reussi || depart === 0 ? null : depart - 1
  if (haut < n - 1) return haut + 1
  return reussi || depart === 0 ? null : depart - 1
}
// La leçon juste après la plus haute réussite ; rien de réussi : la première
export function commence(rep, lecons, total) {
  const ok = rep.filter(r => r.ok).map(r => lecons[r.i])
  return ok.length ? Math.min(total, Math.max(...ok) + 1) : 1
}
