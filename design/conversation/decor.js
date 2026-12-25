// Le décor : chez lui, des bulles. Chaque réponse devient la tienne.
import { animal, el, surgit, vient } from './commun.js'
const VAGUE = '<path d="M0 17C34 5 62 6 98 17S158 33 196 27S252 6 296 9S362 30.4 400 17V40H0Z"/>'
const rive = () => { const r = el('div', 'rive'); r.innerHTML = `<svg viewBox="0 0 400 40" preserveAspectRatio="none">${VAGUE}</svg>`.repeat(2); return r }
export const conversation = {
  decor(ecran, look) {
    const e = el('section', 'scene'), f = el('div', 'film'), b = el('div', 'bulles'); e.append(f, rive(), b); const r = animal(f, look, 'essai'); b.setAttribute('aria-live', 'polite')
    const pousse = x => { b.append(x); while (b.children.length > 2) b.firstChild.remove() }
    return { el: e, r,
      async dit(texte, humeur) { if (e.dataset.test) b.querySelector('.moi')?.remove(); const p = el('p', 'bulle', texte); if (b.lastChild?.className === 'bulle') b.lastChild.remove(); pousse(p); surgit(p); r.joue(humeur) },
      async repond(q, valeur, bouton) { const p = el('p', 'bulle moi', valeur), avant = bouton.getBoundingClientRect(); pousse(p); await vient(p, avant, 460) },
      debutTest() { e.dataset.test = 1 },
      exo(x, i, ok) { if (ok) r.joue('fete') },
    }
  },
}
