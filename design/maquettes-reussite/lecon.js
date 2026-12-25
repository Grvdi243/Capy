// Une vraie leçon de 15 questions dans la fleur, avec les dix compagnons. Démo jetable : rien n'est branché sur l'app.
// 6 couronnes, 15 parts : une question = une part. Juste du premier coup, elle se colore ; ratée, elle reste vide.
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { creeRenard, chargeAnimal, oublieAnimal } from './animal.js'
import { ressorts, vexe as courbeVexe, VEXE, passage as courbePassage, PASSAGE, NERF } from './mouvement.js'
import { ETAPES, VOIX, MOTS, REGLE } from './lecon-donnees.js'

son.paquetSons('son/lecon.json')
const attends = ms => new Promise(r => setTimeout(r, ms)), REPOS = 800
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" class="plein"/><path class="onde" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>'
const ANIMAUX = [['chat-gris', 'Chat gris'], ['chat-blanc', 'Angora blanc'], ['renard-roux', 'Renard roux'], ['renard-vanille', 'Renard vanille'], ['alpaga-beige', 'Alpaga beige'], ['alpaga-noir', 'Alpaga noir'], ['lemur-cendre', 'Lémur cendré'], ['lemur-roux', 'Lémur roux'], ['cygne', 'Petit cygne'], ['caneton', 'Caneton']]
const FAMILLE = { cygne: 'canard', caneton: 'canard' }, bonjour = look => `hello_${FAMILLE[look] ?? look.split('-')[0]}`
const C = ['#ff8f52', '#ffd0b3', '#e2543f', '#ffb35c', '#ffffff', '#f77f6e'], PARTS = [3, 3, 3, 2, 2, 2]
const COURONNES = [[14, 'M0-104 C20-122 20-142 0-158 C-20-142-20-122 0-104Z'], [28, 'M0-160 a8 8 0 1 0 .1 0Z'], [20, 'M0-180 L15-203 L0-226 L-15-203Z'], [20, 'M0-206 C24-226 24-252 0-270 C-24-252-24-226 0-206Z'], [40, 'M0-272 a7 7 0 1 0 .1 0Z'], [24, 'M0-288 C22-296 26-318 0-328 C-26-318-22-296 0-288Z']]
const PLACE = PARTS.flatMap((n, c) => Array.from({ length: n }, (_, p) => ({ c, p }))), TOTAL = PLACE.length // question n → couronne et part
const NOTEES = ETAPES.filter(e => e.kind !== 'new')
const nu = t => t.toLowerCase().replace(/[¿?¡!.,]/g, '').replace(/\s+/g, ' ').trim()
const pentes = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33]

const racine = document.getElementById('ecran'), scene = el('div', 'scene'), haut = el('header', 'haut'), zone = el('section', 'zone'), toile = el('canvas', 'fx')
scene.style.background = 'radial-gradient(circle at 50% 26%, #2f649b, #18365a 62%, #122a48)'
haut.innerHTML = `<button class="rond" id="quitter" aria-label="Quitter la leçon">${svg('M6 6l12 12M18 6L6 18')}</button><div class="barre" role="progressbar" aria-label="Progression"><i></i></div><button class="rond" id="son" aria-label="Couper ou remettre le son">${HP}</button>`
racine.append(scene, zone, haut, toile)
const fx = creeFx(toile), barre = haut.querySelector('.barre i')
haut.querySelector('#son').onclick = e => { son.silence(!son.muet()); e.currentTarget.dataset.muet = son.muet() }
let moi = 0, autre = 2, partie = 0, derniere = 11, premiere = true
const ici = e => { const r = racine.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 } }
const L = () => racine.clientWidth, H = () => racine.clientHeight

