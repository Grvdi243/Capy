// « Ta réponse devient un pétale » : la vraie leçon de 15 questions, remise en scène avec les règles de cinetic
// (github.com/Leonxlnx/cinetic) : un seul objet qu'on suit d'un état à l'autre, la carte reste et seuls les mots changent,
// rien ne part ni ne s'arrête net, la couleur a un sens. Démo jetable : rien n'est branché sur l'app.
// Gardé, car validé par Glady : 6 couronnes, 15 parts, la voix puis 0,8 s, les attitudes des animaux, la moquerie.
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { creeRenard, chargeAnimal, oublieAnimal } from './animal.js'
import { ressorts, vexe as courbeVexe, VEXE, passage as courbePassage, PASSAGE, NERF } from './mouvement.js'
import { ETAPES, VOIX, MOTS, REGLE } from './lecon-donnees.js'
import { creeFleur, creeVol, C, PLACE, mele } from './cinetic-fleur.js'

son.paquetSons('son/lecon.json')
const attends = ms => new Promise(r => setTimeout(r, ms)), REPOS = 800, TOTAL = PLACE.length
const ARRIVE = 'cubic-bezier(.16,1,.3,1)', SORT = 'cubic-bezier(.7,0,.84,0)'
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" class="plein"/><path class="onde" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>'
const ANIMAUX = [['chat-gris', 'Chat gris'], ['chat-blanc', 'Angora blanc'], ['renard-roux', 'Renard roux'], ['renard-vanille', 'Renard vanille'], ['alpaga-beige', 'Alpaga beige'], ['alpaga-noir', 'Alpaga noir'], ['lemur-cendre', 'Lémur cendré'], ['lemur-roux', 'Lémur roux'], ['cygne', 'Petit cygne'], ['caneton', 'Caneton']]
const FAMILLE = { cygne: 'canard', caneton: 'canard' }, bonjour = look => `hello_${FAMILLE[look] ?? look.split('-')[0]}`
const NOTEES = ETAPES.filter(e => e.kind !== 'new')
const nu = t => t.toLowerCase().replace(/[¿?¡!.,]/g, '').replace(/\s+/g, ' ').trim()
const pentes = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33]

const racine = document.getElementById('ecran'), aube = el('div', 'aube'), haut = el('header', 'haut'), zone = el('section', 'zone')
const [toile, volant, eclats] = ['', 'vol', 'fx'].map(c => el('canvas', `toile ${c}`))
haut.innerHTML = `<button class="rond" id="quitter" aria-label="Quitter la leçon">${svg('M6 6l12 12M18 6L6 18')}</button><div class="barre" role="progressbar" aria-label="Progression"><i></i></div><button class="rond" id="son" aria-label="Couper ou remettre le son">${HP}</button>`
let moi = 0, autre = 2, partie = 0, derniere = 11, premiere = true
const coeur = creeRenard(ANIMAUX[moi][0]); racine.append(aube, toile, coeur.el, zone, haut, volant, eclats)
const fx = creeFx(eclats), vole = creeVol(volant), barre = haut.querySelector('.barre i')
haut.querySelector('#son').onclick = e => { son.silence(!son.muet()); e.currentTarget.dataset.muet = son.muet() }
const L = () => racine.clientWidth, H = () => racine.clientHeight
const boite = e => { const r = racine.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, l: b.width, h: b.height } }

// ---------- La fleur, la caméra, le ciel ----------
const fleur = creeFleur(toile, ({ x, y, r }) => coeur.place({ x, y: y + r * 1.02, l: r * 2.3 }))
let vue = [.225, 1]
const camera = (y = .225, z = 1, options) => { vue = [y, z]; fleur.camera({ x: L() / 2, y: H() * y, t: Math.min(L() * 1.12, H() * .75) * z }, options) }
addEventListener('resize', () => camera(...vue, { net: true }))
const NUIT = ['#2a5b90', '#18365a', '#10253f'], MATIN = ['#74b4e6', '#3f7fba', '#2c5f95']
const ciel = k => NUIT.forEach((c, i) => racine.style.setProperty(`--ciel${i + 1}`, mele(c, MATIN[i], k)))
const teinte = n => racine.style.setProperty('--part', C[PLACE[n].c])
const accord = (n, vol = .14, notes = [0, 4, 7, 12]) => notes.forEach((d, i) => son.note(55 + pentes[n] / 1.5 + d | 0, { t: i * .05, vol, dur: 1.4, timbre: 'verre' }))
const entiere = (c, bonnes) => PLACE.every((p, n) => p.c !== c || bonnes.has(n))

