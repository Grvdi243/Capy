// Tout commence ici : cinq maisons côte à côte, chacun dort dans la sienne. On glisse, on choisit qui réveiller, on le touche, il ouvre les yeux.
// Le même film continue du sommeil au réveil : pas de coupure.
import { anime, animal, arrive, attends, bouton, doux, el, nouveau, oublie, son, surgit, tete, PETALES } from './commun.js'
import { creeFx } from './fx.js'
import { CHOIX, QUI, REVEIL } from './textes.js'
const LOOKS = Object.keys(QUI), FL = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
export async function choixEtReveil(ecran, depart = 'renard-roux') {
  nouveau(); ecran.className = 'aube'; let ici = LOOKS.indexOf(depart), vivant = null, pris = false, minuteur
  const rail = el('div', 'maisons'), bas = el('div', 'visite'), canvas = el('canvas', 'fx'), maisons = LOOKS.map(k => { const m = el('div', 'maison'), f = el('div', 'film'); f.innerHTML = `<img src="film/${k}-rencontre.webp" alt="${QUI[k].nom}, endormi">`; m.append(f); rail.append(m); return f })
  const h = el('h1', '', CHOIX.titre), dit = el('p', 'aide'), rang = el('div', 'visages'), va = bouton('btn', CHOIX.bouton), note = el('p', 'petit', CHOIX.note); rang.setAttribute('role', 'radiogroup'); dit.setAttribute('aria-live', 'polite')
  const vers = i => { i = Math.max(0, Math.min(LOOKS.length - 1, i)); rail.scrollTo({ left: i * rail.clientWidth, behavior: doux ? 'auto' : 'smooth' }) }
  const visages = LOOKS.map((k, i) => { const b = bouton('visage', undefined, () => { son.reveille(); son.joue('tap', { volume: .3 }); vers(i) }); b.innerHTML = `<img src="img/${k}.webp" alt="">`; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', QUI[k].nom); rang.append(b); return b })
  const fleches = [['prec', 'M15 5l-7 7 7 7', -1, 'Le précédent'], ['suiv', 'M9 5l7 7-7 7', 1, 'Le suivant']].map(([c, d, n, nom]) => { const b = bouton(`fleche ${c}`, undefined, () => { son.reveille(); son.joue('tap', { volume: .3 }); vers(ici + n) }); b.innerHTML = FL(d); b.setAttribute('aria-label', nom); return b })
  const titre = el('div', 'titre'); titre.append(h, ...fleches); bas.append(titre, dit, rang, va, note); ecran.replaceChildren(rail, bas, canvas); const fx = creeFx(canvas)
  // Son film ne se charge que si on s'arrête chez lui ; celui d'avant est rendu
  const anime1 = () => { if (vivant?.i === ici) return; vivant?.r.arrete(); if (vivant) maisons[vivant.i].innerHTML = `<img src="film/${LOOKS[vivant.i]}-rencontre.webp" alt="">`; oublie(LOOKS[ici]); vivant = { i: ici, r: animal(maisons[ici], LOOKS[ici], 'rencontre', 'dort') } }
  function montre(i, premier) {
    if (!premier && i === ici) return; ici = i; dit.textContent = `${QUI[LOOKS[i]].nom}. ${QUI[LOOKS[i]].trait}`; if (!premier) anime(dit, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 })
    visages.forEach((v, k) => v.setAttribute('aria-checked', k === i)); fleches[0].disabled = i === 0; fleches[1].disabled = i === LOOKS.length - 1; clearTimeout(minuteur); minuteur = setTimeout(anime1, premier ? 0 : 450)
  }
  rail.scrollLeft = ici * rail.clientWidth; montre(ici, true); rail.onscroll = () => pris || montre(Math.round(rail.scrollLeft / rail.clientWidth)); const taille = new ResizeObserver(() => { rail.scrollLeft = ici * rail.clientWidth }); taille.observe(rail); arrive(bas)
  await new Promise(ok => { va.onclick = ok })
  pris = true; clearTimeout(minuteur); anime1(); const look = LOOKS[ici], F = QUI[look], r = vivant.r; son.reveille(); son.joue('tap', { volume: .4 }); son.prepare([`hello_${F.son}`, 'huff']); rail.style.overflow = 'hidden'; rail.scrollLeft = ici * rail.clientWidth
  // Chut… un toucher, il ouvre les yeux
  const H = el('h1', '', REVEIL[0]); bas.replaceChildren(H, el('p', 'aide', REVEIL[1])); arrive(bas); const D = tete(ecran, look, .75, 'dort'), doigt = bouton('dormeur'); doigt.setAttribute('aria-label', `Toucher ${F.nom.toLowerCase()}`)
  doigt.style.cssText = `left:${D.x}px;top:${D.y + D.t * .2}px;width:${D.t * .62}px;height:${D.t * .62}px`; ecran.append(doigt); await r.charge
  await new Promise(ok => { doigt.onclick = ok }); doigt.remove(); son.vibre(12); fx.anneau(D.x, D.y + D.t * .2, '#ffffff', { r0: 10, r1: 110, s: 9, vie: .8 }); son.joue('huff', { volume: .45, delai: .35 })
  anime(bas, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).then(() => { bas.style.visibility = 'hidden' })
  await Promise.race([r.joue('reveil'), attends(5200)]); const V = tete(ecran, look, .75), b = el('p', 'parole', REVEIL[2]); b.style.cssText = `position:absolute;left:18px;right:18px;margin-inline:auto;bottom:${ecran.clientHeight - V.y + 12}px`; ecran.append(b); surgit(b)
  r.joue('joie'); son.joue(`hello_${F.son}`, { volume: .6 }); fx.eclate(V.x, V.y + 60, { n: 26, couleurs: PETALES, force: 420, g: 300, taille: [8, 15], vie: 1.4 }); await attends(1500)
  await new Promise(ok => { bas.replaceChildren(el('h2', '', REVEIL[3]), bouton('btn', 'Faire connaissance', () => { son.joue('tap', { volume: .4 }); ok() })); bas.style.visibility = ''; bas.getAnimations().forEach(a => a.cancel()); arrive(bas) })
  taille.disconnect(); await anime(ecran.firstChild, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }); r.arrete(); return look
}