// ---------- La fleur ----------
const rosace = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); rosace.setAttribute('viewBox', '-330 -330 660 660'); rosace.setAttribute('class', 'rosace'); rosace.setAttribute('aria-hidden', 'true')
rosace.innerHTML = COURONNES.map(([n, d], c) => `<g class="couronne" style="--c:${C[c]}"><g class="tourne" style="animation-duration:${38 + c * 9}s;animation-direction:${c % 2 ? 'reverse' : 'normal'}">${Array.from({ length: n }, (_, i) => `<g transform="rotate(${360 / n * i + (c % 2 ? 180 / n : 0)})"><path class="petale" d="${d}" data-c="${c}" data-p="${Math.floor(i / n * PARTS[c])}"/></g>`).join('')}</g></g>`).join('') + '<circle r="96" fill="#fff"/><circle r="96" fill="none" stroke="#f6c1a8" stroke-width="9"/>'
scene.append(rosace)
const coeur = creeRenard(ANIMAUX[moi][0]); racine.append(coeur.el)
let cx = 0, cy = 0
function pose(y = .225, z = 1, ms = 0) {
  cx = L() / 2; cy = H() * y; const t = Math.min(L() * 1.12, H() * .75), r = t * z * 96 / 660
  rosace.style.width = rosace.style.height = `${t}px`; rosace.style.transition = ms ? `transform ${ms}ms cubic-bezier(.3,.9,.25,1)` : 'none'; rosace.style.transform = `translate(${cx - t / 2}px,${cy - t / 2}px) scale(${z})`
  coeur.place({ x: cx, y: cy + r * 1.02, l: r * 2.25 })
}
const parts = n => { const { c, p } = PLACE[n]; return [...rosace.querySelectorAll(`[data-c="${c}"][data-p="${p}"]`)] }
const vide = () => rosace.querySelectorAll('.petale').forEach(x => { delete x.dataset.on; delete x.dataset.rate })
const rate = n => parts(n).forEach(x => { x.dataset.rate = 1 })
function colore(n) { parts(n).forEach((x, i) => { x.dataset.on = 1; delete x.dataset.rate; if (!son.doux) x.animate([{ transform: 'scale(.2)', opacity: .1 }, { transform: 'scale(1.35)', opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: i * 34, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }) }) }
const entiere = c => !rosace.querySelector(`[data-c="${c}"]:not([data-on])`)
async function inonde(ou, c) { // la couleur part du doigt, couvre tout, puis se retire dans la fleur (même vitesse que la première maquette)
  if (son.doux) return
  const f = el('i', 'flot'), R = Math.hypot(L(), H()) * 1.05; f.style.cssText = `background:${c};width:${2 * R}px;height:${2 * R}px;left:${-R}px;top:${-R}px`; scene.append(f)
  await f.animate([{ transform: `translate(${ou.x}px,${ou.y}px) scale(.01)` }, { transform: `translate(${ou.x}px,${ou.y}px) scale(1)` }], { duration: 330, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).finished
  await attends(90)
  await f.animate([{ transform: `translate(${cx}px,${cy}px) scale(1)` }, { transform: `translate(${cx}px,${cy}px) scale(.09)`, opacity: 1, offset: .9 }, { transform: `translate(${cx}px,${cy}px) scale(.07)`, opacity: 0 }], { duration: 430, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished
  f.remove()
}
const accord = (n, vol = .14) => [0, 4, 7, 12].forEach((d, i) => son.note(55 + pentes[n] / 1.5 + d | 0, { t: i * .055, vol, dur: 1.4, timbre: 'verre' }))
async function juste(n, ou) {
  calme(); coeur.regarde(1); const { c } = PLACE[n]; accord(n); son.souffle({ dur: .5, vol: .07, freq: 500, type: 'bandpass', monte: 4200 }); son.vibre(25)
  await inonde(ou, C[c]); colore(n)
  if (entiere(c)) { // la couronne est finie : la grande fête
    son.joue('streak', { volume: .6 }); son.vibre([30, 30, 60]); coeur.joue('saut', 'danse'); rosace.dataset.vite = 1
    ;[0, .12, .24].forEach((d, i) => fx.anneau(cx, cy, C[(c + i) % 6], { r0: 60, r1: L(), s: 22, vie: .9, delai: d })); fx.eclate(cx, cy, { n: 60, couleurs: C, force: 620, g: 220, taille: [8, 17], vie: 1.4 })
    await attends(1300); delete rosace.dataset.vite
  } else { coeur.joue('saut', 'fier'); fx.anneau(cx, cy, C[c], { r0: 60, r1: L() * .7, s: 16, vie: .7 }); fx.eclate(cx, cy, { n: 22, couleurs: C, force: 420, g: 220, taille: [8, 17], vie: 1.4 }) }
  await attends(640)
}

// ---------- Celui qui vient se moquer ----------
// Mon animal, vexé (la scène est filmée : « vexe », 2,5 s) : il sursaute, nous fixe furieux, puis se détourne
const VEINE = '<svg viewBox="-32 -32 64 64" aria-hidden="true">' + [0, 90, 180, 270].map(a => `<path d="M7 24V13q0-6 6-6h11" transform="rotate(${a})"/>`).join('') + '</svg>'
// Une bulle qui arrive sur un ressort et s'en va en douceur
const POP = ressorts({ e: [0, 13, .55] }, [[0, { e: 1 }]], .8), popPas = Array.from({ length: 37 }, (_, i) => ({ scale: Math.max(0, POP(i / 60).e) }))
const colle = (classe, html, x, y, ms) => { const b = el('b', classe); b.innerHTML = html; racine.append(b); b.style.translate = `${x - b.offsetWidth / 2}px ${y - b.offsetHeight / 2}px`; b.animate(popPas, { duration: 600 }); setTimeout(() => b.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: .8 }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished.then(() => b.remove(), () => b.remove()), ms); return b }
const GROS = courbeVexe(.4), grosPas = Array.from({ length: Math.ceil(VEXE * 30) + 1 }, (_, i) => ({ scale: GROS(i / 30).gros }))
let humeur = 0, gros = null
const calme = () => { humeur++; if (gros?.playState === 'running') { const e = getComputedStyle(coeur.el.lastChild).scale; gros.cancel(); gros = coeur.el.lastChild.animate([{ scale: e }, { scale: 1 }], { duration: 260, easing: 'ease-out' }) } racine.querySelectorAll('.veine,.pfff').forEach(x => x.remove()) }
async function vexe(cote) {
  const h = ++humeur, r = L() * .17, encore = () => h === humeur; coeur.regarde(cote); coeur.joue('vexe', 'repos'); const corps = coeur.el.lastChild
  corps.style.transformOrigin = '50% 96%'; gros?.cancel(); if (!son.doux) gros = corps.animate(grosPas, { duration: VEXE * 1000 }) // il sort de la fleur : on doit voir sa tête
  await attends(1020 / NERF); if (!encore()) return
  colle('veine', VEINE, cx - cote * r * .86, cy - r * 1.02, 720 / NERF + 60).firstChild.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 460, iterations: 3, easing: 'ease-in-out' })
  await attends(1040 / NERF); if (!encore()) return
  const b = colle('haha pfff', 'Pfff !', cx - cote * L() * .3, cy - r * .9, 900); b.dataset.cote = -cote; son.joue('huff', { volume: 1.1 })
}
let passages = 0, rire = '', dernierCote = -1, dosAvant = false
async function moque() {
  const moi_ = ++passages, look = `${ANIMAUX[autre][0]}-moque`; await chargeAnimal(look); if (moi_ !== passages) return
  racine.querySelectorAll('.moqueur,.haha,.veine').forEach(x => x.remove())
  const cote = dernierCote = -dernierCote, dos = dosAvant = !dosAvant && Math.random() < .5, a = creeRenard(look), l = Math.min(L() * .34, H() * .19), y = H() * .405, x = L() / 2 + cote * L() * .335, loin = L() / 2 + l / 2 - L() * .335, F = courbePassage(dos)
  a.el.classList.add('moqueur'); racine.append(a.el); a.place({ x: x + cote * loin, y, l }); a.regarde(-cote); a.joue(dos ? 'dos' : 'rire'); son.joue('zip', { volume: .6 })
  const fini = a.suit(t => x + cote * loin * F(t).x, PASSAGE), rires = ['laugh_1', 'laugh_2', 'laugh_3', 'laugh_4'].filter(r => r !== rire); rire = rire && Math.random() < .5 ? rires[Math.random() * rires.length | 0] : rire === 'fahh' ? rires[0] : 'fahh'; son.joue(rire, { delai: .24, volume: .9 })
  setTimeout(() => { if (moi_ === passages) vexe(cote) }, 130)
  setTimeout(() => { if (moi_ !== passages) return; const b = colle('haha', 'HA HA', x - cote * 22, y - l * .98 - 20, 1500 / NERF); b.dataset.cote = cote }, 380)
  await fini; a.el.remove(); a.fin()
}

// ---------- L'écran du bas ----------
async function montre(...e) {
  const vieux = [...zone.children]
  if (vieux.length) { await Promise.all(vieux.map(v => v.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 120, fill: 'forwards' }).finished.catch(() => {}))); vieux.forEach(v => v.remove()) }
  zone.append(...e)
  e.forEach((v, i) => v.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }))
}
const bouton = (texte, classe = 'grand', fait) => { const b = el('button', classe, texte); b.type = 'button'; if (fait) b.onclick = () => { son.reveille(); son.joue('tap', { volume: .6 }); son.vibre(8); fait() }; return b }
const dit = t => VOIX[t] && son.dis(VOIX[t], 1.5)
const ecouter = t => { const b = el('button', 'ecouter'); b.type = 'button'; b.setAttribute('aria-label', 'Écouter'); b.innerHTML = HP; b.onclick = () => dit(t); return b }
const enonce = (t, voix) => { const p = el('p', 'enonce', t); if (voix && VOIX[voix]) p.append(ecouter(voix)); return p }