/** Le grand geste : la couleur remplit la réponse sous le doigt, s'en décolle, devient pétale, vole et ouvre la part. */
async function juste(n, bonnes, { source, doigt }) {
  calme(); coeur.regarde(1); const { c } = PLACE[n], b = boite(source), cote = doigt.x >= L() / 2 ? 1 : -1, encre = source.querySelector('.encre i')
  accord(n, .1, [0, 7]); son.vibre(12); coeur.joue('ecoute')
  if (encre && !son.doux) { const R = Math.hypot(b.l, b.h) * 1.05; encre.style.cssText = `width:${2 * R}px;height:${2 * R}px;left:${doigt.x - b.x - R}px;top:${doigt.y - b.y - R}px`; await encre.animate([{ transform: 'scale(.04)' }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.3,.6,.4,1)' }).finished } else await attends(son.doux ? 0 : 230)
  const haut_ = zone.querySelector('.carte,.titre')?.getBoundingClientRect().top - racine.getBoundingClientRect().top || H() * .42, cible = fleur.cible(n, cote, haut_)
  son.souffle({ dur: .52, vol: .06, freq: 420, type: 'bandpass', monte: 3600 })
  source.querySelector('.encre')?.remove(); source.dataset.parti = 1; if (source.matches('button')) pose(source)
  await vole({ de: b, ou: cible.ou, couleur: C[c], cote })
  // Contact : la part s'ouvre, l'onde traverse toute la fleur, l'animal saute, l'accord sonne. Tout sur la même image.
  const z = cible.ou(); fleur.ouvre(n, cible.i); fleur.onde(z.x, z.y); accord(n); son.vibre(28); ciel(bonnes.size / TOTAL)
  fx.eclate(z.x, z.y, { n: 12, couleurs: [C[c], '#fff'], force: 240, g: 200, taille: [6, 12], vie: .9 })
  if (entiere(c, bonnes)) { // la couronne est complète : elle se ramasse, puis éclot en tournant
    coeur.joue('saut', 'danse'); await attends(430); son.joue('streak', { volume: .6 }); await fleur.eclot(.7); son.vibre([30, 30, 60])
    fx.eclate(fleur.x, fleur.y, { n: 46, couleurs: [C[c], C[(c + 2) % 6], '#fff'], force: 640, g: 150, taille: [8, 18], vie: 1.7 }); await attends(1050)
  } else { coeur.joue('saut', 'fier'); await attends(760) }
}
function pose(b) { const c = el('i', 'coche'); c.innerHTML = svg('M5 12.5l5 5L19 7'); b.append(c); if (!son.doux) c.animate([{ transform: 'scale(.3)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.5,.64,1)' }) }

// ---------- Celui qui vient se moquer (mouvements validés, repris tels quels) ----------
const VEINE = '<svg viewBox="-32 -32 64 64" aria-hidden="true">' + [0, 90, 180, 270].map(a => `<path d="M7 24V13q0-6 6-6h11" transform="rotate(${a})"/>`).join('') + '</svg>'
const POP = ressorts({ e: [0, 13, .55] }, [[0, { e: 1 }]], .8), popPas = Array.from({ length: 37 }, (_, i) => ({ scale: Math.max(0, POP(i / 60).e) }))
const colle = (classe, html, x, y, ms) => { const b = el('b', classe); b.innerHTML = html; racine.append(b); b.style.translate = `${x - b.offsetWidth / 2}px ${y - b.offsetHeight / 2}px`; b.animate(popPas, { duration: 600 }); setTimeout(() => b.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: .8 }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished.then(() => b.remove(), () => b.remove()), ms); return b }
const GROS = courbeVexe(.4), grosPas = Array.from({ length: Math.ceil(VEXE * 30) + 1 }, (_, i) => ({ scale: GROS(i / 30).gros }))
let humeur = 0, gros = null
function calme() { humeur++; if (gros?.playState === 'running') { const e = getComputedStyle(coeur.el.lastChild).scale; gros.cancel(); gros = coeur.el.lastChild.animate([{ scale: e }, { scale: 1 }], { duration: 260, easing: 'ease-out' }) } racine.querySelectorAll('.veine,.pfff').forEach(x => x.remove()) }
async function vexe(cote) {
  const h = ++humeur, r = L() * .17, encore = () => h === humeur; coeur.regarde(cote); coeur.joue('vexe', 'repos'); const corps = coeur.el.lastChild
  corps.style.transformOrigin = '50% 96%'; gros?.cancel(); if (!son.doux) gros = corps.animate(grosPas, { duration: VEXE * 1000 })
  await attends(1020 / NERF); if (!encore()) return
  colle('veine', VEINE, fleur.x - cote * r * .86, fleur.y - r * 1.02, 720 / NERF + 60).firstChild.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 460, iterations: 3, easing: 'ease-in-out' })
  await attends(1040 / NERF); if (!encore()) return
  const b = colle('haha pfff', 'Pfff !', fleur.x - cote * L() * .3, fleur.y - r * .9, 900); b.dataset.cote = -cote; son.joue('huff', { volume: 1.1 })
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

// ---------- L'écran du bas : la carte reste, les mots changent ----------
function fantome(v) { // l'élément qui s'en va, posé exactement où il était
  const b = { x: v.offsetLeft, y: v.offsetTop, l: v.offsetWidth, h: v.offsetHeight }; v.classList.add('sort'); v.inert = true
  Object.assign(v.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.l}px`, height: `${b.h}px` }); return b
}
const tombe = (v, i = 0) => v.animate([{ transform: 'none' }, { transform: `translateY(${H() - v.offsetTop}px)` }], { duration: 260, delay: i * 18, easing: SORT, fill: 'both' }).finished.catch(() => {}).then(() => v.remove())
function roule(boitier, vieux, delai) { // dans un cadre immobile, l'ancien contenu sort par le haut et le nouveau le suit
  const neufs = [...boitier.children]; boitier.dataset.roule = 1; vieux.setAttribute('aria-hidden', 'true')
  Object.assign(vieux.style, { position: 'absolute', left: 0, right: 0, top: 0, pointerEvents: 'none' }); boitier.append(vieux); const h = vieux.offsetHeight; vieux.style.top = `${(boitier.offsetHeight - h) / 2}px`
  const o = { duration: 560, delay: delai, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'both' }, saut = Math.max(boitier.offsetHeight, h) + 4
  neufs.forEach(v => v.animate([{ transform: `translateY(${saut}px)` }, { transform: 'none' }], o))
  vieux.animate([{ transform: 'none' }, { transform: `translateY(${-saut}px)` }], o).finished.catch(() => {}).then(() => { vieux.remove(); delete boitier.dataset.roule; neufs.forEach(v => v.getAnimations().forEach(a => a.effect.getTiming().fill === 'both' && a.cancel())) })
}
async function montre(...neufs) {
  const vieux = [...zone.children].filter(v => !v.classList.contains('sort')), [carteV, basV] = [vieux.find(v => v.matches('.carte')), vieux.find(v => v.matches('.choix,.paires'))], [carteN, basN] = [neufs.find(v => v.matches('.carte')), neufs.find(v => v.matches('.choix,.paires'))]
  if (son.doux) { vieux.forEach(v => v.remove()); zone.append(...neufs); return }
  const memes = basV && basN && basV.dataset.type === 'liste' && basN.dataset.type === 'liste' && basV.children.length === basN.children.length
  const avant = carteV && boite(carteV), dedans = carteV && carteN && (() => { const d = el('div', carteV.className); d.style.cssText = 'background:none;box-shadow:none;margin:0;min-height:0;padding-block:0'; d.append(...carteV.childNodes); return d })()
  const textes = memes && [...basV.children].map(b => b.querySelector('span'))
  const restent = []; if (carteV && carteN) restent.push(carteV); if (memes) restent.push(basV)
  const partent = vieux.filter(v => !restent.includes(v)), places = partent.map(fantome); partent.forEach((v, i) => { v.style.top = `${places[i].y}px`; tombe(v, i) }); restent.forEach(v => v.remove())
  if (!restent.length && partent.length) await attends(130)
  zone.append(...neufs)
  neufs.forEach((v, i) => {
    if (v === carteN && dedans) { const b = boite(v); roule(v, dedans, 0); const bas = parseFloat(getComputedStyle(v).marginBottom) || 0, cadre = (y, h) => ({ transform: `translateY(${y}px)`, height: `${h}px`, marginBottom: `${bas + b.h - h}px` })
      if (avant.y !== b.y || avant.h !== b.h) v.animate([cadre(avant.y - b.y, avant.h), cadre(0, b.h)], { duration: 560, easing: 'cubic-bezier(.65,0,.15,1)' }); return }
    if (v === basN && memes) { [...v.children].forEach((b, k) => textes[k] && roule(b, textes[k], 50 + k * 34)); return }
    const lignes = v.matches('.choix,.paires') ? [...v.children] : [v]
    lignes.forEach((q, k) => q.animate([{ transform: `translateY(${H() * .3 + k * 26}px)` }, { transform: 'none' }], { duration: 760, delay: Math.min(k, 5) * 30, easing: ARRIVE, fill: 'backwards' }))
  })
}
const bouton = (texte, classe = 'grand', fait) => { const b = el('button', classe); b.type = 'button'; b.append(el('span', '', texte)); if (fait) b.onclick = () => { son.reveille(); son.joue('tap', { volume: .6 }); son.vibre(8); fait() }; return b }

// La phrase s'allume mot après mot, au rythme de la voix
const enMots = (e, t) => { fr(t).split(' ').forEach((m, i) => { if (i) e.append(' '); e.append(el('span', 'dit', m)) }); return e }
let chant = 0
async function dit(t, ou = null) {
  const moi_ = ++chant, mots = ou ? [...ou.querySelectorAll('.dit')] : []; mots.forEach(m => { m.getAnimations({ subtree: true }).forEach(a => a.cancel()); m.style.setProperty('--k', 0) })
  if (!VOIX[t]) return
  const duree = await son.dis(VOIX[t], 1.5); if (!duree || !mots.length || moi_ !== chant) return
  const poids = mots.map(m => m.textContent.length + 1.6), somme = poids.reduce((a, b) => a + b, 0), utile = Math.max(.3, duree - .16), debut = performance.now(); let s = 0
  const quand = poids.map(p => { const d = .05 + s / somme * utile; s += p; return [d, p / somme * utile] })
  requestAnimationFrame(function pas(n) {
    if (moi_ !== chant || !ou.isConnected) return
    const x = (n - debut) / 1000; mots.forEach((m, i) => { m.style.setProperty('--bord', 0); m.style.setProperty('--k', Math.min(1, Math.max(0, (x - quand[i][0]) / quand[i][1]))) })
    if (x < duree + .12) { requestAnimationFrame(pas); return }
    const fin = performance.now(); mots.forEach(m => m.style.setProperty('--bord', '100%')); requestAnimationFrame(function sort(n2) { if (moi_ !== chant) return; const k = Math.min(1, (n2 - fin) / 320); mots.forEach(m => m.style.setProperty('--k', (1 - k) ** 3)); if (k < 1) requestAnimationFrame(sort) })
  })
}
const ecouter = (t, ou) => { const b = el('button', 'ecouter'); b.type = 'button'; b.setAttribute('aria-label', 'Écouter'); b.innerHTML = HP; b.onclick = () => dit(t, ou()); return b }
const enonce = (t, voix) => { const p = el('p', 'enonce'), s = enMots(el('span', 'phrase'), t); p.append(s); if (voix && VOIX[voix]) p.append(ecouter(voix, () => s)); return p }

// Rend { noeuds, fini } ; fini donne { premier, source, doigt, faux }
function exercice(e, n) {
  const carte = el('article', 'carte'), bas = el('div', 'choix'); carte.dataset.type = e.kind; if (n >= 0) teinte(n)
  let essais = 0, fin, auto = 0; const fini = new Promise(ok => { fin = ok }), consigne = t => { const p = el('p', 'consigne', t); carte.append(p); return p }
  const plustard = (t, p) => { auto = setTimeout(() => dit(t, p.firstChild), 620) }
  const gagne = (source, ev) => { clearTimeout(auto); const r = racine.getBoundingClientRect(), b = boite(source), x = ev?.clientX ? ev.clientX - r.left : b.x + b.l / 2, y = ev?.clientY ? ev.clientY - r.top : b.y + b.h / 2; fin({ premier: essais === 0, source, doigt: { x, y } }) }
  const perd = (b, c, donne) => { essais++; son.joue('bad', { volume: .6 }); son.vibre([20, 40, 20]); b.animate([0, -7, 6, -4, 2, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 280 }); if (essais === 1) { moque(); if (c) c.dataset.encore = 'Encore un essai' } else fin({ premier: false, faux: donne }) }
  if (e.kind === 'new') {
    consigne('Nouvelle phrase'); const p = enonce(e.item.t, e.item.t); carte.append(p, el('p', 'sens', e.item.tr)); plustard(e.item.t, p)
    bas.append(bouton('Suivant', 'grand', () => { clearTimeout(auto); fin({ neuve: true }) }))
  } else if (e.kind === 'qcm' || e.kind === 'drill') {
    const c = consigne(e.kind === 'drill' ? 'Transforme' : e.reverse ? 'Comment dit-on' : 'Que veut dire'), espagnol = e.kind === 'qcm' && !e.reverse, p = enonce(e.prompt, espagnol && e.prompt)
    carte.append(p); if (espagnol) plustard(e.prompt, p); bas.dataset.type = 'liste'
    for (const x of e.choices) { const b = el('button'), s = enMots(el('span'), x); b.type = 'button'; b.append(s); bas.append(b); b.onclick = ev => {
      if (x !== e.answer) { b.disabled = true; b.dataset.etat = 'faux'; return perd(b, c, x) }
      bas.querySelectorAll('button').forEach(o => { o.disabled = true; if (o !== b) o.dataset.etat ??= 'passe' }); b.dataset.etat = 'juste'
      if (!essais) { const i = el('i', 'encre'); i.append(el('i')); b.append(i) } else pose(b)
      if (!espagnol) dit(e.answer, s); gagne(b, ev) } }
  } else if (e.kind === 'tiles') {
    const c = consigne(e.native ? 'Traduis' : 'Construis la phrase'), p = enonce(e.prompt, e.native && e.prompt); carte.append(p); if (e.native) plustard(e.prompt, p)
    const ligne = el('div', 'ligne'), reserve = el('div', 'reserve'), ok = bouton('Vérifier'); ok.disabled = true; carte.append(ligne); bas.append(reserve, ok)
    const mots = e.tiles.map(m => { const b = el('button', 'mot', m); b.type = 'button'; b.onclick = () => {
      const freres = [...ligne.children, ...reserve.children], de = new Map(freres.map(f => [f, f.getBoundingClientRect()])); (b.parentNode === ligne ? reserve : ligne).append(b)
      for (const f of freres) { const a = de.get(f), z = f.getBoundingClientRect(), dx = a.left - z.left, dy = a.top - z.top; if (dx || dy) f.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: f === b ? 420 : 340, easing: ARRIVE }) } // les voisins glissent, ils ne sautent pas
      son.joue('tile', { volume: .5 }); son.vibre(6); if (!e.native && b.parentNode === ligne && MOTS[m]) son.dis(MOTS[m], 1.3); ok.disabled = !ligne.children.length; delete ligne.dataset.etat }; return b }); reserve.append(...mots)
    ok.onclick = () => {
      const donne = [...ligne.children].map(b => b.textContent).join(' ')
      if (nu(donne) !== nu(e.item.t)) { ligne.dataset.etat = 'faux'; return perd(ok, c, donne) }
      ligne.dataset.etat = 'juste'; ok.dataset.etat = 'juste'; [ok, ...mots].forEach(m => { m.disabled = true }); if (!e.native) dit(e.item.t); gagne(ligne) } // c'est la phrase construite qui s'envole
  } else {
    carte.className = 'titre'; consigne('Associe les paires'); bas.className = 'paires'; let choisi = null, reste = e.pairs.length, faux = 0
    const cote = (id, g) => { const p = e.pairs.find(x => x.id === id), b = el('button', '', g ? p.t : p.tr); b.type = 'button'; b.dataset.id = id; b.dataset.g = g ? 1 : 0; b.onclick = ev => {
      if (g) dit(p.t); son.joue('tile', { volume: .5 })
      if (!choisi || choisi.dataset.g === b.dataset.g) { if (choisi) delete choisi.dataset.choisi; choisi = choisi === b ? null : b; if (choisi) b.dataset.choisi = 1; return }
      const a = choisi; choisi = null; delete a.dataset.choisi
      if (a.dataset.id !== b.dataset.id) { faux++; son.joue('bad', { volume: .5 }); son.vibre([20, 40, 20]); for (const z of [a, b]) z.animate([0, -6, 5, -3, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 260 }); if (faux === 2) { essais = 1; moque() } return }
      for (const z of [a, b]) { z.dataset.etat = 'juste'; z.disabled = true } son.note(67 + (5 - reste) * 2, { vol: .15 }); if (!--reste) { if (!essais) { const i = el('i', 'encre'); i.append(el('i')); b.append(i) } gagne(b, ev) } }; return b }
    e.left.forEach((g, i) => bas.append(cote(g, true), cote(e.right[i], false)))
  }
  return { noeuds: [carte, bas], fini }
}
async function correction(e, faux) {
  const bonne = e.answer ?? e.item.t, c = el('article', 'carte correction'), v = el('div', 'ligne-voix'), t = enMots(el('h2'), bonne); v.append(t); if (VOIX[bonne]) v.append(ecouter(bonne, () => t))
  const p = el('p', '', 'Ta réponse : '), bas = el('div', 'choix'); p.append(el('del', '', faux)); c.append(el('p', 'consigne', 'La bonne réponse'), v, p, el('p', 'regle', REGLE.split('. ')[0] + '.'))
  await new Promise(async ok => { bas.append(bouton('Continuer', 'grand', ok)); await montre(c, bas); setTimeout(() => dit(bonne, t), 420) })
}

// ---------- La leçon, la fête, la suite ----------
async function lecon(etapes, bonnes, debut = 0) {
  const moi_ = ++partie, vivant = () => moi_ === partie; racine.dataset.phase = 'lecon'; delete racine.dataset.jour; camera(); coeur.joue('repos')
  son.prepare([...new Set([...Object.values(VOIX), ...Object.values(MOTS)].filter(Boolean))])
  for (const [i, e] of etapes.entries()) {
    const n = NOTEES.indexOf(e); if (i < debut) { if (n >= 0) { fleur.ouvre(n); bonnes.add(n) } continue }
    ciel(bonnes.size / TOTAL); barre.style.transform = `scaleX(${Math.max(.03, i / etapes.length)})`; if (!racine.querySelector('.moqueur')) coeur.joue('repos')
    const { noeuds, fini } = exercice(e, n); await montre(...noeuds); const r = await fini; if (!vivant()) return
    if (r.neuve) { await son.finVoix(); if (!vivant()) return; continue }
    if (r.premier) { bonnes.add(n); await juste(n, bonnes, r) }
    else { fleur.rate(n); if (r.faux !== undefined) { await attends(500); if (!vivant()) return; await correction(e, r.faux) } else { son.note(64, { vol: .16 }); son.note(67, { t: .1, vol: .16 }); await attends(700) } }
    if (!vivant()) return
    if (r.faux === undefined) { await son.finVoix(); await attends(REPOS) }
    if (!vivant()) return
  }
  barre.style.transform = 'none'; await fete(bonnes, vivant)
}
async function fete(bonnes, vivant) {
  const note = bonnes.size, parfait = note === TOTAL, grande = note >= TOTAL * .8, avant = derniere; derniere = note
  racine.dataset.phase = 'fete'; passages++; calme(); coeur.regarde(1); montre(); camera(.37, .94, { w: 7 }); fleur.vide(); ciel(0); coeur.joue('ecoute')
  const g = el('div', 'moment'); g.innerHTML = `<p class="chiffre"><b>0</b><span>sur ${TOTAL}</span></p><h2><span></span></h2>`; const b = g.querySelector('b'), h = g.querySelector('h2 span')
  h.textContent = parfait ? 'Ta fleur est entière' : TOTAL - note === 1 ? 'Encore un pétale à ouvrir' : `Encore ${TOTAL - note} parts à ouvrir`; h.style.transform = 'translateY(110%)'; racine.append(g)
  g.firstChild.animate([{ transform: `translateY(${H() * .4}px)` }, { transform: 'none' }], { duration: 800, easing: ARRIVE, fill: 'backwards' })
  await attends(700); let k = 0
  for (let n = 0; n < TOTAL && vivant(); n++) { // de plus en plus vite : la fleur prend son élan
    const temps = 250 * .925 ** n; if (!bonnes.has(n)) { fleur.rate(n); await attends(temps * .7); continue }
    fleur.ouvre(n); b.textContent = ++k; b.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 420, easing: ARRIVE }); accord(n, .075); son.vibre(14); ciel(k / TOTAL); if (n % 3 === 2) fleur.onde(fleur.x, fleur.y, .7); await attends(temps)
  }
  if (!vivant()) { g.remove(); return }
  await attends(320); h.style.transform = ''; h.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 900, easing: ARRIVE })
  if (grande) {
    const eclot = fleur.eclot(1); son.souffle({ dur: .3, vol: .07, freq: 300, type: 'bandpass', monte: 2600 }); await eclot
    camera(.36, 1.32, { w: 6.5 }); racine.dataset.jour = 1; coeur.joue('saut', 'danse'); son.joue('lesson_win', { volume: .8 }); son.vibre([60, 40, 110])
    fx.eclate(fleur.x, fleur.y, { n: parfait ? 110 : 60, couleurs: [...C, '#fff'], force: parfait ? 860 : 640, g: 130, taille: [9, 21], vie: 2.4 }); if (parfait) fx.pluie({ n: 130, couleurs: [...C, '#fff'], forme: 'petale', duree: 2.6, g: 90 })
    await attends(parfait ? 3200 : 2500)
  } else { coeur.joue('fier'); accord(4, .1); await attends(1700) } // douce : ni éclats, ni jingle, ni grand jour
  if (!vivant()) { g.remove(); return }
  g.animate([{ transform: 'none' }, { transform: `translateY(${H() * .5}px)` }], { duration: 280, easing: SORT, fill: 'forwards' }).finished.then(() => g.remove()); await attends(200)
  racine.dataset.phase = 'fin'; fx.calme(); camera(.225, 1, { w: 7 }); coeur.joue('fier'); son.joue('coins', { volume: .5, delai: .4 })
  const p = el('div', 'fin'), comp = el('div', 'compare'), rang = (nom, m, plein, total) => { const l = el('div', 'rang'), s = el('span', 'cases'); l.dataset.moi = m; s.innerHTML = PLACE.map((x, i) => `<i style="--c:${C[x.c]}" ${plein(i) ? 'data-plein="1"' : ''}></i>`).join(''); l.append(el('b', '', nom), s, el('em', '', String(total))); return l }
  const reste = NOTEES.filter((_, n) => !bonnes.has(n)); comp.append(rang('La dernière fois', 0, i => i < avant, avant), rang('Aujourd’hui', 1, i => bonnes.has(i), note))
  p.append(el('h2', '', parfait ? 'Sans faute !' : note > avant ? 'Tu as progressé' : note >= 12 ? 'Leçon réussie' : 'On y est presque'), comp)
  const actions = el('div', 'actions'); if (reste.length) actions.append(bouton(reste.length === 1 ? 'Ouvrir la dernière part' : `Refaire mes ${reste.length} erreurs`, 'grand', () => lecon(reste, bonnes)))
  actions.append(bouton('Changer d’animaux', reste.length ? 'lien' : 'grand', choix)); p.append(actions); await montre(p)
  if (!son.doux) comp.querySelectorAll('[data-moi="1"] i[data-plein]').forEach((c, i) => c.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 620, delay: 260 + i * 26, easing: ARRIVE, fill: 'backwards' }))
}

// ---------- Choisir ses animaux ----------
const G = 'M15 5l-7 7 7 7', D = 'M9 5l7 7-7 7'
async function choix() {
  partie++; passages++; calme(); son.taisToi(); fx.vide(); racine.querySelectorAll('.moqueur,.haha,.veine,.moment,.fleche').forEach(x => x.remove()); racine.dataset.phase = 'choix'; delete racine.dataset.jour; camera(); ciel(.35); fleur.vide(); setTimeout(() => { if (racine.dataset.phase === 'choix') [0, 1, 2, 3, 6, 7, 9, 13].forEach((n, i) => setTimeout(() => racine.dataset.phase === 'choix' && fleur.ouvre(n), i * 70)) }, 250)
  const qui = el('div', 'qui'), nom = el('h1', '', ANIMAUX[moi][1]); qui.append(nom, el('p', '', 'Au centre de ta fleur')); coeur.regarde(1); coeur.joue('repos')
  const tour = async s => { son.reveille(); moi = (moi + s + ANIMAUX.length) % ANIMAUX.length; const n = moi; nom.textContent = ANIMAUX[n][1]; await chargeAnimal(ANIMAUX[n][0]); if (n !== moi) return; passages++; calme(); coeur.regarde(1); coeur.change(ANIMAUX[n][0]); coeur.joue('repos'); fleur.onde(fleur.x, fleur.y, .8); setTimeout(() => n === moi && coeur.joue('saut', 'repos'), 200); son.joue(bonjour(ANIMAUX[n][0]), { volume: .8 }); const apres = (n + s + ANIMAUX.length) % ANIMAUX.length; chargeAnimal(ANIMAUX[apres][0]); ANIMAUX.forEach(([l], i) => { if (i !== n && i !== apres) oublieAnimal(l) }) }
  const fleche = (d, classe, nomme, fait) => { const b = el('button', classe); b.type = 'button'; b.innerHTML = svg(d); b.setAttribute('aria-label', nomme); b.onclick = fait; return b }
  const g = fleche(G, 'fleche g', 'Animal précédent', () => tour(-1)), d = fleche(D, 'fleche d', 'Animal suivant', () => tour(1)), sort = f => () => { g.remove(); d.remove(); f() }
  const m = el('div', 'se-moque'), t = el('div'), nomA = el('b', '', ANIMAUX[autre][1]); t.append(el('span', '', 'Se moque si tu te trompes'), nomA)
  const change = s => { son.reveille(); autre = (autre + s + ANIMAUX.length) % ANIMAUX.length; nomA.textContent = ANIMAUX[autre][1]; ANIMAUX.forEach(([l], i) => { if (i !== autre) oublieAnimal(`${l}-moque`) }); moque() }
  m.append(fleche(G, 'petite', 'Moqueur précédent', () => change(-1)), t, fleche(D, 'petite', 'Moqueur suivant', () => change(1)))
  const deux = el('div', 'deux'); deux.append(bouton('Voir la moquerie', 'lien', moque), bouton('Voir la fin', 'lien', sort(() => { const n = ++partie; derniere = 11; fete(new Set([0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 13, 14]), () => n === partie) })))
  await montre(qui, m, bouton('Commencer la leçon', 'grand', sort(() => { fleur.vide(); derniere = premiere ? 11 : derniere; premiere = false; lecon(ETAPES, new Set()) })), deux); racine.append(g, d)
}
haut.querySelector('#quitter').onclick = choix
camera(.225, 1, { net: true }); await chargeAnimal(ANIMAUX[moi][0]); choix(); chargeAnimal(`${ANIMAUX[autre][0]}-moque`); chargeAnimal(ANIMAUX[1][0])
window.demo = { depuis: n => { son.reveille(); racine.querySelectorAll('.fleche').forEach(f => f.remove()); fleur.vide(); lecon(ETAPES, new Set(), n) }, fin: (...b) => { const n = ++partie; racine.querySelectorAll('.fleche').forEach(f => f.remove()); fete(new Set(b), () => n === partie) }, ETAPES, moque, fleur }
