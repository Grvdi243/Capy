// Corriger ce qu'on a écrit d'après ce qu'on a entendu. Pur, testé (tests/dictee.test.mjs). Un mot seul qui est un nombre accepte aussi les
// chiffres (« 2 » pour « Dos » : js/chiffres.js lit le sens français de la phrase).
// Rien à dire : majuscules, ponctuation. Un demi-point (Glady, 25/12/2026) : mots collés ou coupés, accent ou apostrophe oubliés, une lettre de travers
// au milieu d'un mot long.
// Zéro : le début et la fin d'un mot (c'est là qu'est la grammaire : nazali / ozali, bueno / buena) ni un autre vrai mot de la langue.
import { nombreFr } from './chiffres.js'
const LONG = 5
const sansSignes = s => s.normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
const nu = s => sansSignes(s).normalize('NFD').replace(/[\p{M}']/gu, '')
const mots = s => sansSignes(s).split(' ').filter(Boolean)
export const lexiqueDe = phrases => new Set(phrases.flatMap(p => mots(p).map(nu)))

// Une seule lettre de travers : en trop, oubliée, changée, ou deux voisines échangées
function uneLettre(a, b) {
  let i = 0, j = 0
  while (i < a.length && a[i] === b[i]) i++
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j)
  return x.length + y.length === 1 || (x.length === 1 && y.length === 1) || (x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0])
}
function face(attendu, donne, lexique) {
  if (attendu === donne) return 'juste'
  const a = nu(attendu), d = nu(donne)
  if (a === d) return 'accent'
  if (a.length >= LONG && !lexique.has(d) && a.slice(0, 2) === d.slice(0, 2) && a.at(-1) === d.at(-1) && uneLettre(a, d)) return 'frappe'
  return null
}

function contre(attendu, donne, lexique) {
  const A = mots(attendu), D = mots(donne), affiche = attendu.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w))
  if (nu(A.join('')) === nu(D.join('')) && A.some((a, i) => nu(a) !== nu(D[i] ?? ''))) { // tout y est, les espaces seulement sont ailleurs
    const bouts = l => { let n = 0; return l.map(w => [n, n += nu(w).length].join()) }, places = new Set(bouts(D)), exact = A.join('') === D.join('')
    return { ok: true, faute: 0, points: .5, mots: affiche.map((w, i) => ({ w, etat: !places.has(bouts(A)[i]) ? 'espace' : exact ? 'juste' : face(A[i], D[bouts(D).indexOf(bouts(A)[i])], lexique) })), espaces: D.length < A.length ? 'colles' : 'coupes' }
  }
  // Le meilleur alignement mot à mot
  const c = Array.from({ length: A.length + 1 }, (_, i) => Array.from({ length: D.length + 1 }, (_, j) => (i && j ? 0 : i + j)))
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= D.length; j++)
    c[i][j] = Math.min(c[i - 1][j - 1] + (face(A[i - 1], D[j - 1], lexique) ? 0 : 1), c[i - 1][j] + 1, c[i][j - 1] + 1)
  const etats = A.map(() => 'faux')
  for (let i = A.length, j = D.length; i && j;) {
    const f = face(A[i - 1], D[j - 1], lexique)
    if (c[i][j] === c[i - 1][j - 1] + (f ? 0 : 1)) { if (f) etats[i - 1] = f; i--; j-- } else if (c[i][j] === c[i - 1][j] + 1) i--; else j--
  }
  const faute = c[A.length][D.length]
  return { ok: faute === 0, faute, points: faute ? 0 : etats.every(e => e === 'juste') ? 1 : .5, mots: affiche.map((w, i) => ({ w, etat: etats[i] ?? 'faux' })), espaces: null }
}

/** phrase : { t, alt? } → { ok, points: 1 | .5 | 0, mots: [{ w, etat: juste | accent | frappe | espace | faux }], espaces: null | colles | coupes } */
export function corrige(phrase, donne, lexique = new Set()) {
  const motSeul = !/\s/.test(phrase.t.trim())
  if (motSeul && /^\s*\d+\s*$/.test(donne) && nombreFr(phrase.tr) === Number(donne)) return { ok: true, faute: 0, points: 1, mots: [{ w: phrase.t, etat: 'juste' }], espaces: null }
  return [phrase.t, ...(phrase.alt ?? [])].map(t => contre(t, donne, lexique)).reduce((a, b) => (b.faute < a.faute || (b.faute === a.faute && b.points > a.points) ? b : a))
}
