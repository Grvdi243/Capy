// Avant toute question : il dort, on le réveille d'un toucher, et la première personne qu'il voit, c'est nous. Le même début pour les cinq.
import { anime, arrive, attends, bouton, el, fr, nouveau, renard, son, surgit, tete, PETALES } from './commun.js'
import { creeFx } from './fx.js'
import { REVEIL } from './textes.js'
export async function reveil(ecran, retour) {
  nouveau(); ecran.className = 'aube'; const f = el('div', 'film'), canvas = el('canvas', 'fx'), bas = el('div', 'visite'), ici = bouton('dormeur'); ici.setAttribute('aria-label', 'Toucher le bébé renard')
  const croix = bouton('retour', undefined, retour); croix.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; croix.setAttribute('aria-label', 'Revenir aux cinq maquettes')
  ecran.replaceChildren(f, ici, bas, croix, canvas); const r = renard(f, 'rencontre', 'dort'), fx = creeFx(canvas), T = tete(ecran, .75, 'dort')
  ici.style.cssText = `left:${T.x}px;top:${T.y + T.t * .2}px;width:${T.t * .62}px;height:${T.t * .62}px`
  const h = el('h1', '', REVEIL[0]), p = el('p', 'aide', REVEIL[1]); bas.append(h, p); arrive(h); arrive(p, 500); await r.charge
  await new Promise(ok => { ici.onclick = ok }); ici.remove(); son.reveille(); son.vibre(12); son.prepare(['hello_renard', 'huff']); fx.anneau(T.x, T.y + T.t * .2, '#ffffff', { r0: 10, r1: 110, s: 9, vie: .8 }); son.joue('huff', { volume: .45, delai: .35 }); anime(bas, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).then(() => { bas.style.visibility = 'hidden' })
  await Promise.race([r.joue('reveil'), attends(5200)]); const V = tete(ecran, .75), b = el('p', 'parole', REVEIL[2]); b.style.cssText = `position:absolute;left:18px;right:18px;margin-inline:auto;bottom:${ecran.clientHeight - V.y + 12}px`; ecran.append(b); surgit(b); r.joue('joie'); son.joue('hello_renard', { volume: .6 }); fx.eclate(V.x, V.y + 60, { n: 26, couleurs: PETALES, force: 420, g: 300, taille: [8, 15], vie: 1.4 })
  await attends(1500); const suite = new Promise(ok => bas.replaceChildren(el('h2', '', REVEIL[3]), bouton('btn', 'Faire connaissance', () => { son.joue('tap', { volume: .4 }); ok() }))); bas.style.visibility = ''; bas.getAnimations().forEach(a => a.cancel()); arrive(bas)
  await suite; await anime(ecran.firstChild, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' })
}