// Rend { noeuds, fini } ; fini donne { premier, ou, faux } : juste du premier coup ?, où est le doigt, ce qu'on a répondu si raté deux fois
function exercice(e) {
  const carte = el('article', 'carte'), bas = el('div', 'choix'); carte.dataset.type = e.kind
  let essais = 0, fin, auto = 0; const fini = new Promise(ok => { fin = ok }), consigne = t => { const p = el('p', 'consigne', t); carte.append(p); return p }
  const gagne = b => { clearTimeout(auto); fin({ premier: essais === 0, ou: ici(b) }) }
  const perd = (b, c, donne) => { essais++; son.joue('bad', { volume: .6 }); son.vibre([20, 40, 20]); b.animate([0, -7, 6, -4, 2, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 280 }); if (essais === 1) { moque(); if (c) c.dataset.encore = 'Encore un essai' } else fin({ premier: false, faux: donne, ou: ici(b) }) }
  if (e.kind === 'new') {
    consigne('Nouvelle phrase'); carte.append(enonce(e.item.t, e.item.t), el('p', 'sens', e.item.tr)); auto = setTimeout(() => dit(e.item.t), 480)
    bas.append(bouton('Suivant', 'grand', () => { clearTimeout(auto); fin({ neuve: true }) }))
  } else if (e.kind === 'qcm' || e.kind === 'drill') {
    const c = consigne(e.kind === 'drill' ? 'Transforme' : e.reverse ? 'Comment dit-on' : 'Que veut dire'), espagnol = e.kind === 'qcm' && !e.reverse
    carte.append(enonce(e.prompt, espagnol && e.prompt)); if (espagnol) auto = setTimeout(() => dit(e.prompt), 480)
    for (const x of e.choices) { const b = bouton(x, ''); bas.append(b); b.onclick = () => {
      if (x !== e.answer) { b.disabled = true; b.dataset.etat = 'faux'; return perd(b, c, x) }
      bas.querySelectorAll('button').forEach(o => { o.disabled = true; if (o !== b) o.dataset.etat ??= 'passe' }); b.dataset.etat = 'juste'; if (!espagnol) dit(e.answer); gagne(b) } }
  } else if (e.kind === 'tiles') {
    const c = consigne(e.native ? 'Traduis' : 'Construis la phrase'); carte.append(enonce(e.prompt, e.native && e.prompt)); if (e.native) auto = setTimeout(() => dit(e.prompt), 480)
    const ligne = el('div', 'ligne'), reserve = el('div', 'reserve'), ok = bouton('Vérifier'); ok.disabled = true; carte.append(ligne); bas.className = 'choix mots'; bas.append(reserve, ok)
    const mots = e.tiles.map(m => { const b = el('button', 'mot', m); b.type = 'button'; b.onclick = () => {
      const a = b.getBoundingClientRect(); (b.parentNode === ligne ? reserve : ligne).append(b); const z = b.getBoundingClientRect()
      b.animate([{ transform: `translate(${a.left - z.left}px,${a.top - z.top}px)` }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.2,1)' }); son.joue('tile', { volume: .5 }); son.vibre(6)
      if (!e.native && b.parentNode === ligne && MOTS[m]) son.dis(MOTS[m], 1.3); ok.disabled = !ligne.children.length; delete ligne.dataset.etat }; return b }); reserve.append(...mots)
    ok.onclick = () => {
      const donne = [...ligne.children].map(b => b.textContent).join(' ')
      if (nu(donne) !== nu(e.item.t)) { ligne.dataset.etat = 'faux'; return perd(ok, c, donne) }
      ligne.dataset.etat = 'juste'; ok.dataset.etat = 'juste'; [ok, ...mots].forEach(m => { m.disabled = true }); if (!e.native) dit(e.item.t); gagne(ok) }
  } else { // associer les paires : une erreur est permise, comme dans l'app
    carte.classList.add('pour-paires'); consigne('Associe les paires'); bas.className = 'paires'; let choisi = null, reste = e.pairs.length, faux = 0
    const cote = (id, g) => { const p = e.pairs.find(x => x.id === id), b = el('button', '', g ? p.t : p.tr); b.type = 'button'; b.dataset.id = id; b.dataset.g = g ? 1 : 0; b.onclick = () => {
      if (g) dit(p.t); son.joue('tile', { volume: .5 })
      if (!choisi || choisi.dataset.g === b.dataset.g) { if (choisi) delete choisi.dataset.choisi; choisi = choisi === b ? null : b; if (choisi) b.dataset.choisi = 1; return }
      const a = choisi; choisi = null; delete a.dataset.choisi
      if (a.dataset.id !== b.dataset.id) { faux++; son.joue('bad', { volume: .5 }); son.vibre([20, 40, 20]); for (const z of [a, b]) z.animate([0, -6, 5, -3, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 260 }); if (faux === 2) { essais = 1; moque() } return }
      for (const z of [a, b]) { z.dataset.etat = 'juste'; z.disabled = true } son.note(67 + (5 - reste) * 2, { vol: .15 }); if (!--reste) gagne(b) }; return b }
    e.left.forEach((g, i) => bas.append(cote(g, true), cote(e.right[i], false)))
  }
  return { noeuds: [carte, bas], fini }
}
async function correction(e, faux) {
  const bonne = e.answer ?? e.item.t, c = el('article', 'carte correction'), v = el('div', 'ligne-voix'); v.append(el('h2', '', bonne)); if (VOIX[bonne]) v.append(ecouter(bonne))
  const p = el('p', '', 'Ta réponse : '); p.append(el('del', '', faux)); c.append(el('p', 'consigne', 'La bonne réponse'), v, p, el('p', 'regle', REGLE.split('. ')[0] + '.'))
  await new Promise(async ok => { await montre(c, bouton('Continuer', 'grand', ok)); dit(bonne) })
}

// ---------- La leçon, la fête, la suite ----------
async function lecon(etapes, bonnes, debut = 0) {
  const moi_ = ++partie, vivant = () => moi_ === partie; racine.dataset.phase = 'lecon'; pose(.225, 1, 500); coeur.joue('repos')
  son.prepare([...new Set([...Object.values(VOIX), ...Object.values(MOTS)].filter(Boolean))])
  for (const [i, e] of etapes.entries()) {
    if (i < debut) { if (e.kind !== 'new') { const n = NOTEES.indexOf(e); colore(n); bonnes.add(n) } continue }
    barre.style.transform = `scaleX(${Math.max(.03, i / etapes.length)})`; if (!racine.querySelector('.moqueur')) coeur.joue('repos')
    const { noeuds, fini } = exercice(e); await montre(...noeuds); const r = await fini; if (!vivant()) return
    if (r.neuve) { await son.finVoix(); if (!vivant()) return; continue }
    const n = NOTEES.indexOf(e)
    if (r.premier) { bonnes.add(n); await juste(n, r.ou) }
    else { rate(n); if (r.faux !== undefined) { await attends(500); if (!vivant()) return; await correction(e, r.faux) } else { son.note(64, { vol: .16 }); son.note(67, { t: .1, vol: .16 }); await attends(700) } }
    if (!vivant()) return
    if (r.faux === undefined) { await son.finVoix(); await attends(REPOS) }
    if (!vivant()) return
  }
  barre.style.transform = 'none'; await fete(bonnes, vivant)
}
async function fete(bonnes, vivant) {
  const note = bonnes.size, parfait = note === TOTAL, avant = derniere; derniere = note
  racine.dataset.phase = 'fete'; await montre(); passages++; calme(); coeur.regarde(1); vide(); coeur.joue('ecoute'); pose(.36, .92, 500)
  const g = el('div', 'grand-moment'); g.innerHTML = `<p class="chiffre"><b>0</b><span>sur ${TOTAL}</span></p><h2></h2>`; const [b, h] = [g.querySelector('b'), g.querySelector('h2')]; h.textContent = parfait ? 'Ta fleur est entière' : TOTAL - note === 1 ? 'Encore une part à colorer' : `Encore ${TOTAL - note} parts à colorer`; h.style.opacity = 0; racine.append(g)
  await attends(520); let k = 0
  for (let n = 0; n < TOTAL && vivant(); n++) { if (!bonnes.has(n)) { rate(n); await attends(120); continue } colore(n); b.textContent = ++k; b.animate([{ transform: 'scale(1.28)' }, { transform: 'none' }], { duration: 200 }); accord(n, .08); son.vibre(14); fx.anneau(cx, cy, C[PLACE[n].c], { r0: 50, r1: L() * .7, s: 12, vie: .6 }); await attends(190) }
  if (!vivant()) { g.remove(); return }
  await attends(180); rosace.dataset.vite = 1; pose(.36, 1.3, 620); coeur.joue('saut', 'danse'); son.joue('lesson_win', { volume: .8 }); son.vibre([60, 40, 110])
  h.style.opacity = 1; h.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); fx.eclate(cx, cy, { n: parfait ? 130 : 70, couleurs: C, force: parfait ? 860 : 640, g: 160, taille: [9, 20], vie: 2 })
  if (parfait) { await inonde({ x: cx, y: cy }, C[0]); fx.pluie({ n: 150, couleurs: C, forme: 'petale', duree: 2.6 }); C.forEach((c, i) => fx.anneau(cx, cy, c, { r0: 80, r1: H() * .7, s: 26, vie: 1.2, delai: i * .13 })) }
  await attends(parfait ? 3000 : 2100); delete rosace.dataset.vite; await g.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-24px)' }], { duration: 200, fill: 'forwards' }).finished; g.remove(); if (!vivant()) return
  racine.dataset.phase = 'fin'; fx.calme(); pose(.225, 1, 520); coeur.joue('fier'); son.joue('coins', { volume: .5, delai: .4 })
  const p = el('div', 'fin'), comp = el('div', 'compare'), rang = (nom, n, m) => { const l = el('div', 'rang'), s = el('span', 'cases'); l.dataset.moi = m; s.innerHTML = Array.from({ length: TOTAL }, (_, i) => `<i ${i < n ? 'data-plein="1"' : ''}></i>`).join(''); l.append(el('b', '', nom), s, el('em', '', String(n))); return l }
  const reste = NOTEES.filter((_, n) => !bonnes.has(n)); comp.append(rang('La dernière fois', avant, 0), rang('Aujourd’hui', note, 1))
  p.append(el('h2', '', parfait ? 'Sans faute !' : note > avant ? 'Tu as progressé' : note >= 12 ? 'Leçon réussie' : 'On y est presque'), comp)
  const actions = el('div', 'actions'); if (reste.length) actions.append(bouton(reste.length === 1 ? 'Colorer la dernière part' : `Refaire mes ${reste.length} erreurs`, 'grand', () => { vide(); NOTEES.forEach((_, n) => bonnes.has(n) ? colore(n) : rate(n)); lecon(reste, bonnes) }))
  actions.append(bouton('Changer d’animaux', reste.length ? 'lien' : 'grand', choix)); p.append(actions); await montre(p)
}

