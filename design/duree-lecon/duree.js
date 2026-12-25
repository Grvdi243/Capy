// Trois longueurs de leçon à essayer (question de Glady, 25/12/2026 : « 15 exercices, c'est pas un peu trop ? »), avec un vrai mélange :
// en deux moitiés, courte, ou longue. Démo jetable, rien n'est branché sur l'app. La mise en scène de la fleur vient de
// ../maquettes-reussite/cinetic.js, les trois exercices à l'oreille et au clavier de ../ecouter-ecrire/.
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { creeRenard, chargeAnimal } from './animal.js'
import { ressorts, vexe as courbeVexe, VEXE, passage as courbePassage, PASSAGE, NERF } from './mouvement.js'
import { LECONS, LEXIQUE, VOIX, MOTS, REGLE, TITRE } from './donnees.js'
import { creeFleur, creeVol, decoupe, C, PLACE, mele } from './fleur.js'
import { corrige } from '../../js/dictee.js'

son.paquetSons('son/duree.json')
const attends = ms => new Promise(r => setTimeout(r, ms)), REPOS = 800, LIRE = 1300, lexique = new Set(LEXIQUE)
const ARRIVE = 'cubic-bezier(.16,1,.3,1)', SORT = 'cubic-bezier(.7,0,.84,0)'
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" class="plein"/><path class="onde" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>'
const MIEN = 'chat-gris', SIEN = 'renard-roux-moque'
const estNote = e => !['new', 'scene', 'say', 'pause'].includes(e.kind), minutes = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` }
let NOTEES = [], sourd = false // sourd : « je ne peux pas écouter »
const nu = t => t.toLowerCase().replace(/[¿?¡!.,]/g, '').replace(/\s+/g, ' ').trim()
const pentes = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33]

const racine = document.getElementById('ecran'), aube = el('div', 'aube'), haut = el('header', 'haut'), zone = el('section', 'zone')
const [toile, volant, eclats] = ['', 'vol', 'fx'].map(c => el('canvas', `toile ${c}`))
haut.innerHTML = `<button class="rond" id="quitter" aria-label="Quitter la leçon">${svg('M6 6l12 12M18 6L6 18')}</button><div class="barre" role="progressbar" aria-label="Progression"><i></i></div><button class="passe" id="passe">Passer</button><button class="rond" id="son" aria-label="Couper ou remettre le son">${HP}</button>`
let partie = 0, passer = null
const coeur = creeRenard(MIEN); racine.append(aube, toile, coeur.el, zone, haut, volant, eclats)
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
async function juste(n, bonnes, { source, doigt, points = 1 }) {
  const demi = points < 1, enHaut = 'haut' in racine.dataset
  calme(); coeur.regarde(1); const { c } = PLACE[n], b = boite(source), cote = doigt.x >= L() / 2 ? 1 : -1, encre = source.querySelector('.encre i')
  accord(n, .1, [0, 7]); son.vibre(12); coeur.joue('ecoute')
  if (encre && !son.doux) { const R = Math.hypot(b.l, b.h) * 1.05; encre.style.cssText = `width:${2 * R}px;height:${2 * R}px;left:${doigt.x - b.x - R}px;top:${doigt.y - b.y - R}px`; await encre.animate([{ transform: 'scale(.04)' }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.3,.6,.4,1)' }).finished } else await attends(son.doux ? 0 : 230)
  const haut_ = zone.querySelector('.carte,.titre')?.getBoundingClientRect().top - racine.getBoundingClientRect().top || H() * .42, cible = enHaut ? fleur.cible(n, cote, H(), (b.y + b.h + 30)) : fleur.cible(n, cote, haut_)
  son.souffle({ dur: .52, vol: .06, freq: 420, type: 'bandpass', monte: 3600 })
  source.querySelector('.encre')?.remove(); source.dataset.parti = 1; if (source.matches('button')) pose(source)
  await vole({ de: b, ou: cible.ou, couleur: C[c], cote })
  // Contact : la part s'ouvre, l'onde traverse toute la fleur, l'animal saute, l'accord sonne. Tout sur la même image.
  const z = cible.ou(); fleur.ouvre(n, cible.i, demi); fleur.onde(z.x, z.y); accord(n); son.vibre(28); ciel(bonnes.size / PLACE.length)
  fx.eclate(z.x, z.y, { n: 12, couleurs: [C[c], '#fff'], force: 240, g: 200, taille: [6, 12], vie: .9 })
  if (!demi && entiere(c, bonnes)) { // la couronne est complète : elle se ramasse, puis éclot en tournant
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
  const moi_ = ++passages, look = SIEN; await chargeAnimal(look); if (moi_ !== passages) return
  racine.querySelectorAll('.moqueur,.haha,.veine').forEach(x => x.remove())
  const cote = dernierCote = -dernierCote, dos = dosAvant = !dosAvant && Math.random() < .5, a = creeRenard(look), l = Math.min(L() * .34, H() * .19), y = 'haut' in racine.dataset ? H() * .93 : Math.max(H() * .4, sol - 34), x = L() / 2 + cote * L() * .335, loin = L() / 2 + l / 2 - L() * .335, F = courbePassage(dos)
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

// ---------- Écouter, compléter, écrire, parler, et la petite scène ----------
// « Lentement » : le même enregistrement ralenti sans devenir grave (Web Audio ne sait pas le faire)
const lecteur = new Audio(), urls = {}
const brut = async nom => urls[nom] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob((await (brut.p ??= fetch('son/duree.json').then(r => r.json())))[nom]), c => c.charCodeAt(0))], { type: 'audio/mpeg' }))
async function lentement(t, b) { son.taisToi(); lecteur.src = await brut(VOIX[t]); lecteur.preservesPitch = lecteur.webkitPreservesPitch = true; lecteur.playbackRate = lecteur.defaultPlaybackRate = .62; b.dataset.joue = 1; lecteur.onended = lecteur.onpause = () => delete b.dataset.joue; lecteur.play().catch(() => delete b.dataset.joue) }
function rangee(t) { // le grand bouton d'écoute : la phrase n'est pas écrite, c'est lui l'énoncé
  const d = el('div', 'ecoute'), g = el('button', 'grand-hp'), l = el('button', 'lent', 'Lentement'); let n = 0; g.type = l.type = 'button'; g.setAttribute('aria-label', 'Écouter la phrase'); g.innerHTML = `${HP}<span class="barres-son" aria-hidden="true">${'<i></i>'.repeat(15)}</span>`; brut(VOIX[t]).catch(() => {})
  const lance = async () => { const k = ++n; lecteur.pause(); chant++; g.dataset.joue = 1; const s = await son.dis(VOIX[t], 1.5); setTimeout(() => k === n && delete g.dataset.joue, s * 1000) }
  g.onclick = () => { son.reveille(); lance() }; l.onclick = () => { son.reveille(); n++; delete g.dataset.joue; lentement(t, l) }
  g.onpointerdown = l.onpointerdown = ev => { if (document.activeElement?.tagName === 'INPUT') ev.preventDefault() } // réécouter sans fermer le clavier
  d.append(g, l); return { d, lance }
}
const pasMaintenant = (texte, fait) => { const b = el('button', 'pas', texte); b.type = 'button'; b.onclick = () => { lecteur.pause(); son.taisToi(); son.joue('tap', { volume: .5 }); fait() }; return b }
// Un choix parmi plusieurs : le mauvais reste barré, le bon se colore puis s'envole
function liste({ bas, consigne, gagne, perd, essais }, choix, bon, apres) {
  bas.dataset.type = 'liste'
  for (const x of choix) { const b = el('button'); b.type = 'button'; b.append(enMots(el('span'), x)); bas.append(b); b.onclick = ev => {
    lecteur.pause(); if (x !== bon) { b.disabled = true; b.dataset.etat = 'faux'; return perd(b, consigne, x) }
    bas.querySelectorAll('button').forEach(o => { o.disabled = true; if (o !== b) o.dataset.etat ??= 'passe' }); b.dataset.etat = 'juste'
    if (!essais()) { const i = el('i', 'encre'); i.append(el('i')); b.append(i) } else pose(b)
    apres(); gagne(b, ev) } }
}
const melange = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]] } return b }
const PAS_ECOUTER = 'Je ne peux pas écouter maintenant'
const NOUVEAUX = {
  ecoute({ e, carte, bas, consigne, fin, ...x }) {
    const c = consigne('Qu’est-ce que tu entends ?'), r = rangee(e.item.t), pas = pasMaintenant(PAS_ECOUTER, () => { sourd = true; fin({ change: true }) }); carte.append(r.d, pas); const auto = setTimeout(r.lance, 620)
    liste({ bas, consigne: c, ...x }, melange([e.item, ...e.autres]).map(o => o.tr), e.item.tr, () => { clearTimeout(auto); pas.remove(); const p = el('p', 'enonce'), s = enMots(el('span', 'phrase'), e.item.t); p.append(s); c.replaceWith(p); dit(e.item.t, s) })
  },
  trou({ e, carte, bas, consigne, fin, ...x }) {
    const c = consigne('Quel mot manque ?'), p = el('p', 'enonce'), t = el('span', 'trou', '\u00a0'), mots = fr(e.item.t).split(' ')
    mots.forEach((m, k) => { if (k) p.append(' '); const i = m.indexOf(e.mot), s = el('span', 'dit'); if (i < 0) s.textContent = m; else s.append(m.slice(0, i), t, m.slice(i + e.mot.length)); p.append(s) })
    const voix = ecouter(e.item.t, () => p); carte.append(c, p, el('p', 'sens', e.item.tr)); if (!sourd) p.append(voix); const auto = sourd ? 0 : setTimeout(() => dit(e.item.t), 620)
    liste({ bas, consigne: c, ...x }, melange([e.mot, ...e.voisins]), e.mot, () => { clearTimeout(auto); t.textContent = e.mot; t.dataset.plein = 1; dit(e.item.t, p) })
  },
  dictee({ e, carte, bas, consigne, fin, gagne, perd, essais }) {
    let c = consigne('Écris ce que tu entends'); const r = rangee(e.item.t), f = el('form', 'saisie'), i = el('input'), ok = el('button', 'grand', 'Vérifier'), vu = el('div', 'reconnu'), pas = pasMaintenant(PAS_ECOUTER, () => { sourd = true; fin({ change: true }) }), auto = setTimeout(r.lance, 700)
    Object.assign(i, { type: 'text', id: 'reponse', placeholder: 'Touche ici pour écrire', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', maxLength: 80 }); i.setAttribute('autocapitalize', 'none'); i.setAttribute('autocorrect', 'off'); i.setAttribute('aria-label', 'Ce que tu entends')
    ok.type = 'submit'; ok.disabled = true; vu.hidden = true; f.append(i, vu, ok); carte.append(r.d, f, pas); bas.remove(); bas.hidden = true
    i.oninput = () => { ok.disabled = !i.value.trim(); delete i.dataset.etat }
    const lettres = w => { const s = el('span'); s.dataset.mot = 'juste'; for (const k of w) if (k.normalize('NFD').length > 1) { const m = el('mark'); m.textContent = k; s.append(m) } else s.append(k); return s }
    f.onsubmit = ev => {
      ev.preventDefault(); if (!i.value.trim() || i.disabled) return; clearTimeout(auto); lecteur.pause()
      const q = corrige(e.item, i.value, lexique); i.blur(); vu.replaceChildren(...q.mots.map(m => { if (m.etat === 'accent') return lettres(m.w); const s = el('span', '', q.ok || m.etat !== 'faux' ? m.w : '…'); s.dataset.mot = m.etat; return s }))
      if (!q.ok) { vu.hidden = !q.mots.some(m => m.etat !== 'faux'); i.dataset.etat = 'faux'; perd(i, c, i.value.trim()); if (essais() > 1) i.disabled = ok.disabled = true; return }
      const accents = q.mots.filter(m => m.etat === 'accent').length, demi = q.points < 1, d = el('p', 'consigne', !demi ? 'Juste !' : q.espaces === 'colles' ? 'Presque ! Ces mots se séparent.' : q.espaces ? 'Presque ! Un mot est coupé en deux.' : accents ? `Presque ! Il manque ${accents > 1 ? 'les accents' : 'l’accent'}.` : 'Presque ! Une lettre de travers.')
      if (demi && !essais()) d.append(el('span', 'demi', '½ point')); c.replaceWith(d); c = d; [i, ok, pas].forEach(x => x.remove()); vu.hidden = false; f.append(el('p', 'sens', e.item.tr)); dit(e.item.t); gagne(vu, null, demi ? .5 : 1)
    }
  },
  say({ e, carte, bas, consigne, fin }) {
    consigne('À toi de dire'); const p = enonce(e.item.t, e.item.t); carte.append(p, el('p', 'sens', e.item.tr), el('p', 'note', 'Dans l’app, le micro t’écoute et te dit ce qui cloche.')); const auto = setTimeout(() => dit(e.item.t, p.firstChild), 620), va = dite => { clearTimeout(auto); fin({ neuve: true, dite }) }
    bas.append(bouton('Je l’ai dit à voix haute', 'grand', () => va(true)), bouton('Je ne peux pas parler maintenant', 'lien', () => va(false)))
  },
  scene({ e, carte, bas, fin }) {
    carte.append(el('p', 'ou', e.ou)); for (const l of e.lignes) { const b = el('button', 'replique'), i = el('span', 'hp'), x = el('span', 'texte', l.qui); b.type = 'button'; b.dataset.cote = l.qui === e.lignes[0].qui ? 'g' : 'd'; i.innerHTML = HP; b.append(i, x); b.onclick = () => { son.reveille(); if (!b.dataset.lu) { b.dataset.lu = 1; const s = enMots(el('b'), l.t); x.replaceChildren(s, el('small', '', l.tr)) } dit(l.t, x) }; carte.append(b) }
    bas.append(bouton('Suivant', 'grand', () => fin({ neuve: true })))
  },
}

// Rend { noeuds, fini } ; fini donne { premier, source, doigt, faux }
function exercice(e, n) {
  const carte = el('article', 'carte'), bas = el('div', 'choix'); carte.dataset.type = e.kind; if (n >= 0) teinte(n)
  let essais = 0, fin, auto = 0; const fini = new Promise(ok => { fin = ok }), consigne = t => { const p = el('p', 'consigne', t); carte.append(p); return p }
  const plustard = (t, p) => { auto = setTimeout(() => dit(t, p.firstChild), 620) }
  const gagne = (source, ev, points = 1) => { clearTimeout(auto); const r = racine.getBoundingClientRect(), b = boite(source), x = ev?.clientX ? ev.clientX - r.left : b.x + b.l / 2, y = ev?.clientY ? ev.clientY - r.top : b.y + b.h / 2; fin({ premier: essais === 0, source, points, doigt: { x, y } }) }
  const perd = (b, c, donne) => { essais++; son.joue('bad', { volume: .6 }); son.vibre([20, 40, 20]); b.animate([0, -7, 6, -4, 2, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 280 }); if (essais === 1) { moque(); if (c) c.dataset.encore = 'Encore un essai' } else fin({ premier: false, faux: donne }) }
  passer = () => { clearTimeout(auto); fin({ saute: true }) }
  if (NOUVEAUX[e.kind]) NOUVEAUX[e.kind]({ e, carte, bas, consigne, plustard, gagne, perd, essais: () => essais, fin: r => { clearTimeout(auto); fin(r) } })
  else if (e.kind === 'new') {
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
  const p = el('p', '', 'Ta réponse : '), bas = el('div', 'choix'); p.append(el('del', '', faux)); c.append(el('p', 'consigne', 'La bonne réponse'), v); if (e.item?.tr) c.append(el('p', 'sens', e.item.tr)); c.append(p, el('p', 'regle', REGLE.split('. ')[0] + '.')); passer = () => bas.firstChild.click()
  await new Promise(async ok => { bas.append(bouton('Continuer', 'grand', ok)); await montre(c, bas); cadre(); setTimeout(() => dit(bonne, t), 420) })
}

// ---------- La leçon ----------
const PLANS = [ // les trois propositions, dans l'ordre où je les ai données à Glady
  { id: 'moities', nom: 'En deux moitiés', mots: '15 exercices, avec une pause au milieu' },
  { id: 'courte', nom: 'Plus courte', mots: '10 exercices, d’un coup' },
  { id: 'longue', nom: 'Longue, sans pause', mots: '15 exercices, d’un coup comme aujourd’hui' },
]
let faits = {}; try { faits = JSON.parse(localStorage.duree_faits ?? '{}') } catch { /* pas de stockage */ }
const compte = (bonnes, demis) => Math.min(Math.ceil(bonnes.size - demis.size / 2), bonnes.size === PLACE.length && !demis.size ? PLACE.length : PLACE.length - 1) // arrondi en sa faveur, mais 15 sur 15 reste le sans-faute
let sol = 0
const cadre = () => { if ('haut' in racine.dataset || 'nu' in racine.dataset) return; sol = Math.min(...[...zone.children].filter(v => !v.classList.contains('sort')).map(v => zone.offsetTop + v.offsetTop)); camera((58 + sol) / 2 / H(), 1, { w: 6 }) } // la fleur au milieu de la place libre, comme dans l'app
async function position(e) { // écrire : la carte en haut, la fleur dessous (le clavier la couvre) ; la scène : sans fleur
  const voulu = e?.kind === 'dictee' ? 'haut' : e?.kind === 'scene' ? 'nu' : '', est = 'haut' in racine.dataset ? 'haut' : 'nu' in racine.dataset ? 'nu' : ''
  if (voulu === est) return
  await montre(); await attends(son.doux ? 0 : 190); delete racine.dataset.haut; delete racine.dataset.nu; if (voulu) racine.dataset[voulu] = 1
  camera(voulu === 'haut' ? .74 : voulu === 'nu' ? -.34 : sol ? (58 + sol) / 2 / H() : .225, 1, { w: 8 }); await attends(son.doux ? 0 : 240)
}
/** s : { id, etapes, bonnes, demis, faits, temps, cartes, triche } : la séance, gardée pendant la pause. */
let seance = null
async function lecon(s, debut = 0) {
  seance = s
  const moi_ = ++partie, vivant = () => moi_ === partie, { etapes, bonnes, demis } = s, cartes = etapes.filter(e => e.kind !== 'pause'); racine.dataset.phase = 'lecon'; delete racine.dataset.jour; coeur.joue('repos')
  son.prepare([...new Set([...Object.values(VOIX), ...Object.values(MOTS)].filter(Boolean))])
  for (let i = debut; i < etapes.length; i++) {
    let e = etapes[i]; const n = NOTEES.indexOf(e); s.i = i; if (e.kind === 'pause') return pause(s, i, vivant)
    if (sourd && e.kind === 'say') { continue } if (sourd && e.autre) e = e.autre
    ciel(bonnes.size / PLACE.length); barre.style.transform = `scaleX(${Math.max(.03, cartes.indexOf(etapes[i]) / cartes.length)})`; if (!racine.querySelector('.moqueur')) coeur.joue('repos')
    await position(e); if (!vivant()) return; const depart = performance.now()
    const { noeuds, fini } = exercice(e, n); courante = e; await montre(...noeuds.filter(x => !x.hidden)); cadre(); const r = await fini; passer = null; if (!vivant()) return
    const compteLe = () => { s.temps += performance.now() - depart }
    if (r.change) { i--; continue }
    s.cartes++; if (e.nom && (e.kind !== 'say' || r.dite)) s.faits[e.nom] = (s.faits[e.nom] ?? 0) + 1
    if (r.saute) { s.triche = true; son.taisToi(); lecteur.pause(); if (n >= 0) { bonnes.add(n); demis.delete(n); fleur.ouvre(n) } continue }
    if (r.neuve) { await son.finVoix(); compteLe(); if (!vivant()) return; continue }
    if (r.premier) { bonnes.add(n); demis.delete(n); if (r.points < 1) demis.add(n); await juste(n, bonnes, r) }
    else { fleur.rate(n); if (r.faux !== undefined) { await attends(500); if (!vivant()) return; await correction(e, r.faux) } else { son.note(64, { vol: .16 }); son.note(67, { t: .1, vol: .16 }); await attends(700) } }
    if (!vivant()) return
    if (r.faux === undefined) { await son.finVoix(); await attends(REPOS + (r.points < 1 ? LIRE : 0)) }
    compteLe(); if (!vivant()) return
  }
  barre.style.transform = 'none'; await position(); if (vivant()) await fete(s, vivant)
}
let courante = null
const nouvelle = plan => { sourd = false; const etapes = LECONS[plan.id]; NOTEES = etapes.filter(estNote); decoupe(NOTEES.length); fleur.vide(); return { ...plan, etapes, bonnes: new Set(), demis: new Set(), faits: {}, temps: 0, cartes: 0, triche: false } }
const etiquettes = s => { const d = el('ul', 'faits'); for (const [k, v] of Object.entries(s.faits)) { const l = el('li'); l.append(k, ' ', el('b', '', String(v))); d.append(l) } return d }

// ---------- La pause du milieu ----------
async function pause(s, i, vivant) {
  await position(); await montre(); racine.dataset.phase = 'pause'; barre.style.transform = 'scaleX(.5)'; calme(); coeur.regarde(1); camera(.27, 1.06, { w: 7 }); await attends(son.doux ? 0 : 260); if (!vivant()) return
  coeur.joue('saut', 'danse'); son.joue('streak', { volume: .7 }); accord(7, .1); fleur.eclot(.55); fx.eclate(fleur.x, fleur.y, { n: 40, couleurs: [...C, '#fff'], force: 560, g: 170, taille: [8, 17], vie: 1.7 }); await attends(son.doux ? 0 : 900); if (!vivant()) return
  const p = el('div', 'fin'), a = el('div', 'actions'); p.append(el('h2', '', 'Ta fleur est à moitié ouverte'), etiquettes(s)); if (!s.triche) p.append(el('p', 'temps', `${s.cartes} cartes en ${minutes(s.temps)}`))
  a.append(bouton('On continue', 'grand', () => lecon(s, i + 1)), bouton('Finir plus tard', 'lien', () => plusTard(s, i))); p.append(a); await montre(p); coeur.joue('fier')
}
async function plusTard(s, i) { // ce qu'on retrouverait en rouvrant l'app
  const moi_ = ++partie; racine.dataset.phase = 'accueil'; camera(.24, 1, { w: 7 }); coeur.joue('repos'); const p = el('div', 'fin'), a = el('div', 'actions')
  p.append(el('p', 'temps', 'Plus tard, sur l’accueil'), el('h2', '', TITRE), el('p', 'note', `Ta fleur t’attend. Il reste ${NOTEES.length - s.etapes.slice(0, i).filter(estNote).length} exercices.`))
  a.append(bouton('Reprendre', 'grand', () => lecon(s, i + 1)), bouton('Voir les trois propositions', 'lien', choix)); p.append(a); if (moi_ === partie) await montre(p)
}

// ---------- La fête et la fiche ----------
async function fete(s, vivant) {
  const { bonnes, demis } = s, total = PLACE.length, note = compte(bonnes, demis), parfait = note === total, grande = note >= total * .8, reste = NOTEES.filter((_, n) => !bonnes.has(n) || demis.has(n))
  racine.dataset.phase = 'fete'; passages++; calme(); coeur.regarde(1); montre(); camera(.37, .94, { w: 7 }); fleur.vide(); ciel(0); coeur.joue('ecoute')
  const g = el('div', 'moment'); g.innerHTML = `<p class="chiffre"><b>0</b><span>sur ${total}</span></p><h2><span></span></h2>`; const b = g.querySelector('b'), h = g.querySelector('h2 span')
  h.textContent = parfait ? 'Ta fleur est entière' : reste.length === 1 ? 'Encore un pétale à ouvrir' : `Encore ${reste.length} pétales à ouvrir`; h.style.transform = 'translateY(110%)'; racine.append(g)
  g.firstChild.animate([{ transform: `translateY(${H() * .4}px)` }, { transform: 'none' }], { duration: 800, easing: ARRIVE, fill: 'backwards' })
  await attends(700); let k = 0
  for (let n = 0; n < total && vivant(); n++) {
    const temps = 250 * .925 ** n; if (!bonnes.has(n)) { fleur.rate(n); await attends(temps * .7); continue }
    fleur.ouvre(n, null, demis.has(n)); k += demis.has(n) ? .5 : 1; b.textContent = Math.min(note, Math.ceil(k)); b.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 420, easing: ARRIVE }); accord(n, .075); son.vibre(14); ciel(k / total); if (n % 3 === 2) fleur.onde(fleur.x, fleur.y, .7); await attends(temps)
  }
  if (!vivant()) { g.remove(); return }
  await attends(320); h.style.transform = ''; h.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 900, easing: ARRIVE })
  const humeur = parfait ? 'danse' : note * 3 >= total * 2 ? 'fier' : 'ecoute' // sans faute il danse, dès 2/3 il est fier, en dessous il encourage
  if (grande) {
    const eclot = fleur.eclot(1); son.souffle({ dur: .3, vol: .07, freq: 300, type: 'bandpass', monte: 2600 }); await eclot
    camera(.36, 1.32, { w: 6.5 }); racine.dataset.jour = 1; coeur.joue('saut', humeur); son.joue('lesson_win', { volume: .8 }); son.vibre([60, 40, 110])
    fx.eclate(fleur.x, fleur.y, { n: parfait ? 110 : 60, couleurs: [...C, '#fff'], force: parfait ? 860 : 640, g: 130, taille: [9, 21], vie: 2.4 }); if (parfait) fx.pluie({ n: 130, couleurs: [...C, '#fff'], forme: 'petale', duree: 2.6, g: 90 })
    await attends(parfait ? 2800 : 2200)
  } else { coeur.joue(humeur); accord(4, .1); await attends(1700) }
  if (!vivant()) { g.remove(); return }
  g.animate([{ transform: 'none' }, { transform: `translateY(${H() * .5}px)` }], { duration: 280, easing: SORT, fill: 'forwards' }).finished.then(() => g.remove()); await attends(200)
  racine.dataset.phase = 'fin'; fx.calme(); camera(.225, 1, { w: 7 }); coeur.joue(humeur === 'danse' ? 'fier' : humeur); son.joue('coins', { volume: .5, delai: .4 })
  if (!s.triche && !s.erreurs) { faits[s.id] = s.temps; try { localStorage.duree_faits = JSON.stringify(faits) } catch { /* rien */ } }
  const p = el('div', 'fin'), a = el('div', 'actions'), dire = parfait ? 'Sans faute !' : `${note} sur ${total}`; p.append(el('h2', '', dire), etiquettes(s))
  p.append(el('p', 'temps', s.triche ? `${s.cartes} cartes` : `${s.cartes} cartes en ${minutes(s.temps)}`)); if (demis.size) p.append(el('p', 'note', `${demis.size > 1 ? `${demis.size} petites fautes` : 'Une petite faute'} : un demi-point, arrondi en ta faveur.`))
  a.append(bouton('Essayer une autre proposition', 'grand', choix)); if (reste.length) a.append(bouton(reste.length === 1 ? 'Ouvrir le dernier pétale' : `Refaire mes ${reste.length} erreurs`, 'lien', () => lecon({ ...s, etapes: reste, erreurs: true, cartes: 0, temps: 0, faits: {} })))
  p.append(a); await montre(p)
}

// ---------- Choisir une proposition ----------
const traits = l => { const d = el('span', 'traits'); d.setAttribute('aria-hidden', 'true'); for (const e of l) { const i = el('i'); i.dataset.k = e.kind === 'pause' ? 'pause' : e.kind === 'new' || e.kind === 'scene' ? 'lit' : 'fait'; d.append(i) } return d }
async function choix() {
  partie++; passages++; calme(); passer = null; lecteur.pause(); son.taisToi(); fx.vide(); racine.querySelectorAll('.moqueur,.haha,.veine,.moment').forEach(x => x.remove()); for (const k of ['jour', 'haut', 'nu']) delete racine.dataset[k]; racine.dataset.phase = 'choix'
  camera(.17, .74); ciel(.35); decoupe(15); fleur.vide(); setTimeout(() => { if (racine.dataset.phase === 'choix') [0, 1, 2, 3, 4, 5].forEach((n, i) => setTimeout(() => racine.dataset.phase === 'choix' && fleur.ouvre(n), i * 70)) }, 250); coeur.regarde(1); coeur.joue('repos')
  const q = el('div', 'qui'), t = el('div', 'plans'), d = el('div', 'deux'); q.append(el('h1', '', 'Quelle longueur ?'), el('p', '', 'La même leçon, de trois façons. En clair, tu découvres. En foncé, tu t’exerces.'))
  for (const plan of PLANS) { const l = LECONS[plan.id], n = l.filter(e => e.kind !== 'pause').length, coupe = l.findIndex(e => e.kind === 'pause'), b = el('button', 'plan'); b.type = 'button'
    const tete = el('span', 'tete'); tete.append(el('b', '', plan.nom), el('em', '', coupe > 0 ? `${coupe} + ${n - coupe} cartes` : `${n} cartes`)); b.append(tete, traits(l), el('small', '', plan.mots + (faits[plan.id] ? `. Fait en ${minutes(faits[plan.id])}` : '')))
    b.onclick = () => { son.reveille(); son.joue('tap', { volume: .6 }); son.vibre(8); lecon(nouvelle(plan)) }; t.append(b) }
  d.append(bouton('Voir la pause', 'lien', () => { const s = nouvelle(PLANS[0]), i = s.etapes.findIndex(e => e.kind === 'pause'); s.triche = true; s.etapes.slice(0, i).forEach(e => { if (e.nom) s.faits[e.nom] = (s.faits[e.nom] ?? 0) + 1 }); for (let n = 0; n < 7; n++) { s.bonnes.add(n); fleur.ouvre(n) } s.cartes = i; lecon(s, i) }),
    bouton('Voir la fin', 'lien', () => { const s = nouvelle(PLANS[0]), n = ++partie; s.triche = true; s.etapes.forEach(e => { if (e.nom) s.faits[e.nom] = (s.faits[e.nom] ?? 0) + 1 }); NOTEES.forEach((_, k) => k !== 11 && s.bonnes.add(k)); s.demis.add(6); s.cartes = 28; fete(s, () => n === partie) }))
  await montre(q, t, d)
}
haut.querySelector('#quitter').onclick = choix
haut.querySelector('#passe').onclick = () => { son.reveille(); passer?.() }
camera(.17, .74, { net: true }); await chargeAnimal(MIEN); choix(); chargeAnimal(SIEN)
window.demo = { LECONS, get i() { return seance?.i }, joue(id, debut) { const s = nouvelle(PLANS.find(p => p.id === id)); s.etapes.slice(0, debut).filter(estNote).forEach((_, n) => { s.bonnes.add(n); fleur.ouvre(n) }); lecon(s, debut) }, get courante() { return courante }, get phase() { return racine.dataset.phase }, fleur }