// ---------- Choisir ses animaux ----------
const G = 'M15 5l-7 7 7 7', D = 'M9 5l7 7-7 7'
async function choix() {
  partie++; passages++; calme(); son.taisToi(); fx.vide(); racine.querySelectorAll('.moqueur,.haha,.veine,.grand-moment').forEach(x => x.remove()); racine.dataset.phase = 'choix'; delete rosace.dataset.vite; pose(.225, 1, 400); vide(); [0, 1, 2, 3, 5, 7].forEach(colore)
  const qui = el('div', 'qui'), nom = el('h1', '', ANIMAUX[moi][1]); qui.append(nom, el('p', '', 'Au centre de ta fleur')); coeur.regarde(1); coeur.joue('repos')
  const tour = async s => { son.reveille(); moi = (moi + s + ANIMAUX.length) % ANIMAUX.length; const n = moi; nom.textContent = ANIMAUX[n][1]; await chargeAnimal(ANIMAUX[n][0]); if (n !== moi) return; passages++; calme(); coeur.regarde(1); coeur.change(ANIMAUX[n][0]); coeur.joue('repos'); setTimeout(() => n === moi && coeur.joue('saut', 'repos'), 200); son.joue(bonjour(ANIMAUX[n][0]), { volume: .8 }); const apres = (n + s + ANIMAUX.length) % ANIMAUX.length; chargeAnimal(ANIMAUX[apres][0]); ANIMAUX.forEach(([l], i) => { if (i !== n && i !== apres) oublieAnimal(l) }) }
  const fleche = (d, classe, nomme, fait) => { const b = el('button', classe); b.type = 'button'; b.innerHTML = svg(d); b.setAttribute('aria-label', nomme); b.onclick = fait; return b }
  const g = fleche(G, 'fleche g', 'Animal précédent', () => tour(-1)), d = fleche(D, 'fleche d', 'Animal suivant', () => tour(1)), sort = f => () => { g.remove(); d.remove(); f() }
  const m = el('div', 'se-moque'), t = el('div'), nomA = el('b', '', ANIMAUX[autre][1]); t.append(el('span', '', 'Se moque si tu te trompes'), nomA)
  const change = s => { son.reveille(); autre = (autre + s + ANIMAUX.length) % ANIMAUX.length; nomA.textContent = ANIMAUX[autre][1]; ANIMAUX.forEach(([l], i) => { if (i !== autre) oublieAnimal(`${l}-moque`) }); moque() }
  m.append(fleche(G, 'petite', 'Moqueur précédent', () => change(-1)), t, fleche(D, 'petite', 'Moqueur suivant', () => change(1)))
  const deux = el('div', 'deux'); deux.append(bouton('Voir la moquerie', 'lien', moque), bouton('Voir la fin', 'lien', sort(() => { const n = ++partie; derniere = 11; fete(new Set([0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 13, 14]), () => n === partie) })))
  await montre(qui, m, bouton('Commencer la leçon', 'grand', sort(() => { vide(); derniere = premiere ? 11 : derniere; premiere = false; lecon(ETAPES, new Set()) })), deux); racine.append(g, d)
}
haut.querySelector('#quitter').onclick = choix
addEventListener('resize', () => pose(racine.dataset.phase === 'fete' ? .36 : .225))
await chargeAnimal(ANIMAUX[moi][0]); son.prepare?.([]); choix(); chargeAnimal(`${ANIMAUX[autre][0]}-moque`); chargeAnimal(ANIMAUX[1][0])
window.demo = { depuis: n => { racine.querySelectorAll('.fleche').forEach(f => f.remove()); vide(); lecon(ETAPES, new Set(), n) }, ETAPES, moque }
